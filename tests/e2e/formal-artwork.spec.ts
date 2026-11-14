import { expect, test } from '../fixtures/child/test';
import { readFileSync } from 'node:fs';
import { manifestSchema, validateBank } from '../../src/lib/content/schema';
import { collectReferences } from '../../src/lib/content/assets';

test('正式登记的三题漫画可真实解码，首页与模块复用漫画 UI，未审核题目继续隔离', async ({ page }) => {
 const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
 const manifest = manifestSchema.parse(read('content/manifest.json'));
 const bank = validateBank(['listen', 'speak', 'story'].flatMap(name => {
  const value = read(`content/question-bank/${name}.json`);
  if (!Array.isArray(value)) throw new Error('Invalid bank');
  return value as unknown[];
 }));
 const keys = [...new Set(bank.filter(q => ['L001', 'S001', 'ST001'].includes(q.id)).flatMap(collectReferences).filter(r => r.kind === 'images').map(r => r.key))];
 const images = keys.map(key => manifest.images[key]);
 expect(images).toHaveLength(8);
 expect(images.every(i => i.status === 'draft' && i.artwork?.model === null)).toBe(true);
 await page.goto('/child/module/listen');
 await expect(page.getByRole('heading', { name: '这里的游戏还在准备中', exact: true })).toBeVisible();
 expect((await (await page.request.get('/content/published.json')).json()).questions).toEqual([]);
 const decoded = await page.evaluate(async items => {
  for (const item of items) {
   const image = new Image(); image.src = item.src; await image.decode();
   if (image.naturalWidth !== item.width || image.naturalHeight !== item.height) throw new Error('Comic dimensions mismatch');
  }
  return items.length;
 }, images);
 expect(decoded).toBe(8);
 const ui = page.locator('img[src*="%2Fassets%2Fui%2F"], img[src*="/assets/ui/"]');
 expect(await ui.count()).toBeGreaterThan(0);
 await expect(ui.first()).toBeVisible();
 await page.goto('/child');
 await expect(page.locator('img[src*="%2Fassets%2Fui%2F"], img[src*="/assets/ui/"]').first()).toBeVisible();
});
