import { expect, test } from '../fixtures/child/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const preview=pathToFileURL(resolve('content/course-production/ST002/story-preview.html')).href;
const animation=pathToFileURL(resolve('content/course-production/ST002/card4-animated.svg')).href;
const shoeAnimation=pathToFileURL(resolve('content/course-production/ST003/card2-animated.svg')).href;
const paintingAnimation=pathToFileURL(resolve('content/course-production/ST004/card3-animated.svg')).href;
const cleaningAnimation=pathToFileURL(resolve('content/course-production/ST005/card4-animated.svg')).href;
const rainAnimation=pathToFileURL(resolve('content/course-production/ST006/card1-animated.svg')).href;
const findingAnimation=pathToFileURL(resolve('content/course-production/ST007/card3-animated.svg')).href;
const sharingAnimation=pathToFileURL(resolve('content/course-production/ST009/card4-animated.svg')).href;
const washingAnimation=pathToFileURL(resolve('content/course-production/ST001/card2-animated.svg')).href;
const buildingAnimation=pathToFileURL(resolve('content/course-production/ST008/card3-animated.svg')).href;
const feelingsAnimation=pathToFileURL(resolve('content/course-production/ST010/card4-animated.svg')).href;
const packingAnimation=pathToFileURL(resolve('content/course-production/ST011/card4-animated.svg')).href;
const sharingDayAnimation=pathToFileURL(resolve('content/course-production/ST012/st012-evening-animated.svg')).href;
const generalPreview=pathToFileURL(resolve('content/course-production/story-preview.html')).href;
for (const [course, original, animated] of [
 ['ST001', 'ST001/card2.svg', 'ST001/card2-animated.svg'],
 ['ST002', 'ST002/card4.svg', 'ST002/card4-animated.svg'],
 ['ST003', 'ST003/card2.svg', 'ST003/card2-animated.svg'],
 ['ST004', 'ST004/card3.svg', 'ST004/card3-animated.svg'],
 ['ST005', 'ST005/card4.svg', 'ST005/card4-animated.svg'],
 ['ST006', 'ST006/card1.svg', 'ST006/card1-animated.svg'],
 ['ST007', 'ST007/card3.svg', 'ST007/card3-animated.svg'],
 ['ST008', 'ST008/card3.svg', 'ST008/card3-animated.svg'],
 ['ST009', 'ST009/card4.svg', 'ST009/card4-animated.svg'],
 ['ST010', 'ST010/card4.svg', 'ST010/card4-animated.svg'],
 ['ST011', '../../public/assets/images/ST011-proposal/card4.svg', 'ST011/card4-animated.svg'],
 ['ST012', 'ST012/st012-evening.svg', 'ST012/st012-evening-animated.svg'],
] as const) {
 test(`${course} 减少动态效果时与静态分镜一致`, async ({page}) => {
  await page.setViewportSize({width:480,height:360}); await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(pathToFileURL(resolve('content/course-production',original)).href);
  const staticFrame=await page.screenshot();
  await page.goto(pathToFileURL(resolve('content/course-production',animated)).href);
  expect((await page.screenshot()).equals(staticFrame)).toBe(true);
 });
}
for (const [name, url] of [['种花动画', preview], ['穿鞋分镜', `${generalPreview}#ST003`], ['独立复述分镜', `${generalPreview}#STR001`]] as const) {
 test(`${name}键盘翻到首尾时保留可用焦点`, async ({page}) => {
  await page.goto(url);
  const next=page.getByRole('button',{name:'下一幅'});
  const previous=page.getByRole('button',{name:'上一幅'});
  const total=name === '种花动画' ? 4 : 3;
  await next.focus();
  for (let i=1;i<total;i++) await next.press('Enter');
  await expect(previous).toBeFocused();
  for (let i=1;i<total;i++) await previous.press('Enter');
  await expect(next).toBeFocused();
 });
}
test('穿鞋动作样片只播放一次，减少动态效果时静态显示', async ({page}) => {
 await page.emulateMedia({reducedMotion:'no-preference'}); await page.goto(shoeAnimation);
 const arm=page.locator('#shoe-arm');
 await expect(arm).toHaveCount(1);
 expect(await arm.evaluate(el=>getComputedStyle(el).animationIterationCount)).toBe('1');
 expect(await arm.evaluate(el=>getComputedStyle(el).animationName)).toBe('put-on-shoe');
 await page.emulateMedia({reducedMotion:'reduce'});
 expect(await arm.evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
});
test('穿鞋故事样片在第二幅使用动作草稿', async ({page}) => {
 await page.goto(`${generalPreview}#ST003`);
 await page.getByRole('button',{name:'下一幅'}).click();
 await expect(page.locator('#scene')).toHaveAttribute('src','ST003/card2-animated.svg');
 await expect.poll(()=>page.locator('#scene').evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 await expect(page.locator('#caption')).toHaveText('穿好鞋子');
});
test('画画样片花瓣渐变一次，减少动态效果时直接显示颜色', async ({page}) => {
 await page.emulateMedia({reducedMotion:'no-preference'}); await page.goto(paintingAnimation);
 const petals=page.locator('#flower-petals'); await expect(petals).toHaveCount(1);
 expect(await petals.evaluate(el=>getComputedStyle(el).animationName)).toBe('color-flower');
 expect(await petals.evaluate(el=>getComputedStyle(el).animationIterationCount)).toBe('1');
 await expect.poll(()=>petals.evaluate(el=>getComputedStyle(el).fill)).toBe('rgb(233, 133, 128)');
 await page.emulateMedia({reducedMotion:'reduce'});
 expect(await petals.evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
 expect(await petals.evaluate(el=>getComputedStyle(el).fill)).toBe('rgb(233, 133, 128)');
});
test('画画故事样片第三幅使用涂色草稿', async ({page}) => {
 await page.goto(`${generalPreview}#ST004`);
 for (let i=0;i<2;i++) await page.getByRole('button',{name:'下一幅'}).click();
 await expect(page.locator('#scene')).toHaveAttribute('src','ST004/card3-animated.svg');
 await expect.poll(()=>page.locator('#scene').evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 await expect(page.locator('#caption')).toHaveText('涂上颜色');
});
for (const [name, url, selector, animationName, course, steps, source] of [
 ['擦桌', cleaningAnimation, '#cleaning-arm', 'wipe-table', 'ST005', 3, 'ST005/card4-animated.svg'],
 ['下雨', rainAnimation, '#rain', 'rain-appear', 'ST006', 0, 'ST006/card1-animated.svg'],
 ['找到球', findingAnimation, '#found-ball', 'notice-ball', 'ST007', 2, 'ST007/card3-animated.svg'],
 ['轮流玩', sharingAnimation, '#shared-toy', 'pass-toy', 'ST009', 3, 'ST009/card4-animated.svg'],
 ['洗手水流', washingAnimation, '#water-flow', 'flow-water', 'ST001', 1, 'ST001/card2-animated.svg'],
 ['积木调整', buildingAnimation, '#loose-block', 'steady-block', 'ST008', 2, 'ST008/card3-animated.svg'],
 ['朋友表达', feelingsAnimation, '#speech-dots', 'speech-appear', 'ST010', 3, 'ST010/card4-animated.svg'],
 ['检查书包', packingAnimation, '#checklist-marks', 'checks-appear', 'ST011', 3, 'ST011/card4-animated.svg'],
 ['分享一天', sharingDayAnimation, '#shared-memory', 'memory-appear', 'ST012', 2, 'ST012/st012-evening-animated.svg'],
] as const) {
 test(`${name}样片只播放一次并支持减少动态效果`, async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'}); await page.goto(url);
  const element=page.locator(selector); await expect(element).toHaveCount(1);
  expect(await element.evaluate(el=>getComputedStyle(el).animationName)).toBe(animationName);
  expect(await element.evaluate(el=>getComputedStyle(el).animationIterationCount)).toBe('1');
  await page.emulateMedia({reducedMotion:'reduce'});
  expect(await element.evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
  expect(await element.evaluate(el=>getComputedStyle(el).opacity)).toBe('1');
  await page.goto(`${generalPreview}#${course}`);
  for (let i=0;i<steps;i++) await page.getByRole('button',{name:'下一幅'}).click();
  await expect(page.locator('#scene')).toHaveAttribute('src',source);
  await expect.poll(()=>page.locator('#scene').evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 });
}
test('种花动画由用户切换，发芽帧表达时间经过', async ({page}) => {
 await page.setViewportSize({width:320,height:700}); await page.goto(preview);
 for (let i=0;i<3;i++) await page.getByRole('button',{name:'下一幅'}).click();
 await expect(page.locator('#scene')).toHaveAttribute('src','card4-animated.svg');
 await expect(page.locator('#caption')).toContainText('过了一些日子');
 await expect(page.getByRole('button',{name:'下一幅'})).toBeDisabled();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('button',{name:'从头看'}).click(); await expect(page.locator('#scene')).toHaveAttribute('src','card1.svg');
});
test('通用故事预览中的种花也使用发芽动画并说明时间经过', async ({page}) => {
 await page.goto(`${generalPreview}#ST002`);
 for (let i=0;i<3;i++) await page.getByRole('button',{name:'下一幅'}).click();
 await expect(page.locator('#scene')).toHaveAttribute('src','ST002/card4-animated.svg');
 await expect(page.locator('#caption')).toContainText('过了一些日子');
 await expect.poll(()=>page.locator('#scene').evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
});
for (let n=1;n<=12;n++) {
 const id=`ST${String(n).padStart(3,'0')}`;
 test(`${id} 所有分镜在手机宽度可加载`, async ({page}) => {
  await page.setViewportSize({width:320,height:700}); await page.goto(`${generalPreview}#${id}`);
  const image=page.locator('#scene'), next=page.getByRole('button',{name:'下一幅'});
  for (let count=0;count<4;count++) {
   await expect.poll(()=>image.evaluate(el=>{ const img=el as HTMLImageElement; return img.complete && img.naturalWidth > 0; })).toBe(true);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   if (await next.isDisabled()) break;
   await next.click();
  }
  await expect(next).toBeDisabled();
 });
}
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
 await expect(course.getByRole('link',{name:'播放分镜动画样片'})).toHaveAttribute('href','story-preview.html#STR001');
});
test('独立复述样片手动按固定顺序展示三幅图', async ({page}) => {
 await page.setViewportSize({width:320,height:700});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto(`${generalPreview}#STR001`);
 await expect(page.getByRole('heading',{name:'讲讲小朋友的一天'})).toBeVisible();
 for (const [i, caption] of ['早上和家长出门','白天和朋友游戏','晚上回家分享'].entries()) {
  await expect(page.locator('#caption')).toHaveText(caption);
  await expect(page.locator('#progress')).toHaveText(`第 ${i + 1} 幅，共 3 幅`);
  await expect.poll(()=>page.locator('#scene').evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if (i < 2) await page.getByRole('button',{name:'下一幅'}).click();
 }
 await expect(page.getByRole('button',{name:'下一幅'})).toBeDisabled();
 await expect(page.locator('audio')).toHaveCount(0);
});
