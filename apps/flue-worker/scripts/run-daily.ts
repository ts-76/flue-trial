import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const payloadPath = process.argv[2] ?? 'payload.example.json';
const id = process.argv[3] ?? 'today';
const payload = JSON.stringify(JSON.parse(readFileSync(payloadPath, 'utf-8')));
const flueCli = path.resolve('../../node_modules/@flue/cli/dist/flue.js');

const child = spawn(
  process.execPath,
  [flueCli, 'run', 'daily-brief', '--target', 'node', '--id', id, '--env', '../../.env', '--payload', payload],
  { stdio: 'inherit' },
);

child.on('exit', (code: number | null, signal: NodeJS.Signals | null) => {
  if (signal) {
    console.error(`flue run exited with signal ${signal}`);
    process.exit(1);
  }
  process.exit(code ?? 0);
});
