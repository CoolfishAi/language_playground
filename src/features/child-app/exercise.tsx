'use client';
import { createId } from '@/lib/id';
import Image from 'next/image';
import { AppIllustration } from '@/components/illustrations';
import { FigmaDraftArtwork } from '@/components/illustrations/figma-draft';
import { useEffect, useId, useRef, useState, type SyntheticEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ActionGroup, ActionLink, AudioPlayButton, ChildButton, EmptyState, ExerciseProgress, HintPanel, ResponsiveContainer, StarReward, SuccessFeedback } from '@/components/ui';
import { AudioPlayer, audioSources, demoAudioSources, type AudioState } from '@/lib/audio';
import { ENCOURAGEMENT_AUDIO_KEY } from '@/lib/content/common-audio';
import { type PublishedBundle } from '@/lib/content/published-bundle';
import { useAppRuntime } from './runtime';
import type { ModuleId } from '@/types/exercise';
import type { TrainingState } from '@/types/training';
import { ListenChoices } from '@/features/listen/choices';
import { SpeakContent } from '@/features/speak/content';
import { StoryCards } from '@/features/story/cards';
import { ExitDialog } from './exit-dialog';
import { HintDialog } from './hint-dialog';
import { createChildSession, type ChildSession } from './session';
import styles from './child.module.css';
import exerciseStyles from './exercise.module.css';
import { trainingModules } from '@/config/training-modules';

