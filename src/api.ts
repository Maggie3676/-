export type Status = 'Backlog' | 'In Progress' | 'Review' | 'Done';
export type Priority = 'Low' | 'Medium' | 'High';

export type Task = {
  id: number;
  title: string;
  owner: string;
  status: Status;
  priority: Priority;
  due: string;
};

export type TaskSummary = {
  total: number;
  active: number;
  completed: number;
  highPriority: number;
};

export type TaskListResponse = {
  tasks: Task[];
  summary: TaskSummary;
};

export type TaskMutationResponse = {
  task: Task;
  summary: TaskSummary;
};

export async function fetchTasks(query = '') {
  const suffix = query ? `?q=${encodeURIComponent(query)}` : '';
  return request<TaskListResponse>(`/api/tasks${suffix}`);
}

export async function createTask(input: {
  title: string;
  owner: string;
  priority: Priority;
}) {
  return request<TaskMutationResponse>('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateTask(
  taskId: number,
  patch: Partial<Pick<Task, 'title' | 'owner' | 'priority' | 'status'>>,
) {
  return request<TaskMutationResponse>(`/api/tasks/${taskId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

async function request<T>(url: string, options: RequestInit = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error ?? '请求失败');
  }

  return payload as T;
}
