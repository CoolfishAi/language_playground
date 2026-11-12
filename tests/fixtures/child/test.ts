import { test as base, expect } from '@playwright/test';
export { expect };
export const test = base.extend<{ checkConsole: void }>({
 checkConsole: [async ({page}, use, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await use();
  const unexpected = testInfo.title === '音频失败时仍可作答' ? errors.filter(message => !message.includes('net::ERR_FAILED')) : errors;
  expect(unexpected).toEqual([]);
 }, {auto:true}],
});
