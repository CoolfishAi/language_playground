import { recordCompletion } from '../fixtures/child/completion';
import { expect, test } from '../fixtures/child/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { exerciseSchema } from '../../src/lib/content/schema';
import type { Page } from '@playwright/test';
import { demoCourseSelectionSchema } from '../../src/lib/content/demo-bundle';
const demoSelection = demoCourseSelectionSchema.parse(JSON.parse(readFileSync('content/demo/courses.json','utf8')));
const story = exerciseSchema.array().parse(JSON.parse(readFileSync('content/question-bank/story.json', 'utf8')));
const speak = exerciseSchema.array().parse(JSON.parse(readFileSync('content/question-bank/speak.json', 'utf8')));
async function decodePictures(page: Page): Promise<void> {
 mkdirSync('output/qa/demo', { recursive: true });
 await expect(page.getByText('正在准备游戏…', { exact: true })).toHaveCount(0);
 for (const image of await page.locator('img').all()) {
  await image.scrollIntoViewIfNeeded();
  await image.evaluate(async element => { if (element instanceof HTMLImageElement) await element.decode(); });
 }
 await page.evaluate(() => window.scrollTo(0, 0));
}

test('草稿演示三模块完整结算、刷新恢复、家长历史和正式数据隔离', async ({ page }) => {
 await page.setViewportSize({ width: 375, height: 812 });
 const media: string[] = [];
 page.on('request', request => { if (/\.(mp3|wav|aac)(\?|$)/.test(request.url())) media.push(request.url()); });
 await page.goto('/demo');
 await expect(page.getByText('草稿演示', { exact: true })).toBeVisible();
 await page.getByRole('link', { name: /听一听/ }).click();
 await page.locator('a[data-demo-exercise="L001"]').click();
 await page.getByRole('button', { name: '小狗', exact: true }).click();
 await page.getByRole('button', { name: '再试一次', exact: true }).click();
 await page.getByRole('button', { name: '提示', exact: true }).click(); await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click();
 await expect(page.getByText('看看这三只小动物。', { exact: true })).toBeVisible();
 await page.reload();
 await expect(page.getByText('看看这三只小动物。', { exact: true })).toBeVisible();
 await expect(page.getByRole('button', { name: '播放音频' })).toHaveCount(1);
 mkdirSync('output/qa/demo', { recursive: true });
 await decodePictures(page);
 await page.screenshot({ path: 'output/qa/demo/listen-mobile.png', fullPage: true });
 await page.getByRole('button', { name: '小猫', exact: true }).click();
 await page.getByRole('button', { name: '完成', exact: true }).click();
 await expect(page.getByLabel('获得 1 颗星星')).toBeVisible();
 await page.getByRole('button', { name: '下一题' }).click();
 await expect(page.getByRole('heading', { name: '你完成啦！' })).toBeVisible();
 await page.getByRole('link', { name: '返回首页', exact: true }).click();

 await page.getByRole('link', { name: /说一说/ }).click();
 await page.locator('a[data-demo-exercise="S001"]').click();
 await page.getByRole('button', { name: '参考表达' }).click();
 const example = speak.find(question => question.id === 'S001')?.parentGuide.exampleAnswers.join('；');
 if (!example) throw new Error('Missing speak reference');
 await expect(page.getByText(example, { exact: true })).toBeVisible();
 await decodePictures(page);
 await page.screenshot({ path: 'output/qa/demo/speak-mobile.png', fullPage: true });
 await recordCompletion(page, '独立完成');
 await page.getByRole('button', { name: '完成', exact: true }).click();
 await page.getByRole('button', { name: '下一题' }).click();
 await expect(page.getByRole('heading', { name: '你完成啦！' })).toBeVisible();
 await page.getByRole('link', { name: '返回首页', exact: true }).click();

 await page.getByRole('link', { name: /讲故事/ }).click();
 await page.locator('a[data-demo-exercise="ST001"]').click();
 const cards = page.getByRole('listitem');
 await expect(cards).toHaveCount(4);
 for (let i = 0; i < 4; i++) {
  const id = `card${i + 1}`;
  for (let tries = 0; tries < 4; tries++) {
   const order = await cards.evaluateAll(elements => elements.map(element => element.getAttribute('data-card-id')));
   const position = order.indexOf(id);
   if (position === i) break;
   expect(position).toBeGreaterThan(i);
   await page.locator(`[data-card-id="${id}"] [data-direction="up"]`).click();
   await expect.poll(async () => (await cards.evaluateAll(elements => elements.map(element => element.getAttribute('data-card-id')))).indexOf(id)).toBe(position - 1);
  }
 }
 await page.getByRole('button', { name: '排好了' }).click();
 await page.getByRole('button', { name: '看示范故事' }).click();
 const storyQuestion = story.find(question => question.id === 'ST001');
 if (!storyQuestion || !('modelStory' in storyQuestion)) throw new Error('Missing story model');
 const model = storyQuestion.modelStory;
 await expect(page.getByText(model, { exact: true })).toBeVisible();
 await decodePictures(page);
 await page.screenshot({ path: 'output/qa/demo/story-mobile.png', fullPage: true });
 await recordCompletion(page, '独立完成');
 await page.getByRole('button', { name: '完成', exact: true }).click();
 await page.getByRole('button', { name: '下一题' }).click();
 await expect(page.getByRole('heading', { name: '你完成啦！' })).toBeVisible();
 await page.getByRole('link', { name: '返回首页', exact: true }).click();
 await expect(page.getByText(/今天完成 3 次.*3 颗星星/)).toBeVisible();

 await page.getByRole('link', { name: '家长入口' }).click();
 await page.getByLabel('3 + 4 = ?').fill('7');
 await page.getByRole('button', { name: '进入家长模式' }).click();
 await page.getByRole('link', { name: '训练历史', exact: true }).click();
 for (const id of ['L001', 'S001', 'ST001']) await expect(page.getByText(`题目 ${id}`, { exact: true })).toBeVisible();
 await expect(page.getByText('完成方式：示范后完成', { exact: true })).toHaveCount(2);
 await page.reload();
 await expect(page.getByText('题目 ST001', { exact: true })).toBeVisible();
 const databases = await page.evaluate(() => indexedDB.databases());
 expect(databases.map(db => db.name)).toContain('language-playground-demo');
 expect(databases.map(db => db.name)).not.toContain('language-playground');
 expect(media).toEqual([]);
});

