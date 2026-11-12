import { expect, test } from '../fixtures/child/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const preview=pathToFileURL(resolve('content/course-production/ST002/story-preview.html')).href;
const animation=pathToFileURL(resolve('content/course-production/ST002/card4-animated.svg')).href;
test('种花动画由用户切换，发芽帧表达时间经过', async ({page}) => {
 await page.setViewportSize({width:320,height:700}); await page.goto(preview);
 for (let i=0;i<3;i++) await page.getByRole('button',{name:'下一幅'}).click();
 await expect(page.locator('#scene')).toHaveAttribute('src','card4-animated.svg');
 await expect(page.locator('#caption')).toContainText('过了一些日子');
 await expect(page.getByRole('button',{name:'下一幅'})).toBeDisabled();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('button',{name:'从头看'}).click(); await expect(page.locator('#scene')).toHaveAttribute('src','card1.svg');
});
test('减少动态效果时发芽保持静态可见', async ({page}) => {
 await page.emulateMedia({reducedMotion:'reduce'}); await page.goto(animation);
 const sprout=page.locator('#sprout'); await expect(sprout).toHaveCount(1);
 expect(await sprout.evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
 expect(await sprout.evaluate(el=>getComputedStyle(el).opacity)).toBe('1');
});
test('普通动效只播放一次并停在完整小芽', async ({page}) => {
 await page.emulateMedia({reducedMotion:'no-preference'}); await page.goto(animation);
 const sprout=page.locator('#sprout');
 expect(await sprout.evaluate(el=>getComputedStyle(el).animationName)).toBe('grow');
 expect(await sprout.evaluate(el=>getComputedStyle(el).animationIterationCount)).toBe('1');
 await expect.poll(()=>sprout.evaluate(el=>getComputedStyle(el).opacity)).toBe('1');
});
test('独立复述课程在审阅页显示固定三幅图片', async ({page}) => {
 await page.goto(pathToFileURL(resolve('content/course-production/index.html')).href);
 const course=page.locator('#STR001');
 await expect(course.getByRole('heading',{name:/STR001/})).toBeVisible();
 await expect(course.getByText('按固定顺序讲述，无需排序')).toBeVisible();
 await expect(course.locator('img')).toHaveCount(3);
 for (const image of await course.locator('img').all()) await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 await expect(course.getByRole('link',{name:'查看课程审阅稿'})).toHaveAttribute('href','STR001/README.md');
});