type Ready = { session: ChildSession; bundle: PublishedBundle; player: AudioPlayer; motionEnabled: boolean };
class UnavailableExercise extends Error {}
class ContentError extends Error {}
const REFRESH_ERROR = '暂时无法读取训练进度，请再试一次。';
const SAVE_ERROR = '保存未完成，请再试一次。';
export function ExercisePage({ moduleId, exerciseId = moduleId, sessionId, theme = '', startNew = false, singleExercise = false, level }: { moduleId: ModuleId; exerciseId?: string; sessionId?: string; theme?: string; startNew?: boolean; singleExercise?: boolean; level?: number }): React.JSX.Element {
 const runtime = useAppRuntime();
 const actionFocus = useRef<{target:HTMLElement|null;attemptId:string|null;pointer:boolean}|null>(null);
 const inputMethod = useRef<'pointer'|'keyboard'>('keyboard');
 const trainingRoot = useRef<HTMLElement | null>(null);
 const [imageFailures, setImageFailures] = useState<{ attemptId: string; images: HTMLImageElement[] }>({ attemptId: '', images: [] });
 const [imageNonce, setImageNonce] = useState(0); const [loadAttempt, setLoadAttempt] = useState(0); const [loadRetryable, setLoadRetryable] = useState(false); const [errorRestartable, setErrorRestartable] = useState(false); const [errorKind, setErrorKind] = useState<'network'|'content'|null>(null);
 const [exitOpen, setExitOpen] = useState(false); const [exitError, setExitError] = useState('');
 const [hintOpen, setHintOpen] = useState(false);
 const [saveFailureDismissed,setSaveFailureDismissed] = useState(false);
 const router = useRouter(); const busyRef = useRef(false);
  const activePlayer = useRef<AudioPlayer | null>(null); const playbackEpoch = useRef(0); const encouraged = useRef(new Set<string>()); const retryAction = useRef<(() => Promise<void>) | null>(null); const retryError = useRef(SAVE_ERROR); const [ready, setReady] = useState<Ready | null>(null); const [state, setState] = useState<TrainingState | null>(null); const [audio, setAudio] = useState<AudioState | null>(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
 const phase = state?.phase;

 useEffect(() => {
  if (busy) return;
  const action = actionFocus.current; actionFocus.current = null;
  const target = action?.target;
  if (!target) return;
  const preventScroll=Boolean(action?.pointer && action.attemptId===state?.attempt?.id);
  const focused = document.activeElement;
  if (focused !== document.body && focused !== target) return;
  if (target.isConnected && !target.matches(':disabled')) { target.focus({preventScroll}); return; }
  const root = trainingRoot.current;
  const fallback = root?.querySelector<HTMLElement>('button[data-training-action]:not(:disabled)')
   ?? (phase === 'hinting' ? root?.querySelector<HTMLElement>('section[aria-label="小提示"]') : null)
   ?? root?.querySelector<HTMLElement>('h1');
  fallback?.focus({preventScroll});
 }, [busy, phase, state?.attempt?.id]);
 useEffect(() => { let live = true; let cleanup = (): void => {}; let ownedPlayer: AudioPlayer | undefined; let ownedSession: ChildSession | undefined; const load = async (): Promise<void> => { try {
  const repo = runtime.getRepository(); const [response, settings, profile] = await Promise.all([fetch(runtime.contentUrl), repo.readSettings(), repo.getOrCreateProfile()]);
  if (!response.ok) throw new Error('题目加载失败');
  const bundle = await (async (): Promise<PublishedBundle> => { try { return runtime.parseBundle(await response.json()); } catch { throw new ContentError('内容文件无法解析，请家长重新安装或反馈。'); } })(); const config = settings.modules[moduleId];
  const saved = sessionId ? await repo.getSession(sessionId) : startNew ? undefined : await repo.findResumableSession(profile.id, moduleId);
  // H13：恢复进行中的会话豁免模块开关；仅未恢复任何会话时按关闭状态拦截。
  if (!config.enabled && !saved) throw new UnavailableExercise('这个游戏暂时休息');
  if (saved && (saved.childId !== profile.id || saved.moduleId !== moduleId)) throw new UnavailableExercise('当前游戏无法继续，请返回重新开始。');
  if (saved?.status === 'completed') { router.replace(runtime.href(`/child/result?session=${encodeURIComponent(saved.id)}`)); return; }
  if ((sessionId && !saved && !startNew) || (saved && (saved.status !== 'in_progress' || !saved.checkpoint))) throw new UnavailableExercise('当前游戏无法继续，请返回重新开始。');
  const items = saved?.checkpoint ? saved.checkpoint.refs.map(ref => bundle.questions.find(q => q.id === ref.id && q.version === ref.version)).filter(q => q !== undefined) : runtime.demo && singleExercise ? bundle.questions.filter(q => q.moduleId === moduleId && q.id === exerciseId) : bundle.questions.filter(q => q.moduleId === moduleId && q.difficulty === (level ?? config.difficulty) && (!config.themes.length || config.themes.includes(q.skillId)) && (!theme || q.skillId === theme)).sort((a, b) => Number(b.mode === config.mode) - Number(a.mode === config.mode));
  if (!items.length || (saved?.checkpoint && items.length !== saved.checkpoint.refs.length) || (!saved && exerciseId !== moduleId && items[0]?.id !== exerciseId)) throw new UnavailableExercise('暂时没有可以继续的游戏');
  const player = new AudioPlayer(runtime.demo ? demoAudioSources(bundle) : audioSources(bundle.manifest)); ownedPlayer = player; player.setVolume(settings.volume);
  const context = saved?.checkpoint ?? { childId: profile.id, moduleId, difficulty: items[0].difficulty, mode: items[0].mode };
  const stableId = sessionId ?? saved?.id ?? createId();
  const planned = saved ? undefined : { plannedDifficulty: config.difficulty, plannedMode: config.mode };
  const session = await createChildSession(repo, items, context, player, saved?.checkpoint, stableId, planned); ownedSession = session;
  if (live) { const snap = session.engine.snapshot(); window.history.replaceState(null, '', runtime.href(`/child/exercise/${encodeURIComponent(snap.refs[snap.index].id)}?module=${moduleId}&session=${encodeURIComponent(stableId)}${startNew ? '&new=1' : ''}${level ? `&level=${level}` : ''}${theme ? `&theme=${encodeURIComponent(theme)}` : ''}`)); }
  if (!live) { session.dispose(); player.dispose(); ownedSession = undefined; ownedPlayer = undefined; return; }
  const off = session.store.subscribe(value => setState(value)); const offAudio = player.subscribe(setAudio);
  activePlayer.current = player; setReady({ session, bundle, player, motionEnabled: settings.motionEnabled }); setState(session.store.getState()); setAudio(player.getState());
  const save = (): void => { playbackEpoch.current++; player.pause(); session.engine.pauseTiming(); if (session.engine.getState().phase !== 'completed') void session.save(true).catch(() => { if (live) { retryAction.current = () => session.save(); retryError.current = SAVE_ERROR; setError(SAVE_ERROR);setSaveFailureDismissed(false); } }); };
  const refresh = async (options?: { restore?: boolean }):Promise<void> => { const result = await session.refresh(options); if (!live) return; if (result === 'completed') router.replace(runtime.href(`/child/result?session=${encodeURIComponent(session.engine.getState().sessionId)}`)); else if (result === 'missing') { player.stop(); setReady(null); setLoadRetryable(false); setErrorRestartable(true); retryAction.current = null; setError('当前游戏无法继续，请返回重新开始。'); } else { session.engine.resumeTiming(); if (retryAction.current === refresh) { retryAction.current = null; setError(current => current === REFRESH_ERROR ? '' : current); } } };
  const visibility = (): void => { if (document.hidden) save(); else void refresh({ restore: !busyRef.current }).catch(() => { if (live) { retryAction.current = refresh; retryError.current = REFRESH_ERROR; setError(REFRESH_ERROR); } }); };
  document.addEventListener('visibilitychange', visibility); window.addEventListener('pagehide', save); window.addEventListener('pageshow', visibility); if (document.hidden) save();
  cleanup = () => { if (activePlayer.current === player) activePlayer.current = null; save(); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', save); window.removeEventListener('pageshow', visibility); off(); offAudio(); session.dispose(); player.dispose(); }; ownedSession = undefined; ownedPlayer = undefined;
 } catch (cause) { ownedSession?.dispose(); ownedPlayer?.dispose(); if (live) { const unavailable = cause instanceof UnavailableExercise; const content = cause instanceof ContentError; setLoadRetryable(!unavailable); setErrorKind(unavailable ? null : content ? 'content' : 'network'); setErrorRestartable(unavailable && /重新开始/.test(cause.message)); setError(unavailable || content ? cause.message : '暂时无法加载游戏，请检查连接后再试。'); } } }; void load(); return () => { live = false; cleanup(); }; }, [moduleId, theme, startNew, singleExercise, sessionId, exerciseId, level, router, runtime, loadAttempt]);
 const run = async (action: () => Promise<void>, retry = action, failureMessage = SAVE_ERROR): Promise<void> => { if (busy) return; actionFocus.current = {target:document.activeElement instanceof HTMLElement ? document.activeElement : null,attemptId:state?.attempt?.id ?? null,pointer:inputMethod.current==='pointer'}; setBusy(true); busyRef.current = true; try { await action(); retryAction.current = null; setError(current => current === '当前游戏无法继续，请返回重新开始。' ? current : ''); } catch { retryAction.current = retry; retryError.current = failureMessage; setError(failureMessage);setSaveFailureDismissed(false); } finally { busyRef.current = false; setBusy(false); } };
 if (!ready || !state || !state.attempt) return <main><ResponsiveContainer className={styles.shell}><header className={exerciseStyles.header}><ActionLink href={runtime.href(`/child/module/${moduleId}`)}>← 返回</ActionLink><strong className={exerciseStyles.moduleName}>{trainingModules[moduleId].title}</strong></header>{error ? <EmptyState variant="page" title={errorKind==='content' ? '内容加载出现问题' : loadRetryable ? '暂时无法加载游戏' : error} description={errorKind==='content' ? '内容文件可能已损坏，请家长重新安装或反馈，也可以重试。' : loadRetryable ? '请检查连接后再试。' : undefined} illustration={runtime.designArtwork ? <FigmaDraftArtwork name={loadRetryable?'preparing':error==='这个游戏暂时休息'?'mascot':'empty'} className={exerciseStyles.emptyArt}/> : <AppIllustration illustrationId={loadRetryable?'ui-preparing':error==='这个游戏暂时休息'?'ui-mascot':'ui-error'} decorative className={exerciseStyles.emptyArt}/>} action={<ActionGroup>{loadRetryable || errorKind==='content' ? <ChildButton onClick={() => { setError(''); setLoadRetryable(false); setErrorKind(null); setErrorRestartable(false); setLoadAttempt(value => value + 1); }}>再试一次</ChildButton> : null}{errorRestartable && !loadRetryable ? <ChildButton onClick={() => { setError(''); setReady(null); router.replace(runtime.href(`/child/exercise/${encodeURIComponent(exerciseId)}?module=${moduleId}&session=${createId()}&new=1&level=${level ?? ''}${theme ? `&theme=${encodeURIComponent(theme)}` : ''}`)); setLoadAttempt(value => value + 1); }}>重新开始</ChildButton> : null}<ActionLink variant="secondary" href={runtime.href('/child')}>返回首页</ActionLink></ActionGroup>} /> : <div className={exerciseStyles.preparing}>{runtime.designArtwork ? <FigmaDraftArtwork name="preparing"/> : <AppIllustration illustrationId="ui-preparing" decorative/>}<h1 role="status">正在准备游戏…</h1><p>准备好后就可以开始。</p><ActionLink variant="primary" href={runtime.href('/child')}>返回首页</ActionLink></div>}</ResponsiveContainer></main>;
 const { session, bundle, player } = ready; const q = bundle.questions.find(item => item.id === state.refs[state.index].id && item.version === state.refs[state.index].version)!; const attempt = state.attempt;
 const hintVisible=hintOpen && state.phase==='hinting';
 const saveFailureVisible=error===SAVE_ERROR && !hintVisible && !exitOpen && !saveFailureDismissed;
 const failedImages = imageFailures.attemptId === attempt.id ? imageFailures.images : [];
 const imageBlocked = failedImages.length > 0 && attempt.result !== 'not_completed';
 const imageEvent = (event: SyntheticEvent<HTMLElement>, failed: boolean): void => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || !image.closest('[data-required-images]')) return;
  setImageFailures(current => {
   const existing = current.attemptId === attempt.id ? current.images : [];
   if (failed && existing.includes(image)) return current;
   if (!failed && !existing.includes(image)) return current;
   return { attemptId: attempt.id, images: failed ? [...existing.filter(item => item.isConnected), image] : existing.filter(item => item !== image && item.isConnected) };
  });
 };
 const retryImages = (): void => { setImageFailures(current => ({ attemptId: current.attemptId, images: [] })); setImageNonce(value => value + 1); };
  const images = Object.fromEntries(Object.entries(bundle.manifest.images).map(([key, value]) => [key, imageNonce ? `${value.src}${value.src.includes('?') ? '&' : '?'}lp_image_retry=${imageNonce}` : value.src]));
 const change = (fn: () => void): void => { void run(() => session.change(fn), () => session.save()); };
 // The official bundle ships exercises whose audio is still pending TTS delivery.
 // Only treat the prompt as audible when the clip is actually registered; otherwise
 // the missing-audio fallback is shown and a parent can read the prompt aloud.
 const hasPromptAudio = Boolean(bundle.manifest.audio[q.prompt.audioKey]);
 const modelKey = 'modelAudioKey' in q ? q.modelAudioKey : undefined;
 const modelState = audio?.key === modelKey ? audio?.status : 'idle';
 const playModel = (): void => {
  if (modelState === 'playing' || modelState === 'loading') { player.pause(); return; }
  if (modelState === 'paused' && modelKey) { void player.play(modelKey); return; }
  void run(async () => { await session.engine.model(); await session.save(); }, () => session.save());
 };
 const modelControls = modelKey ? <ActionGroup>{runtime.demo && <ChildButton variant="secondary" disabled={busy} onClick={() => change(() => session.engine.showExample())}>看示范故事</ChildButton>}{bundle.manifest.audio[modelKey] ? <ChildButton variant="secondary" disabled={busy} onClick={playModel}>{modelState === 'playing' ? '暂停示范故事' : modelState === 'paused' ? '继续听示范故事' : '听示范故事'}</ChildButton> : <ChildButton variant="secondary" disabled>音频暂缺，请大人示范</ChildButton>}</ActionGroup> : null;
 const canRetry = state.phase === 'reviewing' && !state.settled && attempt.result === null && (q.type === 'picture_select' || q.type === 'sequence_select' || (q.type === 'picture_order' && q.orderRule.kind === 'accepted_sequences' && attempt.orderResult === null));
 const taskAudio = audio?.key !== ENCOURAGEMENT_AUDIO_KEY ? audio : null;
 const promptAudio = taskAudio?.key === q.prompt.audioKey ? taskAudio : null;
 const currentHint=attempt.hintCount>0?q.hints[attempt.hintCount-1]:undefined;
 const exampleText=q.parentGuide.exampleAnswers.find(text=>text.trim()) ?? q.hints.find(hint=>hint.type==='example' && hint.text.trim())?.text ?? '';
 const toggleAudio = (key: string): void => {
  const current = player.getState();
  if (current.key === key && (current.status === 'playing' || current.status === 'loading')) player.pause();
  else void player.play(key);
 };
 const hintState = audio?.key === currentHint?.audioKey ? audio?.status : 'idle';
 const hintContent=currentHint && <>{currentHint.text}{currentHint.imageKey && <div data-required-images><Image unoptimized src={images[currentHint.imageKey]} alt="提示图片" width={bundle.manifest.images[currentHint.imageKey].width} height={bundle.manifest.images[currentHint.imageKey].height} className={exerciseStyles.hintImage} /></div>}{currentHint.audioKey && <ChildButton variant="secondary" onClick={() => { if (currentHint.audioKey) toggleAudio(currentHint.audioKey); }}>{hintState === 'playing' ? '暂停提示' : hintState === 'paused' ? '继续播放提示' : '播放提示'}</ChildButton>}</>;
 const play = (): void => toggleAudio(q.prompt.audioKey);
 const finish = async (): Promise<void> => {
  const id = session.engine.getState().attempt?.id; const epoch = playbackEpoch.current;
  await session.finish();
  const current = session.engine.getState();
  if (id && activePlayer.current === player && playbackEpoch.current === epoch && !document.hidden && current.settled && current.attempt?.id === id && current.attempt.result === 'independent' && player.getState().volume > 0 && bundle.manifest.audio[ENCOURAGEMENT_AUDIO_KEY]?.status === 'published' && !encouraged.current.has(id)) {
   encouraged.current.add(id); void player.play(ENCOURAGEMENT_AUDIO_KEY).catch(() => {});
  }
 };
 const isChoice=q.type==='picture_select' || q.type==='sequence_select';
 const canFinish=state.phase==='reviewing' && attempt.result!==null && !state.settled;
 const advance=():void=>{void run(async()=>{
  playbackEpoch.current++;await session.next();const nextState=session.engine.getState();
  if(nextState.phase==='completed')router.push(runtime.href(`/child/result?session=${encodeURIComponent(state.sessionId)}`));
  else window.history.replaceState(null,'',runtime.href(`/child/exercise/${encodeURIComponent(nextState.refs[nextState.index].id)}?module=${moduleId}&session=${encodeURIComponent(nextState.sessionId)}`));
 });};
 const select = (id: string): void => change(() => { if (session.engine.getState().phase !== 'answering') session.engine.answer(); session.engine.select(id); });
 const confirm = (result: 'independent'|'prompted'|'modeled'|'not_completed'): void => change(() => { if (session.engine.getState().phase === 'presenting' || session.engine.getState().phase === 'hinting') session.engine.answer(); session.engine.confirm(result); });
 return <main ref={trainingRoot} onPointerDownCapture={()=>{inputMethod.current='pointer';}} onKeyDownCapture={()=>{inputMethod.current='keyboard';}} onErrorCapture={event => imageEvent(event, true)} onLoadCapture={event => imageEvent(event, false)}><ResponsiveContainer className={`${styles.shell} ${exerciseStyles.exerciseLayout}`}><header className={exerciseStyles.header}><ActionLink href={runtime.href(`/child/module/${moduleId}`)} onClick={event=>{event.preventDefault();if(!busy){setExitError('');setExitOpen(true);}}}>← 返回</ActionLink><strong className={exerciseStyles.moduleName}>{trainingModules[moduleId].title}</strong><span className={exerciseStyles.counter} aria-hidden="true">{state.index + 1} / {state.refs.length}</span><ExerciseProgress current={state.index + 1} total={state.refs.length} showLabel={false} /></header><section className={exerciseStyles.prompt}><div><h1 tabIndex={-1} className="focus-visible:outline-3 focus-visible:outline-offset-2">{q.prompt.text}</h1><ActionGroup className={exerciseStyles.audioActions}>
 <AudioPlayButton state={!hasPromptAudio || promptAudio?.error === 'missing' ? 'missing' : promptAudio?.status ?? 'idle'} onClick={play}/>
 <ChildButton variant="secondary" size="large" className={state.settled ? exerciseStyles.reservedAction : undefined} aria-hidden={state.settled || undefined} disabled={state.settled || busy || !hasPromptAudio || (taskAudio?.key === q.prompt.audioKey && taskAudio.error === 'missing')} onClick={() => { void run(async () => { player.stop(); const playback = session.engine.replay(); await session.save(); await playback; }); }}>重听</ChildButton>
 </ActionGroup></div></section>
 <div data-required-images className={exerciseStyles.trainingContent}>
 {q.type === 'picture_select' || q.type === 'sequence_select' ? <ListenChoices question={q} order={attempt.optionOrder} images={images} selectedId={attempt.selectedOptionId} completed={state.settled && attempt.result !== 'not_completed'} onSelect={select} disabled={busy || imageBlocked || state.phase === 'reviewing'} /> : null}
 {q.prompt.imageKey && <Image unoptimized src={images[q.prompt.imageKey]} alt={q.title} width={bundle.manifest.images[q.prompt.imageKey].width} height={bundle.manifest.images[q.prompt.imageKey].height} className={exerciseStyles.sceneImage} />}
 {'sceneImageKey' in q && <Image unoptimized src={images[q.sceneImageKey]} alt={q.title} width={bundle.manifest.images[q.sceneImageKey].width} height={bundle.manifest.images[q.sceneImageKey].height} className={exerciseStyles.sceneImage} />}
 {(q.moduleId === 'story' || q.moduleId === 'listen') && <details key={q.id}><summary className="min-h-12 cursor-pointer py-3">家长陪伴提示</summary><p>{q.parentGuide.instruction}</p></details>}
 {q.moduleId === 'speak' && <SpeakContent playback={audio ?? undefined} onStop={() => player.stop()} textOnly={runtime.demo && !hasPromptAudio} externalTurnAction={q.type === 'dialogue' && attempt.dialogueTurn < q.dialogueTurns.length - 1 && state.phase !== 'reviewing'} key={q.id} disabled={busy || imageBlocked || state.phase === 'reviewing'} question={q} turn={attempt.dialogueTurn} onTurn={turn => change(() => { if (session.engine.getState().phase !== 'answering') session.engine.answer(); session.engine.dialogueTurn(turn); })} onPlay={toggleAudio} onExample={() => change(() => session.engine.showExample())} />}
 {q.type === 'picture_order' && <><StoryCards key={q.id} motionEnabled={ready.motionEnabled} cards={q.cards} order={attempt.cardOrder} images={images} onChange={ids => change(() => session.engine.setCardOrder(ids))} disabled={busy || imageBlocked || state.phase === 'reviewing'} />{state.phase === 'reviewing' && attempt.orderResult === null && q.orderRule.kind === 'parent_review' && <p>{q.orderRule.guidance}</p>}{attempt.orderResult !== null && attempt.result === null && <><p>{q.recallPrompt}</p>{modelControls}</>}</>}
 {q.type === 'story_recall' && <><ol className={exerciseStyles.recallCards}>{q.cards.map((card, index) => <li key={card.id}><strong>{index + 1}</strong><Image unoptimized src={images[card.imageKey]} alt={card.description} width={bundle.manifest.images[card.imageKey].width} height={bundle.manifest.images[card.imageKey].height} /><span className={exerciseStyles.recallDescription}>{card.description}</span></li>)}</ol>{state.phase !== 'reviewing' && modelControls}</>}
 </div>


 {q.type === 'instruction_parent_confirm' && <ol className={exerciseStyles.steps} aria-label="指令步骤">{q.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>}
  <ActionGroup data-answer-actions className={exerciseStyles.supportActions}>
 {q.type === 'dialogue' && state.phase !== 'reviewing' && attempt.dialogueTurn < q.dialogueTurns.length - 1 && <ChildButton className={exerciseStyles.openPrimaryAction} disabled={busy || imageBlocked} onClick={() => { player.stop(); change(() => { if (session.engine.getState().phase !== 'answering') session.engine.answer(); session.engine.dialogueTurn(attempt.dialogueTurn + 1); }); }}>下一回合</ChildButton>}
  {q.type === 'instruction_parent_confirm' && state.phase !== 'reviewing' && <ParentConfirm key={attempt.id} completionLabel="我做好了" disabled={busy || imageBlocked} onConfirm={confirm} />}
 {q.moduleId === 'speak' && state.phase !== 'reviewing' && (q.type !== 'dialogue' || attempt.dialogueTurn === q.dialogueTurns.length - 1) && <ParentConfirm key={attempt.id} completionLabel="我说好了" disabled={busy || imageBlocked} onConfirm={confirm} />}
 {q.type === 'picture_order' && <>{state.phase !== 'reviewing' && <ChildButton className={exerciseStyles.openPrimaryAction} disabled={busy || imageBlocked} onClick={() => change(() => { if (session.engine.getState().phase !== 'answering') session.engine.answer(); session.engine.order(attempt.cardOrder); })}>排好了</ChildButton>}{state.phase === 'reviewing' && attempt.orderResult === null && q.orderRule.kind === 'parent_review' && <ParentConfirm disabled={busy || imageBlocked} onConfirm={result => change(() => session.engine.confirmOrder(result))} />}{attempt.orderResult !== null && attempt.result === null && <ParentConfirm key={`${attempt.id}-recall`} completionLabel="我讲好了" disabled={busy || imageBlocked} onConfirm={confirm} />}</>}
 {q.type === 'story_recall' && state.phase !== 'reviewing' && <ParentConfirm key={attempt.id} completionLabel="我讲好了" disabled={busy || imageBlocked} onConfirm={confirm} />}
 {(isChoice || canRetry || canFinish || state.settled) && <ChildButton data-training-action className={exerciseStyles.primaryAction} loading={busy} disabled={busy || (imageBlocked && !canRetry && !state.settled) || (!canRetry && !canFinish && !state.settled)} onClick={()=>{if(canRetry)change(()=>session.engine.retry());else if(state.settled)advance();else if(canFinish)void run(finish);}}>{state.settled ? '下一题' : canRetry ? '再试一次' : '完成'}</ChildButton>}
 <ActionGroup className={`${exerciseStyles.supportSecondary} ${state.phase==='reviewing' ? exerciseStyles.reservedAction : ''}`} aria-hidden={state.phase==='reviewing' || undefined}>
 <ChildButton variant="secondary" disabled={imageBlocked || state.phase==='reviewing' || busy || attempt.hintCount >= q.hints.length} onClick={() => {change(() => { const nextHint = q.hints[attempt.hintCount]; session.engine.hint(); if (nextHint?.type === 'example') session.engine.showExample(); });setHintOpen(true);}}>提示</ChildButton>
 <ChildButton variant="tertiary" disabled={busy || attempt.result !== null} onClick={() => change(() => session.engine.skip())}>跳过</ChildButton>
 </ActionGroup></ActionGroup>
 {(canRetry || state.settled) && <div className={exerciseStyles.feedback}>
 {canRetry && <p aria-atomic="true" className={exerciseStyles.retryFeedback}>再试一次吧！</p>}
 {state.settled && <><SuccessFeedback>{attempt.result === 'not_completed' ? '我们继续下一题吧！' : '你完成了这一题！'}</SuccessFeedback><StarReward motionEnabled={ready.motionEnabled} count={attempt.result === 'not_completed' ? 0 : q.rewardStars}/></>}
 </div>}
 {runtime.demo && 'modelStory' in q && attempt.modelCount > 0 && <HintPanel title="示范故事">{q.modelStory}</HintPanel>}
 {currentHint && !hintVisible && <div><HintPanel title="小提示">{hintContent}</HintPanel></div>}
 {(taskAudio?.error || !hasPromptAudio) && <div className={exerciseStyles.audioFeedback}><strong>{!hasPromptAudio || taskAudio?.error==='missing' ? '音频暂缺' : '声音暂时没播出来'}</strong><p>{!hasPromptAudio || taskAudio?.error==='missing' ? (attempt.result !== null ? '请大人读题，选择你的答案。' : '请大人读题，或跳过本题。') : '可以重试，或请大人读题。'}</p></div>}
 {imageBlocked && <div role="alert" className={exerciseStyles.audioFeedback}><p>图片暂时没显示，图片加载后再作答。</p><ChildButton variant="secondary" onClick={retryImages}>重新加载图片</ChildButton></div>}
 <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">{'反馈：' + [canRetry ? '再试一次吧！' : '', state.settled ? (attempt.result === 'not_completed' ? '我们继续下一题吧！' : '你完成了这一题！') : '', (taskAudio?.error || !hasPromptAudio) ? (!hasPromptAudio || taskAudio?.error==='missing' ? '音频暂缺，请大人读题' : '声音暂时没播出来，可以重试') : '', imageBlocked ? '图片暂时没显示，图片加载后再作答。' : ''].filter(Boolean).join(' ')}</div>{error && !hintVisible && !saveFailureVisible && <div role="alert">{error} <ChildButton variant="secondary" onClick={() => { const retry = retryAction.current ?? (() => session.save()); void run(retry, retry, retryError.current); }}>{error === REFRESH_ERROR ? '重新读取' : '重试保存'}</ChildButton></div>}{hintVisible && currentHint && <HintDialog busy={busy} error={error} example={currentHint.type==='example'?'':exampleText} onClose={()=>setHintOpen(false)} onExample={()=>change(()=>session.engine.showExample())} onRetry={()=>{const retry=retryAction.current ?? (()=>session.save());void run(retry,retry,retryError.current);}}>{hintContent}</HintDialog>}{saveFailureVisible && <ExitDialog exitIntent={false} busy={busy} error={error} onContinue={()=>{setSaveFailureDismissed(true); setError(current => current === SAVE_ERROR ? '' : current);}} onSave={()=>{const retry=retryAction.current ?? (()=>session.save());void run(retry,retry,retryError.current);}}/>}{exitOpen && <ExitDialog busy={busy} error={exitError} onContinue={()=>setExitOpen(false)} onSave={()=>{if(busy)return;setBusy(true);busyRef.current=true;setExitError('');void session.save().then(()=>{player.stop();router.push(runtime.href('/child'));}).catch(()=>setExitError('保存未完成，答案已保留，请重试。')).finally(()=>{busyRef.current=false;setBusy(false);});}}/>}</ResponsiveContainer></main>;
}
export function ParentConfirm({ onConfirm, disabled = false, completionLabel }: { completionLabel?:string; onConfirm: (result: 'independent'|'prompted'|'modeled'|'not_completed') => void; disabled?: boolean }): React.JSX.Element {
 const [expanded,setExpanded]=useState(!completionLabel);
 const heading=useRef<HTMLHeadingElement>(null);
 const recordId=useId();
 useEffect(()=>{if(expanded && completionLabel)heading.current?.focus();},[expanded,completionLabel]);
 const done=completionLabel && <ChildButton className={exerciseStyles.openPrimaryAction} disabled={disabled} aria-expanded={expanded} aria-controls={expanded ? recordId : undefined} onClick={()=>{setExpanded(true);if(expanded)heading.current?.focus();}}>{completionLabel}</ChildButton>;
 return <>{done}{expanded && <section id={recordId} className={exerciseStyles.parentConfirm}><h2 ref={heading} tabIndex={-1}>请家长记录完成情况</h2><div>{([['independent','独立完成'],['prompted','提示后完成'],['modeled','示范后完成'],['not_completed','本次未完成']] as const).map(([value,label]) => <ChildButton key={value} variant="secondary" disabled={disabled} onClick={() => onConfirm(value)}>{label}</ChildButton>)}</div><p>按实际帮助情况记录，不作自动评分。</p></section>}</>;
}
