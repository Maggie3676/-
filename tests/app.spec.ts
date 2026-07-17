import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page, request }) => {
  await request.post('/api/testing/reset');
  await page.goto('/');
});

test('renders the project board and default tasks', async ({ page }) => {
  await expect(page.getByRole('heading', { name: '项目工作看板' })).toBeVisible();
  await expect(page.getByLabel('项目概览')).toContainText('全部任务');
  await expect(page.getByTestId('column-Backlog')).toContainText('梳理首页信息架构');
  await expect(page.getByTestId('column-In Progress')).toContainText(
    '接入 Playwright smoke test',
  );
});

test('adds a task to backlog through the backend API', async ({ page }) => {
  await page.getByLabel('任务名称').fill('补充登录态回归用例');
  await page.getByLabel('负责人').fill('Ming');
  await page.getByLabel('优先级').selectOption('High');
  await page.getByRole('button', { name: '添加任务' }).click();

  const backlog = page.getByTestId('column-Backlog');
  await expect(backlog).toContainText('补充登录态回归用例');
  await expect(backlog).toContainText('Ming');
  await expect(page.getByLabel('项目概览')).toContainText('5');
});

test('filters tasks by backend search text', async ({ page }) => {
  await page.getByLabel('搜索任务').fill('移动端');

  await expect(page.getByTestId('column-Review')).toContainText('完善移动端布局检查');
  await expect(page.getByTestId('column-Backlog')).not.toContainText('梳理首页信息架构');
});

test('moves a task between columns and toggles compact view', async ({ page }) => {
  await page.getByLabel('梳理首页信息架构 状态').selectOption('Done');
  await expect(page.getByTestId('column-Done')).toContainText('梳理首页信息架构');

  const compactButton = page.getByRole('button', { name: '切换紧凑视图' });
  await compactButton.click();
  await expect(compactButton).toHaveAttribute('aria-pressed', 'true');
});
