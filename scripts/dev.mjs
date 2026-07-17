import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const apiPort = process.env.API_PORT ?? process.env.PORT ?? '3001';
const viteTarget = process.env.VITE_API_TARGET ?? `http://127.0.0.1:${apiPort}`;
const viteEntry = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url));

const childEnv = {
  ...process.env,
  API_PORT: apiPort,
  VITE_API_TARGET: viteTarget,
};

const api = spawn(process.execPath, ['server/index.js'], {
  env: childEnv,
  stdio: 'inherit',
  windowsHide: true,
});

const client = spawn(process.execPath, [viteEntry, ...process.argv.slice(2)], {
  env: childEnv,
  stdio: 'inherit',
  windowsHide: true,
});

let shuttingDown = false;

function shutdown(exitCode = 0) {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  api.kill();
  client.kill();
  process.exit(exitCode);
}

api.on('exit', (code) => {
  if (!shuttingDown) {
    console.error(`API server stopped with code ${code ?? 0}`);
    shutdown(code ?? 1);
  }
});

client.on('exit', (code) => {
  if (!shuttingDown) {
    console.error(`Vite server stopped with code ${code ?? 0}`);
    shutdown(code ?? 1);
  }
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => shutdown(0));
}
