import path from 'node:path';
import process from 'node:process';
import { createApiServer } from './app.js';
import { createPersistentTaskStore } from './task-store.js';

const host = process.env.HOST ?? '127.0.0.1';
const port = Number(process.env.PORT ?? process.env.API_PORT ?? 3001);
const dataFile = process.env.TASKS_FILE ?? path.join(process.cwd(), '.data', 'tasks.json');

const store = await createPersistentTaskStore(dataFile);
const server = createApiServer({ store });

server.listen(port, host, () => {
  console.log(`API server listening on http://${host}:${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
