import { expect, type Page } from '@playwright/test';

/** M21：家长 gate 改为随机算式——读取页面上的算式文本并计算提交。 */
export async function solveParentGate(page: Page, options: { wrongFirst?: boolean } = {}): Promise<number> {
 const label = page.locator('label', { hasText: '= ?' }).first();
 await expect(label).toBeVisible();
 const text = (await label.innerText()).trim();
 const match = text.match(/(\d+)\s*([+\-])\s*(\d+)/);
 if (!match) throw new Error(`无法解析家长 gate 算式：${text}`);
 const a = Number(match[1]);
 const b = Number(match[3]);
 const answer = match[2] === '+' ? a + b : a - b;
 await page.getByLabel(text).fill(String(options.wrongFirst ? answer + 1 : answer));
 return answer;
}
