import { chromium } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 850 } });
  for (const [module, total] of [['listen', 30], ['speak', 24], ['story', 12]]) {
    for (let start = 0; start < total; start += 6) {
      await page.goto(pathToFileURL(resolve(`output/content-review/${module}.html`)).href);
      await page.locator('section').evaluateAll((sections, range) => sections.forEach((section, index) => {
        if (index < range[0] || index >= range[1]) section.remove();
      }), [start, start + 6]);
      const missing = await page.locator('.missing').count();
      const broken = await page.locator('img').evaluateAll(images => images.filter(image => !image.complete || image.naturalWidth === 0).length);
      if (missing || broken) throw new Error(`${module} ${start + 1}: ${missing} missing entries, ${broken} broken images`);
      const from = String(start + 1).padStart(3, '0');
      const to = String(Math.min(start + 6, total)).padStart(3, '0');
      await page.screenshot({ path: `output/content-review/${module}-${from}-${to}-final.png`, fullPage: true });
    }
  }
} finally {
  await browser.close();
}
