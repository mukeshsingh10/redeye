// Types representing Night, Budget, Suspect, RunResult, Flaky, Verdict

export interface Night {
  date: string; // ISO date string
  runs: number;
  failures: number;
  successes: number;
  suspects: Suspect[];
  budgetUsed: Budget;
}

export interface Budget {
  total: number;
  used: number;
  left: number;
  unit: string; // e.g. 'USD', 'credits', 'minutes'
}

export interface Suspect {
  id: string;
  file: string;
  testName: string;
  flaky: Flaky;
  logs: string[];
}

export interface RunResult {
  testId: string;
  file: string;
  runs: number;
  failures: number;
  successes: number;
  failureLogs: string[];
}

export interface Flaky {
  rate: number; // failure rate (e.g. 0.06 for 3/50)
  runs: number;
  failures: number;
  cause: string;
}

export type Verdict =
  | 'fixed'
  | 'quarantined'
  | 'unfixable'
  | 'skipped'
  | 'pending';
