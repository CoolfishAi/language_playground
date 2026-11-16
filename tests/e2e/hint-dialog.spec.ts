import { expect,test } from '../fixtures/child/test';
import { installChildFixtures } from '../fixtures/child/bundle';

test('提示弹窗保留分层、示范和刷新恢复',async({page},testInfo)=>{
 await page.setViewportSize({width:375,height:800});
 await installChildFixtures(page,['L001']);await page.goto('/child/exercise/listen');
 const hint=page.getByRole('button',{name:'提示',exact:true});await hint.focus();await hint.press('Enter');
 const dialog=page.getByRole('dialog',{name:'芽芽的小提示'});
 await expect(dialog.getByText('看看这三只小动物。')).toBeVisible();
 await page.screenshot({path:testInfo.outputPath('hint-dialog.png')});
 expect(await dialog.evaluate(el=>(el as HTMLDialogElement).matches(':modal'))).toBe(true);
 await expect(dialog.getByRole('heading',{name:'芽芽的小提示'})).toBeFocused();
 await page.keyboard.press('Escape');await expect(dialog).toBeHidden();await expect(hint).toBeFocused();
 await expect(page.getByText('看看这三只小动物。', { exact: true })).toBeVisible();
 await hint.press('Enter');await expect(dialog.getByText('找一找有尖耳朵和胡须的小动物。')).toBeVisible();
 await dialog.getByRole('button',{name:'请大人示范'}).click();
 await expect(dialog.getByText(/家长指着小猫说/)).toBeVisible();
 await dialog.getByRole('button',{name:'我再试试'}).click();
 await page.reload();await expect(page.getByText('找一找有尖耳朵和胡须的小动物。', { exact: true })).toBeVisible();
 await page.getByRole('button',{name:'小猫',exact:true}).click();await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
