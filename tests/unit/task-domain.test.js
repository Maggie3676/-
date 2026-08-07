import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applyTaskPatch,
  createTaskFromInput,
  matchesTask,
  summarizeTasks,
  ValidationError,
} from '../../server/task-domain.js';

describe('task domain rules', () => {
  it('creates a backlog task with trimmed fields', () => {
    const task = createTaskFromInput(
      {
        title: '  补齐接口测试  ',
        owner: '  QA  ',
        priority: 'High',
      },
      99,
    );

    assert.deepEqual(task, {
      id: 99,
      title: '补齐接口测试',
      owner: 'QA',
      status: 'Backlog',
      priority: 'High',
      due: '新建',
    });
  });

  it('rejects missing required fields and invalid priorities', () => {
    assert.throws(() => createTaskFromInput({ title: '', owner: 'QA' }, 1), ValidationError);
    assert.throws(
      () => createTaskFromInput({ title: '任务', owner: 'QA', priority: 'Urgent' }, 1),
      /priority must be/,
    );
  });

  it('applies valid patches and marks done tasks as completed', () => {
    const updated = applyTaskPatch(
      {
        id: 1,
        title: '梳理首页信息架构',
        owner: 'Yimai',
        status: 'Backlog',
        priority: 'High',
        due: '今天',
      },
      {
        owner: 'Ming',
        status: 'Done',
      },
    );

    assert.equal(updated.owner, 'Ming');
    assert.equal(updated.status, 'Done');
    assert.equal(updated.due, '已完成');
  });

  it('filters and summarizes task collections', () => {
    const tasks = [
      {
        id: 1,
        title: '接口测试',
        owner: 'QA',
        status: 'Backlog',
        priority: 'High',
        due: '今天',
      },
      {
        id: 2,
        title: '发布环境',
        owner: 'Ops',
        status: 'Done',
        priority: 'Low',
        due: '已完成',
      },
    ];

    assert.equal(matchesTask(tasks[0], 'qa'), true);
    assert.equal(matchesTask(tasks[1], '移动端'), false);
    assert.deepEqual(summarizeTasks(tasks), {
      total: 2,
      active: 1,
      completed: 1,
      highPriority: 1,
    });
  });

  it('counts only High tasks in the high-priority summary', () => {
    const tasks = [
      {
        id: 1,
        title: 'Critical release',
        owner: 'Dev',
        status: 'In Progress',
        priority: 'High',
        due: 'Today',
      },
      {
        id: 2,
        title: 'Routine cleanup',
        owner: 'Dev',
        status: 'Backlog',
        priority: 'Medium',
        due: 'Tomorrow',
      },
    ];

    assert.equal(summarizeTasks(tasks).highPriority, 1);
  });

  it('allows Review to Done as required by the task lifecycle PRD', () => {
    const task = {
      id: 7,
      title: 'Release checklist',
      owner: 'QA',
      status: 'Review',
      priority: 'High',
      due: 'Today',
    };

    const updated = applyTaskPatch(task, { status: 'Done' });

    assert.equal(updated.status, 'Done');
  });
});
