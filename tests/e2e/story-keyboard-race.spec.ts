import { expect, test } from '../fixtures/child/test';
import { installChildFixtures } from '../fixtures/child/bundle';
import { gotoAfterSettling } from '../fixtures/settled-navigation';

for (const key of ['Space','Enter']) test(`按住 ${key} 自动重复时保持拿起，松开后才接受下一次放下`, async ({page}) => {
 await page.setViewportSize({width:1024,height:900});
 await installChildFixtures(page,['ST001']);await gotoAfterSettling(page,'/child/exercise/story');
 const cards=page.getByRole('listitem');await expect(cards).toHaveCount(4);
 const name=await cards.first().getByRole('img').getAttribute('alt');
 const secondName=await cards.nth(1).getByRole('img').getAttribute('alt');
 if(!name || !secondName)throw new Error('故事卡片缺少描述');
 const handle=cards.first().getByRole('button',{name:/拖动/});await handle.focus();
 await page.keyboard.down(key);await expect(handle).toHaveAttribute('aria-pressed','true');
 await page.keyboard.down(key);await expect(handle).toHaveAttribute('aria-pressed','true');
 await page.keyboard.press('ArrowRight');
 const target=cards.nth(1).getByRole('button',{name:/拖动/});await expect(target).toBeFocused();
 await page.keyboard.down(key);await expect(target).toHaveAttribute('aria-pressed','true');
 await expect(cards.first().getByRole('img')).toHaveAttribute('alt',name);
 await page.keyboard.up(key);await page.keyboard.press(key);
 await expect(cards.first().getByRole('img')).toHaveAttribute('alt',secondName);
 await expect(cards.nth(1).getByRole('img')).toHaveAttribute('alt',name);
 await expect(cards.nth(1).getByRole('button',{name:/拖动/})).toBeFocused();
});

test('取消后立即重新拿起时方向键移动故事卡片', async ({page}) => {
 await page.setViewportSize({width:375,height:900});
 await page.addInitScript(() => {
  // Delay the upstream sensor's deferred listener to reproduce the original lost-key window.
  const original=window.setTimeout;
  Object.defineProperty(window, 'setTimeout', { configurable:true, writable:true, value:(handler:TimerHandler, timeout?:number, ...args:unknown[]) => original(handler,typeof handler === 'function' && String(handler).includes('this.listeners.add') ? 250 : timeout,...args) });
  window.addEventListener('keydown', event => {
   if (event.code === 'ArrowDown') document.documentElement.dataset.storyKeyPrevented = String(event.defaultPrevented);
  });
 });
 await installChildFixtures(page, ['ST001']); await gotoAfterSettling(page, '/child/exercise/story');
 const items=page.getByRole('listitem'); await expect(items).toHaveCount(4);
 const card=items.nth(1); const name=await card.getByRole('img').getAttribute('alt');
 await card.getByRole('button',{name:/上移/}).click();
 const handle=items.first().getByRole('button',{name:/拖动/});
 await expect(handle).toBeEnabled();
 await handle.focus(); await handle.press('Space');
 await expect(page.getByRole('status').filter({hasText:'已拿起'})).toBeVisible();
 await handle.press('Escape');
 await expect(page.getByRole('status').filter({hasText:'已取消移动'})).toBeVisible();
 await handle.press('Space'); await expect(handle).toHaveAttribute('aria-pressed','true');
 await page.keyboard.press('ArrowDown');
 await expect(page.locator('html')).toHaveAttribute('data-story-key-prevented','true');
 await expect(page.getByRole('status').filter({hasText:'将移到第 2 张'})).toHaveCount(1);
 await page.keyboard.press('ArrowDown');
 await expect(page.getByRole('status').filter({hasText:'将移到第 3 张'})).toHaveCount(1);
 await expect(items.nth(2).getByRole('button',{name:/拖动/})).toBeFocused();
 await expect.poll(async () => items.nth(2).evaluate(element => {const rect=element.getBoundingClientRect();return rect.top < innerHeight && rect.bottom > 0;})).toBe(true);
 await page.keyboard.press('Space');
 await expect(items.nth(2).getByRole('img')).toHaveAttribute('alt',name!);
 await expect(items.nth(2).getByRole('button',{name:/拖动/})).toBeFocused();
});

test('连续方向键与立即放下按顺序处理并滚动到目标', async ({page}) => {
 await page.setViewportSize({width:375,height:450});
 await installChildFixtures(page, ['ST001']); await gotoAfterSettling(page, '/child/exercise/story');
 const cards=page.getByRole('listitem'); await expect(cards).toHaveCount(4);
 const name=await cards.first().getByRole('img').getAttribute('alt');
 const handle=cards.first().getByRole('button',{name:/拖动/});
 await handle.focus(); await handle.press('Space'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Space');
 await expect(cards.nth(2).getByRole('img')).toHaveAttribute('alt',name!);
 await expect.poll(async () => cards.nth(2).evaluate(element => {const rect=element.getBoundingClientRect();return rect.top < innerHeight && rect.bottom > 0;})).toBe(true);
});

test('连续移动后可用 Escape 取消', async ({page}) => {
 await page.setViewportSize({width:375,height:450});
 await installChildFixtures(page, ['ST001']); await gotoAfterSettling(page, '/child/exercise/story');
 const cards=page.getByRole('listitem'); await expect(cards).toHaveCount(4);
 const original=await cards.first().getByRole('img').getAttribute('alt');
 const handle=cards.first().getByRole('button',{name:/拖动/});
 await handle.focus(); await handle.press('Space'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Escape');
 await expect(page.getByRole('status').filter({hasText:'已取消移动'})).toHaveCount(1);
 await expect(cards.first().getByRole('img')).toHaveAttribute('alt',original!);
 await expect(handle).toBeFocused();
});

test('内部滚动区域中的目标和焦点保持可见', async ({page}) => {
 await page.setViewportSize({width:375,height:900});
 await installChildFixtures(page, ['ST001']); await gotoAfterSettling(page, '/child/exercise/story');
 const container=page.locator('[data-required-images]');
 await container.evaluate(element=>{element.style.maxHeight='300px';element.style.overflow='auto';});
 const cards=page.getByRole('listitem'); await expect(cards).toHaveCount(4);
 const original=await cards.first().getByRole('img').getAttribute('alt');
 const handle=cards.first().getByRole('button',{name:/拖动/}); await handle.focus(); await handle.press('Space');
 await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
 const focused=cards.nth(2).getByRole('button',{name:/拖动/}); await expect(focused).toBeFocused();
 await expect.poll(()=>container.evaluate(element=>element.scrollTop)).toBeGreaterThan(0);
 await page.keyboard.press('Escape'); await expect(cards.first().getByRole('img')).toHaveAttribute('alt',original!);
 await expect(cards.first().getByRole('button',{name:/拖动/})).toBeFocused();
});

test('页面隐藏时取消键盘排序且不改变原顺序', async ({page}) => {
 await installChildFixtures(page, ['ST001']); await gotoAfterSettling(page, '/child/exercise/story');
 const cards=page.getByRole('listitem'); await expect(cards).toHaveCount(4);
 const original=await cards.first().getByRole('img').getAttribute('alt');
 const handle=cards.first().getByRole('button',{name:/拖动/}); await handle.focus(); await handle.press('Space');
 await page.keyboard.press('ArrowDown');
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
 await expect(page.getByRole('status').filter({hasText:'已取消移动'})).toHaveCount(1);
 await expect(cards.first().getByRole('img')).toHaveAttribute('alt',original!);
 await expect(page.locator('li button[aria-pressed="true"]')).toHaveCount(0);
});
