import { expect, test } from '../fixtures/official-test';
import { readFileSync } from 'node:fs';
import { manifestSchema } from '../../src/lib/content/schema';
import { parsePublishedBundle } from '../../src/lib/content/published-bundle';
import { collectReferences } from '../../src/lib/content/assets';

test('正式登记的三题漫画可真实解码，正式首页与模块可用且保留真实来源', async ({ page }) => {
 const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
 const sourceManifest = manifestSchema.parse(read('content/manifest.json'));
 const bundle = parsePublishedBundle(await (await page.request.get('/content/published.json')).json());
 const {questions:bank,manifest}=bundle;
 const keys = [...new Set(bank.filter(q => ['L001', 'S001', 'ST001'].includes(q.id)).flatMap(collectReferences).filter(r => r.kind === 'images').map(r => r.key))];
 const images = keys.map(key => manifest.images[key]);
 expect(images).toHaveLength(8);
 expect(images.every(i => i.status === 'published')).toBe(true);
 for(const key of keys)expect(manifest.images[key].artwork).toEqual(sourceManifest.images[key].artwork);
 await page.goto('/child/module/listen');
 await expect(page.getByRole('button', { name: '开始新游戏 →', exact: true })).toBeVisible();
 expect(bundle.questions.length).toBeGreaterThan(0);
 expect(bundle.questions.some((q: {id:string}) => q.id === 'L001')).toBe(true);
 const decoded = await page.evaluate(async items => {
  for (const item of items) {
   const image = new Image(); image.src = item.src; await image.decode();
   if (image.naturalWidth !== item.width || image.naturalHeight !== item.height) throw new Error('Comic dimensions mismatch');
  }
  return items.length;
 }, images);
 expect(decoded).toBe(8);
 const ui = page.locator('main img');
 expect(await ui.count()).toBeGreaterThan(0);
 await expect(ui.first()).toBeVisible();
 await page.goto('/child');
 await expect(page.locator('main img').first()).toBeVisible();
});
