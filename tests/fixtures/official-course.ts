import {expect,type Page} from '@playwright/test';
import {bank,configure,ready,complete} from './real-use-course';
import type {Exercise} from '../../src/types/exercise';
export {bank,configure,ready,complete};
export function question(id:string):Exercise {const q=bank.questions.find(q=>q.id===id);if(!q)throw new Error(`Missing formal question ${id}`);return q;}
/** Reach a later real course item using the product's existing skip operation. */
export async function startAt(page:Page,q:Exercise):Promise<Exercise[]>{
 const course=await configure(page,q);
 for(const previous of course){if(previous.id===q.id)break;await ready(page,previous);await page.getByRole('button',{name:'跳过',exact:true}).click();await page.getByRole('button',{name:'完成',exact:true}).click();await expect(page.getByLabel('获得 0 颗星星')).toBeVisible();await page.getByRole('button',{name:'下一题',exact:true}).click();}
 await ready(page,q);return course;
}
export async function finishRemainder(page:Page,course:Exercise[],q:Exercise):Promise<void>{
 await page.getByRole('button',{name:'完成',exact:true}).click();await expect(page.getByLabel(`获得 ${q.rewardStars} 颗星星`)).toBeVisible();await page.getByRole('button',{name:'下一题',exact:true}).click();
 for(const remaining of course.slice(course.findIndex(item=>item.id===q.id)+1))await complete(page,remaining);
 await expect(page.getByRole('heading',{name:'你完成啦！',exact:true})).toBeVisible();
}
export async function sortCards(page:Page,q:Exercise):Promise<void>{
 if(q.type!=='picture_order' || q.orderRule.kind!=='accepted_sequences')throw new Error('Expected accepted story sequence');
 for(const [destination,id] of q.orderRule.sequences[0].entries()){
  for(let n=0;n<q.cards.length;n++){
   const order=await page.locator('[data-card-id]').evaluateAll(elements=>elements.map(element=>element.getAttribute('data-card-id')));const position=order.indexOf(id);if(position===destination)break;expect(position).toBeGreaterThan(destination);
   await page.locator(`[data-card-id="${id}"] [data-direction="up"]`).click();await expect(page.locator('[data-card-id]').nth(position-1)).toHaveAttribute('data-card-id',id);
  }
 }
 await page.getByRole('button',{name:'排好了',exact:true}).click();
}
