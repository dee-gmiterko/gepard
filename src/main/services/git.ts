import { mkdir, rename, rm } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { GitClient } from '../clients/git';
import { looksBinary } from '../helpers/binary';
import { mimeForPath } from '../helpers/mime';
import { assertInRepo } from '../helpers/repoPath';
import {
  GIT_GRAPH_FORMAT,
  GIT_LOG_FORMAT,
  parseGitGraph,
  changeTypeFromLetter,
  parseCloneProgressLine,
  parseDiffFileSections,
  parseDiffTreeStdinFiles,
  parseGitLog,
  parseNameStatus,
  parseNumstat,
  parseUnifiedDiff,
  parseZTokens,
  selectDiffSection,
  stripOriginPrefix,
  type NameStatusEntry,
  parseBranchNames,
} from '../helpers/git/gitParsing';
import type { IpcEventService } from '../ipc/events';
import type { Paths } from '../main/paths';
import type { ProjectStore } from '../store/projects';
import type { LoggerService } from '../main/log';
import {
  type ChangedFile,
  type Commit,
  type FileChange,
  type FileContent,
  type FileDiff,
  type GraphPage,
  type ImageData,
  isGlob,
  isTargeted,
  onlyImportLines,
  staticPrefixOf,
  AppError,
  AuthError,
  ConnectionError,
} from '@gepard/common';

const EMPTY_TREE_SHA = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';

const DEFAULT_LOG_LIMIT = 200;
const DEFAULT_BRANCH_REF = 'refs/remotes/origin/HEAD';
const PR_HEAD_REF_PREFIX = 'refs/gepard/pr/';
const GLOB_OVERFETCH_FACTOR = 5;
const GLOB_OVERFETCH_MAX = 20000;

export type CheckoutTarget =
  | { kind: 'pr'; pr: number; headRefOid: string; baseRefOid: string }
  | { kind: 'commit'; sha: string; pr?: number }
  | { kind: 'default' };

export interface BranchesInfo {
  branches: string[];
  defaultBranch: string | null;
}

interface Indexer {
  onCheckout(projectId: string, changes: FileChange[], newSha: string, fileCount: number): void;
}

export class GitService {
  private readonly checkoutQueues = new Map<string, Promise<unknown>>();
  private statusCache: { key: string; entries: Promise<NameStatusEntry[]> } | null = null;

  constructor(
    private readonly paths: Paths,
    private readonly logger: LoggerService,
    private readonly events: IpcEventService,
    private readonly indexer: Indexer,
    private readonly git: GitClient,
    private readonly projects: ProjectStore,
  ) {}

  private enqueue<T>(projectId: string, fn: () => Promise<T>): Promise<T> {
    const settledPrior = (this.checkoutQueues.get(projectId) ?? Promise.resolve()).then(
      () => undefined,
      () => undefined,
    );
    const result = settledPrior.then(fn);
    this.checkoutQueues.set(
      projectId,
      result.then(
        () => undefined,
        () => undefined,
      ),
    );
    return result;
  }

  cloneProject(projectId: string, url: string): Promise<void> {
    return this.enqueue(projectId, () => this.doCloneProject(projectId, url));
  }

  private async doCloneProject(projectId: string, url: string): Promise<void> {
    const repoDir = this.paths.projectRepoDir(projectId);
    const tmpDir = this.paths.projectCloneTmpDir(projectId);
    const nohooks = this.paths.nohooksDir();
    try {
      if (await this.projects.isCloned(projectId)) {
        this.events.emit('clone.progress', { projectId, phase: 'done', percent: 100 });
        return;
      }
      await mkdir(nohooks, { recursive: true });
      await mkdir(dirname(repoDir), { recursive: true });
      await rm(tmpDir, { recursive: true, force: true });

      await this.git.clone(url, tmpDir, {
        hooksPath: nohooks,
        onStderrLine: (line) => {
          const progress = parseCloneProgressLine(line);
          if (progress)
            this.events.emit('clone.progress', { projectId, ...progress, message: line });
        },
      });
      await rename(tmpDir, repoDir);
      this.events.emit('clone.progress', { projectId, phase: 'done', percent: 100 });
    } catch (e) {
      await rm(tmpDir, { recursive: true, force: true }).catch(() => undefined);
      const message = e instanceof Error ? e.message : String(e);
      this.logger.error('clone', `projectId=${projectId} url=${url} failed: ${message}`);
      this.events.emit('clone.progress', {
        projectId,
        phase: 'error',
        percent: null,
        message,
      });
      throw e;
    }
  }

