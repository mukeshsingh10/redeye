import path from 'path';

export interface DiffFile {
  path: string;
  added: string[];
  removed: string[];
  modified: string[];
}

export interface Diff {
  files: DiffFile[];
}

/**
 * Represents reasons for rejecting a diff.
 */
export enum GuardReason {
  RETRIES = 'retries',
  SLEEPS = 'sleeps',
  SKIPS = 'skips',
  WEAK_ASSERT = 'assertions',
  DELETED_TESTS = 'deleted_tests',
  OUT_OF_SCOPE = 'out_of_scope',
}

export interface GuardResult {
  allowed: boolean;
  reasons: GuardReason[];
  details: string[];
}

const forbiddenRules: ReadonlyArray<readonly [RegExp, GuardReason, string]> = [
  [/(^|[^\w$])retry\s*\(/, GuardReason.RETRIES, 'retry() call'],
  [/(^|\s)retries\s*:/i, GuardReason.RETRIES, 'retries config'],
  [/jest\.retryTimes\b/i, GuardReason.RETRIES, 'jest.retryTimes'],
  [/vi\.retry\b/i, GuardReason.RETRIES, 'vi.retry'],
  [/(^|\s)@flaky\b/i, GuardReason.RETRIES, '@flaky'],
  [/@pytest\.mark\.flaky\b/i, GuardReason.RETRIES, '@pytest.mark.flaky'],
  [/\bsleep\b/i, GuardReason.SLEEPS, 'sleep'],
  [/\bsetTimeout\b/i, GuardReason.SLEEPS, 'setTimeout'],
  [/\btimeout\s*:/i, GuardReason.SLEEPS, 'timeout config'],
  [/\.skip\b/i, GuardReason.SKIPS, '.skip'],
  [/\bxit\b/i, GuardReason.SKIPS, 'xit'],
  [/\bxdescribe\b/i, GuardReason.SKIPS, 'xdescribe'],
  [/\btest\.todo\b/i, GuardReason.SKIPS, 'test.todo'],
  [/@pytest\.mark\.skip\b/i, GuardReason.SKIPS, '@pytest.mark.skip'],
];

function addReason(reasons: GuardReason[], reason: GuardReason): void {
  if (!reasons.includes(reason)) {
    reasons.push(reason);
  }
}

function isOutOfScope(file: string, allowedNormalized: Set<string>): boolean {
  const normFile = path.normalize(file).replace(/\\/g, '/');
  return !allowedNormalized.has(normFile);
}

function isWeakenedAssertion(added: string[]): boolean {
  return added.some(l => /toBeFalsy|toBeUndefined|toBeNull|not\.toBe/.test(l));
}

function isDeletedTest(removed: string[]): boolean {
  return removed.some(l => /\b(it|test|describe)\s*\(/.test(l));
}

/**
 * Evaluates a set of file diffs for forbidden patterns and out-of-scope edits.
 */
export function diffGuard(diff: Diff, allowedFiles: string[]): GuardResult {
  const reasons: GuardReason[] = [];
  const details: string[] = [];
  const allowedNormalized = new Set(
    allowedFiles.map(f => path.normalize(f).replace(/\\/g, '/'))
  );

  for (const file of diff.files) {
    const candidateLines = [...file.added, ...file.modified];
    for (const [pattern, reason, label] of forbiddenRules) {
      if (candidateLines.some(line => pattern.test(line))) {
        details.push(`forbidden pattern (${label}) in ${file.path}`);
        addReason(reasons, reason);
      }
    }
    if (isWeakenedAssertion(file.added)) {
      details.push(`weakened assertion in ${file.path}`);
      addReason(reasons, GuardReason.WEAK_ASSERT);
    }
    if (isDeletedTest(file.removed)) {
      details.push(`deleted test in ${file.path}`);
      addReason(reasons, GuardReason.DELETED_TESTS);
    }
    if (
      (file.added.length > 0 || file.removed.length > 0 || file.modified.length > 0) &&
      isOutOfScope(file.path, allowedNormalized)
    ) {
      details.push(`out of scope edit: ${file.path}`);
      addReason(reasons, GuardReason.OUT_OF_SCOPE);
    }
  }
  return { allowed: reasons.length === 0, reasons, details };
}
