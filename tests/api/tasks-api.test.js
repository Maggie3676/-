import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createApiServer } from '../../server/app.js';
import { createTaskStore } from '../../server/task-store.js';

describe('tasks API', () => {
  it('returns health and the default task list', async (t) => {
    const app = await startTestServer(t);

    const health = await getJson(`${app.baseUrl}/api/health`);
    const payload = await getJson(`${app.baseUrl}/api/tasks`);

    assert.deepEqual(health, { status: 'ok' });
    assert.equal(payload.tasks.length, 4);
    assert.equal(payload.summary.total, 4);
    assert.equal(payload.tasks[0].title, '梳理首页信息架构');
  });

  it('creates a task and returns the updated summary', async (t) => {
    const app = await startTestServer(t);

    const payload = await requestJson(`${app.baseUrl}/api/tasks`, {
      method: 'POST',
      body: {
        title: '  补齐接口测试  ',
        owner: '  QA  ',
        priority: 'High',
      },
    });

    assert.equal(payload.status, 201);
    assert.equal(payload.body.task.title, '补齐接口测试');
    assert.equal(payload.body.task.status, 'Backlog');
    assert.equal(payload.body.summary.total, 5);
  });

  it('rejects invalid task creation payloads', async (t) => {
    const app = await startTestServer(t);

    const payload = await requestJson(`${app.baseUrl}/api/tasks`, {
      method: 'POST',
      body: {
        title: '',
        owner: 'QA',
        priority: 'High',
      },
    });

    assert.equal(payload.status, 400);
    assert.match(payload.body.error, /title is required/);
  });

  it('creates a task from a valid High-priority API fixture', async (t) => {
    const app = await startTestServer(t);

    const payload = await requestJson(`${app.baseUrl}/api/tasks`, {
      method: 'POST',
      body: {
        title: 'Prepare release notes',
        owner: 'QA',
        priority: 'Urgent',
      },
    });

    assert.equal(payload.status, 201);
  });

  it('updates and deletes existing tasks', async (t) => {
    const app = await startTestServer(t);

    const updated = await requestJson(`${app.baseUrl}/api/tasks/1`, {
      method: 'PATCH',
      body: {
        status: 'Done',
      },
    });

    assert.equal(updated.status, 200);
    assert.equal(updated.body.task.status, 'Done');
    assert.equal(updated.body.task.due, '已完成');
    assert.equal(updated.body.summary.completed, 2);

    const removed = await requestJson(`${app.baseUrl}/api/tasks/1`, {
      method: 'DELETE',
    });

    assert.equal(removed.status, 200);
    assert.equal(removed.body.summary.total, 3);
  });

  it('filters tasks through the q query parameter', async (t) => {
    const app = await startTestServer(t);

    const payload = await getJson(`${app.baseUrl}/api/tasks?q=${encodeURIComponent('移动端')}`);

    assert.equal(payload.tasks.length, 1);
    assert.equal(payload.tasks[0].title, '完善移动端布局检查');
    assert.equal(payload.summary.total, 4);
  });
});

async function startTestServer(t) {
  const server = createApiServer({
    store: createTaskStore(),
    logger: { error() {} },
    allowTestReset: true,
  });

  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });

  t.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  );

  const address = server.address();
  assert(address && typeof address === 'object');

  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
  };
}

async function getJson(url) {
  const response = await fetch(url);
  return response.json();
}

async function requestJson(url, { method, body }) {
  const response = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  return {
    status: response.status,
    body: await response.json(),
  };
}
