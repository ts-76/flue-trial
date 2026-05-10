import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const payloadPath = process.argv[2] ?? 'payload.example.json';
const id = process.argv[3] ?? 'today';
const payload = JSON.stringify(JSON.parse(readFileSync(payloadPath, 'utf-8')));
const flueCli = path.resolve('../../node_modules/@flue/cli/dist/flue.js');
const nodeBin = resolveNodeBin();

const child = spawn(
  nodeBin,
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

function resolveNodeBin(): string {
  if (process.env.FLUE_NODE_BIN) return process.env.FLUE_NODE_BIN;

  const codexNode = 'C:\\Users\\owner\\.cache\\codex-runtimes\\codex-primary-runtime\\dependencies\\node\\bin\\node.exe';
  if (process.platform === 'win32' && existsSync(codexNode)) return codexNode;

  return 'node';
}
