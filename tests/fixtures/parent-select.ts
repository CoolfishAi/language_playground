import type {Locator,Page} from '@playwright/test';

export async function chooseParentOption(page:Page,control:Locator,label:string):Promise<void> {
 await control.click();await page.getByRole('option',{name:label,exact:true}).click();
}