  private async currentHeadSha(repoRoot: string): Promise<string> {
    try {
      const { stdout } = await this.git.run(repoRoot, ['rev-parse', 'HEAD']);
      return stdout.trim();
    } catch {
      return EMPTY_TREE_SHA; // `git rev-parse HEAD` fails before the first commit
    }
  }

  private async trackedFiles(repoRoot: string): Promise<string[]> {
    const { stdout } = await this.git.run(repoRoot, ['ls-files', '-z']);
    return parseZTokens(stdout);
  }

  workingTree(projectId: string): Promise<{ head: string; files: string[] }> {
    return this.enqueue(projectId, async () => {
      const repoRoot = this.paths.projectRepoDir(projectId);
      const [head, files] = await Promise.all([
        this.currentHeadSha(repoRoot),
        this.trackedFiles(repoRoot),
      ]);
      return { head, files };
    });
  }

  // LSP's FileChangeType has no rename event.
  private async changedPathsBetween(
    repoRoot: string,
    oldSha: string,
    newSha: string,
  ): Promise<FileChange[]> {
    if (oldSha === newSha) return [];
    const { stdout } = await this.git.run(repoRoot, [
      'diff',
      '--name-status',
      '-z',
      '--find-renames',
      oldSha,
      newSha,
    ]);
    return parseNameStatus(parseZTokens(stdout)).flatMap((e): FileChange[] => {
      switch (e.status) {
        case 'R':
          return [
            { path: e.previousPath ?? e.path, type: 'deleted' },
            { path: e.path, type: 'created' },
          ];
        case 'C':
        case 'A':
          return [{ path: e.path, type: 'created' }];
        case 'D':
          return [{ path: e.path, type: 'deleted' }];
        default:
          return [{ path: e.path, type: 'changed' }];
      }
    });
  }

  private async hasRef(repoRoot: string, ref: string): Promise<boolean> {
    try {
      await this.git.run(repoRoot, ['rev-parse', '--verify', '--quiet', ref]);
      return true;
    } catch {
      return false;
    }
  }

  private async hasCommit(repoRoot: string, sha: string): Promise<boolean> {
    try {
      await this.git.run(repoRoot, ['cat-file', '-e', `${sha}^{commit}`]);
      return true;
    } catch {
      return false;
    }
  }

  private pullHeadLocalRef(pr: number): string {
    return `${PR_HEAD_REF_PREFIX}${pr}`;
  }

  // GitHub publishes every pull request head, fork or not, as refs/pull/N/head on
  // the base repository, and keeps it after the fork is deleted or made private.
  private async fetchPullHead(repoRoot: string, sha: string, pr: number): Promise<void> {
    const localRef = this.pullHeadLocalRef(pr);
    try {
      await this.git.run(repoRoot, ['fetch', 'origin', `+refs/pull/${pr}/head:${localRef}`]);
    } catch (e) {
      if (e instanceof ConnectionError || e instanceof AuthError) throw e;
      const detail = e instanceof Error ? e.message : String(e);
      throw new AppError(
        'PR_HEAD_UNAVAILABLE',
        `commit ${sha} is not on origin and refs/pull/${pr}/head could not be fetched: ${detail}`,
      );
    }
    if (await this.hasCommit(repoRoot, sha)) return;
    const { stdout } = await this.git.run(repoRoot, ['rev-parse', '--verify', localRef]);
    throw new AppError(
      'PR_HEAD_CHANGED',
      `commit ${sha} is no longer part of pull request #${pr}: refs/pull/${pr}/head now points to ${stdout.trim()}`,
    );
  }

  private async ensureCommit(
    repoRoot: string,
    sha: string,
    opts: { pr?: number; baseRefOid?: string } = {},
  ): Promise<void> {
    const haveBase =
      opts.baseRefOid === undefined || (await this.hasCommit(repoRoot, opts.baseRefOid));
    if ((await this.hasCommit(repoRoot, sha)) && haveBase) return;
    await this.git.run(repoRoot, ['fetch', 'origin', '--prune']);
    if (!(await this.hasCommit(repoRoot, sha))) {
      if (opts.pr !== undefined) await this.fetchPullHead(repoRoot, sha, opts.pr);
      else throw new AppError('NOT_FOUND', `commit ${sha} is not on origin`);
    }
  }

