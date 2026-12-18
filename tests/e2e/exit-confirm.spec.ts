import { expect, test } from '../fixtures/child/test';
import { installChildFixtures } from '../fixtures/child/bundle';

test('退出弹窗隔离背景、恢复焦点并保存进度', async ({page},testInfo) => {
 await page.setViewportSize({width:375,height:800});
 await installChildFixtures(page,['L001']);
 await page.goto('/child/exercise/listen');
 const hint=page.getByRole('button',{name:'提示',exact:true});
 await hint.click(); await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click(); await expect(page.getByLabel('小提示')).toBeVisible();
 const back=page.getByRole('link',{name:'← 返回'});
 await back.focus(); await back.press('Enter');
 let dialog=page.getByRole('dialog',{name:'要休息一下吗？'});
 await expect(dialog).toBeVisible();
 await expect(dialog.getByRole('button',{name:'关闭'})).toBeFocused();
 expect(await dialog.evaluate(el=>(el as HTMLDialogElement).matches(':modal'))).toBe(true);
 for(let i=0;i<4;i++) { await page.keyboard.press('Tab'); expect(await dialog.evaluate(el=>el.contains(document.activeElement) || document.activeElement===document.body)).toBe(true); }
 // A stable scrollbar gutter reduces the root's layout box even when innerWidth/clientWidth include it.
 const layout=await page.evaluate(()=>{const root=document.documentElement.getBoundingClientRect();return {left:root.left,width:root.width,right:root.right};});
 const box=await dialog.boundingBox();expect(box).toBeTruthy();if(!box)throw new Error('Missing dialog bounds');
 expect(box.x).toBeGreaterThanOrEqual(layout.left);expect(box.x+box.width).toBeLessThanOrEqual(layout.right);
 expect(Math.abs(box.x+box.width/2-(layout.left+layout.width/2))).toBeLessThan(2);
 await page.screenshot({path:testInfo.outputPath('exit-dialog.png')});
 await page.keyboard.press('Escape');
 await expect(dialog).toBeHidden(); await expect(back).toBeFocused();
 await back.press('Enter'); dialog=page.getByRole('dialog',{name:'要休息一下吗？'});
 await dialog.getByRole('button',{name:'保存并退出'}).click();
 await expect(page).toHaveURL(/\/child\/?$/);
 await page.getByRole('link',{name:/听一听/}).click();
 await page.getByRole('link',{name:'继续上次游戏 →'}).click();
 await expect(page.getByLabel('小提示')).toBeVisible();
});
