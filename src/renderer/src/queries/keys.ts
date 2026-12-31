export type HiddenFilesScope = 'global' | 'project';

export const qk = {
  all: ['gepard'] as const,
  viewer: () => [...qk.all, 'viewer'] as const,
  viewerRepos: () => [...qk.all, 'viewerRepos'] as const,
  startup: () => [...qk.all, 'startup'] as const,
  launch: () => [...qk.all, 'launch'] as const,
  projects: () => [...qk.all, 'projects'] as const,
  extensions: () => [...qk.all, 'extensions'] as const,
  extensionsDir: () => [...qk.all, 'extensionsDir'] as const,
  extensionCatalog: () => [...qk.all, 'extensionCatalog'] as const,
  grammars: () => [...qk.all, 'grammars'] as const,
  logPath: () => [...qk.all, 'logPath'] as const,
  connectivity: () => [...qk.all, 'connectivity'] as const,
  systemPreference: () => [...qk.all, 'systemPreference'] as const,
  themeTemplate: () => [...qk.all, 'themeTemplate'] as const,
  appearance: () => [...qk.all, 'appearance'] as const,
  themes: () => [...qk.all, 'themes'] as const,
  locales: () => [...qk.all, 'locales'] as const,
  localeId: () => [...qk.all, 'localeId'] as const,
  keybindingOverrides: () => [...qk.all, 'keybindingOverrides'] as const,
  hiddenFiles: (scope: HiddenFilesScope, projectId: string) =>
    [...qk.all, 'hiddenFiles', scope, projectId] as const,
  colorModulation: (scope: HiddenFilesScope, projectId: string) =>
    [...qk.all, 'colorModulation', scope, projectId] as const,
  project: (projectId: string) => [...qk.all, 'project', projectId] as const,
  open: (p: string) => [...qk.project(p), 'open'] as const,
  commitsAll: (p: string) => [...qk.project(p), 'commits'] as const,
  commits: (p: string, search?: string, path?: string | string[], limit?: number) =>
    [...qk.commitsAll(p), search, path, limit] as const,
  commitGraph: (p: string, pr: number | null) => [...qk.project(p), 'commitGraph', pr] as const,
  prsAll: (p: string) => [...qk.project(p), 'prs'] as const,
  prs: (p: string, search?: string, commit?: string, path?: string | string[]) =>
    [...qk.prsAll(p), search, commit, path] as const,
  projectOverview: (p: string) => [...qk.project(p), 'overview'] as const,
  prOverview: (p: string, pr: number) => [...qk.pr(p, pr), 'overview'] as const,
  prRange: (p: string, pr: number) => [...qk.pr(p, pr), 'range'] as const,
  changedFileOwners: (p: string, base: string, head: string) =>
    [...qk.commit(p, head), 'owners', base] as const,
  mergeMethods: (p: string) => [...qk.project(p), 'mergeMethods'] as const,
  branches: (p: string) => [...qk.project(p), 'branches'] as const,
  pr: (p: string, pr: number) => [...qk.project(p), 'pr', pr] as const,
  prSummary: (p: string, pr: number) => [...qk.pr(p, pr), 'summary'] as const,
  prCommits: (p: string, pr: number, path?: string | string[]) =>
    [...qk.pr(p, pr), 'commits', path] as const,
  comments: (p: string, pr: number) => [...qk.pr(p, pr), 'comments'] as const,
  unassignedComments: (p: string) => [...qk.project(p), 'unassignedComments'] as const,
  viewed: (p: string, pr: number) => [...qk.pr(p, pr), 'viewed'] as const,
  pendingCount: (p: string, pr: number) => [...qk.pr(p, pr), 'pendingCount'] as const,
  commit: (p: string, sha: string) => [...qk.project(p), 'commit', sha] as const,
  tree: (p: string, sha: string) => [...qk.commit(p, sha), 'tree'] as const,
  file: (p: string, sha: string, path: string) => [...qk.commit(p, sha), 'file', path] as const,
  changedFiles: (p: string, base: string, head: string) =>
    [...qk.project(p), 'diff', base, head, 'files'] as const,
  importOnlyFiles: (p: string, base: string, head: string) =>
    [...qk.project(p), 'diff', base, head, 'importOnly'] as const,
  fileDiff: (p: string, base: string, head: string, path: string) =>
    [...qk.project(p), 'diff', base, head, 'file', path] as const,
  commitAnnotations: (p: string, sha: string) => [...qk.commit(p, sha), 'annotations'] as const,
  search: (p: string, sha: string, query: string, opts?: unknown) =>
    [...qk.commit(p, sha), 'search', query, opts] as const,
  searchPages: (p: string, sha: string, query: string, opts?: unknown) =>
    [...qk.commit(p, sha), 'searchPages', query, opts] as const,
  index: (p: string) => [...qk.project(p), 'index'] as const,
  languageServers: (p: string) => [...qk.project(p), 'languageServers'] as const,
  checkout: (p: string) => [...qk.project(p), 'checkout'] as const,
  sync: (p: string) => [...qk.project(p), 'sync'] as const,
};
