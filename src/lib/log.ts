import fs from 'fs';
import path from 'path';

const LOG_PATH = path.join('runs', 'night-shift.log');

export function logWithTimestamp(message: string): void {
  const timestamp = new Date().toISOString();
  const entry = `[${timestamp}] ${message}\n`;
  fs.appendFileSync(LOG_PATH, entry, 'utf8');
}
