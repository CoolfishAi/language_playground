import { expect, type Page } from '@playwright/test';
/** Follow the child-done step when this question has an oral/action completion stage. */
export async function openCompletion(page:Page):Promise<void> {
 await expect(page.getByRole('button',{name:/^(我[说讲做]好了|独立完成|提示后完成|示范后完成|本次未完成)$/}).first()).toBeVisible();
 const done=page.getByRole('button',{name:/^我[说讲做]好了$/});
 if(await done.count())await done.click();
}
export async function recordCompletion(page:Page,label:string):Promise<void> {
 await openCompletion(page);
 await page.getByRole('button',{name:label,exact:true}).click();
}
