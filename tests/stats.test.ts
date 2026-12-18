import { describe, it, expect } from 'vitest';
import { failureRate, isFlaky, luckProbability, classifyCause } from '../src/lib/stats';

describe('stats', () => {
  it('calculates failureRate', () => {
    expect(failureRate(0, 0)).toBe(0);
    expect(failureRate(3, 50)).toBeCloseTo(0.06);
  });

  it('detects flakiness', () => {
    expect(isFlaky(0, 50)).toBe(false);
    expect(isFlaky(1, 50)).toBe(false);
    expect(isFlaky(2, 50)).toBe(true);
    expect(isFlaky(4, 100)).toBe(true);
    expect(isFlaky(1, 100, 1)).toBe(true);
  });

  it('luckProbability computes chance of streak', () => {
    expect(luckProbability(0.01, 0)).toBeCloseTo(1);
    expect(luckProbability(0.1, 2)).toBeCloseTo(0.81);
    expect(luckProbability(0.5, 3)).toBeCloseTo(0.125);
  });

  it('classifies timing causes', () => {
    expect(classifyCause(['TimeoutError: test timed out'])).toBe('timing');
    expect(classifyCause(['Order mismatch', 'should run after ...'])).toBe('order');
    expect(classifyCause(['shared state not reset'])).toBe('shared_state');
    expect(classifyCause(['Random failure'])).toBe('randomness');
    expect(classifyCause(['clock skew'])).toBe('clock');
    expect(classifyCause(['network error: Server not available'])).toBe('network');
    expect(classifyCause(['undecipherable'])).toBe('unknown');
  });
});
