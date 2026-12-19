// GitHub API integration for fetching workflow runs and opening PRs

export interface GitHubWorkflowRun {
  id: number;
  name: string;
  head_branch: string;
  status: string;
  conclusion: string;
  created_at: string;
  updated_at: string;
}

export interface GitHubWorkflowRunsResponse {
  total_count: number;
  workflow_runs: GitHubWorkflowRun[];
}

export interface GitHubPullRequest {
  id: number;
  number: number;
  html_url: string;
  state: string;
  title: string;
  head: { ref: string };
  base: { ref: string };
}

async function githubFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = process.env['GITHUB_TOKEN'];
  const repo = process.env['TARGET_REPO'] || process.env['GITHUB_REPOSITORY'] || '';
  const [owner, name] = repo.split('/');
  if (!token || !owner || !name) throw new Error('Missing GitHub token or repository info');
  const url = `https://api.github.com/repos/${owner}/${name}${endpoint}`;
  return fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `token ${token}`,
      'Accept': 'application/vnd.github+json',
      'User-Agent': 'RedEyeBot'
    }
  }).then(r => {
    if (!r.ok) throw new Error(`${endpoint}: ${r.status}`);
    return r.json() as Promise<T>;
  });
}

export async function getWorkflowRuns(testName?: string): Promise<GitHubWorkflowRunsResponse> {
  const data = await githubFetch<GitHubWorkflowRunsResponse>('/actions/runs');
  if (testName) {
    const filtered = data.workflow_runs.filter(run => 
      run.name && run.name.toLowerCase().includes(testName.toLowerCase())
    );
    return {
      ...data,
      workflow_runs: filtered
    };
  }
  return data;
}

export async function openPullRequest(head: string, base: string, title: string, body: string): Promise<GitHubPullRequest> {
  const repo = process.env['TARGET_REPO'] || process.env['GITHUB_REPOSITORY'] || '';
  const [owner] = repo.split('/');
  const prs = await githubFetch<GitHubPullRequest[]>(`/pulls?state=open&head=${owner}:${head}`);
  if (prs && prs.length > 0) return prs[0];
  return githubFetch<GitHubPullRequest>('/pulls', {
    method: 'POST',
    body: JSON.stringify({
      title,
      head,
      base,
      body,
      maintainer_can_modify: true,
      draft: false
    }),
    headers: { 'Content-Type': 'application/json' }
  });
}
