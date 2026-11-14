'use client';
import { createId } from '@/lib/id';
import Image from 'next/image';
import { AppIllustration } from '@/components/illustrations';
import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import Link from '@/components/navigation/link';
import { useRouter } from 'next/navigation';
import { AudioPlayButton, ChildButton, EmptyState, ExerciseProgress, HintPanel, ResponsiveContainer, StarReward, SuccessFeedback } from '@/components/ui';
import { AudioPlayer, audioSources, demoAudioSources, type AudioState } from '@/lib/audio';
import { ENCOURAGEMENT_AUDIO_KEY } from '@/lib/content/common-audio';
import { type PublishedBundle } from '@/lib/content/published-bundle';
import { useAppRuntime } from './runtime';
import type { ModuleId } from '@/types/exercise';
import type { TrainingState } from '@/types/training';
import { ListenChoices } from '@/features/listen/choices';
import { SpeakContent } from '@/features/speak/content';
import { StoryCards } from '@/features/story/cards';
import { createChildSession, type ChildSession } from './session';
import styles from './child.module.css';

type Ready = { session: ChildSession; bundle: PublishedBundle; player: AudioPlayer; motionEnabled: boolean };
function reloadImage(image: HTMLImageElement): void {
 const retryId = createId();
 const freshSource = (source: string): string => {
  const url = new URL(source, window.location.href);
  url.searchParams.set('lp_image_retry', retryId);
  return url.href;
 };
 const selected = image.currentSrc || image.src;
 // Next.js encodes source URLs in its generated responsive candidates.
 if (image.srcset) image.srcset = image.srcset.split(',').map(candidate => {
  const [url, descriptor] = candidate.trim().split(/\s+/, 2);
  return freshSource(url) + (descriptor ? ' ' + descriptor : '');
 }).join(', ');
 image.src = freshSource(selected);
}
export function ExercisePage({ moduleId, exerciseId = moduleId, sessionId, theme = '', startNew = false, singleExercise = false }: { moduleId: ModuleId; exerciseId?: string; sessionId?: string; theme?: string; startNew?: boolean; singleExercise?: boolean }): React.JSX.Element {
 const runtime = useAppRuntime();
 const actionFocus = useRef<HTMLElement | null>(null);
 const trainingRoot = useRef<HTMLElement | null>(null);
 const imageRetries = useRef(new Map<HTMLImageElement, () => void>());
 const [imageFailures, setImageFailures] = useState<{ attemptId: string; images: HTMLImageElement[] }>({ attemptId: '', images: [] });
 const router = useRouter(); const activePlayer = useRef<AudioPlayer | null>(null); const playbackEpoch = useRef(0); const encouraged = useRef(new Set<string>()); const retryAction = useRef<(() => Promise<void>) | null>(null); const [ready, setReady] = useState<Ready | null>(null); const [state, setState] = useState<TrainingState | null>(null); const [audio, setAudio] = useState<AudioState | null>(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
 const phase = state?.phase;
 useEffect(() => {
  const retries = imageRetries.current;
  return () => { for (const cleanup of retries.values()) cleanup(); retries.clear(); };
 }, [state?.attempt?.id]);
 useEffect(() => {
  if (busy) return;
  const target = actionFocus.current; actionFocus.current = null;
  if (!target) return;
  const focused = document.activeElement;
  if (focused !== document.body && focused !== target) return;
  if (target.isConnected && !target.matches(':disabled')) { target.focus(); return; }
  const root = trainingRoot.current;
  const fallback = root?.querySelector<HTMLElement>('button[data-training-action]:not(:disabled)')
   ?? (phase === 'hinting' ? root?.querySelector<HTMLElement>('section[aria-label="小提示"]') : null)
   ?? root?.querySelector<HTMLElement>('h1');
  fallback?.focus();
 }, [busy, phase]);
 useEffect(() => { let live = true; let cleanup = (): void => {}; let ownedPlayer: AudioPlayer | undefined; let ownedSession: ChildSession | undefined; const load = async (): Promise<void> => { try {
  const repo = runtime.getRepository(); const [response, settings, profile] = await Promise.all([fetch(runtime.contentUrl), repo.readSettings(), repo.getOrCreateProfile()]);
  if (!response.ok) throw new Error('题目加载失败');
  const bundle = runtime.parseBundle(await response.json()); const config = settings.modules[moduleId]; if (!config.enabled) throw new Error('这个游戏暂时休息');
  const saved = sessionId ? await repo.getSession(sessionId) : startNew ? undefined : await repo.findResumableSession(profile.id, moduleId);
  if (saved && (saved.childId !== profile.id || saved.moduleId !== moduleId)) throw new Error('Session mismatch');
  if (saved?.status === 'completed') { router.replace(runtime.href(`/child/result?session=${encodeURIComponent(saved.id)}`)); return; }
  if ((sessionId && !saved && !startNew) || (saved && (saved.status !== 'in_progress' || !saved.checkpoint))) throw new Error('Session unavailable');
  const items = saved?.checkpoint ? saved.checkpoint.refs.map(ref => bundle.questions.find(q => q.id === ref.id && q.version === ref.version)).filter(q => q !== undefined) : runtime.demo && singleExercise ? bundle.questions.filter(q => q.moduleId === moduleId && q.id === exerciseId) : bundle.questions.filter(q => q.moduleId === moduleId && q.difficulty === config.difficulty && q.mode === config.mode && (!config.themes.length || config.themes.includes(q.skillId)) && (!theme || q.skillId === theme));
  if (!items.length || (saved?.checkpoint && items.length !== saved.checkpoint.refs.length) || (!saved && exerciseId !== moduleId && items[0]?.id !== exerciseId)) throw new Error('暂时没有可以继续的游戏');
  const player = new AudioPlayer(runtime.demo ? demoAudioSources(bundle) : audioSources(bundle.manifest)); ownedPlayer = player; player.setVolume(settings.volume);
  const context = saved?.checkpoint ?? { childId: profile.id, moduleId, difficulty: items[0].difficulty, mode: items[0].mode };
  const stableId = sessionId ?? saved?.id ?? createId();
  const session = await createChildSession(repo, items, context, player, saved?.checkpoint, stableId); ownedSession = session;
  if (live) { const snap = session.engine.snapshot(); window.history.replaceState(null, '', runtime.href(`/child/exercise/${encodeURIComponent(snap.refs[snap.index].id)}?module=${moduleId}&session=${encodeURIComponent(stableId)}`)); }
  if (!live) { session.dispose(); player.dispose(); ownedSession = undefined; ownedPlayer = undefined; return; }
  const off = session.store.subscribe(value => setState(value)); const offAudio = player.subscribe(setAudio);
  activePlayer.current = player; setReady({ session, bundle, player, motionEnabled: settings.motionEnabled }); setState(session.store.getState()); setAudio(player.getState());
  const save = (): void => { playbackEpoch.current++; player.pause(); session.engine.pauseTiming(); if (session.engine.getState().phase !== 'completed') void session.save().catch(() => { if (live) setError('保存未完成，请再试一次。'); }); };
  const visibility = (): void => { if (document.hidden) save(); else void session.refresh().then(result => { if (!live) return; if (result === 'completed') router.replace(runtime.href(`/child/result?session=${encodeURIComponent(session.engine.getState().sessionId)}`)); else if (result === 'missing') { player.stop(); setReady(null); setError('当前游戏无法继续，请返回重新开始。'); } else session.engine.resumeTiming(); }).catch(() => { if (live) setError('暂时无法读取训练进度，请再试一次。'); }); };
  document.addEventListener('visibilitychange', visibility); window.addEventListener('pagehide', save); window.addEventListener('pageshow', visibility); if (document.hidden) save();
  cleanup = () => { if (activePlayer.current === player) activePlayer.current = null; save(); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', save); window.removeEventListener('pageshow', visibility); off(); offAudio(); session.dispose(); player.dispose(); }; ownedSession = undefined; ownedPlayer = undefined;
 } catch { ownedSession?.dispose(); ownedPlayer?.dispose(); if (live) setError('暂时无法加载游戏，请返回后再试。'); } }; void load(); return () => { live = false; cleanup(); }; }, [moduleId, theme, startNew, singleExercise, sessionId, exerciseId, router, runtime]);
 const run = async (action: () => Promise<void>, retry = action): Promise<void> => { if (busy) return; actionFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; setBusy(true); try { await action(); retryAction.current = null; setError(''); } catch { retryAction.current = retry; setError('保存未完成，请再试一次。'); } finally { setBusy(false); } };
 if (!ready || !state || !state.attempt) return <main><ResponsiveContainer className={styles.shell}><Link href={runtime.href(`/child/module/${moduleId}`)}>← 返回</Link>{error ? <EmptyState title={error} /> : <div><AppIllustration illustrationId="ui-preparing" decorative className="w-[240px] max-w-full h-auto rounded-3xl my-6" /><p role="status">正在准备游戏…</p></div>}</ResponsiveContainer></main>;
 const { session, bundle, player } = ready; const q = bundle.questions.find(item => item.id === state.refs[state.index].id && item.version === state.refs[state.index].version)!; const attempt = state.attempt;
 const failedImages = imageFailures.attemptId === attempt.id ? imageFailures.images : [];
 const imageBlocked = failedImages.length > 0 && attempt.result !== 'not_completed';
 const imageEvent = (event: SyntheticEvent<HTMLElement>, failed: boolean): void => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || !image.closest('[data-required-images]')) return;
  setImageFailures(current => {
   const existing = current.attemptId === attempt.id ? current.images : [];
   if (failed && existing.includes(image)) return current;
   if (!failed && !existing.includes(image)) return current;
   return { attemptId: attempt.id, images: failed ? [...existing, image] : existing.filter(item => item !== image) };
  });
 };
 const retryImages = (): void => {
  for (const image of failedImages) {
   if (!image.isConnected) continue;
   imageRetries.current.get(image)?.();
   const retryAttemptId = attempt.id;
   let active = true;
   const cleanup = (): void => { active = false; image.removeEventListener('load', loaded); image.removeEventListener('error', cleanup); if (imageRetries.current.get(image) === cleanup) imageRetries.current.delete(image); };
   const loaded = (): void => {
    if (!active) return;
    cleanup();
    setImageFailures(current => current.attemptId === retryAttemptId ? { ...current, images: current.images.filter(item => item !== image) } : current);
   };
   image.addEventListener('load', loaded, { once: true });
   image.addEventListener('error', cleanup, { once: true });
   imageRetries.current.set(image, cleanup);
   // Refresh failed candidates while keeping responsive descriptors and optimizer parameters.
   reloadImage(image);
   // Responsive candidates may decode successfully without another native load event.
   // Keep the failure until this connected image is actually decoded, and never
   // let a late retry remove failures belonging to another training attempt.
   if (typeof image.decode === 'function') {
    void image.decode().then(() => {
     if (!active || !image.isConnected || !image.complete || image.naturalWidth === 0) return;
     loaded();
    }, () => {});
   }
  }
 };
 const images = Object.fromEntries(Object.entries(bundle.manifest.images).map(([key, value]) => [key, value.src]));
 const change = (fn: () => void): void => { void run(() => session.change(fn), () => session.save()); };
 const hasPromptAudio = !runtime.demo || Boolean(bundle.manifest.audio[q.prompt.audioKey]);
 const modelControls = 'modelAudioKey' in q ? <>{runtime.demo && <ChildButton variant="secondary" disabled={busy} onClick={() => change(() => session.engine.showExample())}>看示范故事</ChildButton>}{(!runtime.demo || bundle.manifest.audio[q.modelAudioKey]) && <ChildButton variant="secondary" disabled={busy} onClick={() => { void run(async () => { await session.engine.model(); await session.save(); }, () => session.save()); }}>听示范故事</ChildButton>}</> : null;
 const canRetry = state.phase === 'reviewing' && !state.settled && attempt.result === null && (q.type === 'picture_select' || q.type === 'sequence_select' || (q.type === 'picture_order' && q.orderRule.kind === 'accepted_sequences' && attempt.orderResult === null));
 const taskAudio = audio?.key !== ENCOURAGEMENT_AUDIO_KEY ? audio : null;
 const play = (): void => { if (taskAudio?.status === 'playing') player.pause(); else void player.play(taskAudio?.status === 'paused' && taskAudio.key ? taskAudio.key : q.prompt.audioKey); };
 const finish = async (): Promise<void> => {
  const id = session.engine.getState().attempt?.id; const epoch = playbackEpoch.current;
  await session.finish();
  const current = session.engine.getState();
  if (id && activePlayer.current === player && playbackEpoch.current === epoch && !document.hidden && current.settled && current.attempt?.id === id && current.attempt.result === 'independent' && player.getState().volume > 0 && bundle.manifest.audio[ENCOURAGEMENT_AUDIO_KEY]?.status === 'published' && !encouraged.current.has(id)) {
   encouraged.current.add(id); void player.play(ENCOURAGEMENT_AUDIO_KEY).catch(() => {});
  }
 };
 const select = (id: string): void => change(() => { if (session.engine.getState().phase !== 'answering') session.engine.answer(); session.engine.select(id); });
 const confirm = (result: 'independent'|'prompted'|'modeled'|'not_completed'): void => change(() => { if (session.engine.getState().phase === 'presenting' || session.engine.getState().phase === 'hinting') session.engine.answer(); session.engine.confirm(result); });
 return <main ref={trainingRoot} onErrorCapture={event => imageEvent(event, true)} onLoadCapture={event => imageEvent(event, false)}><ResponsiveContainer className={styles.shell}><header className={styles.header}><Link href={runtime.href(`/child/module/${moduleId}`)}>← 返回</Link><ExerciseProgress current={state.index + 1} total={state.refs.length} /></header><section className={styles.hero}><div><h1 tabIndex={-1} className="focus-visible:outline-3 focus-visible:outline-offset-2">{q.prompt.text}</h1>{hasPromptAudio && <><AudioPlayButton state={taskAudio?.error === 'missing' ? 'missing' : taskAudio?.status ?? 'idle'} onClick={play} />{!state.settled && <ChildButton variant="secondary" disabled={busy} onClick={() => { void run(async () => { player.stop(); const playback = session.engine.replay(); await session.save(); await playback; }); }}>重听</ChildButton>}{taskAudio?.error && <p role="status">音频暂时无法播放，请再试一次。</p>}</>}{runtime.demo && !hasPromptAudio && <p className="text-base">请家长读出上面的任务，再让孩子试一试。</p>}</div></section>
 {imageBlocked && <div role="alert"><p>图片暂时没显示，图片加载后再作答。</p><ChildButton variant="secondary" onClick={retryImages}>重新加载图片</ChildButton></div>}
 <div data-required-images>
 {q.type === 'picture_select' || q.type === 'sequence_select' ? <ListenChoices question={q} order={attempt.optionOrder} images={images} onSelect={select} disabled={busy || imageBlocked || state.phase === 'reviewing'} /> : null}
 {q.prompt.imageKey && <Image unoptimized src={images[q.prompt.imageKey]} alt={q.title} width={bundle.manifest.images[q.prompt.imageKey].width} height={bundle.manifest.images[q.prompt.imageKey].height} className="w-[400px] max-w-full h-auto" />}
 {'sceneImageKey' in q && <Image unoptimized src={images[q.sceneImageKey]} alt={q.title} width={bundle.manifest.images[q.sceneImageKey].width} height={bundle.manifest.images[q.sceneImageKey].height} className="w-[400px] max-w-full h-auto" />}
 {q.moduleId === 'story' && <details key={q.id}><summary className="min-h-12 cursor-pointer py-3">家长陪伴提示</summary><p>{q.parentGuide.instruction}</p></details>}
 {q.type === 'instruction_parent_confirm' && state.phase !== 'reviewing' && <ParentConfirm disabled={busy || imageBlocked} onConfirm={confirm} />}
 {q.moduleId === 'speak' && <><SpeakContent textOnly={runtime.demo && !hasPromptAudio} key={q.id} disabled={busy || imageBlocked || state.phase === 'reviewing'} question={q} turn={attempt.dialogueTurn} onTurn={turn => change(() => { if (session.engine.getState().phase !== 'answering') session.engine.answer(); session.engine.dialogueTurn(turn); })} onPlay={key => { void player.play(key); }} onExample={() => change(() => session.engine.showExample())} />{state.phase !== 'reviewing' && (q.type !== 'dialogue' || attempt.dialogueTurn === q.dialogueTurns.length - 1) && <ParentConfirm disabled={busy || imageBlocked} onConfirm={confirm} />}</>}
 {q.type === 'picture_order' && <><StoryCards key={q.id} motionEnabled={ready.motionEnabled} cards={q.cards} order={attempt.cardOrder} images={images} onChange={ids => change(() => session.engine.setCardOrder(ids))} disabled={busy || imageBlocked || state.phase === 'reviewing'} />{state.phase !== 'reviewing' && <ChildButton disabled={busy || imageBlocked} onClick={() => change(() => { if (session.engine.getState().phase !== 'answering') session.engine.answer(); session.engine.order(attempt.cardOrder); })}>排好了</ChildButton>}{state.phase === 'reviewing' && attempt.orderResult === null && q.orderRule.kind === 'parent_review' && <><p>{q.orderRule.guidance}</p><ParentConfirm disabled={busy || imageBlocked} onConfirm={result => change(() => session.engine.confirmOrder(result))} /></>}{attempt.orderResult !== null && attempt.result === null && <><p>{q.recallPrompt}</p>{modelControls}<ParentConfirm disabled={busy || imageBlocked} onConfirm={confirm} /></>}</>}
 {q.type === 'story_recall' && <><div className="grid gap-4 sm:grid-cols-3">{q.cards.map(card => <Image unoptimized key={card.id} src={images[card.imageKey]} alt={card.description} width={bundle.manifest.images[card.imageKey].width} height={bundle.manifest.images[card.imageKey].height} className="w-[220px] max-w-full h-auto" />)}</div>{state.phase !== 'reviewing' && modelControls}{state.phase !== 'reviewing' && <ParentConfirm disabled={busy || imageBlocked} onConfirm={confirm} />}</>}
 </div>


 {runtime.demo && 'modelStory' in q && attempt.modelCount > 0 && <HintPanel title="示范故事">{q.modelStory}</HintPanel>}
 <div role="status" aria-live="polite" aria-atomic="true">{attempt.hintCount > 0 && <HintPanel title="小提示">{q.hints[attempt.hintCount - 1]?.text}{q.hints[attempt.hintCount - 1]?.imageKey && <Image unoptimized src={images[q.hints[attempt.hintCount - 1].imageKey!]} alt="提示图片" width={240} height={240} />}{q.hints[attempt.hintCount - 1]?.audioKey && <ChildButton variant="secondary" onClick={() => { const key = q.hints[attempt.hintCount - 1].audioKey; if (key) void player.play(key); }}>播放提示</ChildButton>}</HintPanel>}</div>
 <p role="status" aria-atomic="true">{canRetry ? '再试一次吧！' : ''}</p>
 {canRetry && <ChildButton data-training-action disabled={busy} onClick={() => change(() => session.engine.retry())}>再试一次</ChildButton>}
 {state.phase === 'reviewing' && attempt.result !== null && !state.settled && <ChildButton data-training-action loading={busy} disabled={imageBlocked} onClick={() => { void run(finish); }}>完成</ChildButton>}
 {state.settled && <><SuccessFeedback>{attempt.result === 'not_completed' ? '我们继续下一题吧！' : '你完成了这一题！'}</SuccessFeedback><StarReward motionEnabled={ready.motionEnabled} count={attempt.result === 'not_completed' ? 0 : q.rewardStars} /><ChildButton data-training-action loading={busy} onClick={() => { void run(async () => { playbackEpoch.current++; await session.next(); const nextState = session.engine.getState(); if (nextState.phase === 'completed') router.push(runtime.href(`/child/result?session=${encodeURIComponent(state.sessionId)}`)); else window.history.replaceState(null, '', runtime.href(`/child/exercise/${encodeURIComponent(nextState.refs[nextState.index].id)}?module=${moduleId}&session=${encodeURIComponent(nextState.sessionId)}`)); }); }}>下一题</ChildButton></>}
 {state.phase !== 'reviewing' && <div className="flex flex-wrap gap-3 mt-6"><ChildButton variant="secondary" disabled={busy || attempt.hintCount >= q.hints.length} onClick={() => change(() => { const nextHint = q.hints[attempt.hintCount]; session.engine.hint(); if (nextHint?.type === 'example') session.engine.showExample(); })}>提示</ChildButton><ChildButton variant="secondary" disabled={busy} onClick={() => change(() => session.engine.skip())}>跳过</ChildButton></div>}
 {error && <div role="alert">{error} <ChildButton variant="secondary" onClick={() => { void run(retryAction.current ?? (() => session.save())); }}>重试保存</ChildButton></div>}</ResponsiveContainer></main>;
}
export function ParentConfirm({ onConfirm, disabled = false }: { onConfirm: (result: 'independent'|'prompted'|'modeled'|'not_completed') => void; disabled?: boolean }): React.JSX.Element {
 return <section><h2>请家长记录完成情况</h2><div className="flex flex-wrap gap-3">{([['independent','独立完成'],['prompted','提示后完成'],['modeled','示范后完成'],['not_completed','暂未完成']] as const).map(([value,label]) => <ChildButton key={value} variant="secondary" disabled={disabled} onClick={() => onConfirm(value)}>{label}</ChildButton>)}</div></section>;
}
