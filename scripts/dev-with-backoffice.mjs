import { spawn } from 'node:child_process';

const children = [];

function start(name, command, args, cwd) {
  const child = spawn(command, args, {
    cwd,
    env: process.env,
    shell: true,
    stdio: 'inherit',
  });

  child.on('exit', (code, signal) => {
    if (code === 0 || signal === 'SIGTERM') return;
    console.error(`[dev:${name}] exited with code ${code ?? 'null'} signal ${signal ?? 'null'}`);
    shutdown(1);
  });

  children.push(child);
  return child;
}

function shutdown(code) {
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
  setTimeout(() => process.exit(code), 250);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

start('web', 'npm', ['run', 'dev'], process.cwd());
start('backoffice', 'npm', ['run', 'dev'], `${process.cwd()}/apps/back-office`);
