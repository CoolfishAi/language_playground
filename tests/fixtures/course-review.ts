import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function courseReviewUrl(relativePath: string): string {
 const url = new URL(relativePath,'http://review.invalid/__test-review-files__/content/course-production/');
 return url.pathname + url.hash;
}

/** Serve runner-side review files through test interception, including remote browsers. */
export async function installCourseReviewFiles(page: Page): Promise<string> {
 const prefix = '/__test-review-files__/';
 await page.route(`**${prefix}**`,async route=>{
  const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
  const relativePath = pathname.slice(prefix.length);
  if (!/^(?:content\/course-production\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.(?:html|svg)|public\/assets\/images\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9._-]+\.svg)$/.test(relativePath)) {
   await route.fulfill({status:404,body:'Unknown review fixture'});return;
  }
  const contentType = relativePath.endsWith('.svg') ? 'image/svg+xml' : 'text/html; charset=utf-8';
  await route.fulfill({contentType,body:readFileSync(resolve(relativePath))});
 });
 return `${prefix}content/course-production/`;
}
