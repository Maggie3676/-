import {
  CheckCircle2,
  ClipboardList,
  Columns3,
  ListFilter,
  Plus,
  Search,
  TimerReset,
} from 'lucide-react';
import { type FormEvent, type ReactNode, useEffect, useState } from 'react';

type Status = 'Backlog' | 'In Progress' | 'Review' | 'Done';
type Priority = 'Low' | 'Medium' | 'High';

type Task = {
  id: number;
  title: string;
  owner: string;
  status: Status;
  priority: Priority;
  due: string;
};

const statuses: Status[] = ['Backlog', 'In Progress', 'Review', 'Done'];

const initialTasks: Task[] = [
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

const priorityClass: Record<Priority, string> = {
  Low: 'priorityLow',
  Medium: 'priorityMedium',
  High: 'priorityHigh',
};

function App() {
  const [tasks, setTasks] = useStoredTasks();
  const [query, setQuery] = useState('');
  const [compact, setCompact] = useState(false);
  const [form, setForm] = useState({
    title: '',
    owner: '',
    priority: 'Medium' as Priority,
  });

  const filteredTasks = tasks.filter((task) => {
    const text = `${task.title} ${task.owner} ${task.status} ${task.priority}`.toLowerCase();
    return text.includes(query.trim().toLowerCase());
  });

  const completedCount = tasks.filter((task) => task.status === 'Done').length;
  const activeCount = tasks.length - completedCount;
  const highPriorityCount = tasks.filter((task) => task.priority === 'High').length;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.title.trim() || !form.owner.trim()) {
      return;
    }

    const nextTask: Task = {
      id: Date.now(),
      title: form.title.trim(),
      owner: form.owner.trim(),
      priority: form.priority,
      status: 'Backlog',
      due: '新建',
    };

    setTasks((current) => [nextTask, ...current]);
    setForm({ title: '', owner: '', priority: 'Medium' });
  };

  const moveTask = (taskId: number, nextStatus: Status) => {
    setTasks((current) =>
      current.map((task) =>
        task.id === taskId
          ? {
              ...task,
              status: nextStatus,
              due: nextStatus === 'Done' ? '已完成' : task.due,
            }
          : task,
      ),
    );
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

      <section className="summary" aria-label="项目概览">
        <Metric
          icon={<ClipboardList size={21} />}
          label="全部任务"
          value={tasks.length}
          detail="当前项目范围"
        />
        <Metric
          icon={<TimerReset size={21} />}
          label="进行中"
          value={activeCount}
          detail="待推进事项"
        />
        <Metric
          icon={<CheckCircle2 size={21} />}
          label="已完成"
          value={completedCount}
          detail="可交付记录"
        />
        <Metric
          icon={<ListFilter size={21} />}
          label="高优先级"
          value={highPriorityCount}
          detail="需要关注"
        />
      </section>

      <section className="composer" aria-labelledby="add-task-title">
        <div>
          <h2 id="add-task-title">新增任务</h2>
          <p>添加后会进入 Backlog，方便 Playwright 覆盖完整交互流程。</p>
        </div>
        <form onSubmit={handleSubmit}>
          <label>
            任务名称
            <input
              name="title"
              placeholder="例如：补充回归测试"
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
          <button type="submit">
            <Plus size={18} />
            添加任务
          </button>
        </form>
      </section>

      <section className="board" aria-label="任务看板">
        {statuses.map((status) => {
          const columnTasks = filteredTasks.filter((task) => task.status === status);

          return (
            <article className="column" key={status}>
              <header>
                <h2>{status}</h2>
                <span aria-label={`${status} 任务数量`}>{columnTasks.length}</span>
              </header>

              <div className="taskList" data-testid={`column-${status}`}>
                {columnTasks.map((task) => (
                  <TaskCard key={task.id} task={task} onMove={moveTask} />
                ))}
                {columnTasks.length === 0 ? (
                  <p className="empty">没有匹配任务</p>
                ) : null}
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}

function useStoredTasks() {
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = window.localStorage.getItem('flow-desk-tasks');
    return saved ? (JSON.parse(saved) as Task[]) : initialTasks;
  });

  useEffect(() => {
    window.localStorage.setItem('flow-desk-tasks', JSON.stringify(tasks));
  }, [tasks]);

  return [tasks, setTasks] as const;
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
  onMove,
}: {
  task: Task;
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
