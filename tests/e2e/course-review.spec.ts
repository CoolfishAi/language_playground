import { expect, test } from '../fixtures/child/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

test('听说审阅页使用积木题当前素材并链接各课程制作稿', async ({page}) => {
 await page.goto(pathToFileURL(resolve('content/course-production/listen-speak-review.html')).href);
 const course = page.locator('#L012');
 const current = course.locator('.grid').first().locator('img');
 await expect(current).toHaveCount(3);
 for (let i=0;i<3;i++) {
  await expect(current.nth(i)).toHaveAttribute('src', `../../public/assets/images/l012-draft-v3-${i+1}.svg`);
  await current.nth(i).scrollIntoViewIfNeeded();
  await expect.poll(()=>current.nth(i).evaluate(el=>{ const img=el as HTMLImageElement; return img.complete && img.naturalWidth > 0; })).toBe(true);
 }
 for (const [id,file] of [['S004','课程审阅稿.md'],['S019','course.md'],['S022','review.md']] as const) {
  await expect(page.locator(`#${id}`).getByRole('link',{name:'查看课程审阅稿'})).toHaveAttribute('href',`${id}/${file}`);
 }
});
