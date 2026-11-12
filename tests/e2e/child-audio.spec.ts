import { expect, test } from '../fixtures/child/test';
import { installChildFixtures } from '../fixtures/child/bundle';
test('点击播放可触发原生音频事件，刷新不自动播放', async ({page}) => {
 await page.addInitScript(() => { const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function() { this.addEventListener('playing', () => { document.documentElement.dataset.played = 'yes'; }, {once:true}); return play.call(this); }; });
 await installChildFixtures(page); await page.goto('/child/exercise/listen');
 await page.getByRole('button',{name:'播放音频'}).click();
 await expect(page.locator('html')).toHaveAttribute('data-played','yes');
 await page.reload(); await expect(page.getByRole('button',{name:'播放音频'})).toBeVisible();
 await expect(page.locator('html')).not.toHaveAttribute('data-played','yes');
});
test('音频失败时仍可作答', async ({page}) => {
 await installChildFixtures(page); await page.route('**/fixture/tone.mp3', route => route.abort());
 await page.goto('/child/exercise/listen'); await page.getByRole('button',{name:'播放音频'}).click();
 await expect(page.getByText('音频暂时无法播放，请再试一次。')).toBeVisible();
 await expect(page.getByRole('button',{name:'小猫'})).toBeEnabled();
});
