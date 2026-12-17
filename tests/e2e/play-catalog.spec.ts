import { expect, test } from '@playwright/test';

test('玩一玩首页可进入专注力游戏清单，清单展示 30 项及五项信息', async ({ page }) => {
  await page.goto('/child/play');
  await page.getByRole('link', { name: '查看清单 →' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  await expect(page.getByRole('heading', { level: 1, name: '专注力游戏清单' })).toBeVisible();

  const list = page.getByRole('list', { name: '专注力游戏选题' });
  await expect(list.getByRole('listitem')).toHaveCount(30);
  const first = list.getByRole('listitem').first();
  await expect(first.getByRole('heading', { name: '冰块舒尔特' })).toBeVisible();
  for (const label of ['训练重点', '预计时长', '适合场景']) {
    await expect(first.getByText(label, { exact: true })).toBeVisible();
  }
  await expect(first.getByText('在冰封的数字方块中按 1→N 顺序点击，逐级放大网格')).toBeVisible();
  await expect(first.getByText('60-90 秒')).toBeVisible();
  await expect(first.getByText('做题时容易漏看，想练按顺序逐个找')).toBeVisible();
});

test('按训练方向筛选后只显示该方向的选题', async ({ page }) => {
  await page.goto('/child/play/games');
  const list = page.getByRole('list', { name: '专注力游戏选题' });
  const memory = page.getByRole('button', { name: '工作记忆 6' });
  await memory.click();
  await expect(list.getByRole('listitem')).toHaveCount(6);
  await expect(page.getByRole('status')).toContainText('共 6 项');
  await expect(memory).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /^全部/ }).click();
  await expect(list.getByRole('listitem')).toHaveCount(30);
});

test('清单中的可玩入口能进入对应小游戏', async ({ page }) => {
  await page.goto('/child/play/games');
  const playable = page.getByRole('region', { name: '现在就能玩' });
  const links = playable.getByRole('link');
  await expect(links).toHaveCount(32);
  for (const title of ['数字小侦探', '火眼金睛', '记忆翻翻乐', '冰块舒尔特', '倒序舒尔特', '残影舒尔特', '数字划消·找 8', '形近字划消', '找不同·像素侦探', '红绿灯·反应刹车', '急刹车·Stop-Signal', '萤火虫追踪', '嘈杂教室·找目标', '接住小球·视觉追踪', '格子亮了·记忆矩阵', '荷叶序列·青蛙跳', '倒着跳·逆序复现', '闪烁舒尔特·捕光', '双流小侦探·n-back', '色词大作战·Stroop', '反转 Stroop·读字', '颜色 / 形状裁判', '整理书包·多维分类', '找规律·数字接龙', '听数报数·数字捕获', '听词做动作·规则反转', '声音在哪里·听声辨位', '节奏模仿·拍手复刻', '限时拼图·碎片复原', '迷宫寻宝', '数字迷宫·按序通路', '专注小树·番茄钟']) {
    await expect(links.filter({ hasText: title })).toHaveCount(1);
  }
  await expect(playable.getByRole('link', { name: /冰块舒尔特/ })).toHaveAttribute('href', /^\/child\/play\/a1\/?$/);
  await playable.getByRole('link', { name: /数字小侦探/ }).click();
  await expect(page.getByRole('heading', { name: '数字小侦探' })).toBeVisible();
});
