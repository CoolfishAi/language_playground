import type { Page } from '@playwright/test';

// Snapshot/bulk review cases replace the entire document between scenarios.
// Let its in-flight RSC prefetch finish first. Rapid replacement remains a
// separate, unresolved WebKit diagnostic; this does not filter console errors.
export async function gotoAfterSettling(page: Page, url: string): Promise<void> {
 if (page.url() !== 'about:blank') await page.waitForLoadState('networkidle',{timeout:10000});
 await page.goto(url);
}
export async function reloadAfterSettling(page: Page): Promise<void> {
 await page.waitForLoadState('networkidle',{timeout:10000});
 await page.reload();
}
