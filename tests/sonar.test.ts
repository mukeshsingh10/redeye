import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getQualityGate, searchIssues } from '../src/lib/sonar';

describe('sonar', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.unstubAllGlobals();
  });

  it('throws if SONAR_TOKEN or SONAR_PROJECT_KEY is missing', async () => {
    delete process.env.SONAR_TOKEN;
    process.env.SONAR_PROJECT_KEY = 'my-project';
    await expect(getQualityGate()).rejects.toThrow('Missing SONAR_TOKEN or SONAR_PROJECT_KEY');
  });

  it('fetches quality gate successfully with branch', async () => {
    process.env.SONAR_TOKEN = 'token123';
    process.env.SONAR_PROJECT_KEY = 'my-project';

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ projectStatus: { status: 'OK', conditions: [] } })
    });
    vi.stubGlobal('fetch', mockFetch);

    const res = await getQualityGate('main');
    expect(res.projectStatus.status).toBe('OK');
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const calledUrl = new URL(mockFetch.mock.calls[0][0]);
    expect(calledUrl.pathname).toBe('/api/qualitygates/project_status');
    expect(calledUrl.searchParams.get('projectKey')).toBe('my-project');
    expect(calledUrl.searchParams.get('branch')).toBe('main');
  });

  it('fetches issues search successfully without branch', async () => {
    process.env.SONAR_TOKEN = 'token123';
    process.env.SONAR_PROJECT_KEY = 'my-project';

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ total: 0, p: 1, ps: 100, issues: [] })
    });
    vi.stubGlobal('fetch', mockFetch);

    const res = await searchIssues();
    expect(res.total).toBe(0);
    const calledUrl = new URL(mockFetch.mock.calls[0][0]);
    expect(calledUrl.pathname).toBe('/api/issues/search');
    expect(calledUrl.searchParams.get('componentKeys')).toBe('my-project');
    expect(calledUrl.searchParams.get('resolved')).toBe('false');
    expect(calledUrl.searchParams.get('branch')).toBeNull();
  });

  it('throws when sonar fetch returns non-ok response', async () => {
    process.env.SONAR_TOKEN = 'token123';
    process.env.SONAR_PROJECT_KEY = 'my-project';

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 401
    }));

    await expect(getQualityGate()).rejects.toThrow('Sonar /api/qualitygates/project_status error: 401');
  });
});
