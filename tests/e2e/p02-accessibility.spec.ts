import { openCompletion } from '../fixtures/child/completion';
import { solveParentGate } from '../fixtures/parent-gate';
import { gotoAfterSettling } from '../fixtures/settled-navigation';
import { expect, test } from '../fixtures/child/test';
import { installChildFixtures } from '../fixtures/child/bundle';
import type { Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';

async function controlInventory(page: Page) {
 return page.locator('a,button,input,select,textarea,summary').evaluateAll(elements=>elements.filter(el=>el.getClientRects().length).map(el=>{
  const target=el.matches('input[type="checkbox"]') ? el.closest('label') ?? el : el;
  const box=target.getBoundingClientRect();
  const labels=el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement ? [...el.labels ?? []].map(label=>label.textContent).join(' ') : '';
  return {tag:el.tagName,name:el.getAttribute('aria-label') || labels || el.textContent?.trim() || '',width:box.width,height:box.height};
 }));
}

test('音频加载结束后键盘焦点回到同一播放按钮，可直接暂停', async ({page,fixtureMedia})=>{
 // Keep the short synthetic tone playing while focus is inspected under CPU contention.
 await page.addInitScript(()=>{const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){this.loop=true;return play.call(this);};});
 await installChildFixtures(page,['L001']);
 const release=fixtureMedia.hold('/fixture/tone.mp3');
 try {
  await gotoAfterSettling(page, '/child/exercise/listen'); const play=page.getByRole('button',{name:'播放音频',exact:true});
  await play.focus(); await play.press('Enter'); // M33：加载中可点击取消（映射 pause），不再禁用
  await expect(page.getByRole('button',{name:'音频加载中',exact:true})).toBeEnabled(); release();
  const pause=page.getByRole('button',{name:'暂停音频',exact:true}); await expect(pause).toBeVisible(); expect(await pause.evaluate(el=>el===document.activeElement)).toBe(true);
  await pause.press('Enter'); await expect(page.getByRole('button',{name:'继续播放音频',exact:true})).toBeFocused();
 } finally { release(); }
});

test('提示弹窗播报并隔离焦点，关闭后保留提示与重试反馈', async ({ page }) => {
 await installChildFixtures(page, ['L001']); await gotoAfterSettling(page, '/child/exercise/listen');
 const hint = page.getByRole('button', {name:'提示',exact:true});
 await hint.focus(); await hint.press('Enter');
 const dialog=page.getByRole('dialog',{name:'芽芽的小提示'});
 await expect(dialog).toBeVisible(); await expect(dialog.getByRole('heading',{name:'芽芽的小提示'})).toBeFocused();
 await expect(dialog.getByRole('status')).toContainText('小提示');
 await dialog.getByRole('button',{name:'我再试试'}).click(); await expect(hint).toBeFocused();
 await hint.press('Enter'); await dialog.getByRole('button',{name:'我再试试'}).click(); await expect(hint).toBeFocused();
 await hint.press('Enter'); await dialog.getByRole('button',{name:'我再试试'}).click();
 await expect(page.getByRole('heading',{name:'请找到小猫',exact:true})).toBeFocused();
 await page.getByRole('button', {name:'小狗',exact:true}).click();
 await expect(page.getByRole('status').filter({hasText:'再试一次吧！'})).toBeVisible();
});

