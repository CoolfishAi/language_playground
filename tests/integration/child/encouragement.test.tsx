import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ExercisePage } from '@/features/child-app/exercise';
import { AudioPlayer } from '@/lib/audio';
import { getBrowserRepository } from '@/lib/db';
import { collectReferences } from '@/lib/content/assets';
import { exerciseSchema } from '@/lib/content/schema';
import { ENCOURAGEMENT_AUDIO_KEY } from '@/lib/content/common-audio';
import questions from '../../../content/question-bank/listen.json';
vi.mock('next/navigation', () => { const router = {push:vi.fn(),replace:vi.fn()}; return {useRouter:() => router}; });
const repo = getBrowserRepository();
async function setup(volume = 1, audioHint = false):Promise<void> {
 await repo.clearLocalData(); await repo.updateSettings({volume});
 const hints = audioHint ? [{...questions[0].hints[0],type:'audio',audioKey:'fixture.hint'},...questions[0].hints.slice(1)] : questions[0].hints;
 const q = exerciseSchema.parse({...questions[0],hints,status:'published',review:{reviewedAt:'2026-01-01T00:00:00Z',reviewer:'测试'}});
 const images:Record<string,unknown> = {}; const audio:Record<string,unknown> = {};
 for (const ref of collectReferences(q)) {
  if (ref.kind === 'images') images[ref.key] = {src:'/test.svg',version:1,status:'published',alt:'测试',width:100,height:100};
  if (ref.kind === 'audio') audio[ref.key] = {src:'/test.mp3',version:1,status:'published',text:'测试',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:100,contentHash:'fixture'};
 }
 audio[ENCOURAGEMENT_AUDIO_KEY] = {src:'/test.mp3',version:1,status:'published',text:'太棒啦！',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:100,contentHash:'fixture'};
 vi.stubGlobal('fetch',vi.fn(async () => ({ok:true,json:async () => ({version:1,questions:[q],manifest:{version:1,images,audio,animations:{}}})})));
 render(<ExercisePage moduleId="listen" />); await screen.findByRole('button',{name:'小猫'});
}
async function finishCorrect():Promise<void> {
 fireEvent.click(screen.getByRole('button',{name:'小猫'})); await waitFor(() => expect(screen.getByRole('button',{name:'完成'})).toBeEnabled()); fireEvent.click(screen.getByRole('button',{name:'完成'}));
}
beforeEach(() => { vi.spyOn(AudioPlayer.prototype,'play').mockResolvedValue(); });
afterEach(() => {cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();});
it('独立完成持久化后播放一次，恢复不自动播放', async () => {
 await setup(); await finishCorrect(); await screen.findByText('你完成了这一题！');
 expect(AudioPlayer.prototype.play).toHaveBeenCalledExactlyOnceWith(ENCOURAGEMENT_AUDIO_KEY);
 cleanup(); vi.mocked(AudioPlayer.prototype.play).mockClear(); render(<ExercisePage moduleId="listen" />); await screen.findByText('你完成了这一题！'); expect(AudioPlayer.prototype.play).not.toHaveBeenCalled();
});
it('提示完成或静音不播放', async () => {
 await setup(); fireEvent.click(screen.getByRole('button',{name:'提示'})); await waitFor(() => expect(screen.getByRole('button',{name:'小猫'})).toBeEnabled()); await finishCorrect(); await screen.findByText('你完成了这一题！'); expect(AudioPlayer.prototype.play).not.toHaveBeenCalled();
 cleanup(); await setup(0); await finishCorrect(); await screen.findByText('你完成了这一题！'); expect(AudioPlayer.prototype.play).not.toHaveBeenCalled();
});
it('保存失败重试成功后播放，失败时不播放', async () => {
 await setup(); vi.spyOn(repo,'finalizeAttempt').mockRejectedValueOnce(new Error('offline')); await finishCorrect(); await screen.findByRole('alert'); expect(AudioPlayer.prototype.play).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'重试保存'})); await screen.findByText('你完成了这一题！'); expect(AudioPlayer.prototype.play).toHaveBeenCalledExactlyOnceWith(ENCOURAGEMENT_AUDIO_KEY);
});
it('卸载时迟到结算不播放，初始化失败释放播放器', async () => {
 await setup(); let release!:()=>void; const gate = new Promise<void>(resolve=>{release=resolve;}); const real = repo.finalizeAttempt.bind(repo); vi.spyOn(repo,'finalizeAttempt').mockImplementation(async input=>{await gate;return real(input);});
 await finishCorrect(); await waitFor(() => expect(repo.finalizeAttempt).toHaveBeenCalledTimes(1)); const pending = vi.mocked(repo.finalizeAttempt).mock.results[0].value; cleanup(); release(); await pending; expect(AudioPlayer.prototype.play).not.toHaveBeenCalled();
 vi.restoreAllMocks(); const dispose = vi.spyOn(AudioPlayer.prototype,'dispose'); vi.spyOn(repo,'startSession').mockRejectedValueOnce(new Error('unavailable')); await repo.clearLocalData(); render(<ExercisePage moduleId="listen" startNew />); await screen.findByRole('heading',{name:'暂时无法加载游戏'}); expect(screen.getByRole('button',{name:'再试一次'})).toBeEnabled(); expect(dispose).toHaveBeenCalled();
});

