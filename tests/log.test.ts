import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { logWithTimestamp } from '../src/lib/log';

describe('log', () => {
  it('appends timestamped message to runs/night-shift.log without throwing', () => {
    const logPath = path.join('runs', 'night-shift.log');
    const spy = vi.spyOn(fs, 'appendFileSync');
    logWithTimestamp('test message');
    expect(spy).toHaveBeenCalled();
    const calledPath = spy.mock.calls[0][0];
    expect(String(calledPath)).toContain('night-shift.log');
    spy.mockRestore();
  });
});
