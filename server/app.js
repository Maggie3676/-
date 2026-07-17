import http from 'node:http';
import { ValidationError } from './task-domain.js';
import { createTaskStore } from './task-store.js';

export function createApiServer({
  store = createTaskStore(),
  logger = console,
  allowTestReset = process.env.NODE_ENV === 'test',
} = {}) {
  return http.createServer(async (request, response) => {
    try {
      await routeRequest(request, response, store, allowTestReset);
    } catch (error) {
      logger.error?.(error);
      sendJson(response, error.statusCode ?? 500, {
        error: error.statusCode ? error.message : 'Internal server error',
      });
    }
  });
}

async function routeRequest(request, response, store, allowTestReset) {
  const url = new URL(request.url ?? '/', 'http://localhost');
  setCorsHeaders(response);

  if (request.method === 'OPTIONS') {
    response.writeHead(204);
    response.end();
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/health') {
    sendJson(response, 200, { status: 'ok' });
    return;
  }

  if (
    allowTestReset &&
    request.method === 'POST' &&
    url.pathname === '/api/testing/reset'
  ) {
    await store.reset();
    sendJson(response, 200, {
      ok: true,
      summary: await store.summary(),
    });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/tasks') {
    const query = url.searchParams.get('q') ?? '';
    sendJson(response, 200, {
      tasks: await store.list(query),
      summary: await store.summary(),
    });
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/tasks') {
    const body = await readJsonBody(request);
    const task = await store.create(body);
    sendJson(response, 201, {
      task,
      summary: await store.summary(),
    });
    return;
  }

  const taskMatch = url.pathname.match(/^\/api\/tasks\/(\d+)$/);

  if (taskMatch && request.method === 'PATCH') {
    const body = await readJsonBody(request);
    const task = await store.update(Number(taskMatch[1]), body);

    if (!task) {
      sendJson(response, 404, { error: 'Task not found' });
      return;
    }

    sendJson(response, 200, {
      task,
      summary: await store.summary(),
    });
    return;
  }

  if (taskMatch && request.method === 'DELETE') {
    const removed = await store.remove(Number(taskMatch[1]));

    if (!removed) {
      sendJson(response, 404, { error: 'Task not found' });
      return;
    }

    sendJson(response, 200, {
      ok: true,
      summary: await store.summary(),
    });
    return;
  }

  sendJson(response, 404, { error: 'Route not found' });
}

async function readJsonBody(request) {
  let body = '';

  for await (const chunk of request) {
    body += chunk;

    if (body.length > 1_000_000) {
      throw new ValidationError('Request body is too large');
    }
  }

  try {
    return body ? JSON.parse(body) : {};
  } catch {
    throw new ValidationError('Request body must be valid JSON');
  }
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(payload));
}

function setCorsHeaders(response) {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}