  private async checkoutDetached(repoRoot: string, ref: string): Promise<void> {
    await this.git.run(repoRoot, [
      '-c',
      'advice.detachedHead=false',
      'checkout',
      '--force',
      '--detach',
      ref,
    ]);
  }

  private async parentOrEmptyTree(repoRoot: string, sha: string): Promise<string> {
    try {
      const { stdout } = await this.git.run(repoRoot, [
        'rev-parse',
        '--verify',
        '--quiet',
        `${sha}^`,
      ]);
      return stdout.trim();
    } catch {
      return EMPTY_TREE_SHA;
    }
  }

  async commitRange(projectId: string, sha: string): Promise<{ base: string; head: string }> {
    const repoRoot = this.paths.projectRepoDir(projectId);
    return { base: await this.parentOrEmptyTree(repoRoot, sha), head: sha };
  }

  private describeCheckoutTarget(target: CheckoutTarget): string {
    if (target.kind === 'pr')
      return `pr=${target.pr} head=${target.headRefOid} base=${target.baseRefOid}`;
    if (target.kind === 'commit') return `commit=${target.sha}`;
    return 'default';
  }

  async checkoutTarget(
    projectId: string,
    target: CheckoutTarget,
  ): Promise<{ base: string; head: string }> {
    return this.enqueue(projectId, async () => {
      const repoRoot = this.paths.projectRepoDir(projectId);
      const oldSha = await this.currentHeadSha(repoRoot);
      this.logger.info(
        'checkout',
        `projectId=${projectId} start from=${oldSha} target=${this.describeCheckoutTarget(target)}`,
      );

      let result: { base: string; head: string };
      if (target.kind === 'pr') {
        await this.ensureCommit(repoRoot, target.headRefOid, {
          pr: target.pr,
          baseRefOid: target.baseRefOid,
        });
        await this.checkoutDetached(repoRoot, target.headRefOid);
        const { stdout } = await this.git.run(repoRoot, [
          'merge-base',
          target.baseRefOid,
          target.headRefOid,
        ]);
        result = { base: stdout.trim(), head: target.headRefOid };
      } else if (target.kind === 'commit') {
        await this.ensureCommit(repoRoot, target.sha, { pr: target.pr });
        await this.checkoutDetached(repoRoot, target.sha);
        result = await this.commitRange(projectId, target.sha);
      } else {
        await this.checkoutDetached(repoRoot, DEFAULT_BRANCH_REF);
        const head = await this.currentHeadSha(repoRoot);
        result = { base: head, head };
        this.fetchOrigin(projectId).catch((e) => {
          const message = e instanceof Error ? e.message : String(e);
          this.logger.warn(
            'checkout',
            `projectId=${projectId} background fetch origin failed: ${message}`,
          );
        });
      }

      const [changes, files] = await Promise.all([
        this.changedPathsBetween(repoRoot, oldSha, result.head),
        this.trackedFiles(repoRoot),
      ]);
      this.indexer.onCheckout(projectId, changes, result.head, files.length);
      this.logger.info(
        'checkout',
        `projectId=${projectId} end base=${result.base} head=${result.head}`,
      );
      return result;
    });
  }

  async graphPage(
    projectId: string,
    opts: { offset: number; limit: number; tips?: string[] },
  ): Promise<GraphPage> {
    const repoRoot = this.paths.projectRepoDir(projectId);
    const { stdout } = await this.git.run(repoRoot, [
      'log',
      '--topo-order',
      '--date=iso-strict',
      '--decorate-refs=refs/heads',
      '--decorate-refs=refs/remotes',
      '--decorate-refs=refs/tags',
      `--pretty=format:${GIT_GRAPH_FORMAT}`,
      `--skip=${opts.offset}`,
      '-n',
      String(opts.limit + 1),
      '--branches',
      '--remotes',
      '--tags',
      ...(opts.tips ?? []),
      '--',
    ]);
    const all = parseGitGraph(stdout);
    const commits = all.slice(0, opts.limit);
    return {
      commits,
      nextOffset: all.length > opts.limit ? opts.offset + commits.length : null,
    };
  }

