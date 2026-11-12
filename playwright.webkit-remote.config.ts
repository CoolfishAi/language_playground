import { defineConfig, devices } from '@playwright/test';
import { z } from 'zod';
import base from './playwright.config';

const wsEndpoint = z.string().url().regex(/^wss?:\/\//).parse(
  process.env.PLAYWRIGHT_WEBKIT_WS_ENDPOINT ?? 'ws://127.0.0.1:3900/',
);

export default defineConfig({
  ...base,
  fullyParallel: false,
  workers: 1,
  outputDir: './test-results/webkit-remote',
  reporter: [
    ['list'],
    ['json', { outputFile: './output/qa/linux-webkit/runner-report.json' }],
  ],
  projects: [{
    name: 'linux-webkit',
    use: {
      ...devices['Desktop Safari'],
      browserName: 'webkit',
      connectOptions: { wsEndpoint, exposeNetwork: '<loopback>', timeout: 30000 },
    },
  }],
});
