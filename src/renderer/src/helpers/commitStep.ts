export type CommitStep = 'older' | 'newer';

// `commits` is ordered newest first. With nothing selected, 'older' lands on the last commit and
// 'newer' on the first. Returns null when there is no commit in that direction, or when the
// selected commit is not part of `commits`.
export function stepCommit<T extends { oid: string }>(
  commits: readonly T[],
  currentOid: string | null,
  step: CommitStep,
): T | null {
  if (currentOid === null) {
    return (step === 'older' ? commits.at(-1) : commits[0]) ?? null;
  }
  const index = commits.findIndex((c) => c.oid === currentOid);
  if (index === -1) return null;
  return commits[step === 'older' ? index + 1 : index - 1] ?? null;
}
