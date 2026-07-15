import { defineConfig } from '@playwright/test';
import 'dotenv/config';

export default defineConfig({
  timeout: 180_000,               // agent replies can take a while; SLA asserts are inside tests
  expect: { timeout: 30_000 },
  retries: process.env.CI ? 1 : 0,
  workers: 1,                     // serial: cases share tenant state (duplicates, drafts)
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['json', { outputFile: 'results.json' }],
  ],
  use: {
    baseURL: process.env.TIGERI_BASE_URL ?? 'https://app.tigeri.ai',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
    viewport: { width: 1440, height: 900 },
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'ui',
      testMatch: /tests\/ui\/.*\.spec\.ts/,
      dependencies: ['setup'],
      use: { storageState: '.auth/state.json' },
    },
    {
      name: 'api',
      testMatch: /tests\/api\/.*\.spec\.ts/,
      dependencies: ['ui'],       // deep checks verify what the UI run produced
    },
  ],
});