  async listCommits(
    projectId: string,
    opts: { search?: string; path?: string | string[]; limit?: number } = {},
  ): Promise<Commit[]> {
    const repoRoot = this.paths.projectRepoDir(projectId);
    const limit = opts.limit ?? DEFAULT_LOG_LIMIT;
    const targets = typeof opts.path === 'string' ? [opts.path] : (opts.path ?? []);
    const single = targets.length === 1 ? targets[0] : undefined;
    const glob = single !== undefined && isGlob(single);
    const needsFileFilter = targets.length > 1 || glob;
    const rev = (await this.hasRef(repoRoot, DEFAULT_BRANCH_REF)) ? DEFAULT_BRANCH_REF : 'HEAD';
    const pathspec = single ? (glob ? staticPrefixOf(single) : single) : '';

    const runLog = async (count: number): Promise<Commit[]> => {
      const args = [
        'log',
        `--pretty=format:${GIT_LOG_FORMAT}`,
        '--date=iso-strict',
        '-n',
        String(count),
      ];
      if (opts.search) args.push('-i', '--fixed-strings', `--grep=${opts.search}`);
      args.push(rev);
      if (pathspec) args.push('--', pathspec);
      const { stdout } = await this.git.run(repoRoot, args);
      return parseGitLog(stdout);
    };

    if (!needsFileFilter) return runLog(limit);

    let fetchCount = Math.min(Math.max(limit * GLOB_OVERFETCH_FACTOR, limit), GLOB_OVERFETCH_MAX);
    for (;;) {
      const commits = await runLog(fetchCount);
      const filesByOid = await this.filesTouchedByCommits(
        projectId,
        commits.map((c) => c.oid),
      );
      const matched = commits.filter((c) =>
        (filesByOid.get(c.oid) ?? []).some((f) => isTargeted(f, targets)),
      );
      const historyExhausted = commits.length < fetchCount;
      if (matched.length >= limit || historyExhausted || fetchCount >= GLOB_OVERFETCH_MAX) {
        return matched.slice(0, limit);
      }
      fetchCount = Math.min(fetchCount * 2, GLOB_OVERFETCH_MAX);
    }
  }

  fetchOrigin(projectId: string): Promise<void> {
    return this.enqueue(projectId, async () => {
      const repoRoot = this.paths.projectRepoDir(projectId);
      await this.git.run(repoRoot, ['fetch', 'origin', '--prune']);
    });
  }

  // Resolves a PR's range without moving the checked-out HEAD, unlike checkoutTarget.
  prRange(
    projectId: string,
    pr: { pr: number; headRefOid: string; baseRefOid: string },
  ): Promise<{ base: string; head: string }> {
    return this.enqueue(projectId, async () => {
      const repoRoot = this.paths.projectRepoDir(projectId);
      await this.ensureCommit(repoRoot, pr.headRefOid, { pr: pr.pr, baseRefOid: pr.baseRefOid });
      const { stdout } = await this.git.run(repoRoot, ['merge-base', pr.baseRefOid, pr.headRefOid]);
      return { base: stdout.trim(), head: pr.headRefOid };
    });
  }

  ensurePrCommitsFetched(projectId: string, pr: number, oids: string[]): Promise<void> {
    return this.enqueue(projectId, async () => {
      if (oids.length === 0) return;
      const repoRoot = this.paths.projectRepoDir(projectId);
      const newest = oids[oids.length - 1];
      await this.ensureCommit(repoRoot, newest, { pr });
    });
  }

  // git diff-tree fails on a missing object instead of fetching it.
  async filesTouchedByCommits(projectId: string, oids: string[]): Promise<Map<string, string[]>> {
    if (oids.length === 0) return new Map();
    const repoRoot = this.paths.projectRepoDir(projectId);
    const { stdout } = await this.git.run(
      repoRoot,
      ['diff-tree', '--stdin', '-r', '--root', '-c', '--name-only', '-z', '--format=%H'],
      { stdin: oids.join('\n') + '\n' },
    );
    return parseDiffTreeStdinFiles(stdout, oids);
  }