test('女孩角色库和平板演示图片可加载且无页面横向溢出', async ({ page }) => {
 await page.setViewportSize({ width: 768, height: 1024 });
 await page.goto('/demo/library');
 await expect(page.getByRole('heading', { name: '人物与插画 UI 库' })).toBeVisible();
 const images = page.getByRole('img');
 await expect(images).toHaveCount(34);
 for (const image of await images.all()) {
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate(element => element instanceof HTMLImageElement && element.complete && element.naturalWidth > 0)).toBe(true);
 }
 expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
 mkdirSync('output/qa/demo', { recursive: true });
 await page.screenshot({ path: 'output/qa/demo/characters-tablet.png', fullPage: true });
 await page.goto('/demo/child/exercise/story');
 await expect(page.getByRole('listitem')).toHaveCount(4);
 await decodePictures(page);
 expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
 await page.screenshot({ path: 'output/qa/demo/story-tablet.png', fullPage: true });
});

for (const width of [375, 768]) {
 test(`家庭互动和全局插画在 ${width}px 完整展示且不裁切`, async ({ page }) => {
  await page.setViewportSize({ width, height: 1024 });
  await page.goto('/demo/library');
  for (const label of ['家庭互动场景', '全局 UI 插画']) {
   await page.getByRole('link', { name: label, exact: true }).click();
   const section = page.getByRole('region', { name: label, exact: true });
   await expect(section.getByRole('img')).toHaveCount(5);
   for (const picture of await section.getByRole('img').all()) {
    await picture.scrollIntoViewIfNeeded();
    await picture.evaluate(async element => { if (element instanceof HTMLImageElement) await element.decode(); });
    const ratio = await picture.evaluate(element => element.clientWidth / element.clientHeight);
    expect(ratio).toBeCloseTo(4 / 3, 1);
   }
   mkdirSync('output/qa/demo', { recursive: true });
   await section.screenshot({ path: `output/qa/demo/${label === '家庭互动场景' ? 'scenes' : 'ui-art'}-${width}.png` });
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto('/demo/child');
  await decodePictures(page);
  await expect(page.getByRole('link', { name: /听一听/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `output/qa/demo/welcome-${width}.png`, fullPage: true });
 });
 test(`家庭与幼儿园角色在 ${width}px 保留已知信息并展示待补资料`, async ({ page }) => {
  await page.setViewportSize({ width, height: 1024 });
  await page.goto('/demo/library');
  const family = page.getByRole('region', { name: '家庭成员', exact: true });
  const kindergarten = page.getByRole('region', { name: '幼儿园角色', exact: true });
  await page.getByRole('link', { name: '家庭成员', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#family$/);
  await expect(family.getByRole('img')).toHaveCount(6);
  for (const name of ['姐姐','爸爸','外婆','哥哥（尼尼）','外公']) await expect(family.getByRole('heading', { name, exact: true })).toBeVisible();
  for (const fact of ['10岁','小学五年级','38岁','职业：程序员','50多岁','情商高','为人亲切','小学一年级','平时话不多','对孩子们很好']) await expect(family.getByText(fact, { exact: true })).toBeVisible();
  await expect(kindergarten.getByRole('img')).toHaveCount(3);
  await expect(kindergarten.getByText('资料待补充：姓名、年龄、班级及其他具体信息。', { exact: true })).toHaveCount(3);
  mkdirSync('output/qa/demo', { recursive: true });
  for (const [id, section] of [['family', family], ['kindergarten', kindergarten]] as const) {
   for (const picture of await section.getByRole('img').all()) {
    await picture.scrollIntoViewIfNeeded();
    await picture.evaluate(async element => { if (element instanceof HTMLImageElement) await element.decode(); });
    const ratio = await picture.evaluate(element => element.getBoundingClientRect().width / element.getBoundingClientRect().height);
    expect(ratio).toBeCloseTo(4 / 3, 1);
   }
   await section.screenshot({ path: `output/qa/demo/${id}-${width}.png` });
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
 });
 test(`动物角色库在 ${width}px 可通过键盘进入且四幅漫画完整加载`, async ({ page }) => {
  await page.setViewportSize({ width, height: 1024 });
  await page.goto('/demo/library');
  const link = page.getByRole('link', { name: '动物角色', exact: true });
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/demo\/library#animals$/);
  const animals = page.getByRole('region', { name: '动物角色', exact: true });
  await expect(animals.getByRole('img')).toHaveCount(4);
  for (const name of ['小猫', '小狗', '小兔', '小猫 · 睡觉']) await expect(animals.getByRole('heading', { name, exact: true })).toBeVisible();
  for (const picture of await animals.getByRole('img').all()) {
   await picture.scrollIntoViewIfNeeded();
   await picture.evaluate(async element => { if (element instanceof HTMLImageElement) await element.decode(); });
   const dimensions = await picture.evaluate(element => ({ width: element.getBoundingClientRect().width, height: element.getBoundingClientRect().height }));
   expect(dimensions.width / dimensions.height).toBeCloseTo(4 / 3, 1);
   expect(decodeURIComponent(await picture.getAttribute('src') ?? '')).toContain('/assets/demo/');
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  mkdirSync('output/qa/demo', { recursive: true });
  await animals.screenshot({ path: `output/qa/demo/animals-${width}.png` });
 });
}

test('正式入口仍拒绝草稿，演示包不包含伪造语音或审核', async ({ page }) => {
 const normal = await page.request.get('/content/published.json');
 expect((await normal.json()).questions).toEqual([]);
 const demo = await page.request.get('/content/demo.json');
 const data = await demo.json();
 expect(data.kind).toBe('draft-demo');
 expect(data.questions).toHaveLength(demoSelection.exerciseIds.length);
 expect(data.questions.every((q: { status: string; review?: unknown }) => q.status === 'draft' && !q.review)).toBe(true);
 expect(Object.keys(data.manifest.audio)).toHaveLength(141);
 expect(Object.values(data.manifest.audio).every((audio) => typeof audio === 'object' && audio !== null && 'status' in audio && audio.status === 'draft')).toBe(true);
 await page.goto('/child/module/listen');
 await expect(page.getByRole('heading', { name: '这里的游戏还在准备中' })).toBeVisible();
});

async function sortCards(page: Page, count: number): Promise<void> {
 const cards = page.getByRole('listitem');
 for (let i = 0; i < count; i++) {
  const id = `card${i + 1}`;
  for (let tries = 0; tries < count; tries++) {
   const order = await cards.evaluateAll(elements => elements.map(element => element.getAttribute('data-card-id')));
   const position = order.indexOf(id);
   if (position === i) break;
   expect(position).toBeGreaterThan(i);
   await page.locator(`[data-card-id="${id}"] [data-direction="up"]`).click();
   await expect.poll(async () => (await cards.evaluateAll(elements => elements.map(element => element.getAttribute('data-card-id')))).indexOf(id)).toBe(position - 1);
  }
 }
}
async function settleAndReturn(page: Page): Promise<void> {
 await page.getByRole('button', { name: '完成', exact: true }).click();
 await expect(page.getByRole('status').filter({ hasText: '你完成了这一题！' })).toBeVisible();
 await page.getByRole('button', { name: '下一题' }).click();
 await expect(page.getByRole('heading', { name: '你完成啦！' })).toBeVisible();
 await page.getByRole('link', { name: '返回首页', exact: true }).click();
}

test('新主题跳绳、动作表达和穿鞋出门可独立完成并保留原级别', async ({ page }) => {
 await page.setViewportSize({ width: 375, height: 812 });
 await page.goto('/demo/library');
 await page.getByText('查看全部 70 个主题', { exact: true }).click();
 await expect(page.locator('a[data-demo-exercise="L009"]')).toContainText('L2');
 await page.locator('a[data-demo-exercise="L009"]').click();
 await expect(page.getByRole('heading', { name: '找出正在跳绳的小女孩' })).toBeVisible();
 await page.reload();
 await decodePictures(page);
 await page.screenshot({ path: 'output/qa/demo/jump-mobile.png', fullPage: true });
 await page.getByRole('button', { name: '跳绳', exact: true }).click();
 await settleAndReturn(page);
 await page.getByRole('link', { name: /听一听/ }).click();
 await expect(page.getByLabel('当前关卡')).toContainText('L1');
 await page.goto('/demo/child/module/speak');
 await page.locator('a[data-demo-exercise="S002"]').click();
 await expect(page.getByRole('heading', { name: '小女孩在做什么？' })).toBeVisible();
 await decodePictures(page);
 await page.screenshot({ path: 'output/qa/demo/action-mobile.png', fullPage: true });
 await recordCompletion(page, '独立完成');
 await settleAndReturn(page);
 await page.goto('/demo/child/module/story');
 await page.locator('a[data-demo-exercise="ST003"]').click();
 await expect(page.getByRole('listitem')).toHaveCount(3);
 await sortCards(page, 3);
 await page.getByRole('button', { name: '排好了' }).click();
 await page.getByRole('button', { name: '看示范故事' }).click();
 const question = story.find(q => q.id === 'ST003');
 if (!question || !('modelStory' in question)) throw new Error('Missing model');
 await expect(page.getByText(question.modelStory, { exact: true })).toBeVisible();
 await decodePictures(page);
 await page.screenshot({ path: 'output/qa/demo/shoes-mobile.png', fullPage: true });
 expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
 await recordCompletion(page, '示范后完成');
 await settleAndReturn(page);
 await expect(page.getByText(/今天完成 3 次.*3 颗星星/)).toBeVisible();
 await page.getByRole('link', { name: '家长入口' }).click();
 await page.getByLabel('3 + 4 = ?').fill('7');
 await page.getByRole('button', { name: '进入家长模式' }).click();
 await page.getByRole('link', { name: '训练历史', exact: true }).click();
 for (const id of ['L009','S002','ST003']) await expect(page.getByText(`题目 ${id}`, { exact: true })).toBeVisible();
});

test('连续演示保留完整级别流程，下一题刷新后仍可完成', async ({ page }) => {
 const firstQuestion = speak.find(question => question.id === 'S001');
 if (!firstQuestion) throw new Error('Missing first speak theme');
 await page.goto('/demo/child/module/speak');
 await page.getByRole('button', { name: '开始新游戏 →' }).click();
 await expect(page.getByRole('heading', { name: firstQuestion.prompt.text })).toBeVisible();
 await recordCompletion(page, '独立完成');
 await page.getByRole('button', { name: '完成', exact: true }).click();
 await page.getByRole('button', { name: '下一题' }).click();
 await expect(page.getByRole('heading', { name: '小女孩在做什么？' })).toBeVisible();
 await page.reload();
 await expect(page.getByRole('heading', { name: '小女孩在做什么？' })).toBeVisible();
 await recordCompletion(page, '独立完成');
 await page.getByRole('button', { name: '完成', exact: true }).click();
 await page.getByRole('button', { name: '下一题' }).click();
 const thirdQuestion = speak.find(question => question.id === 'S003');
 if (!thirdQuestion) throw new Error('Missing third speak theme');
 await expect(page.getByRole('heading', { name: thirdQuestion.prompt.text })).toBeVisible();
 await recordCompletion(page, '独立完成');
 await settleAndReturn(page);
 await expect(page.getByText(/今天完成 1 次.*3 颗星星/)).toBeVisible();
});


test('逐题加载当前漫画批次，所有图片真实解码且不回退 SVG', async ({ page }) => {
 test.setTimeout(180000);
 const response = await page.request.get('/content/demo.json');
 const bundle = await response.json();
 expect(bundle.questions.map((q: { id: string }) => q.id)).toEqual(demoSelection.exerciseIds);
 for (const question of bundle.questions) {
  await page.goto(`/demo/child/exercise/${question.id}?module=${question.moduleId}&new=1&single=1`);
  await expect(page.getByRole('heading', { name: question.prompt.text, exact: true })).toBeVisible();
  // Functional SVG icons are permitted; every required teaching image must remain a real comic.
  const pictures = page.locator('main [data-required-images] img');
  expect(await pictures.count()).toBeGreaterThan(0);
  for (const picture of await pictures.all()) {
   await picture.scrollIntoViewIfNeeded();
   await picture.evaluate(async element => { if (element instanceof HTMLImageElement) await element.decode(); });
   expect(decodeURIComponent(await picture.getAttribute('src') ?? '')).toContain('/assets/demo/');
   expect(decodeURIComponent(await picture.getAttribute('src') ?? '')).not.toContain('.svg');
  }
 }
});
