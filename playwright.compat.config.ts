import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';

export default defineConfig({
  ...base,
  fullyParallel: false,
  workers: 1,
  outputDir: './test-results/compat',
  reporter: [
    ['list'],
    ['json', { outputFile: './output/qa/compat/runner-report.json' }],
  ],
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