  async commitsTouchingPath(
    projectId: string,
    oids: string[],
    path: string | readonly string[],
  ): Promise<Set<string>> {
    if (oids.length === 0) return new Set();
    const targets = typeof path === 'string' ? [path] : path;
    const filesByOid = await this.filesTouchedByCommits(projectId, oids);
    const result = new Set<string>();
    for (const [oid, files] of filesByOid) {
      if (files.some((f) => isTargeted(f, targets))) result.add(oid);
    }
    return result;
  }

  async changedFiles(projectId: string, base: string, head: string): Promise<ChangedFile[]> {
    const repoRoot = this.paths.projectRepoDir(projectId);
    const [nameStatusRes, numstatRes] = await Promise.all([
      this.git.run(repoRoot, ['diff', '--name-status', '-M', '-C', '-z', base, head]),
      this.git.run(repoRoot, ['diff', '--numstat', '-M', '-C', '-z', base, head]),
    ]);
    const statuses = parseNameStatus(parseZTokens(nameStatusRes.stdout));
    const nums = parseNumstat(parseZTokens(numstatRes.stdout));
    if (statuses.length !== nums.length) {
      throw new AppError('GIT_DIFF_MISMATCH', 'git diff name-status/numstat entry count mismatch');
    }
    return statuses.map((s, i) => ({
      path: s.path,
      previousPath: s.previousPath,
      changeType: changeTypeFromLetter(s.status),
      additions: nums[i].additions ?? 0,
      deletions: nums[i].deletions ?? 0,
    }));
  }

  async importOnlyFiles(projectId: string, base: string, head: string): Promise<string[]> {
    const repoRoot = this.paths.projectRepoDir(projectId);
    const { stdout } = await this.git.run(repoRoot, [
      '-c',
      'core.quotePath=off',
      'diff',
      '-U0',
      '--no-color',
      '-M',
      '-C',
      base,
      head,
    ]);
    return parseDiffFileSections(stdout)
      .filter((s) => onlyImportLines(s.rows))
      .map((s) => s.path);
  }

  private async readBlobBuffer(repoRoot: string, ref: string): Promise<Buffer> {
    const { stdout } = await this.git.buffer(repoRoot, ['cat-file', 'blob', ref]);
    return stdout;
  }

  private async blobExists(repoRoot: string, ref: string): Promise<boolean> {
    try {
      const { stdout } = await this.git.run(repoRoot, ['cat-file', '-t', ref]);
      return stdout.trim() === 'blob';
    } catch {
      return false;
    }
  }

  private async blobsIdentical(repoRoot: string, a: string, b: string): Promise<boolean> {
    const { stdout } = await this.git.run(repoRoot, ['rev-parse', a, b]);
    const [shaA, shaB] = stdout.trim().split('\n');
    return shaA === shaB;
  }

  private async blobSize(repoRoot: string, ref: string): Promise<number> {
    const { stdout } = await this.git.run(repoRoot, ['cat-file', '-s', ref]);
    return Number.parseInt(stdout.trim(), 10);
  }

  async fileContentAt(projectId: string, sha: string, path: string): Promise<FileContent> {
    const repoRoot = this.paths.projectRepoDir(projectId);
    assertInRepo(repoRoot, path);
    const ref = `${sha}:${path}`;
    if (!(await this.blobExists(repoRoot, ref))) return { kind: 'missing', path, sha };
    const buf = await this.readBlobBuffer(repoRoot, ref);
    const mime = mimeForPath(path);
    if (mime) return { kind: 'image', path, sha, image: { mime, base64: buf.toString('base64') } };
    if (looksBinary(buf)) return { kind: 'binary', path, sha, size: buf.length };
    return { kind: 'text', path, sha, text: buf.toString('utf8') };
  }

  private async readImageData(
    repoRoot: string,
    sha: string,
    path: string,
    mime: string,
  ): Promise<ImageData> {
    const buf = await this.readBlobBuffer(repoRoot, `${sha}:${path}`);
    return { mime, base64: buf.toString('base64') };
  }

  // A pathspec-scoped `git diff --name-status` loses rename detection because
  // the pathspec hides the old path from the comparison, so callers need the
  // whole-tree status.
  private statusEntriesFor(
    repoRoot: string,
    base: string,
    head: string,
  ): Promise<NameStatusEntry[]> {
    const key = `${repoRoot}\0${base}\0${head}`;
    if (this.statusCache?.key === key) return this.statusCache.entries;
    const entries = this.git
      .run(repoRoot, ['diff', '--name-status', '-M', '-C', '-z', base, head])
      .then(({ stdout }) => parseNameStatus(parseZTokens(stdout)))
      .catch((e) => {
        if (this.statusCache?.key === key) this.statusCache = null;
        throw e;
      });
    this.statusCache = { key, entries };
    return entries;
  }