// 200% 缩放的等效语义 = 布局视口减半（真实浏览器 Ctrl+zoom 同样缩小 CSS viewport）
for (const settings of [{width:375,height:812,zoom:100},{width:768,height:1024,zoom:100},{width:720,height:1024,zoom:200}]) {
 test(`核心页面与九题型的触摸目标、名称和布局 ${settings.width}px ${settings.zoom}%`, async ({page}, info)=>{
  test.setTimeout(90_000); // 遍历核心页面与九题型，并发下 30s 不足
  await page.setViewportSize(settings);
  const inventory: {label:string;controls:Awaited<ReturnType<typeof controlInventory>>}[]=[];
  const inspect=async(label:string)=>{
   const controls=await controlInventory(page); expect(controls.length).toBeGreaterThan(0);
   expect(controls.filter(c=>c.width<48 || c.height<48),label).toEqual([]);
   expect(controls.filter(c=>!c.name),label).toEqual([]);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label).toBe(true);
   inventory.push({label,controls});
  };
  const visit=async(path:string)=>{
   await gotoAfterSettling(page, path); await page.getByRole('heading').first().waitFor();
  };
  await visit('/child'); await inspect('儿童首页');
  for (const moduleId of ['listen','speak','story']) { await visit(`/child/module/${moduleId}`); await expect(page.getByRole('button',{name:'开始新游戏 →'})).toBeVisible(); await inspect(`${moduleId}模块首页`); }
  for (const [id,moduleId] of [['L001','listen'],['L019','listen'],['LA001','listen'],['S001','speak'],['S009','speak'],['S014','speak'],['S019','speak'],['ST001','story'],['STR001','story']]) {
   await installChildFixtures(page,[id]); await visit(`/child/exercise/${moduleId}?new=1`);
   await expect(page.getByRole('button',{name:'跳过',exact:true})).toBeVisible(); await inspect(id);
   if(id==='S001') { await page.getByRole('button',{name:'下一个问题'}).click(); await page.getByRole('button',{name:'参考表达',exact:true}).click(); await openCompletion(page); await expect(page.getByRole('button',{name:'独立完成',exact:true})).toBeEnabled(); await inspect('S001展开帮助'); }
   if(id==='ST001') await page.screenshot({path:info.outputPath('story-layout.png'),fullPage:true});
  }
  // Real demo completion supplies the result page and a nonempty parent history.
  await installChildFixtures(page,['L001']); await visit('/child/exercise/listen?new=1');
  await page.getByRole('button',{name:'小猫',exact:true}).click(); await page.getByRole('button',{name:'完成',exact:true}).click(); await page.getByRole('button',{name:'下一题',exact:true}).click();
  await expect(page.getByRole('heading',{name:'你完成啦！'})).toBeVisible();
  await inspect('结果页');
  await visit('/parent'); await inspect('家长确认');
  await solveParentGate(page); await page.getByRole('button',{name:'进入家长模式'}).click();
  await expect(page.getByRole('heading',{name:'今日概览',exact:true})).toBeVisible(); await inspect('家长概览');
  for (const [path,title] of [['plan','训练计划'],['history','训练历史'],['observation','家长观察'],['settings','设置']]) {
   await visit(`/parent/${path}`); await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible(); await inspect(title);
   if(path==='settings') await page.screenshot({path:info.outputPath('parent-settings.png'),fullPage:true});
  }
  const inventoryPath=info.outputPath('controls.json'); writeFileSync(inventoryPath,JSON.stringify(inventory,null,2));
  await info.attach('控件清单',{path:inventoryPath,contentType:'application/json'});
 });
}

for (const preference of ['system','parent'] as const) {
 test(`${preference}减少动态效果时排序仍可用且取消过渡`,async({page})=>{
  await installChildFixtures(page,['ST001']);
  if(preference==='system') await page.emulateMedia({reducedMotion:'reduce'});
  else {
   await gotoAfterSettling(page, '/parent/settings'); await solveParentGate(page); await page.getByRole('button',{name:'进入家长模式'}).click();
   await page.getByLabel('开启动画').uncheck(); await page.getByRole('button',{name:'保存设置'}).click(); await expect(page.getByText('设置已保存')).toBeVisible();
  }
  await gotoAfterSettling(page, '/child/exercise/story'); const items=page.getByRole('listitem'); await expect(items).toHaveCount(4);
  const description=await items.nth(1).getByRole('img').getAttribute('alt');
  await items.nth(1).getByRole('button',{name:/上移/}).click(); await expect(items.first().getByRole('img')).toHaveAttribute('alt',description!);
  expect(await items.evaluateAll(elements=>elements.every(el=>getComputedStyle(el).transitionDuration==='0s'))).toBe(true);
 });
}

test('确认、结算和下一题的键盘焦点沿当前训练流程前进', async ({ page }) => {
 await installChildFixtures(page, ['S001','S002']); await gotoAfterSettling(page, '/child/exercise/speak');
 await openCompletion(page); const confirm = page.getByRole('button',{name:'独立完成',exact:true}); await confirm.focus(); await confirm.press('Enter');
 const finish = page.getByRole('button',{name:'完成',exact:true}); await expect(finish).toBeFocused(); await finish.press('Enter');
 const next = page.getByRole('button',{name:'下一题',exact:true}); await expect(next).toBeFocused(); await next.press('Enter');
 await expect(page.getByRole('heading',{name:'小女孩在做什么？',exact:true})).toBeFocused();
});