it('未完成不触发播放', async () => {
 await setup(); fireEvent.click(screen.getByRole('button',{name:'跳过'})); await waitFor(() => expect(screen.getByRole('button',{name:'完成'})).toBeEnabled()); fireEvent.click(screen.getByRole('button',{name:'完成'})); await screen.findByText('我们继续下一题吧！'); expect(AudioPlayer.prototype.play).not.toHaveBeenCalled();
});
it('后台期间迟到结算不出声', async () => {
 await setup(); let release!:()=>void; const gate = new Promise<void>(resolve=>{release=resolve;}); const real = repo.finalizeAttempt.bind(repo); vi.spyOn(repo,'finalizeAttempt').mockImplementation(async input=>{await gate;return real(input);});
 await finishCorrect(); vi.spyOn(document,'hidden','get').mockReturnValue(true); document.dispatchEvent(new Event('visibilitychange')); release(); await screen.findByText('你完成了这一题！'); expect(AudioPlayer.prototype.play).not.toHaveBeenCalled();
});
it('播放失败不污染题目音频状态或阻止继续', async () => {
 vi.mocked(AudioPlayer.prototype.play).mockRejectedValueOnce(new Error('blocked')); await setup(); await finishCorrect(); await screen.findByText('你完成了这一题！');
 expect(screen.queryByText('可以重试，或请大人读题。')).not.toBeInTheDocument(); expect(screen.getByRole('button',{name:'下一题'})).toBeEnabled();
});
it('重复点击完成只播放一次', async () => {
 await setup(); fireEvent.click(screen.getByRole('button',{name:'小猫'})); await waitFor(() => expect(screen.getByRole('button',{name:'完成'})).toBeEnabled());
 const button = screen.getByRole('button',{name:'完成'}); fireEvent.click(button); fireEvent.click(button);
 await screen.findByText('你完成了这一题！'); expect(AudioPlayer.prototype.play).toHaveBeenCalledExactlyOnceWith(ENCOURAGEMENT_AUDIO_KEY);
});
it('鼓励播放真实失败不显示题目音频错误', async () => {
 vi.mocked(AudioPlayer.prototype.play).mockRestore(); vi.spyOn(HTMLMediaElement.prototype,'play').mockRejectedValue(new Error('blocked'));
 await setup(); await finishCorrect(); await screen.findByText('你完成了这一题！');
 await waitFor(() => expect(screen.getByRole('button',{name:'播放音频'})).toBeInTheDocument());
 expect(screen.queryByText('可以重试，或请大人读题。')).not.toBeInTheDocument(); expect(screen.getByRole('button',{name:'下一题'})).toBeEnabled();
});

