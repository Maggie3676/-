import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Columns3,
  ListFilter,
  Loader2,
  Plus,
  Search,
  TimerReset,
} from 'lucide-react';
import { type FormEvent, type ReactNode, useEffect, useState } from 'react';
import {
  createTask,
  fetchTasks,
  updateTask,
  type Priority,
  type Status,
  type Task,
  type TaskSummary,
} from './api';

const statuses: Status[] = ['Backlog', 'In Progress', 'Review', 'Done'];

const emptySummary: TaskSummary = {
  total: 0,
  active: 0,
  completed: 0,
  highPriority: 0,
};

const priorityClass: Record<Priority, string> = {
  Low: 'priorityLow',
  Medium: 'priorityMedium',
  High: 'priorityHigh',
};

function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [summary, setSummary] = useState<TaskSummary>(emptySummary);
  const [query, setQuery] = useState('');
  const [compact, setCompact] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: '',
    owner: '',
    priority: 'Medium' as Priority,
  });

  useEffect(() => {
    let cancelled = false;

    async function loadTasks() {
      setLoading(true);
      setError('');

      try {
        const response = await fetchTasks(query);

        if (!cancelled) {
          setTasks(response.tasks);
          setSummary(response.summary);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : '任务加载失败');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadTasks();

    return () => {
      cancelled = true;
    };
  }, [query]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.title.trim() || !form.owner.trim()) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      const response = await createTask(form);
      setTasks((current) => [response.task, ...current]);
      setSummary(response.summary);
      setForm({ title: '', owner: '', priority: 'Medium' });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : '任务创建失败');
    } finally {
      setSaving(false);
    }
  };

  const moveTask = async (taskId: number, nextStatus: Status) => {
    setUpdatingTaskId(taskId);
    setError('');

    try {
      const response = await updateTask(taskId, { status: nextStatus });
      setTasks((current) =>
        current.map((task) => (task.id === taskId ? response.task : task)),
      );
      setSummary(response.summary);
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : '任务更新失败');
    } finally {
      setUpdatingTaskId(null);
    }
  };

  return (
    <main className={compact ? 'app compact' : 'app'}>
      <header className="topbar">
        <div className="brand">
          <div className="brandMark" aria-hidden="true">
            <Columns3 size={21} />
          </div>
          <div>
            <p>Flow Desk</p>
            <h1>项目工作看板</h1>
          </div>
        </div>

        <div className="toolbar">
          <label className="searchBox">
            <Search size={17} aria-hidden="true" />
            <span className="srOnly">搜索任务</span>
            <input
              aria-label="搜索任务"
              type="search"
              placeholder="搜索任务、负责人或状态"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <button
            className={compact ? 'iconButton active' : 'iconButton'}
            type="button"
            aria-pressed={compact}
            aria-label="切换紧凑视图"
            title="切换紧凑视图"
            onClick={() => setCompact((value) => !value)}
          >
            <ListFilter size={18} />
          </button>
        </div>
      </header>

      {error ? (
        <div className="statusMessage error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      ) : null}

      <section className="summary" aria-label="项目概览">
        <Metric
          icon={<ClipboardList size={21} />}
          label="全部任务"
          value={summary.total}
          detail="当前项目范围"
        />
        <Metric
          icon={<TimerReset size={21} />}
          label="进行中"
          value={summary.active}
          detail="待推进事项"
        />
        <Metric
          icon={<CheckCircle2 size={21} />}
          label="已完成"
          value={summary.completed}
          detail="可交付记录"
        />
        <Metric
          icon={<ListFilter size={21} />}
          label="高优先级"
          value={summary.highPriority}
          detail="需要关注"
        />
      </section>

      <section className="composer" aria-labelledby="add-task-title">
        <div>
          <h2 id="add-task-title">新增任务</h2>
          <p>添加后会进入 Backlog，并同步到后端任务列表。</p>
        </div>
        <form onSubmit={handleSubmit}>
          <label>
            任务名称
            <input
              name="title"
              placeholder="例如：补充登录态回归用例"
              value={form.title}
              onChange={(event) =>
                setForm((current) => ({ ...current, title: event.target.value }))
              }
            />
          </label>
          <label>
            负责人
            <input
              name="owner"
              placeholder="例如：Alex"
              value={form.owner}
              onChange={(event) =>
                setForm((current) => ({ ...current, owner: event.target.value }))
              }
            />
          </label>
          <label>
            优先级
            <select
              name="priority"
              value={form.priority}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  priority: event.target.value as Priority,
                }))
              }
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </label>
          <button type="submit" disabled={saving}>
            {saving ? <Loader2 className="spin" size={18} /> : <Plus size={18} />}
            添加任务
          </button>
        </form>
      </section>

      <section className="board" aria-label="任务看板" aria-busy={loading}>
        {statuses.map((status) => {
          const columnTasks = tasks.filter((task) => task.status === status);

          return (
            <article className="column" key={status}>
              <header>
                <h2>{status}</h2>
                <span aria-label={`${status} 任务数量`}>{columnTasks.length}</span>
              </header>

              <div className="taskList" data-testid={`column-${status}`}>
                {columnTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    disabled={updatingTaskId === task.id}
                    onMove={moveTask}
                  />
                ))}
                {!loading && columnTasks.length === 0 ? (
                  <p className="empty">没有匹配任务</p>
                ) : null}
                {loading && columnTasks.length === 0 ? (
                  <p className="empty loading">
                    <Loader2 className="spin" size={16} />
                    加载中
                  </p>
                ) : null}
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}

function Metric({
  icon,
  label,
  value,
  detail,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  detail: string;
}) {
  return (
    <article className="metric">
      <div aria-hidden="true">{icon}</div>
      <span>{label}</span>
      <strong>{value}</strong>
      <p>{detail}</p>
    </article>
  );
}

function TaskCard({
  task,
  disabled,
  onMove,
}: {
  task: Task;
  disabled: boolean;
  onMove: (taskId: number, nextStatus: Status) => void;
}) {
  return (
    <article className="taskCard">
      <div className="taskTopline">
        <span className={priorityClass[task.priority]}>{task.priority}</span>
        <small>{task.due}</small>
      </div>
      <h3>{task.title}</h3>
      <p>负责人：{task.owner}</p>
      <label>
        状态
        <select
          aria-label={`${task.title} 状态`}
          value={task.status}
          disabled={disabled}
          onChange={(event) => onMove(task.id, event.target.value as Status)}
        >
          {statuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </label>
    </article>
  );
}

export default App;
