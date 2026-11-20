import { sessionContextSchema, snapshotSchema, settlementSchema, type CompletionResult, type Exercise, type TrainingAttempt, type TrainingPorts, type TrainingSessionContext, type TrainingSnapshot, type TrainingState } from '../../types/training';

type Phase = TrainingState['phase'];

export interface TrainingEngine {
  getState(): TrainingState;
  subscribe(fn: () => void): () => void;
  snapshot(): TrainingSnapshot;
  pauseTiming(): void;
  resumeTiming(): void;
  start(items: Exercise[], context: TrainingSessionContext): void;
  restore(raw: unknown, items: Exercise[]): void;
  answer(): void;
  play(key: string): Promise<void>;
  replay(): Promise<void>;
  hint(): void;
  showExample(): void;
  model(key?: string): Promise<void>;
  setOptionOrder(ids: string[]): void;
  setCardOrder(ids: string[]): void;
  select(id: string): void;
  order(ids: string[]): void;
  confirmOrder(result: CompletionResult): void;
  confirm(result: CompletionResult): void;
  dialogueTurn(turn: number): void;
  retry(): void;
  skip(): void;
  finalize(): Promise<void>;
  next(): void;
  dispose(): void;
}

export function createTrainingEngine(ports: TrainingPorts): TrainingEngine {
  let questions: Exercise[] = [];
  let state: TrainingState = { version: 1, revision: 0, sessionId: '', childId: '', moduleId: 'listen', difficulty: 1, mode: 'teaching', startedAt: new Date(0).toISOString(), updatedAt: new Date(0).toISOString(), refs: [], index: 0, phase: 'loading', attempt: null, activeDurationMs: 0, awardedStars: 0, settled: false, saving: false, saveError: false };
  let started = ports.now();
  let timingPaused = false;
  let generation = 0;
  let pending: Promise<void> | undefined;
  let replayPending: Promise<void> | undefined;
  let disposed = false;
  const listeners = new Set<() => void>();
  const emit = (): void => {
    listeners.forEach(listener => listener());
  };
  const update = (patch: Partial<TrainingState>, semantic = true): void => {
    const changed = semantic && Object.entries(patch).some(([key, value]) =>
      key !== 'saving' && key !== 'saveError' && JSON.stringify(state[key as keyof TrainingState]) !== JSON.stringify(value));
    state = { ...state, ...patch, revision: changed ? state.revision + 1 : (patch.revision ?? state.revision) };
    emit();
  };
  const current = (): Exercise => {
    const q = questions[state.index];
    if (!q) throw new Error('No current exercise');
    return q;
  };
  const active = (): TrainingAttempt => {
    if (disposed
      || !state.attempt
      || state.settled
      || state.saving) throw new Error('Attempt is not editable');
    return state.attempt;
  };
  const attemptPatch = (patch: Partial<TrainingAttempt>, phase?: Phase): void => update({ attempt: { ...active(), ...patch }, ...(phase ? { phase } : {}) });
  const requirePhase = (...phases: Phase[]): void => {
    if (disposed
      || !phases.includes(state.phase)) throw new Error('Invalid training phase');
  };
  const requireExamplePhase = (): void => {
    if (state.phase !== 'reviewing') {
      requirePhase('answering', 'hinting', 'presenting');
      active();
      return;
    }
    const a = active();
    if (current().type !== 'picture_order' || a.orderResult === null || a.orderResult === 'not_completed' || a.result !== null) {
      throw new Error('Example unavailable in this phase');
    }
  };
  const makeAttempt = (q: Exercise, index: number, sessionId: string): TrainingAttempt => ({
    id: `${sessionId}:${index}`, sessionId, exerciseId: q.id, exerciseVersion: q.version, position: index,
    result: null, selectedOptionId: null, optionOrder: 'options' in q ? q.options.map(o => o.id) : [],
    cardOrder: 'cards' in q ? q.cards.map(c => c.id) : [], orderResult: null, recallResult: null,
    dialogueTurn: 0, hintCount: 0, replayCount: 0, modelCount: 0, retryCount: 0, activeDurationMs: 0,
  });
  const snapshot = (): TrainingSnapshot => {
    if (!state.attempt) throw new Error('No active session');
    const now = ports.now();
    const elapsed = state.settled || timingPaused ? 0 : Math.max(0, Math.floor(now - started));
    return {
      version: 1, revision: state.revision, sessionId: state.sessionId, childId: state.childId, moduleId: state.moduleId, difficulty: state.difficulty, mode: state.mode, startedAt: state.startedAt, updatedAt: new Date(Math.max(Date.parse(state.updatedAt), now)).toISOString(), refs: state.refs.map(ref => ({ ...ref })), index: state.index, phase: state.phase, activeDurationMs: state.activeDurationMs + elapsed, attempt: { ...state.attempt, optionOrder: [...state.attempt.optionOrder], cardOrder: [...state.attempt.cardOrder], activeDurationMs: state.attempt.activeDurationMs + elapsed }, awardedStars: state.awardedStars, settled: state.settled
    };
  };
  const classify = (requested: CompletionResult): CompletionResult => {
    const a = active();
    if (requested === 'not_completed') return requested;
    if (a.modelCount
      || requested === 'modeled') return 'modeled';
    if (a.hintCount
      || a.retryCount
      || requested === 'prompted') return 'prompted';
    return 'independent';
  };
  const stopAudio = (): void => {
    replayPending = undefined;
    ports.audio.stop();
  };
  const validPermutation = (ids: string[], expected: string[]): boolean => ids.length === expected.length && new Set(ids).size === ids.length && ids.every(id => expected.includes(id));
  // 2026-11-20：一局内可同时包含教学题与泛化题，会话模式只记录首题模式，不再逐题校验。
  const matchesContext = (q: Exercise, context: TrainingSessionContext): boolean => q.moduleId === context.moduleId && q.difficulty === context.difficulty;
  return {
    getState: (): TrainingState => state,
    subscribe: (fn: () => void): (() => void) => {
      if (disposed) throw new Error('Engine disposed');
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    snapshot,
    pauseTiming: (): void => {
      if (disposed || timingPaused) return;
      if (state.attempt && !state.settled) {
        const elapsed = Math.max(0, Math.floor(ports.now() - started));
        state = { ...state, activeDurationMs: state.activeDurationMs + elapsed, attempt: { ...state.attempt, activeDurationMs: state.attempt.activeDurationMs + elapsed } };
      }
      timingPaused = true;
    },
    resumeTiming: (): void => {
      if (disposed || !timingPaused) return;
      started = ports.now();
      timingPaused = false;
    },
    start: (items: Exercise[], rawContext: TrainingSessionContext): void => {
      const context = sessionContextSchema.parse(rawContext);
      if (disposed
        || !items.length
        || items.some(q => !matchesContext(q, context))
        || new Set(items.map(q => q.id)).size !== items.length) throw new Error('Invalid session questions');
      stopAudio();
      generation++;
      pending = undefined;
      questions = [...items];
      const now = ports.now();
      const sessionId = ports.id();
      state = {
        version: 1, revision: 0, ...context, sessionId, startedAt: new Date(now).toISOString(), updatedAt: new Date(now).toISOString(), refs: items.map(q => ({ id: q.id, version: q.version })), index: 0, phase: 'presenting', attempt: makeAttempt(items[0], 0, sessionId), activeDurationMs: 0, awardedStars: 0, settled: false, saving: false, saveError: false
      };
      started = now;
      emit();
    },
    restore: (raw: unknown, items: Exercise[]): void => {
      const s = snapshotSchema.parse(raw);
      if (disposed
        || s.index >= s.refs.length
        || Date.parse(s.updatedAt) < Date.parse(s.startedAt)
        || s.awardedStars > s.index + (s.settled ? 1 : 0)
        || new Set(s.refs.map(r => r.id)).size !== s.refs.length
        || items.length !== s.refs.length
        || s.refs.some((ref, i) => items[i]?.id !== ref.id
          || items[i]?.version !== ref.version
          || !matchesContext(items[i], s))) throw new Error('Snapshot question mismatch');
      const q = items[s.index];
      const a = s.attempt;
      if (!a
        || a.sessionId !== s.sessionId
        || a.exerciseId !== q.id
        || a.exerciseVersion !== q.version
        || a.position !== s.index
        || s.phase === 'loading'
        || (s.phase !== 'reviewing' && s.phase !== 'completed' && a.result !== null)
        || (s.phase === 'completed' && (!s.settled
          || s.index !== s.refs.length - 1))
        || (s.settled && (!['reviewing', 'completed'].includes(s.phase)
          || a.result === null))
        || (a.result === 'independent' && (a.hintCount > 0
          || a.retryCount > 0
          || a.modelCount > 0))
        || (a.result === 'prompted' && a.modelCount > 0)
        || ('options' in q ? !validPermutation(a.optionOrder, q.options.map(o => o.id)) : a.optionOrder.length > 0)
        || ('options' in q && a.result !== null && a.result !== 'not_completed' && (a.selectedOptionId === null
          || !q.acceptedOptionIds.includes(a.selectedOptionId)))
        || (a.selectedOptionId !== null && (!('options' in q)
          || !q.options.some(o => o.id === a.selectedOptionId)))
        || ('cards' in q ? !validPermutation(a.cardOrder, q.cards.map(c => c.id)) : a.cardOrder.length > 0)
        || (q.type === 'dialogue' ? a.dialogueTurn >= q.dialogueTurns.length : a.dialogueTurn !== 0)
        || a.hintCount > q.hints.length) throw new Error('Invalid snapshot');
      if (q.type === 'picture_order') {
        const orderMatches = q.orderRule.kind !== 'accepted_sequences'
          || q.orderRule.sequences.some(seq => seq.every((id, i) => id === a.cardOrder[i]));
        if ((a.orderResult !== null && a.orderResult !== 'not_completed' && !orderMatches) ||
          (a.result !== null && (a.recallResult === null
            || (a.result !== 'not_completed' && (a.orderResult === null
              || a.orderResult === 'not_completed'
              || a.recallResult === 'not_completed')))) ||
          (a.result === 'independent' && (a.orderResult !== 'independent'
            || a.recallResult !== 'independent')) ||
          (a.result === 'prompted' && (a.orderResult === 'modeled'
            || a.recallResult === 'modeled'))) throw new Error('Invalid story result');
      } else if (a.orderResult !== null
        || (q.type !== 'story_recall' && a.recallResult !== null)
        || (q.type === 'story_recall' && a.result !== a.recallResult && a.result !== 'not_completed')) {
        throw new Error('Invalid assessment result');
      }
      stopAudio();
      generation++;
      pending = undefined;
      questions = [...items];
      state = { ...s, saving: false, saveError: false };
      started = ports.now();
      emit();
    },
    answer: (): void => {
      requirePhase('presenting', 'hinting');
      update({ phase: 'answering' });
    },
    play: async (key: string): Promise<void> => {
      active();
      await ports.audio.play(key);
    },
    replay: (): Promise<void> => {
      if (replayPending) return replayPending;
      const a = active();
      const token = generation;
      const key = current().prompt.audioKey;
      let resolve!: () => void;
      let reject!: (error: unknown) => void;
      const operation = new Promise<void>((ok, fail) => {
        resolve = ok;
        reject = fail;
      });
      replayPending = operation;
      // M33：仅在音频真正开始播放后计数，失败与取消不计。
      void operation.then(() => {
        const current = state.attempt;
        if (current && current.id === a.id && current.replayCount === a.replayCount) attemptPatch({ replayCount: a.replayCount + 1 });
      }, () => {});
      try {
        ports.audio.play(key).then(resolve, reject);
      } catch (error: unknown) {
        reject(error);
      }
      void operation.then(() => {
        if (generation === token && replayPending === operation) replayPending = undefined;
      }, () => {
        if (generation === token && replayPending === operation) replayPending = undefined;
      });
      return operation;
    },
    hint: (): void => {
      requirePhase('answering', 'presenting', 'hinting');
      const a = active();
      if (a.hintCount >= current().hints.length) throw new Error('No more hints');
      attemptPatch({ hintCount: a.hintCount + 1 }, 'hinting');
    },
    showExample: (): void => {
      requireExamplePhase();
      const q = current();
      if (!q.parentGuide.exampleAnswers.some(text => text.trim().length > 0)
        && !q.hints.some(hint => hint.type === 'example' && hint.text.trim().length > 0)) {
        throw new Error('No text example');
      }
      attemptPatch({ modelCount: active().modelCount + 1 });
    },
    model: async (key?: string): Promise<void> => {
      requireExamplePhase();
      const q = current();
      const audioKey = key ?? ('modelAudioKey' in q ? q.modelAudioKey : undefined);
      if (!audioKey
        || !(('modelAudioKey' in q && q.modelAudioKey === audioKey)
          || q.hints.some(h => h.type === 'example' && h.audioKey === audioKey))) throw new Error('No model audio');
      const previous = ports.audio.getState?.();
      if (previous?.key === audioKey && (previous.status === 'loading' || previous.status === 'playing')) return;
      const token = generation;
      const attemptId = active().id;
      await ports.audio.play(audioKey);
      const playback = ports.audio.getState?.();
      if (playback && (playback.key !== audioKey || (playback.status !== 'playing' && playback.status !== 'ended'))) return;
      if (disposed || generation !== token || state.attempt?.id !== attemptId || state.settled || state.saving) return;
      try { requireExamplePhase(); } catch { return; }
      attemptPatch({ modelCount: active().modelCount + 1 });
    },
    setOptionOrder: (ids: string[]): void => {
      requirePhase('presenting', 'answering', 'hinting');
      const q = current();
      if (!('options' in q)
        || !validPermutation(ids, q.options.map(o => o.id))) throw new Error('Invalid option order');
      attemptPatch({ optionOrder: [...ids] });
    },
    setCardOrder: (ids: string[]): void => {
      requirePhase('presenting', 'answering', 'hinting');
      const q = current();
      if (q.type !== 'picture_order'
        || !validPermutation(ids, q.cards.map(c => c.id))) throw new Error('Invalid card order');
      attemptPatch({ cardOrder: [...ids] });
    },
    select: (id: string): void => {
      requirePhase('answering');
      const q = current();
      if (!('options' in q)
        || !q.options.some(o => o.id === id)) throw new Error('Invalid option');
      const result = q.acceptedOptionIds.includes(id) ? classify('independent') : null;
      attemptPatch({ selectedOptionId: id, result }, 'reviewing');
    },
    order: (ids: string[]): void => {
      requirePhase('answering');
      const q = current();
      if (q.type !== 'picture_order'
        || !validPermutation(ids, q.cards.map(c => c.id))) throw new Error('Invalid order');
      const correct = q.orderRule.kind === 'accepted_sequences' ? q.orderRule.sequences.some(seq => seq.every((id, i) => id === ids[i])) : null;
      attemptPatch({ cardOrder: [...ids], orderResult: correct ? classify('independent') : null }, 'reviewing');
    },
    confirmOrder: (result: CompletionResult): void => {
      requirePhase('reviewing');
      const q = current();
      if (q.type !== 'picture_order'
        || q.orderRule.kind !== 'parent_review'
        || active().orderResult !== null) throw new Error('Order does not require review');
      attemptPatch({ orderResult: classify(result) });
    },
    confirm: (result: CompletionResult): void => {
      requirePhase('answering', 'reviewing');
      const q = current();
      const a = active();
      if ('options' in q
        || a.result !== null) throw new Error('Attempt already answered');
      if (q.type === 'picture_order' && a.orderResult === null) throw new Error('Order not confirmed');
      const value = classify(result);
      attemptPatch(q.type === 'picture_order' ? {
        recallResult: value, result: value === 'not_completed'
          || a.orderResult === 'not_completed' ? 'not_completed' : classify(a.orderResult === 'modeled'
            || value === 'modeled' ? 'modeled' : a.orderResult === 'prompted'
              || value === 'prompted' ? 'prompted' : 'independent')
      } : { result: value, ...(q.type === 'story_recall' ? { recallResult: value } : {}) }, 'reviewing');
    },
    dialogueTurn: (turn: number): void => {
      requirePhase('answering');
      const q = current();
      if (q.type !== 'dialogue'
        || !Number.isInteger(turn)
        || turn < 0
        || turn >= q.dialogueTurns.length) throw new Error('Invalid dialogue turn');
      attemptPatch({ dialogueTurn: turn });
    },
    retry: (): void => {
      requirePhase('reviewing');
      const a = active();
      if (a.result !== null) throw new Error('Attempt already answered');
      attemptPatch({ retryCount: a.retryCount + 1, selectedOptionId: null, orderResult: null }, 'answering');
    },
    skip: (): void => {
      requirePhase('presenting', 'answering', 'hinting', 'reviewing');
      const q = current();
      if (active().result !== null) throw new Error('Attempt already answered');
      attemptPatch({ result: 'not_completed', ...(q.type === 'picture_order' ? { recallResult: 'not_completed' } : {}) }, 'reviewing');
    },
    finalize: (): Promise<void> => {
      if (pending) return pending;
      requirePhase('reviewing');
      const a = active();
      if (a.result === null) throw new Error('Attempt incomplete');
      const token = generation;
      const snap = snapshot();
      const stars: 0 | 1 = a.result === 'not_completed' ? 0 : current().rewardStars;
      const savedAttempt = snap.attempt!;
      const checkpoint: TrainingSnapshot = { ...snap, revision: snap.revision + 1, settled: true, awardedStars: snap.awardedStars + stars };
      const operation = Promise.resolve().then(() => ports.repository.finalizeAttempt({ attempt: savedAttempt, stars, checkpoint })).then(raw => {
        const settled = settlementSchema.parse(raw);
        if (token !== generation) return;
        const stored = settled.attempt;
        const cp = settled.checkpoint;
        if (stored.id !== savedAttempt.id
          || stored.sessionId !== snap.sessionId
          || stored.exerciseId !== savedAttempt.exerciseId
          || stored.exerciseVersion !== savedAttempt.exerciseVersion
          || stored.position !== snap.index
          || cp.sessionId !== snap.sessionId
          || cp.childId !== snap.childId
          || cp.moduleId !== snap.moduleId
          || cp.difficulty !== snap.difficulty
          || cp.mode !== snap.mode
          || cp.startedAt !== snap.startedAt
          || cp.index !== snap.index
          || cp.phase !== 'reviewing'
          || !cp.settled
          || JSON.stringify(cp.refs) !== JSON.stringify(snap.refs)
          || JSON.stringify(cp.attempt) !== JSON.stringify(stored)
          || stored.result === null
          || settled.stars !== (stored.result === 'not_completed' ? 0 : current().rewardStars)
          || cp.awardedStars !== snap.awardedStars + settled.stars) throw new Error('Invalid repository settlement');
        if (token === generation) {
          const local = snapshot();
          started = ports.now();
          const ownSettlement = JSON.stringify(stored) === JSON.stringify(savedAttempt);
          update({ attempt: stored, settled: true, awardedStars: cp.awardedStars, activeDurationMs: ownSettlement ? Math.max(cp.activeDurationMs, local.activeDurationMs) : cp.activeDurationMs, updatedAt: cp.updatedAt, revision: Math.max(state.revision + 1, cp.revision), saving: false }, false);
        }
      }).catch((error: unknown) => {
        if (token === generation) update({ saving: false, saveError: true });
        throw error;
      }).finally(() => {
        if (token === generation && pending === operation) pending = undefined;
      });
      pending = operation;
      update({ saving: true, saveError: false });
      return operation;
    },
    next: (): void => {
      requirePhase('reviewing');
      if (!state.settled) throw new Error('Attempt not saved');
      stopAudio();
      if (state.index + 1 === questions.length) {
        update({ phase: 'completed' });
        return;
      }
      const index = state.index + 1;
      const attempt = makeAttempt(questions[index], index, state.sessionId);
      started = ports.now();
      update({ index, phase: 'presenting', settled: false, attempt });
    },
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      generation++;
      pending = undefined;
      stopAudio();
      listeners.clear();
    },
  };
}
