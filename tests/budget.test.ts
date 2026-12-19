import { describe, it, expect } from 'vitest';
import { NightBudget } from '../src/lib/budget';

describe('NightBudget', () => {
  it('tracks test runs and tirion calls correctly', () => {
    const budget = new NightBudget(2, 2, 5);
    expect(budget.canRunTest()).toBe(true);
    expect(budget.canCallTirion()).toBe(true);

    budget.recordRun();
    expect(budget.summary().testRuns).toBe(1);

    budget.recordTirionCall();
    expect(budget.summary().tirionCalls).toBe(1);

    budget.addHours(2);
    expect(budget.summary().hours).toBe(2);

    // Run tests up to limit
    budget.recordRun();
    expect(budget.canRunTest()).toBe(false);

    // Call tirion up to limit
    budget.recordTirionCall();
    expect(budget.canCallTirion()).toBe(false);
  });

  it('blocks actions when max hours exceeded', () => {
    const budget = new NightBudget(10, 10, 1);
    expect(budget.canRunTest()).toBe(true);
    budget.addHours(1.5);
    expect(budget.canRunTest()).toBe(false);
    expect(budget.canCallTirion()).toBe(false);
  });
});
