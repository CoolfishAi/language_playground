import { expect, test } from '../fixtures/child/test';
import { solveParentGate } from '../fixtures/parent-gate';
import { installChildFixtures } from '../fixtures/child/bundle';

test('故事排序可用键盘按钮操作且焦点可见', async ({page}, info) => {
 await installChildFixtures(page, ['ST001']); await page.goto('/child/exercise/story');
 const items=page.getByRole('listitem'); await expect(items).toHaveCount(4);
 const moved=await items.nth(1).getByRole('img').getAttribute('alt'); const button=items.nth(1).getByRole('button',{name:/上移/});
 await button.focus(); await expect(button).toBeFocused();
 const focus=await button.evaluate(el=>{const style=getComputedStyle(el);return {style:style.outlineStyle,width:parseFloat(style.outlineWidth)};});
 await page.screenshot({path:`output/qa/${info.project.name}-keyboard-focus.png`,fullPage:true});
 expect(focus.style).not.toBe('none'); expect(focus.width).toBeGreaterThan(0);
 await button.press('Enter'); await expect(items.first().getByRole('img')).toHaveAttribute('alt',moved ?? '');
});

test('首页模块入口的可访问名称包含可见 CTA', async ({page}) => {
 await page.goto('/child');
 await expect(page.getByRole('link', {name:/进入游戏/}).first()).toBeVisible();
});

test('系统减少动态效果与家长关闭动画均作用于奖励', async ({page}, info) => {
 await page.emulateMedia({reducedMotion:'reduce'}); await installChildFixtures(page,['L001']);
 await page.goto('/child/exercise/listen'); await page.getByRole('button',{name:'小猫'}).click(); await page.getByRole('button',{name:'完成'}).click();
 const reward=page.getByRole('img',{name:'获得 1 颗星星'}); await expect(reward).toBeVisible();
 expect(await reward.locator('span').first().evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
 await page.screenshot({path:`output/qa/${info.project.name}-reduced-motion.png`,fullPage:true});
 await page.goto('/parent/settings'); await solveParentGate(page); await page.getByRole('button',{name:'进入家长模式'}).click();
 await page.getByLabel('开启动画').uncheck(); await page.getByRole('button',{name:'保存设置'}).click(); await expect(page.getByText('设置已保存')).toBeVisible();
 await page.emulateMedia({reducedMotion:'no-preference'}); await page.goto('/child/module/listen'); await page.getByRole('button',{name:'开始新游戏 →'}).click();
 await page.getByRole('button',{name:'小猫'}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img',{name:'获得 1 颗星星'})).toHaveAttribute('data-motion','off');
 expect(await page.getByRole('img',{name:'获得 1 颗星星'}).locator('span').first().evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
});
