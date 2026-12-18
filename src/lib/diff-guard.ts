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

const forbiddenPatterns = [
  /retry\s*\(/i, // retry(
  /retries:/i,
  /jest\.retryTimes/i,
  /vi\.retry/i,
  /@flaky/i,
  /pytest\.mark\.flaky/i,
  /sleep/i,
  /setTimeout/i,
  /timeout\s*:/i,
  /\.skip/i, // .skip
  /xit/i,
  /xdescribe/i,
  /test\.todo/i,
  /@pytest\.mark\.skip/i
];

function isOutOfScope(file: string, allowedFiles: string[]): boolean {
  const norm = (f: string) => path.normalize(f).replace(/\\/g, '/');
  const normFile = norm(file);
  return !allowedFiles.map(norm).includes(normFile);
}

function isWeakenedAssertion(added: string[]): boolean {
  // Detect common patterns of weakening (e.g., removing .toBeTruthy(), changing expect(X).toBe(Y) to looser checks)
  return added.some(l => /toBeFalsy|toBeUndefined|toBeNull|not\.toBe/.test(l));
}

function isDeletedTest(removed: string[]): boolean {
  // Detect removal of tests (e.g., describe, it, test definitions)
  return removed.some(l => /\b(it|test|describe)\s*\(/.test(l));
}

/**
 * Evaluates a set of file diffs for forbidden patterns and out-of-scope edits.
 */
export function diffGuard(diff: Diff, allowedFiles: string[]): GuardResult {
  const reasons: GuardReason[] = [];
  const details: string[] = [];
  for (const file of diff.files) {
    for (const pattern of forbiddenPatterns) {
      if (
        file.added.some(line => pattern.test(line)) ||
        file.modified.some(line => pattern.test(line))
      ) {
        details.push(`forbidden pattern in ${file.path}`);
        if (/retry|retries:/i.test(pattern.source)) reasons.push(GuardReason.RETRIES);
        if (/sleep|setTimeout|timeout:/i.test(pattern.source)) reasons.push(GuardReason.SLEEPS);
        if (/\.skip|xit|xdescribe|test\.todo|@pytest\.mark\.skip/i.test(pattern.source)) reasons.push(GuardReason.SKIPS);
      }
    }
    if (isWeakenedAssertion(file.added)) {
      details.push(`weakened assertion in ${file.path}`);
      reasons.push(GuardReason.WEAK_ASSERT);
    }
    if (isDeletedTest(file.removed)) {
      details.push(`deleted test in ${file.path}`);
      reasons.push(GuardReason.DELETED_TESTS);
    }
    // Only check out-of-scope if there are actual changes (added/removed/modified)
    if (
      (file.added.length > 0 || file.removed.length > 0 || file.modified.length > 0) &&
      isOutOfScope(file.path, allowedFiles)
    ) {
      details.push(`out of scope edit: ${file.path}`);
      reasons.push(GuardReason.OUT_OF_SCOPE);
    }
  }
  return { allowed: reasons.length === 0, reasons, details };
}