  private async statusEntryFor(
    repoRoot: string,
    base: string,
    head: string,
    path: string,
  ): Promise<NameStatusEntry | null> {
    const entries = await this.statusEntriesFor(repoRoot, base, head);
    return entries.find((e) => e.path === path) ?? null;
  }

  async fileDiff(projectId: string, base: string, head: string, path: string): Promise<FileDiff> {
    const repoRoot = this.paths.projectRepoDir(projectId);
    assertInRepo(repoRoot, path);
    const status = await this.statusEntryFor(repoRoot, base, head, path);
    const previousPath = status?.previousPath ?? null;
    const oldPath = previousPath ?? path;

    const [existsBase, existsHead] = await Promise.all([
      this.blobExists(repoRoot, `${base}:${oldPath}`),
      this.blobExists(repoRoot, `${head}:${path}`),
    ]);

    if (!existsBase && !existsHead) return { kind: 'missing', path };

    const moved =
      previousPath !== null &&
      existsBase &&
      existsHead &&
      (await this.blobsIdentical(repoRoot, `${base}:${oldPath}`, `${head}:${path}`));

    const probe = existsHead ? { sha: head, path } : { sha: base, path: oldPath };
    const probeBuf = await this.readBlobBuffer(repoRoot, `${probe.sha}:${probe.path}`);
    const mime = mimeForPath(probe.path);

    if (mime) {
      const [before, after] = await Promise.all([
        existsBase ? this.readImageData(repoRoot, base, oldPath, mime) : Promise.resolve(null),
        existsHead ? this.readImageData(repoRoot, head, path, mime) : Promise.resolve(null),
      ]);
      return { kind: 'image', path, previousPath, before, after, moved };
    }

    if (looksBinary(probeBuf)) {
      const [oldSize, newSize] = await Promise.all([
        existsBase ? this.blobSize(repoRoot, `${base}:${oldPath}`) : Promise.resolve(null),
        existsHead ? this.blobSize(repoRoot, `${head}:${path}`) : Promise.resolve(null),
      ]);
      return { kind: 'binary', path, previousPath, oldSize, newSize, moved };
    }

    const diffArgs = ['diff', '-U3', '--no-color'];
    if (previousPath) diffArgs.push('-M', '-C', base, head, '--', oldPath, path);
    else diffArgs.push(base, head, '--', path);
    const { stdout } = await this.git.run(repoRoot, diffArgs);
    const section: string = previousPath ? selectDiffSection(stdout, oldPath, path) : stdout;
    return { kind: 'text', path, previousPath, rows: parseUnifiedDiff(section) };
  }

  async listTree(projectId: string, sha: string): Promise<string[]> {
    const repoRoot = this.paths.projectRepoDir(projectId);
    const { stdout } = await this.git.run(repoRoot, ['ls-tree', '-r', '--name-only', '-z', sha]);
    return parseZTokens(stdout);
  }

  // `refs/remotes/origin/HEAD` records the remote's default branch and is
  // absent when the remote reported no symref.
  private async resolveDefaultBranch(repoRoot: string): Promise<string | null> {
    try {
      const { stdout } = await this.git.run(repoRoot, [
        'symbolic-ref',
        '--short',
        DEFAULT_BRANCH_REF,
      ]);
      return stripOriginPrefix(stdout.trim());
    } catch {
      return null;
    }
  }

  // A GitHub pull request can use only branches that exist on the remote.
  async listBranches(projectId: string): Promise<BranchesInfo> {
    const repoRoot = this.paths.projectRepoDir(projectId);
    await this.git.run(repoRoot, ['fetch', 'origin', '--prune']);
    const [refsOut, defaultBranch] = await Promise.all([
      this.git.run(repoRoot, ['for-each-ref', '--format=%(refname:short)', 'refs/remotes/origin']),
      this.resolveDefaultBranch(repoRoot),
    ]);
    return { branches: parseBranchNames(refsOut.stdout), defaultBranch };
  }
}
