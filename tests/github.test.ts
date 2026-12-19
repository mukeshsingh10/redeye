import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getWorkflowRuns, openPullRequest } from '../src/lib/github';

describe('github', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.unstubAllGlobals();
  });

  it('throws if GITHUB_TOKEN or repository info is missing', async () => {
    delete process.env.GITHUB_TOKEN;
    process.env.TARGET_REPO = 'owner/repo';
    await expect(getWorkflowRuns()).rejects.toThrow('Missing GitHub token or repository info');
  });

  it('gets workflow runs and filters by testName when provided', async () => {
    process.env.GITHUB_TOKEN = 'gh_token_abc';
    process.env.TARGET_REPO = 'my-org/my-repo';

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        total_count: 2,
        workflow_runs: [
          { id: 1, name: 'Unit Tests', head_branch: 'main', status: 'completed', conclusion: 'success', created_at: '', updated_at: '' },
          { id: 2, name: 'Integration Tests', head_branch: 'main', status: 'completed', conclusion: 'success', created_at: '', updated_at: '' }
        ]
      })
    });
    vi.stubGlobal('fetch', mockFetch);

    const result = await getWorkflowRuns('Unit');
    expect(result.workflow_runs).toHaveLength(1);
    expect(result.workflow_runs[0].name).toBe('Unit Tests');

    const allRuns = await getWorkflowRuns();
    expect(allRuns.workflow_runs).toHaveLength(2);
  });

  it('keeps openPullRequest idempotent (returns existing open PR)', async () => {
    process.env.GITHUB_TOKEN = 'gh_token_abc';
    process.env.GITHUB_REPOSITORY = 'my-org/my-repo';

    const mockFetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes('/pulls?state=open')) {
        return Promise.resolve({
          ok: true,
          json: async () => [{ id: 42, number: 7, html_url: 'https://github.com/...', state: 'open', title: 'Fix', head: { ref: 'feat' }, base: { ref: 'main' } }]
        });
      }
      return Promise.resolve({ ok: true, json: async () => ({}) });
    });
    vi.stubGlobal('fetch', mockFetch);

    const pr = await openPullRequest('feat', 'main', 'Fix', 'Body');
    expect(pr.id).toBe(42);
    // Should have only called fetch for checking existing PRs, not POSTing a new one
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('creates new pull request if none open', async () => {
    process.env.GITHUB_TOKEN = 'gh_token_abc';
    process.env.GITHUB_REPOSITORY = 'my-org/my-repo';

    const mockFetch = vi.fn().mockImplementation((url: string, options?: RequestInit) => {
      if (url.includes('/pulls?state=open')) {
        return Promise.resolve({
          ok: true,
          json: async () => []
        });
      }
      if (options && options.method === 'POST') {
        return Promise.resolve({
          ok: true,
          json: async () => ({ id: 99, number: 8, html_url: 'https://github.com/...', state: 'open', title: 'New PR', head: { ref: 'feat' }, base: { ref: 'main' } })
        });
      }
      return Promise.resolve({ ok: true, json: async () => ({}) });
    });
    vi.stubGlobal('fetch', mockFetch);

    const pr = await openPullRequest('feat', 'main', 'New PR', 'Body');
    expect(pr.id).toBe(99);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('throws on api error', async () => {
    process.env.GITHUB_TOKEN = 'gh_token_abc';
    process.env.GITHUB_REPOSITORY = 'my-org/my-repo';

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 403
    }));

    await expect(getWorkflowRuns()).rejects.toThrow('/actions/runs: 403');
  });
});