it('提示音频失败仍显示播放错误', async () => {
 vi.mocked(AudioPlayer.prototype.play).mockRestore(); vi.spyOn(HTMLMediaElement.prototype,'play').mockRejectedValue(new Error('blocked'));
 await setup(1,true); fireEvent.click(screen.getByRole('button',{name:'提示'})); await waitFor(() => expect(screen.getByRole('button',{name:'播放提示'})).toBeEnabled()); fireEvent.click(screen.getByRole('button',{name:'播放提示'}));
 expect(await screen.findByText('可以重试，或请大人读题。')).toBeInTheDocument();
});
it('提示播放时主控件保持待播，主控件只播放并暂停题干', async () => {
 vi.mocked(AudioPlayer.prototype.play).mockRestore();
 const play = vi.spyOn(AudioPlayer.prototype,'play');
 vi.spyOn(HTMLMediaElement.prototype,'play').mockResolvedValue();
 const pause = vi.spyOn(AudioPlayer.prototype,'pause');
 await setup(1,true);fireEvent.click(screen.getByRole('button',{name:'提示'}));
 await waitFor(() => expect(screen.getByRole('button',{name:'播放提示'})).toBeEnabled());
 fireEvent.click(screen.getByRole('button',{name:'播放提示'}));
 await waitFor(() => expect(play).toHaveBeenCalledExactlyOnceWith('fixture.hint'));
 fireEvent.click(screen.getByRole('button',{name:'我再试试'}));
 const prompt = screen.getByRole('button',{name:'播放音频'});
 expect(prompt).toHaveAttribute('data-audio-state','idle');expect(pause).not.toHaveBeenCalled();
 fireEvent.click(prompt);
 await waitFor(() => expect(play).toHaveBeenLastCalledWith(questions[0].prompt.audioKey));
 expect(play).toHaveBeenCalledTimes(2);
 fireEvent.click(await screen.findByRole('button',{name:'暂停音频'}));expect(pause).toHaveBeenCalledTimes(1);
 expect(await screen.findByRole('button',{name:'继续播放音频'})).toHaveAttribute('data-audio-state','paused');
});
it('提示有独立暂停续播控件，始终续播同一提示且不改变题干控件', async () => {
 vi.mocked(AudioPlayer.prototype.play).mockRestore();
 const play = vi.spyOn(AudioPlayer.prototype,'play');
 vi.spyOn(HTMLMediaElement.prototype,'play').mockResolvedValue();
 const pause = vi.spyOn(AudioPlayer.prototype,'pause');
 await setup(1,true);fireEvent.click(screen.getByRole('button',{name:'提示'}));
 await waitFor(() => expect(screen.getByRole('button',{name:'播放提示'})).toBeEnabled());
 fireEvent.click(screen.getByRole('button',{name:'播放提示'}));
 const hintPause = await screen.findByRole('button',{name:'暂停提示'});
 expect(play).toHaveBeenCalledExactlyOnceWith('fixture.hint');
 expect(screen.getByRole('button',{name:'播放音频'})).toHaveAttribute('data-audio-state','idle');
 fireEvent.click(hintPause);
 expect(pause).toHaveBeenCalledTimes(1);
 const hintResume = await screen.findByRole('button',{name:'继续播放提示'});
 expect(screen.getByRole('button',{name:'播放音频'})).toHaveAttribute('data-audio-state','idle');
 fireEvent.click(hintResume);
 await screen.findByRole('button',{name:'暂停提示'});
 expect(play).toHaveBeenNthCalledWith(2,'fixture.hint');expect(play).toHaveBeenCalledTimes(2);
 expect(screen.getByRole('button',{name:'播放音频'})).toHaveAttribute('data-audio-state','idle');
 expect(screen.queryByRole('button',{name:'暂停音频'})).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'我再试试'}));
 fireEvent.click(screen.getByRole('button',{name:'播放音频'}));
 await screen.findByRole('button',{name:'暂停音频'});
 expect(play).toHaveBeenNthCalledWith(3,questions[0].prompt.audioKey);expect(play).toHaveBeenCalledTimes(3);
 fireEvent.click(screen.getByRole('button',{name:'暂停音频'}));expect(pause).toHaveBeenCalledTimes(2);
 expect(await screen.findByRole('button',{name:'继续播放音频'})).toHaveAttribute('data-audio-state','paused');
});
