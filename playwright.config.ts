import { defineConfig, devices } from '@playwright/test';

const clientPort = Number(process.env.E2E_CLIENT_PORT ?? 5174);
const apiPort = Number(process.env.E2E_API_PORT ?? 3002);
const baseURL = `http://127.0.0.1:${clientPort}`;

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
  ],
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${clientPort}`,
    url: baseURL,
    reuseExistingServer: false,
    env: {
      NODE_ENV: 'test',
      API_PORT: String(apiPort),
      VITE_PORT: String(clientPort),
      TASKS_FILE: '.data/playwright-tasks.json',
    },
    timeout: 120 * 1000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
    },
  ],
});
