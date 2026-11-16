import "fake-indexeddb/auto";
import { describe, it, expect } from "vitest";
import { createLocalRepository } from "../../../src/lib/db/repository";

const now = "2026-01-01T00:00:00.000Z";
const attempt = {
  id: "a",
  sessionId: "s",
  exerciseId: "q",
  exerciseVersion: 1,
  position: 0,
  result: "prompted" as const,
  selectedOptionId: "x",
  optionOrder: ["y", "x"],
  cardOrder: ["b", "a"],
  orderResult: null,
  recallResult: null,
  dialogueTurn: 0,
  hintCount: 1,
  replayCount: 0,
  modelCount: 0,
  retryCount: 0,
  activeDurationMs: 10,
};
const snapshot = {
  version: 1 as const,
  revision: 0,
  sessionId: "s",
  childId: "child",
  moduleId: "listen" as const,
  difficulty: 1 as const,
  mode: "teaching" as const,
  startedAt: now,
  updatedAt: now,
  refs: [{ id: "q", version: 1 }],
  index: 0,
  phase: "reviewing" as const,
  attempt,
  activeDurationMs: 10,
  awardedStars: 0,
  settled: false,
};
const settled = { ...snapshot, settled: true, awardedStars: 1 };
const name = () => `test-${crypto.randomUUID()}`;
describe("local repository", () => {
  it("persists and settles concurrently once across instances and exports all tables", async () => {
    const dbName = name();
    const a = createLocalRepository({ name: dbName });
    const b = createLocalRepository({ name: dbName });
    await a.getOrCreateProfile({ id: "child" });
    await a.startSession({
      ...snapshot,
      attempt: { ...attempt, result: null },
    });
    const first = { attempt, stars: 1 as const, checkpoint: settled };
    const other = {
      attempt: { ...attempt, result: "not_completed" as const },
      stars: 0 as const,
      checkpoint: {
        ...settled,
        attempt: { ...attempt, result: "not_completed" as const },
        awardedStars: 0,
      },
    };
    const results = await Promise.all([
      a.finalizeAttempt(first),
      b.finalizeAttempt(other),
    ]);
    expect(results[0]).toEqual(results[1]);
    const c = createLocalRepository({ name: dbName });
    const backup = await c.exportBackup("1");
    expect(backup.attempts).toHaveLength(1);
    expect(backup.rewards).toHaveLength(1);
    expect(backup.sessions[0].checkpoint?.attempt?.optionOrder).toEqual([
      "y",
      "x",
    ]);
    expect(backup).toHaveProperty("children");
    expect(backup).toHaveProperty("observations");
    expect(backup).toHaveProperty("settings");
  });
  it("rolls back invalid settlement and preserves checkpoint, and clear rejects stale instance writes", async () => {
    const dbName = name();
    const a = createLocalRepository({ name: dbName });
    const b = createLocalRepository({ name: dbName });
    await a.getOrCreateProfile({ id: "child" });
    await a.startSession({
      ...snapshot,
      attempt: { ...attempt, result: null },
    });
    await b.readSettings();
    await expect(
      a.finalizeAttempt({
        attempt: { ...attempt, exerciseVersion: 2 },
        stars: 1,
        checkpoint: settled,
      }),
    ).rejects.toThrow();
    expect((await a.exportBackup("1")).attempts).toHaveLength(0);
    await a.clearLocalData();
    await expect(b.saveCheckpoint(snapshot)).rejects.toThrow();
    expect((await a.exportBackup("1")).sessions).toHaveLength(0);
  });
});

