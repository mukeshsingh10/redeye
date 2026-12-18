import { describe, it, expect } from 'vitest';
import { diffGuard, GuardReason } from '../src/lib/diff-guard';

describe('diffGuard', () => {
  const allowedFiles = [
    'src/app/example.test.ts',
    'src/app/example.ts',
  ];
  it('allows clean diffs', () => {
    const diff = {
      files: [
        {
          path: 'src/app/example.test.ts',
          added: ['expect(true).toBe(true)'],
          removed: [],
          modified: [],
        },
      ],
    };
    const res = diffGuard(diff, allowedFiles);
    expect(res.allowed).toBe(true);
    expect(res.reasons).toEqual([]);
  });

  it('rejects retries/sleeps/skips', () => {
    const diff = {
      files: [
        {
          path: 'src/app/example.test.ts',
          added: [
            'vi.retry()',
            'setTimeout(() => {}, 1000)',
            'it.skip()',
            'test.todo()',
          ],
          removed: [],
          modified: [],
        },
      ],
    };
    const res = diffGuard(diff, allowedFiles);
    expect(res.allowed).toBe(false);
    expect(res.reasons).toContain(GuardReason.RETRIES);
    expect(res.reasons).toContain(GuardReason.SLEEPS);
    expect(res.reasons).toContain(GuardReason.SKIPS);
  });

  it('rejects weakened assertions', () => {
    const diff = {
      files: [
        {
          path: 'src/app/example.test.ts',
          added: ['expect(value).toBeFalsy()'],
          removed: [],
          modified: [],
        },
      ],
    };
    const res = diffGuard(diff, allowedFiles);
    expect(res.allowed).toBe(false);
    expect(res.reasons).toContain(GuardReason.WEAK_ASSERT);
  });

  it('rejects deleted tests', () => {
    const diff = {
      files: [
        {
          path: 'src/app/example.test.ts',
          added: [],
          removed: ['it("should foo")'],
          modified: [],
        },
      ],
    };
    const res = diffGuard(diff, allowedFiles);
    expect(res.allowed).toBe(false);
    expect(res.reasons).toContain(GuardReason.DELETED_TESTS);
  });

  it('rejects out-of-scope file edits', () => {
    const diff = {
      files: [
        {
          path: 'src/other/unrelated.ts',
          added: ['foo = 1'],
          removed: [],
          modified: [],
        },
      ],
    };
    const res = diffGuard(diff, allowedFiles);
    expect(res.allowed).toBe(false);
    expect(res.reasons).toContain(GuardReason.OUT_OF_SCOPE);
  });
});
