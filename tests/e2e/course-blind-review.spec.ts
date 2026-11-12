import { expect, test } from '../fixtures/child/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';

const url = pathToFileURL(resolve('content/course-production/blind-review.html')).href;

for (const id of ['L018', 'L028', 'L029', 'L030']) test(`${id} 盲看页展示三幅候选图且不显示答案`, async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await page.goto(`${url}#${id}`);
 await expect(page.getByRole('heading',{name:new RegExp(id)})).toBeVisible();
 const images=page.locator('main figure img');
 await expect(images).toHaveCount(3);
 for (const image of await images.all()) {
  await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(image).toHaveAttribute('alt',/候选图 [123]/);
 }
 expect(await images.evaluateAll(els=>new Set(els.map(el=>(el as HTMLImageElement).src)).size)).toBe(3);
 await expect(page.getByText(/正确答案|option1|唯一正确/)).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 if (id === 'L018' || id === 'L029') {
  mkdirSync('output/playwright',{recursive:true});
  await page.screenshot({path:`output/playwright/${id.toLowerCase()}-blind-review-320.png`,fullPage:true});
 }
 await page.getByRole('button',{name:'重新排列'}).focus();
 await page.keyboard.press('Enter');
 await expect(page.getByRole('button',{name:'重新排列'})).toBeFocused();
 await expect(images).toHaveCount(3);
});