test('故事按钮移动只播报当前位置并保留焦点，拖动说明和播报使用中文', async ({ page }) => {
  test.setTimeout(90_000); // 多步拖动+播报断言，并发下 30s 不足
 await page.setViewportSize({width:375,height:900});
 await installChildFixtures(page, ['ST001']); await gotoAfterSettling(page, '/child/exercise/story');
 const items = page.getByRole('listitem'); await expect(items).toHaveCount(4);
 const card = items.nth(1); const description = await card.getByRole('img').getAttribute('alt');
 const up = card.getByRole('button',{name:/上移/}); await up.focus(); await up.press('Enter');
 await expect(items.first().getByRole('button',{name:/下移/})).toBeFocused();
 await expect(page.getByRole('status').filter({hasText:`已将“${description}”移到第 1 张，共 4 张。`})).toHaveCount(1);
 const handle = items.first().getByRole('button',{name:/拖动/});
 const instructions = await handle.getAttribute('aria-describedby'); expect(instructions).toBeTruthy();
 await expect(page.locator(`[id="${instructions}"]`)).toContainText('空格键');
 await handle.focus(); await handle.press('Space');
 await expect(page.getByRole('status').filter({hasText:'已拿起'})).toContainText(description!);
 await handle.press('Escape');
 await expect(page.getByRole('status').filter({hasText:'已取消移动'})).toContainText(description!);
 await handle.press('Space'); await expect(handle).toHaveAttribute('aria-pressed','true');
 await page.keyboard.press('ArrowDown');
 await expect(page.getByRole('status').filter({hasText:'将移到第 2 张'})).toHaveCount(1);
 await page.keyboard.press('Space');
 await expect(items.nth(1).getByRole('img')).toHaveAttribute('alt',description!);
 await expect(page.getByRole('status').filter({hasText:`已将“${description}”移到第 2 张，共 4 张。`})).toHaveCount(1);
});

test('取消清除后返回原按钮，不清除记录也不丢失键盘位置', async ({page})=>{
 await gotoAfterSettling(page, '/parent/settings'); await solveParentGate(page); await page.getByRole('button',{name:'进入家长模式'}).click();
 const trigger=page.getByRole('button',{name:'清除本地数据',exact:true}); await trigger.focus(); await trigger.press('Enter');
 const cancel=page.getByRole('button',{name:'取消',exact:true}); await cancel.focus(); await cancel.press('Enter');
 await expect(trigger).toBeFocused(); await expect(page.getByRole('group',{name:'确认清除本地数据'})).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'设置',exact:true})).toBeVisible();
});

test('参考表达展开状态可查询，追问文本可播报', async ({ page }) => {
 await installChildFixtures(page, ['S001']); await gotoAfterSettling(page, '/child/exercise/speak');
 const example = page.getByRole('button',{name:'参考表达',exact:true});
 await expect(example).toHaveAttribute('aria-expanded','false');
 await example.click(); await expect(example).toHaveAttribute('aria-expanded','true');
 const target = await example.getAttribute('aria-controls'); expect(target).toBeTruthy();
 await expect(page.locator(`[id="${target}"]`)).toBeVisible();
 await page.getByRole('button',{name:'下一个问题',exact:true}).click();
 await expect(page.getByRole('status').filter({hasText:'小猫在哪里睡觉？'})).toBeVisible();
});

test('家长概览的全部记录入口至少48px且键盘焦点可见', async ({ page }) => {
 await gotoAfterSettling(page, '/parent'); await solveParentGate(page); await page.getByRole('button',{name:'进入家长模式'}).click();
 const link = page.getByRole('link',{name:'查看全部记录'}); await expect(link).toBeVisible();
 const box = await link.boundingBox(); expect(box!.height).toBeGreaterThanOrEqual(48); expect(box!.width).toBeGreaterThanOrEqual(48);
 await page.keyboard.press('Tab'); await link.focus(); await expect(link).toBeFocused();
 expect(await link.evaluate(el=>getComputedStyle(el).outlineStyle)).not.toBe('none');
});

// H9/P1-1：200% 缩放等效于布局视口减半（768→384、1440→720）；角标绝对定位后标题不被挤压
test('200% 缩放（等效视口减半）下主题卡角标不挤压标题', async ({ page }) => {
 await installChildFixtures(page, ['L001']);
 for (const width of [384, 720]) {
  await page.setViewportSize({ width, height: 900 });
  await gotoAfterSettling(page, '/child/module/listen');
  const card = page.locator('[data-topic-id="animal_recognition"]');
  await expect(card).toBeVisible();
  const badge = card.locator('[class*="topicCardBadge"]');
  const title = card.locator('[class*="topicCardTitle"]');
  const badgeBox = await badge.boundingBox();
  const titleBox = await title.boundingBox();
  expect(badgeBox!.y + badgeBox!.height, `${width}px 角标应完全在标题上方`).toBeLessThanOrEqual(titleBox!.y + 2);
  expect(titleBox!.height, `${width}px 标题保持单行不被角标挤压换行`).toBeLessThanOrEqual(34);
  expect(titleBox!.width, `${width}px 标题完整显示不截断`).toBeGreaterThanOrEqual(70);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}px 无横向溢出`).toBe(true);
 }
});
