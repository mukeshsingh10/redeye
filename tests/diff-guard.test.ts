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
    // Should reject retry, setTimeout, it.skip, test.todo (from added '+')
    const diffRetry = {
      files: [
        {
          path: 'src/app/example.test.ts',
          added: [
            'retry()',
            '@flaky',
            '@pytest.mark.flaky',
            'pytest.mark.flaky()',
            'pytest.mark.skip',
            'retries: 5',
            'setTimeout(() => {}, 99)',
            'sleep(42)',
            'it.skip()',
            'xit()',
            'test.todo()',
            'xdescribe()',
            'vi.retry()',
            'jest.retryTimes()',
            'timeout: 3000'
          ],
          removed: [],
          modified: []
        },
      ],
    };
    const res2 = diffGuard(diffRetry, allowedFiles);
    expect(res2.allowed).toBe(false);
    expect(res2.reasons).toContain(GuardReason.RETRIES);
    expect(res2.reasons).toContain(GuardReason.SLEEPS);
    expect(res2.reasons).toContain(GuardReason.SKIPS);

    // Should allow harmless additions
    const diffOk = {
      files: [
        {
          path: 'src/app/example.test.ts',
          added: ['console.log("just logging")'],
          removed: [],
          modified: []
        },
      ]
    };
    const okRes = diffGuard(diffOk, allowedFiles);
    expect(okRes.allowed).toBe(true);
    expect(okRes.reasons).toEqual([]);

    // Should not flag when pattern is only removed (minus lines)
    const diffRemove = {
      files: [
        {
          path: 'src/app/example.test.ts',
          added: [],
          removed: ['retry()', 'setTimeout(() => {}, 100)', 'it.skip()', 'test.todo()'],
          modified: []
        },
      ],
    };
    const rmRes = diffGuard(diffRemove, allowedFiles);
    expect(rmRes.allowed).toBe(true);
    expect(rmRes.reasons).toEqual([]);
  });

  it('rejects standalone retry(), @flaky, and spaced timeout config', () => {
    for (const line of ['retry()', '  @flaky', '@pytest.mark.flaky']) {
      const res = diffGuard(
        { files: [{ path: 'src/app/example.test.ts', added: [line], removed: [], modified: [] }] },
        allowedFiles
      );
      expect(res.allowed).toBe(false);
      expect(res.reasons).toEqual([GuardReason.RETRIES]);
    }
    const timeoutRes = diffGuard(
      { files: [{ path: 'src/app/example.test.ts', added: ['timeout : 3000'], removed: [], modified: [] }] },
      allowedFiles
    );
    expect(timeoutRes.allowed).toBe(false);
    expect(timeoutRes.reasons).toEqual([GuardReason.SLEEPS]);
  });

  it('rejects weakened assertions', () => {
    const allowedFiles = [
      'src/app/example.test.ts',
      'src/app/example.ts',
    ];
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
    const allowedFiles = [
      'src/app/example.test.ts',
      'src/app/example.ts',
    ];
    // Should reject only if '-' diff removes a test definition (not for '---' meta lines)
    const diffDelTest = {
      files: [
        {
          path: 'src/app/example.test.ts',
          added: [],
          removed: ['it("should be tested")'],
          modified: [],
        },
      ]
    };
    const res3 = diffGuard(diffDelTest, allowedFiles);
    expect(res3.allowed).toBe(false);
    expect(res3.reasons).toContain(GuardReason.DELETED_TESTS);

    // Should _allow_ when only comments or meta lines are removed
    const diffNotDel = {
      files: [
        {
          path: 'src/app/example.test.ts',
          added: [],
          removed: ['--- snapshot ---', '+++ test ---'],
          modified: []
        },
      ]
    };
    const resNotDel = diffGuard(diffNotDel, allowedFiles);
    expect(resNotDel.allowed).toBe(true);
    expect(resNotDel.reasons).toEqual([]);

    // Should reject deleted setTimeout or retry lines
    const diffTimeout = {
      files: [
        {
          path: 'src/app/example.test.ts',
          added: [],
          removed: ['setTimeout(() => {})', 'retry()', '@flaky'],
          modified: []
        }
      ]
    };
    // We should NOT reject for setTimeout or retry removed, so this should be allowed
    const resTimeout = diffGuard(diffTimeout, allowedFiles);
    expect(resTimeout.allowed).toBe(true);
    expect(resTimeout.reasons).toEqual([]);
  });

  // --- END TEST ---

  it('rejects out-of-scope file edits', () => {
    const allowedFiles = [
      'src/app/example.test.ts',
      'src/app/example.ts',
    ];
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

