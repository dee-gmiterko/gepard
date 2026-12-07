import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, GitCommit } from 'react-feather';
import { defineMessages, useIntl } from 'react-intl';
import { Combobox } from '../../components/Combobox';
import { IconButton } from '../../components/IconButton';
import { IconField } from '../../components/IconField';
import { Inline } from '../../components/Layout';
import { usePrCommits, useCommits } from '../../queries/prs';
import { unionByKey } from '../../helpers/array';
import { stepCommit, type CommitStep } from '../../helpers/commitStep';
import { shortSha } from '../../helpers/sha';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useTargeting } from '../../state/hooks';
import { useTargetActions } from './useTargetActions';
import type { Commit } from '@gepard/common';

// Matches the server's default log size; stepping past the end of the loaded log doubles it.
const LOG_PAGE_SIZE = 200;

const messages = defineMessages({
  placeholder: {
    id: 'header.commitTarget.placeholder',
    defaultMessage: 'Commit…',
  },
  olderCommit: {
    id: 'header.commitTarget.olderCommit',
    defaultMessage: 'Older commit',
  },
  newerCommit: {
    id: 'header.commitTarget.newerCommit',
    defaultMessage: 'Newer commit',
  },
  commitLabel: {
    id: 'header.commitTarget.commitLabel',
    defaultMessage: '{sha} {headline}',
  },
});

export function CommitTarget(): React.JSX.Element {
  const intl = useIntl();
  const targeting = useTargeting();
  const { setCommit } = useTargetActions();
  const usingPr = targeting.pr !== null;

  const [queryText, setQueryText] = useState('');
  const [picked, setPicked] = useState<Commit | null>(null);
  const debouncedQuery = useDebouncedValue(queryText);

  const prCommits = usePrCommits();
  const [logLimit, setLogLimit] = useState<number | undefined>(undefined);
  const [loadingOlderFrom, setLoadingOlderFrom] = useState<string | null>(null);
  const repoCommits = useCommits(undefined, logLimit);
  const repoCommitsSearch = useCommits(debouncedQuery || undefined);

  const items = useMemo(
    () =>
      usingPr
        ? (prCommits.data ?? [])
        : unionByKey(repoCommits.data ?? [], repoCommitsSearch.data ?? [], (c) => c.oid),
    [usingPr, prCommits.data, repoCommits.data, repoCommitsSearch.data],
  );
  const isFetching = usingPr
    ? prCommits.isFetching
    : repoCommits.isFetching || repoCommitsSearch.isFetching;

  const getCommitLabel = useCallback(
    (commit: Commit) =>
      intl.formatMessage(messages.commitLabel, {
        sha: shortSha(commit.oid),
        headline: commit.messageHeadline,
      }),
    [intl],
  );

  const value = useMemo(
    () =>
      targeting.commit === null
        ? null
        : (items.find((c) => c.oid === targeting.commit) ??
          (picked?.oid === targeting.commit ? picked : null)),
    [targeting.commit, items, picked],
  );

  // Newest first: GitHub lists a PR's commits oldest first, the repo log newest first.
  const stepList = useMemo(
    () => (usingPr ? [...(prCommits.data ?? [])].reverse() : (repoCommits.data ?? [])),
    [usingPr, prCommits.data, repoCommits.data],
  );
  const canLoadMore =
    !usingPr &&
    !repoCommits.isFetching &&
    (repoCommits.data?.length ?? 0) >= (logLimit ?? LOG_PAGE_SIZE);
  const olderTarget = stepCommit(stepList, targeting.commit, 'older');
  const newerTarget = stepCommit(stepList, targeting.commit, 'newer');
  const canLoadOlder =
    olderTarget === null &&
    canLoadMore &&
    targeting.commit !== null &&
    stepList.some((c) => c.oid === targeting.commit);

  // A step past the end of the loaded log waits for the bigger log, then finishes here.
  const pendingTarget =
    loadingOlderFrom !== null && targeting.commit === loadingOlderFrom
      ? stepCommit(stepList, loadingOlderFrom, 'older')
      : null;
  const loadingOlder =
    loadingOlderFrom !== null &&
    targeting.commit === loadingOlderFrom &&
    (repoCommits.isFetching || pendingTarget !== null);

  useEffect(() => {
    if (pendingTarget !== null && !repoCommits.isFetching) setCommit(pendingTarget.oid);
  }, [pendingTarget, repoCommits.isFetching, setCommit]);

  function step(direction: CommitStep): void {
    setLoadingOlderFrom(null);
    const target = direction === 'older' ? olderTarget : newerTarget;
    if (target !== null) {
      setCommit(target.oid);
    } else if (direction === 'older' && canLoadOlder && targeting.commit !== null) {
      setLoadingOlderFrom(targeting.commit);
      setLogLimit((logLimit ?? LOG_PAGE_SIZE) * 2);
    }
  }

  const unresolvedLabel =
    value === null && targeting.commit !== null ? shortSha(targeting.commit) : undefined;

  return (
    <Inline $gap={1}>
      <IconField icon={GitCommit}>
        <Combobox<Commit>
          items={items}
          value={value}
          getKey={(c) => c.oid}
          getLabel={getCommitLabel}
          loading={isFetching}
          placeholder={intl.formatMessage(messages.placeholder)}
          unresolvedLabel={unresolvedLabel}
          onQueryChange={setQueryText}
          onSelect={(commit) => {
            setLoadingOlderFrom(null);
            setPicked(commit);
            setCommit(commit?.oid ?? null);
          }}
        />
      </IconField>
      <IconButton
        icon={ChevronLeft}
        label={intl.formatMessage(messages.olderCommit)}
        disabled={(olderTarget === null && !canLoadOlder) || loadingOlder}
        onClick={() => step('older')}
      />
      <IconButton
        icon={ChevronRight}
        label={intl.formatMessage(messages.newerCommit)}
        disabled={newerTarget === null}
        onClick={() => step('newer')}
      />
    </Inline>
  );
}
