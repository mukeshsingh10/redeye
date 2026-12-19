import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { logWithTimestamp } from '../src/lib/log';

describe('log', () => {
  it('appends timestamped message to runs/night-shift.log without throwing', () => {
    const spy = vi.spyOn(fs, 'appendFileSync').mockImplementation(() => undefined);
    logWithTimestamp('test message');
    expect(spy).toHaveBeenCalledTimes(1);
    const [calledPath, calledEntry] = spy.mock.calls[0];
    expect(String(calledPath)).toContain(path.join('runs', 'night-shift.log'));
    expect(String(calledEntry)).toContain('test message');
    spy.mockRestore();
  });
});
