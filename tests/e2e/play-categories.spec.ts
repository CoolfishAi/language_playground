import { expect, test } from '@playwright/test';

test('玩一玩首页按训练方向分成七个分区，全部游戏仍在卡片中', async ({ page }) => {
  await page.goto('/child/play');
  await expect(page.getByRole('heading', { level: 1, name: '玩一玩' })).toBeVisible();

  const groups = page.locator('section[data-play-category]');
  await expect(groups).toHaveCount(7);

  for (const title of ['先热身', '找一找小学家', '专心小卫士', '记忆小高手', '刹得住小司机', '竖起小耳朵', '小小规划师']) {
    await expect(page.getByRole('heading', { level: 2, name: title })).toBeVisible();
  }

  const cards = page.getByRole('link', { name: /开始玩/ });
  await expect(cards).toHaveCount(32);
  for (const title of ['数字小侦探', '冰块舒尔特', '红绿灯·反应刹车', '格子亮了·记忆矩阵', '听数报数·数字捕获', '限时拼图·碎片复原']) {
    await expect(cards.filter({ hasText: title })).toHaveCount(1);
  }
});

test('分类速览锚点可跳转到对应分区', async ({ page }) => {
  await page.goto('/child/play');
  const nav = page.getByRole('navigation', { name: '游戏分类速览' });
  await expect(nav.getByRole('link')).toHaveCount(7);
  await nav.getByRole('link', { name: '记忆小高手' }).click();
  await expect(page).toHaveURL(/#memory$/);
  await expect(page.getByRole('heading', { level: 2, name: '记忆小高手' })).toBeInViewport();
});
