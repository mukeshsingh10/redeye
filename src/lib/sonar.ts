// SonarQube API integration for quality gates and issues
const SONAR_URL = 'https://sonarcloud.io';

export interface SonarQualityGateResponse {
  projectStatus: {
    status: 'OK' | 'WARN' | 'ERROR' | 'NONE';
    conditions: Array<{
      status: string;
      metricKey: string;
      comparator: string;
      actualValue?: string;
      errorThreshold?: string;
    }>;
  };
}

export interface SonarIssue {
  key: string;
  rule: string;
  severity: string;
  component: string;
  project: string;
  line?: number;
  message: string;
  status: string;
  debt?: string;
}

export interface SonarIssueSearchResponse {
  total: number;
  p: number;
  ps: number;
  issues: SonarIssue[];
}

function sonarFetch<T>(endpoint: string, searchParams: Record<string, string | number>): Promise<T> {
  const token = process.env['SONAR_TOKEN'];
  const projectKey = process.env['SONAR_PROJECT_KEY'];
  if (!token || !projectKey) throw new Error('Missing SONAR_TOKEN or SONAR_PROJECT_KEY');
  const url = new URL(`${SONAR_URL}${endpoint}`);
  for (const k in searchParams) {
    const val = searchParams[k];
    if (val !== undefined && val !== null && val !== '') {
      url.searchParams.set(k, String(val));
    }
  }
  return fetch(url.href, {
    headers: {
      Authorization: `Basic ${Buffer.from(token + ':').toString('base64')}`
    }
  }).then(r => {
    if (!r.ok) throw new Error(`Sonar ${endpoint} error: ${r.status}`);
    return r.json() as Promise<T>;
  });
}

export async function getQualityGate(branch?: string): Promise<SonarQualityGateResponse> {
  const projectKey = process.env['SONAR_PROJECT_KEY'];
  return sonarFetch<SonarQualityGateResponse>('/api/qualitygates/project_status', { projectKey: projectKey || '', ...(branch ? { branch } : {}) });
}

export async function searchIssues(branch?: string): Promise<SonarIssueSearchResponse> {
  const projectKey = process.env['SONAR_PROJECT_KEY'];
  return sonarFetch<SonarIssueSearchResponse>('/api/issues/search', { componentKeys: projectKey || '', resolved: 'false', ...(branch ? { branch } : {}) });
}
