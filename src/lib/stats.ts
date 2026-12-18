// Stats utilities for flaky test analysis
export function failureRate(failures: number, runs: number): number {
  if (runs === 0) return 0;
  return failures / runs;
}

export function isFlaky(failures: number, runs: number, minFailures = 2): boolean {
  if (runs === 0) return false;
  return failures >= minFailures && failures / runs < 0.2;
}

export function luckProbability(priorRate: number, passes: number): number {
  if (passes < 0) throw new Error('passes < 0');
  if (priorRate < 0 || priorRate > 1) throw new Error('priorRate must be 0..1');
  return Math.pow(1 - priorRate, passes);
}

const causePatterns: [RegExp, string][] = [
  [/timeout|tim(e|ed) ?out|wait\b|delay|took too long/i, 'timing'],
  [/order|sequence|after .+ before|dependent|race/i, 'order'],
  [/shared state|leak|residual|not reset|not clean|leftover/i, 'shared_state'],
  [/clock|date(?!time)|timestamp/i, 'clock'],
  [/random|rng|non[- ]?deterministic/i, 'randomness'],
  [/network|disconnected|server not available|dns/i, 'network'],
];

export function classifyCause(
  logs: string[],
  context?: { parallel?: boolean; shuffled?: boolean }
): 'timing' | 'order' | 'shared_state' | 'clock' | 'randomness' | 'network' | 'unknown' {
  const hay = logs.join('\n');
  if (context?.parallel || context?.shuffled) {
    if (/order|sequence|timing|after|before/i.test(hay)) {
      return context.parallel ? 'order' : 'order';
    }
  }
  for (const [pattern, cause] of causePatterns) {
    if (pattern.test(hay)) {
      if (cause === 'order' && context && context.parallel === false && context.shuffled === false) {
        return 'timing';
      }
      return cause as 'timing' | 'order' | 'shared_state' | 'clock' | 'randomness' | 'network' | 'unknown';
    }
  }
  return 'unknown';
}
