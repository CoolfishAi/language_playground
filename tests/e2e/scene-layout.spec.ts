import {startAt} from '../fixtures/official-course';
import { expect, test } from '../fixtures/official-test';
import { parsePublishedBundle } from '../../src/lib/content/published-bundle';

for (const width of [375, 768]) test(`看图表达慢图加载前后参考按钮不移位且可正常展开 ${width}px`, async ({page}) => {
 await page.setViewportSize({width,height:1024});
 const bundle = parsePublishedBundle(await (await page.request.get('/content/published.json')).json());
 const question = bundle.questions.find(q=>q.id==='S001');
 if (!question || !('sceneImageKey' in question)) throw new Error('Missing S001 scene');
 await startAt(page,question);
 let release = (): void => {};
 const pending = new Promise<void>(resolve=>{release=resolve;});
 await page.route(`**${bundle.manifest.images[question.sceneImageKey].src}`,async route=>{await pending;await route.continue();});
 try {
  await page.reload({waitUntil:'domcontentloaded'});
  const button = page.getByRole('button',{name:'参考表达',exact:true});
  await expect(button).toBeVisible();
  const before = await button.boundingBox();
  release();
  await page.getByRole('img',{name:question.title,exact:true}).evaluate(async image=>{if(image instanceof HTMLImageElement)await image.decode();});
  const after = await button.boundingBox();
  if (!before || !after) throw new Error('Missing reference control bounds');
  expect(after.y).toBeCloseTo(before.y,0);
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded','true');
  await expect(page.getByText(question.parentGuide.exampleAnswers.join('；'),{exact:true})).toBeVisible();
 } finally {release();}
});
