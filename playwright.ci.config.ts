import { defineConfig } from '@playwright/test';
import compatibility from './playwright.compat.config';

export default defineConfig({
  ...compatibility,
  forbidOnly: true,
  maxFailures: 1,
  retries: 0,
  workers: 1,
  outputDir: './test-results/ci',
  reporter: [
    ['list'],
    ['github'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: './output/qa/ci/runner-report.json' }],
  ],
  use: {
    ...compatibility.use,
    screenshot: 'only-on-failure',
  },
});
