import { promises as fs } from 'node:fs';
import path from 'node:path';
import {
  applyTaskPatch,
  cloneTasks,
  createTaskFromInput,
  matchesTask,
  seedTasks,
  summarizeTasks,
} from './task-domain.js';

export function createTaskStore(initialTasks = seedTasks) {
  let tasks = cloneTasks(initialTasks);
  let nextId = Math.max(0, ...tasks.map((task) => task.id)) + 1;

  function replaceTasks(nextTasks) {
    tasks = cloneTasks(nextTasks);
    nextId = Math.max(0, ...tasks.map((task) => task.id)) + 1;
  }

  return {
    list(query = '') {
      return cloneTasks(query ? tasks.filter((task) => matchesTask(task, query)) : tasks);
    },

    summary() {
      return summarizeTasks(tasks);
    },

    create(input) {
      const task = createTaskFromInput(input, nextId);
      nextId += 1;
      tasks = [task, ...tasks];
      return { ...task };
    },

    update(id, patch) {
      const numericId = Number(id);
      const taskIndex = tasks.findIndex((task) => task.id === numericId);

      if (taskIndex === -1) {
        return null;
      }

      const updatedTask = applyTaskPatch(tasks[taskIndex], patch);
      tasks = tasks.map((task, index) => (index === taskIndex ? updatedTask : task));
      return { ...updatedTask };
    },

    remove(id) {
      const numericId = Number(id);
      const existingLength = tasks.length;
      tasks = tasks.filter((task) => task.id !== numericId);
      return tasks.length !== existingLength;
    },

    snapshot() {
      return cloneTasks(tasks);
    },

    reset(nextTasks = seedTasks) {
      replaceTasks(nextTasks);
      return cloneTasks(tasks);
    },
  };
}

export async function createPersistentTaskStore(filePath) {
  const initialTasks = await readTasks(filePath);
  const store = createTaskStore(initialTasks);

  return {
    list: store.list,
    summary: store.summary,

    async create(input) {
      const task = store.create(input);
      await writeTasks(filePath, store.snapshot());
      return task;
    },

    async update(id, patch) {
      const task = store.update(id, patch);

      if (task) {
        await writeTasks(filePath, store.snapshot());
      }

      return task;
    },

    async remove(id) {
      const removed = store.remove(id);

      if (removed) {
        await writeTasks(filePath, store.snapshot());
      }

      return removed;
    },

    async reset(nextTasks = seedTasks) {
      const tasks = store.reset(nextTasks);
      await writeTasks(filePath, tasks);
      return tasks;
    },
  };
}

async function readTasks(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const tasks = JSON.parse(raw);
    return Array.isArray(tasks) ? tasks : seedTasks;
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }

    await writeTasks(filePath, seedTasks);
    return seedTasks;
  }
}

async function writeTasks(filePath, tasks) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, `${JSON.stringify(tasks, null, 2)}\n`, 'utf8');
}