it("upgrades version 1 without losing records", async () => {
  const { default: Dexie } = await import("dexie");
  const { LocalDatabase } = await import("../../../src/lib/db/dexie");
  const dbName = name();
  const old = new Dexie(dbName);
  old.version(1).stores({
    children: "id",
    sessions: "id,childId,moduleId,startedAt,status",
    attempts: "id,sessionId,exerciseId,[sessionId+exerciseId]",
    observations: "id,childId,createdAt",
    rewards: "id,&attemptId,sessionId",
    settings: "key",
  });
  await old
    .table("children")
    .add({ id: "child", createdAt: now, updatedAt: now });
  await old.table("sessions").add({
    id: "s",
    childId: "child",
    moduleId: "listen",
    difficulty: 1,
    mode: "teaching",
    startedAt: now,
    status: "in_progress",
    activeDurationMs: 0,
    checkpoint: Object.fromEntries(
      Object.entries(snapshot).filter(([key]) => key !== "revision"),
    ),
  });
  old.close();
  const upgraded = new LocalDatabase(dbName);
  await upgraded.open();
  expect(await upgraded.children.get("child")).toMatchObject({ id: "child" });
  expect((await upgraded.sessions.get("s"))?.questionRefs).toEqual(
    snapshot.refs,
  );
  expect(await upgraded.settings.get("__generation")).toBeDefined();
  upgraded.close();
});
it("rolls back an attempt when the unique reward insertion fails and can retry", async () => {
  const { LocalDatabase } = await import("../../../src/lib/db/dexie");
  const dbName = name();
  const repo = createLocalRepository({ name: dbName });
  await repo.getOrCreateProfile({ id: "child" });
  await repo.startSession({
    ...snapshot,
    attempt: { ...attempt, result: null },
  });
  const db = new LocalDatabase(dbName);
  await db.rewards.add({
    id: "conflict",
    attemptId: "a",
    sessionId: "s",
    childId: "child",
    stars: 1,
    createdAt: now,
  });
  await expect(
    repo.finalizeAttempt({ attempt, stars: 1, checkpoint: settled }),
  ).rejects.toThrow();
  expect(await db.attempts.count()).toBe(0);
  expect((await repo.findResumableSession("child"))?.checkpoint?.settled).toBe(
    false,
  );
  await db.rewards.delete("conflict");
  await repo.finalizeAttempt({ attempt, stars: 1, checkpoint: settled });
  expect(await db.attempts.count()).toBe(1);
  db.close();
});
it("rejects corrupted settings and keeps a completed session without checkpoint", async () => {
  const { LocalDatabase } = await import("../../../src/lib/db/dexie");
  const dbName = name();
  const repo = createLocalRepository({ name: dbName });
  await repo.getOrCreateProfile({ id: "child" });
  await repo.startSession({
    ...snapshot,
    attempt: { ...attempt, result: null },
  });
  await repo.finalizeAttempt({ attempt, stars: 1, checkpoint: settled });
  await repo.completeSession("s");
  expect((await repo.listHistory("child"))[0]).toMatchObject({
    status: "completed",
  });
  expect((await repo.listHistory("child"))[0].checkpoint).toBeUndefined();
  const db = new LocalDatabase(dbName);
  await db
    .table("settings")
    .put({ key: "preferences", value: { volume: 5 }, updatedAt: now });
  await expect(repo.readSettings()).rejects.toThrow();
  db.close();
});
it("exports every business table and rejects stale and forged checkpoints", async () => {
  const repo = createLocalRepository({ name: name() });
  await repo.getOrCreateProfile({ id: "child" });
  await repo.startSession({
    ...snapshot,
    attempt: { ...attempt, result: null },
  });
  const withHint = {
    ...snapshot,
    revision: 1,
    updatedAt: "2026-01-01T00:00:01.000Z",
    attempt: { ...attempt, hintCount: 2 },
  };
  await repo.saveCheckpoint(withHint);
  await repo.saveCheckpoint(snapshot);
  await repo.saveCheckpoint({ ...withHint, settled: true, awardedStars: 1 });
  expect((await repo.getSession("s"))?.checkpoint?.settled).toBe(false);
  await repo.saveObservation({
    id: "o",
    childId: "child",
    category: "practice",
    note: "观察",
    createdAt: now,
  });
  const settings = await repo.readSettings();
  await repo.updateSettings({ ...settings, volume: 0.5 });
  const result = await repo.exportBackup("1");
  expect(result.children).toHaveLength(1);
  expect(result.sessions).toHaveLength(1);
  expect(result.observations).toHaveLength(1);
  expect(result.settings).toHaveLength(1);
  expect(result.attempts).toHaveLength(0);
  expect(result.rewards).toHaveLength(0);
});
it("does not roll back a later question when the earlier settlement is retried", async () => {
  const repo = createLocalRepository({ name: name() });
  await repo.getOrCreateProfile({ id: "child" });
  const first = {
    ...snapshot,
    refs: [
      { id: "q", version: 1 },
      { id: "q2", version: 1 },
    ],
  };
  const done = { ...first, settled: true, awardedStars: 1 };
  await repo.startSession({ ...first, attempt: { ...attempt, result: null } });
  await repo.finalizeAttempt({ attempt, stars: 1, checkpoint: done });
  const second = {
    ...done,
    revision: 2,
    index: 1,
    settled: false,
    attempt: {
      ...attempt,
      id: "b",
      exerciseId: "q2",
      position: 1,
      result: null,
    },
    updatedAt: "2026-01-01T00:00:01.000Z",
  };
  await repo.saveCheckpoint(second);
  await repo.finalizeAttempt({ attempt, stars: 1, checkpoint: done });
  expect((await repo.findResumableSession("child"))?.checkpoint?.index).toBe(1);
});
it("surfaces unavailable IndexedDB without reporting a successful save", async () => {
  const { default: Dexie } = await import("dexie");
  const { vi } = await import("vitest");
  const spy = vi
    .spyOn(Dexie.dependencies.indexedDB, "open")
    .mockImplementation(() => {
      throw new Error("storage unavailable");
    });
  const repo = createLocalRepository({ name: name() });
  try {
    await expect(repo.getOrCreateProfile()).rejects.toThrow(
      "storage unavailable",
    );
  } finally {
    spy.mockRestore();
  }
  expect(await repo.getOrCreateProfile()).toHaveProperty("id");
});
it("merges module settings without losing other preferences and supports parent queries", async () => {
  const repo = createLocalRepository({ name: name() });
  await repo.getOrCreateProfile({ id: "child" });
  await repo.startSession({
    ...snapshot,
    attempt: { ...attempt, result: null },
  });
  await repo.updateSettings({
    volume: 0.4,
    modules: { story: { difficulty: 3, themes: ["daily"] } },
  });
  const updated = await repo.updateSettings({
    modules: { listen: { enabled: false } },
  });
  expect(updated.volume).toBe(0.4);
  expect(updated.modules.story).toMatchObject({
    difficulty: 3,
    themes: ["daily"],
  });
  expect(updated.modules.listen.enabled).toBe(false);
  expect((await repo.getSession("s"))?.id).toBe("s");
  await repo.abandonSession("s");
  expect((await repo.getSession("s"))?.status).toBe("abandoned");
  expect(await repo.findResumableSession("child")).toBeUndefined();
  expect(await repo.listRewards({ childId: "child" })).toEqual([]);
});
it("keeps the first semantic snapshot at the same revision and ignores older writes", async () => {
  const repo = createLocalRepository({ name: name() });
  await repo.getOrCreateProfile({ id: "child" });
  await repo.startSession({
    ...snapshot,
    attempt: { ...attempt, result: null },
  });
  const first = {
    ...snapshot,
    revision: 2,
    attempt: { ...attempt, selectedOptionId: "y" },
  };
  await repo.saveCheckpoint(first);
  await repo.saveCheckpoint({
    ...first,
    attempt: { ...first.attempt, selectedOptionId: "x" },
  });
  await repo.saveCheckpoint({ ...snapshot, revision: 1 });
  expect(
    (await repo.getSession("s"))?.checkpoint?.attempt?.selectedOptionId,
  ).toBe("y");
});
it("advances canonical settlement revision and merges only nondecreasing durations at equal revision", async () => {
  const repo = createLocalRepository({ name: name() });
  await repo.getOrCreateProfile({ id: "child" });
  const initial = { ...snapshot, attempt: { ...attempt, result: null } };
  await repo.startSession(initial);
  const progress = {
    ...initial,
    revision: 4,
    activeDurationMs: 20,
    attempt: { ...initial.attempt, activeDurationMs: 20 },
  };
  await repo.saveCheckpoint(progress);
  await repo.saveCheckpoint({
    ...progress,
    activeDurationMs: 25,
    attempt: { ...progress.attempt, activeDurationMs: 25 },
  });
  await repo.saveCheckpoint({
    ...progress,
    activeDurationMs: 21,
    attempt: { ...progress.attempt, activeDurationMs: 21 },
  });
  expect((await repo.getSession("s"))?.checkpoint?.activeDurationMs).toBe(25);
  const finalAttempt = { ...attempt, activeDurationMs: 25 };
  const result = await repo.finalizeAttempt({
    attempt: finalAttempt,
    stars: 1,
    checkpoint: {
      ...settled,
      revision: 4,
      activeDurationMs: 25,
      attempt: finalAttempt,
    },
  });
  expect(result.checkpoint.revision).toBe(5);
  expect((await repo.getSession("s"))?.checkpoint?.revision).toBe(5);
});
it("settles and restores through the real training engine", async () => {
  const { createTrainingEngine } = await import(
    "../../../src/features/training/engine"
  );
  const question = {
    id: "q",
    title: "question",
    moduleId: "story" as const,
    skillId: "s",
    difficulty: 1 as const,
    mode: "teaching" as const,
    objective: "o",
    prompt: { text: "p", audioKey: "p" },
    hints: [],
    parentGuide: {
      instruction: "i",
      exampleAnswers: [],
      observationPoints: [],
    },
    rewardStars: 1 as const,
    version: 1,
    status: "draft" as const,
    type: "picture_order" as const,
    cards: [
      { id: "a", imageKey: "a", description: "a" },
      { id: "b", imageKey: "b", description: "b" },
    ],
    orderRule: { kind: "accepted_sequences" as const, sequences: [["a", "b"]] },
    modelStory: "story",
    modelAudioKey: "model",
    recallPrompt: "r",
    assessmentMode: "auto_order_parent_recall" as const,
  };
  const repo = createLocalRepository({ name: name() });
  await repo.getOrCreateProfile({ id: "child" });
  let id = 0;
  const ports = {
    repository: repo,
    audio: { play: async () => {}, stop: () => {} },
    id: () => `id-${++id}`,
    now: () => Date.parse(now),
  };
  const engine = createTrainingEngine(ports);
  engine.start([question], {
    childId: "child",
    moduleId: "story",
    difficulty: 1,
    mode: "teaching",
  });
  await repo.startSession(engine.snapshot());
  engine.answer();
  engine.order(["a", "b"]);
  engine.confirm("independent");
  await repo.saveCheckpoint(engine.snapshot());
  await engine.finalize();
  const saved = await repo.findResumableSession("child");
  const restored = createTrainingEngine(ports);
  restored.restore(saved?.checkpoint, [question]);
  expect(restored.getState().settled).toBe(true);
  expect(await repo.totalStars("child")).toBe(1);
});
it("enforces one stored attempt per session position even for different IDs", async () => {
  const { LocalDatabase } = await import("../../../src/lib/db/dexie");
  const dbName = name();
  const repo = createLocalRepository({ name: dbName });
  await repo.getOrCreateProfile({ id: "child" });
  await repo.startSession({
    ...snapshot,
    attempt: { ...attempt, result: null },
  });
  await repo.finalizeAttempt({ attempt, stars: 1, checkpoint: settled });
  const db = new LocalDatabase(dbName);
  const first = await db.attempts.get("a");
  expect(first).toBeDefined();
  if (!first) throw new Error("missing attempt");
  await expect(
    db.attempts.add({ ...first, id: "different" }),
  ).rejects.toThrow();
  const conflicting = { ...attempt, id: "different" };
  await expect(
    repo.finalizeAttempt({
      attempt: conflicting,
      stars: 1,
      checkpoint: { ...settled, attempt: conflicting, revision: 100 },
    }),
  ).rejects.toThrow();
  expect(await repo.listAttempts("s")).toHaveLength(1);
  expect(await repo.totalStars("child")).toBe(1);
  db.close();
});
it("cannot complete a session missing an earlier position and rejects late checkpoints", async () => {
  const { LocalDatabase } = await import("../../../src/lib/db/dexie");
  const dbName = name();
  const repo = createLocalRepository({ name: dbName });
  await repo.getOrCreateProfile({ id: "child" });
  const initial = {
    ...snapshot,
    refs: [
      { id: "q", version: 1 },
      { id: "q2", version: 1 },
    ],
    attempt: { ...attempt, result: null },
  };
  await repo.startSession(initial);
  const db = new LocalDatabase(dbName);
  const firstSession = await db.sessions.get("s");
  if (!firstSession) throw new Error("missing session");
  const last = {
    ...initial,
    index: 1,
    revision: 5,
    settled: true,
    awardedStars: 1,
    attempt: { ...attempt, id: "b", exerciseId: "q2", position: 1 },
  };
  await db.sessions.put({ ...firstSession, checkpoint: last });
  await expect(repo.completeSession("s")).rejects.toThrow();
  await db.sessions.put(firstSession);
  await repo.finalizeAttempt({
    attempt,
    stars: 1,
    checkpoint: { ...initial, attempt, settled: true, awardedStars: 1 },
  });
  const next = {
    ...initial,
    index: 1,
    revision: 10,
    settled: false,
    awardedStars: 1,
    attempt: {
      ...attempt,
      id: "b",
      exerciseId: "q2",
      position: 1,
      result: null,
    },
  };
  await repo.saveCheckpoint(next);
  await expect(
    repo.saveCheckpoint({ ...initial, revision: 100 }),
  ).rejects.toThrow();
  expect((await repo.getSession("s"))?.checkpoint?.index).toBe(1);
  const lastAttempt = { ...attempt, id: "b", exerciseId: "q2", position: 1 };
  await repo.finalizeAttempt({
    attempt: lastAttempt,
    stars: 1,
    checkpoint: {
      ...next,
      attempt: lastAttempt,
      settled: true,
      awardedStars: 2,
    },
  });
  await repo.completeSession("s");
  await expect(
    repo.saveCheckpoint({ ...next, revision: 200 }),
  ).rejects.toThrow();
  await repo.finalizeAttempt({
    attempt,
    stars: 1,
    checkpoint: { ...initial, attempt, settled: true, awardedStars: 1 },
  });
  expect((await repo.getSession("s"))?.status).toBe("completed");
  expect(await repo.totalStars("child")).toBe(2);
  db.close();
});
it("reconciles two real engines forked from one session without awarding either position twice", async () => {
  const { createTrainingEngine } = await import(
    "../../../src/features/training/engine"
  );
  const base = {
    title: "question",
    moduleId: "story" as const,
    skillId: "s",
    difficulty: 1 as const,
    mode: "teaching" as const,
    objective: "o",
    prompt: { text: "p", audioKey: "p" },
    hints: [{ level: 1 as const, type: "text" as const, text: "hint" }],
    parentGuide: {
      instruction: "i",
      exampleAnswers: [],
      observationPoints: [],
    },
    rewardStars: 1 as const,
    version: 1,
    status: "draft" as const,
    type: "picture_order" as const,
    cards: [
      { id: "a", imageKey: "a", description: "a" },
      { id: "b", imageKey: "b", description: "b" },
    ],
    orderRule: { kind: "accepted_sequences" as const, sequences: [["a", "b"]] },
    modelStory: "story",
    modelAudioKey: "model",
    recallPrompt: "r",
    assessmentMode: "auto_order_parent_recall" as const,
  };
  const questions = [
    { ...base, id: "q1" },
    { ...base, id: "q2" },
  ];
  const dbName = name();
  const a = createLocalRepository({ name: dbName });
  const b = createLocalRepository({ name: dbName });
  await a.getOrCreateProfile({ id: "child" });
  let counter = 0;
  const ports = (repository: typeof a) => ({
    repository,
    audio: { play: async () => {}, stop: () => {} },
    id: () => `session-${++counter}`,
    now: () => Date.parse(now),
  });
  const original = createTrainingEngine(ports(a));
  original.start(questions, {
    childId: "child",
    moduleId: "story",
    difficulty: 1,
    mode: "teaching",
  });
  const initial = original.snapshot();
  await a.startSession(initial);
  const first = createTrainingEngine(ports(a));
  const second = createTrainingEngine(ports(b));
  first.restore(initial, questions);
  second.restore(initial, questions);
  first.answer();
  first.order(["a", "b"]);
  first.confirm("independent");
  second.answer();
  second.hint();
  second.answer();
  second.order(["a", "b"]);
  second.confirm("independent");
  const revision = second.snapshot().revision;
  expect(revision).toBeGreaterThan(first.snapshot().revision);
  await first.finalize();
  await second.finalize();
  expect(second.getState().attempt?.result).toBe("independent");
  expect(second.getState().revision).toBeGreaterThanOrEqual(revision);
  first.next();
  second.next();
  expect(first.getState().attempt?.id).toBe(second.getState().attempt?.id);
  await a.saveCheckpoint(first.snapshot());
  first.answer();
  first.order(["a", "b"]);
  first.confirm("independent");
  await first.finalize();
  second.answer();
  second.hint();
  second.answer();
  second.order(["a", "b"]);
  second.confirm("independent");
  await second.finalize();
  const attempts = await a.listAttempts(initial.sessionId);
  expect(attempts).toHaveLength(2);
  expect(new Set(attempts.map((v) => v.position)).size).toBe(2);
  expect(await a.totalStars("child")).toBe(2);
  await a.completeSession(initial.sessionId);
  await expect(
    b.saveCheckpoint({
      ...second.snapshot(),
      revision: second.snapshot().revision + 100,
    }),
  ).rejects.toThrow();
  expect((await a.getSession(initial.sessionId))?.status).toBe("completed");
});
it("adds the session-position unique index when upgrading v2 and preserves attempts", async () => {
  const { default: Dexie } = await import("dexie");
  const { LocalDatabase } = await import("../../../src/lib/db/dexie");
  const dbName = name();
  const old = new Dexie(dbName);
  old.version(2).stores({
    children: "id",
    sessions: "id,childId,moduleId,startedAt,status",
    attempts: "id,sessionId,exerciseId,[sessionId+exerciseId]",
    observations: "id,childId,createdAt",
    rewards: "id,&attemptId,sessionId",
    settings: "key",
  });
  const record = {
    ...attempt,
    childId: "child",
    completedAt: now,
    stars: 1 as const,
    checkpoint: settled,
  };
  await old.table("attempts").add(record);
  old.close();
  const upgraded = new LocalDatabase(dbName);
  await upgraded.open();
  expect(await upgraded.attempts.get("a")).toMatchObject({
    id: "a",
    position: 0,
  });
  await expect(
    upgraded.attempts.add({ ...record, id: "other" }),
  ).rejects.toThrow();
  upgraded.close();
});
it("dedupes duplicate positions when upgrading and keeps the first record", async () => {
  const { default: Dexie } = await import("dexie");
  const { LocalDatabase } = await import("../../../src/lib/db/dexie");
  const dbName = name();
  const old = new Dexie(dbName);
  old.version(2).stores({
    children: "id",
    sessions: "id,childId,moduleId,startedAt,status",
    attempts: "id,sessionId,exerciseId,[sessionId+exerciseId]",
    observations: "id,childId,createdAt",
    rewards: "id,&attemptId,sessionId",
    settings: "key",
  });
  const record = {
    ...attempt,
    childId: "child",
    completedAt: now,
    stars: 1 as const,
    checkpoint: settled,
  };
  await old.table("attempts").bulkAdd([record, { ...record, id: "other" }]);
  old.close();
  const upgraded = new LocalDatabase(dbName);
  await upgraded.open();
  const rows = await upgraded.attempts.toArray();
  expect(rows).toHaveLength(1);
  expect(rows[0].id).toBe("a");
  await expect(
    upgraded.attempts.add({ ...record, id: "third" }),
  ).rejects.toThrow();
  upgraded.close();
});
it("isolates sessions without question references instead of failing the upgrade", async () => {
  const { default: Dexie } = await import("dexie");
  const { LocalDatabase } = await import("../../../src/lib/db/dexie");
  const dbName = name();
  const old = new Dexie(dbName);
  old.version(1).stores({
    children: "id",
    sessions: "id,childId,moduleId,startedAt,status",
    attempts: "id,sessionId,exerciseId,[sessionId+exerciseId]",
    observations: "id,childId,createdAt",
    rewards: "id,&attemptId,sessionId",
    settings: "key",
  });
  await old.table("sessions").bulkAdd([
    {
      id: "good",
      childId: "child",
      moduleId: "listen",
      difficulty: 1,
      mode: "teaching",
      startedAt: now,
      status: "completed",
      questionRefs: [{ id: "q", version: 1 }],
      activeDurationMs: 0,
    },
    {
      id: "broken",
      childId: "child",
      moduleId: "listen",
      difficulty: 1,
      mode: "teaching",
      startedAt: now,
      status: "in_progress",
      activeDurationMs: 0,
    },
  ]);
  old.close();
  const upgraded = new LocalDatabase(dbName);
  await upgraded.open();
  const ids = (await upgraded.sessions.toArray()).map((s) => s.id);
  expect(ids).toContain("good");
  expect(ids).not.toContain("broken");
  upgraded.close();
});
it("allows new operations on an old repository after rejecting a stale write", async () => {
  const dbName = name();
  const a = createLocalRepository({ name: dbName });
  const b = createLocalRepository({ name: dbName });
  await a.getOrCreateProfile({ id: "child" });
  await a.startSession({ ...snapshot, attempt: { ...attempt, result: null } });
  await b.readSettings();
  await a.clearLocalData();
  await expect(b.saveCheckpoint(snapshot)).rejects.toThrow();
  expect((await b.readSettings()).volume).toBe(1);
  const profile = await b.getOrCreateProfile();
  expect(profile.id).not.toBe("child");
  await expect(
    b.startSession({ ...snapshot, attempt: { ...attempt, result: null } }),
  ).rejects.toThrow();
  const backup = await b.exportBackup("1");
  expect(backup.sessions).toHaveLength(0);
  expect(backup.children).toHaveLength(1);
});
it("listPlayedRefs counts completed questions and excludes skipped ones", async () => {
  const dbName = name();
  const a = createLocalRepository({ name: dbName });
  await a.getOrCreateProfile({ id: "child" });
  await a.startSession({
    ...snapshot,
    sessionId: "s1",
    attempt: { ...attempt, id: "a1", sessionId: "s1", result: null },
  });
  await a.finalizeAttempt({
    attempt: { ...attempt, id: "a1", sessionId: "s1", result: "prompted" },
    stars: 1,
    checkpoint: { ...settled, sessionId: "s1", attempt: { ...attempt, id: "a1", sessionId: "s1", result: "prompted" } },
  });
  await a.startSession({
    ...snapshot,
    sessionId: "s2",
    refs: [{ id: "q2", version: 1 }],
    attempt: { ...attempt, id: "a2", sessionId: "s2", exerciseId: "q2", hintCount: 0, result: null },
  });
  await a.finalizeAttempt({
    attempt: {
      ...attempt,
      id: "a2",
      sessionId: "s2",
      exerciseId: "q2",
      hintCount: 0,
      result: "not_completed",
    },
    stars: 0,
    checkpoint: {
      ...settled,
      sessionId: "s2",
      refs: [{ id: "q2", version: 1 }],
      attempt: { ...attempt, id: "a2", sessionId: "s2", exerciseId: "q2", hintCount: 0, result: "not_completed" },
      awardedStars: 0,
    },
  });
  await a.completeSession("s1");
  await a.completeSession("s2");
  const refs = await a.listPlayedRefs("child", "listen");
  expect(refs).toEqual([{ id: "q", version: 1 }]);
  // Whole-session questionRefs would have contained q2; skipping must not.
});
it("rejects corrupt attempt records with null results or mismatched checkpoints", async () => {
  const { LocalDatabase } = await import("../../../src/lib/db/dexie");
  const dbName = name();
  const repo = createLocalRepository({ name: dbName });
  await repo.getOrCreateProfile({ id: "child" });
  await repo.startSession({
    ...snapshot,
    attempt: { ...attempt, result: null },
  });
  await repo.finalizeAttempt({ attempt, stars: 1, checkpoint: settled });
  const db = new LocalDatabase(dbName);
  const record = await db.attempts.get("a");
  if (!record) throw new Error("missing record");
  await db.table("attempts").put({ ...record, result: null });
  await expect(repo.listAttempts("s")).rejects.toThrow();
  await db.table("attempts").put({
    ...record,
    checkpoint: {
      ...record.checkpoint,
      attempt: { ...attempt, id: "other" },
    },
  });
  await expect(repo.listAttempts("s")).rejects.toThrow();
  await db
    .table("attempts")
    .put({ ...record, checkpoint: { ...record.checkpoint, childId: "other" } });
  await expect(repo.exportBackup("1")).rejects.toThrow();
  db.close();
});
it("does not replay multiple old writes queued before a clear completes", async () => {
  const dbName = name();
  const a = createLocalRepository({ name: dbName });
  const b = createLocalRepository({ name: dbName });
  await a.getOrCreateProfile({ id: "child" });
  await a.startSession({ ...snapshot, attempt: { ...attempt, result: null } });
  await b.readSettings();
  const clearing = a.clearLocalData();
  const oldWrite1 = b.saveCheckpoint(snapshot);
  const oldWrite2 = b.saveCheckpoint(snapshot);
  const outcomes = await Promise.allSettled([clearing, oldWrite1, oldWrite2]);
  expect(outcomes[0].status).toBe("fulfilled");
  expect(outcomes[1].status).toBe("rejected");
  expect(outcomes[2].status).toBe("rejected");
  expect((await b.readSettings()).volume).toBe(1);
  expect((await b.exportBackup("1")).sessions).toHaveLength(0);
});
it("uses story L2 for new preferences without overriding saved or manually selected L1", async () => {
  const dbName = name();
  const repo = createLocalRepository({ name: dbName });
  await repo.getOrCreateProfile();
  const defaults = await repo.readSettings();
  expect(defaults.modules.listen.difficulty).toBe(1);
  expect(defaults.modules.speak.difficulty).toBe(1);
  expect(defaults.modules.story.difficulty).toBe(2);
  await repo.updateSettings({ modules: { story: { difficulty: 1 } } });
  expect((await repo.readSettings()).modules.story.difficulty).toBe(1);
  const reopened = createLocalRepository({ name: dbName });
  expect((await reopened.readSettings()).modules.story.difficulty).toBe(1);
});
