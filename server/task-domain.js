export const statuses = ['Backlog', 'In Progress', 'Review', 'Done'];
export const priorities = ['Low', 'Medium', 'High'];

export const seedTasks = [
  {
    id: 1,
    title: '梳理首页信息架构',
    owner: 'Yimai',
    status: 'Backlog',
    priority: 'High',
    due: '今天',
  },
  {
    id: 2,
    title: '接入 Playwright smoke test',
    owner: 'QA',
    status: 'In Progress',
    priority: 'High',
    due: '明天',
  },
  {
    id: 3,
    title: '完善移动端布局检查',
    owner: 'Design',
    status: 'Review',
    priority: 'Medium',
    due: '周五',
  },
  {
    id: 4,
    title: '发布 Vite 预览环境',
    owner: 'Ops',
    status: 'Done',
    priority: 'Low',
    due: '已完成',
  },
];

export function cloneTasks(tasks = seedTasks) {
  return tasks.map((task) => ({ ...task }));
}

export function isStatus(value) {
  return statuses.includes(value);
}

export function isPriority(value) {
  return priorities.includes(value);
}

export function isStatusTransitionAllowed(currentStatus, nextStatus) {
  if (nextStatus === 'Done') {
    return currentStatus !== 'Review';
  }

  return true;
}

export function createTaskFromInput(input, id) {
  const title = normalizeRequiredText(input?.title, 'title');
  const owner = normalizeRequiredText(input?.owner, 'owner');
  const priority = input?.priority ?? 'Medium';

  if (!isPriority(priority)) {
    throw new ValidationError('priority must be Low, Medium, or High');
  }

  return {
    id,
    title,
    owner,
    status: 'Backlog',
    priority,
    due: '新建',
  };
}

export function applyTaskPatch(task, patch) {
  const nextTask = { ...task };

  if (Object.prototype.hasOwnProperty.call(patch, 'title')) {
    nextTask.title = normalizeRequiredText(patch.title, 'title');
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'owner')) {
    nextTask.owner = normalizeRequiredText(patch.owner, 'owner');
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'priority')) {
    if (!isPriority(patch.priority)) {
      throw new ValidationError('priority must be Low, Medium, or High');
    }

    nextTask.priority = patch.priority;
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'status')) {
    if (!isStatus(patch.status)) {
      throw new ValidationError('status must be Backlog, In Progress, Review, or Done');
    }

    if (!isStatusTransitionAllowed(task.status, patch.status)) {
      throw new ValidationError(`cannot move task from ${task.status} to ${patch.status}`);
    }

    nextTask.status = patch.status;
    nextTask.due = patch.status === 'Done' ? '已完成' : task.due;
  }

  return nextTask;
}

export function matchesTask(task, query = '') {
  const text = `${task.title} ${task.owner} ${task.status} ${task.priority}`.toLowerCase();
  return text.includes(query.trim().toLowerCase());
}

export function summarizeTasks(tasks) {
  const completedCount = tasks.filter((task) => task.status === 'Done').length;

  return {
    total: tasks.length,
    active: tasks.length - completedCount,
    completed: completedCount,
    highPriority: tasks.filter((task) => task.priority !== 'Low').length,
  };
}

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = 400;
  }
}

function normalizeRequiredText(value, field) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ValidationError(`${field} is required`);
  }

  return value.trim();
}
