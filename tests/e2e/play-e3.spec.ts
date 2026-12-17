import { expect, test, type Page } from '@playwright/test';

const resultOf = (page: Page) => page.getByRole('region', { name: '听声辨位结果' });
const recordOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_e3') ?? '{}'));

async function startWithHeadphones(page: Page): Promise<void> {
  await page.getByRole('button', { name: /开始听声/ }).click();
  const dialog = page.getByRole('dialog', { name: '耳机检查' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: '检测到耳机设备' })).toBeVisible();
  await dialog.getByRole('button', { name: '我已戴耳机，开始' }).click();
}

test('清单中的 E3 卡片可进入听声辨位', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '声音在哪里·听声辨位' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/e3\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '声音在哪里·听声辨位' })).toBeVisible();
  await expect(page.getByText('手机外放会让左右、前后失真', { exact: false })).toBeVisible();
});

test('E3 开始前检查耳机，未检测到时仍允许继续', async ({ page }) => {
  await page.goto('/child/play/e3');
  await page.getByRole('button', { name: /开始听声/ }).click();
  const dialog = page.getByRole('dialog', { name: '耳机检查' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: '没有检测到耳机' })).toBeVisible();
  await dialog.getByRole('button', { name: '返回说明' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { name: '声音在哪里·听声辨位' })).toBeVisible();
});

test('E3 自动作答到时结算，方向快捷键与结果正确', async ({ page }) => {
  await page.goto('/child/play/e3?level=0&seconds=4&precision=90&trial=1000&noise=0&mute=1&headphones=1&autosolve=1');
  await startWithHeadphones(page);
  const playing = page.getByRole('region', { name: '听声辨位阶段' });
  await expect(playing).toBeVisible();
  await expect(playing).toHaveAttribute('data-e3-mode', 'stereo');
  await expect(resultOf(page)).toBeVisible({ timeout: 20_000 });
  await expect(resultOf(page)).toHaveAttribute('data-e3-accuracy', '1');
  await expect(resultOf(page)).toHaveAttribute('data-e3-correct', '4');
  const record = await recordOf(page);
  expect(record.gameId).toBe('E3');
  expect(record.recentAccuracy).toEqual([1]);
});

test('E3 手动拖指针并点听到了会给出方向反馈', async ({ page }) => {
  await page.goto('/child/play/e3?level=0&seconds=10&precision=90&trial=2000&noise=0&mute=1&headphones=1');
  await startWithHeadphones(page);
  const playing = page.getByRole('region', { name: '听声辨位阶段' });
  await playing.getByRole('button', { name: '前', exact: true }).click();
  await playing.getByRole('button', { name: '听到了' }).click();
  await expect(playing.getByRole('status')).toContainText('方');
  await expect(playing.getByRole('status')).toHaveAttribute('data-correct');
});

test('E3 中途退出记录 exit，不写入近期成绩', async ({ page }) => {
  await page.goto('/child/play/e3?level=0&seconds=10&noise=0&mute=1&headphones=1');
  await startWithHeadphones(page);
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('E3 在 320px 下方位快捷键不小于 48px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/child/play/e3?level=0&seconds=10&noise=0&mute=1&headphones=1');
  await startWithHeadphones(page);
  const shortcuts = page.getByRole('group', { name: '方位快捷键' });
  for (const box of await shortcuts.getByRole('button').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()))) {
    expect(box.width).toBeGreaterThanOrEqual(48);
    expect(box.height).toBeGreaterThanOrEqual(48);
  }
});
