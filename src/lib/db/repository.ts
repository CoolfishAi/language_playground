import { createId } from '../id';
import { z } from "zod";
import { LocalDatabase } from "./dexie";
import {
  attemptRecordSchema,
  defaultSettings,
  observationSchema,
  profileSchema,
  rewardSchema,
  sessionSchema,
  settingRecordSchema,
  settingsSchema,
  settingsUpdateSchema,
} from "../../types/database";
import type {
  AppSettings,
  ChildProfile,
  ParentObservation,
  SettingsUpdate,
  TrainingSession,
} from "../../types/database";
import {
  attemptSchema,
  settlementSchema,
  snapshotSchema,
} from "../../types/training";
import type {
  TrainingRepository,
  TrainingSnapshot,
} from "../../types/training";

const generationSchema = z.strictObject({
  key: z.literal("__generation"),
  value: z.string().min(1),
  updatedAt: z.iso.datetime(),
});
const timestamp = (): string => new Date().toISOString();
const equal = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a) === JSON.stringify(b);
function validSnapshot(s: TrainingSnapshot): void {
  const ref = s.refs[s.index];
  const a = s.attempt;
  if (
    !ref ||
    !a ||
    new Set(s.refs.map((r) => r.id)).size !== s.refs.length ||
    s.updatedAt < s.startedAt ||
    s.awardedStars > s.index + (s.settled ? 1 : 0) ||
    a.sessionId !== s.sessionId ||
    a.position !== s.index ||
    a.exerciseId !== ref.id ||
    a.exerciseVersion !== ref.version ||
    (s.settled &&
      (!["reviewing", "completed"].includes(s.phase) || a.result === null)) ||
    (s.phase === "completed" &&
      (!s.settled || s.index !== s.refs.length - 1)) ||
    (a.result === "independent" &&
      (a.hintCount > 0 || a.retryCount > 0 || a.modelCount > 0)) ||
    (a.result === "prompted" && a.modelCount > 0)
  )
    throw new Error("Invalid checkpoint association");
}
function sameContext(s: TrainingSession, c: TrainingSnapshot): boolean {
  return (
    s.id === c.sessionId &&
    s.childId === c.childId &&
    s.moduleId === c.moduleId &&
    s.difficulty === c.difficulty &&
    s.mode === c.mode &&
    s.startedAt === c.startedAt &&
    equal(s.questionRefs, c.refs)
  );
}
function advances(old: TrainingSnapshot, next: TrainingSnapshot): boolean {
  if (
    next.index < old.index ||
    (next.index === old.index && old.settled && !next.settled)
  )
    return false;
  if (
    next.index === old.index &&
    old.attempt &&
    next.attempt &&
    old.attempt.id !== next.attempt.id
  )
    return false;
  return true;
}
export interface LocalRepository extends TrainingRepository {
  getOrCreateProfile(input?: {
    id?: string;
    nickname?: string;
    avatarKey?: "bear" | "cat" | "rabbit";
  }): Promise<ChildProfile>;
  startSession(
    snapshot: TrainingSnapshot,
    plan?: { plannedDifficulty?: number; plannedMode?: string },
  ): Promise<TrainingSession>;
  saveCheckpoint(snapshot: TrainingSnapshot): Promise<void>;
  findResumableSession(
    childId: string,
    moduleId?: TrainingSnapshot["moduleId"],
  ): Promise<TrainingSession | undefined>;
  completeSession(sessionId: string): Promise<void>;
  abandonSession(sessionId: string): Promise<void>;
  getSession(sessionId: string): Promise<TrainingSession | undefined>;
  listRewards(filter?: {
    childId?: string;
    sessionId?: string;
  }): Promise<ReturnType<typeof rewardSchema.parse>[]>;
  listHistory(childId: string): Promise<TrainingSession[]>;
  listAttempts(
    sessionId: string,
  ): Promise<ReturnType<typeof attemptRecordSchema.parse>[]>;
  /** Question refs actually completed (skip results excluded) for coverage tracking. */
  listPlayedRefs(
    childId: string,
    moduleId: string,
  ): Promise<{ id: string; version: number }[]>;
  listObservations(childId: string): Promise<ParentObservation[]>;
  totalStars(childId: string): Promise<number>;
  saveObservation(input: ParentObservation): Promise<ParentObservation>;
  readSettings(): Promise<AppSettings>;
  updateSettings(input: SettingsUpdate): Promise<AppSettings>;
  exportBackup(appVersion: string): Promise<Backup>;
  clearLocalData(): Promise<void>;
}
export interface Backup {
  formatVersion: 1;
  exportedAt: string;
  appVersion: string;
  children: ChildProfile[];
  sessions: TrainingSession[];
  attempts: ReturnType<typeof attemptRecordSchema.parse>[];
  observations: ParentObservation[];
  rewards: ReturnType<typeof rewardSchema.parse>[];
  settings: ReturnType<typeof settingRecordSchema.parse>[];
}
export function createLocalRepository(
  options: { name?: string } = {},
): LocalRepository {
  const db = new LocalDatabase(options.name);
  let epoch: Promise<string> | undefined;
  const getEpoch = (): Promise<string> =>
    (epoch ??= db
      .open()
      .then(() =>
        db.transaction("rw", db.settings, async () => {
          const existing = await db.settings.get("__generation");
          if (existing) return generationSchema.parse(existing).value;
          const value = createId();
          await db.settings.put({
            key: "__generation",
            value,
            updatedAt: timestamp(),
          });
          return value;
        }),
      )
      .catch((error) => {
        epoch = undefined;
        throw error;
      }));
  const check = async (token: string): Promise<void> => {
    const row = await db.settings.get("__generation");
    if (!row || generationSchema.parse(row).value !== token) {
      const current = epoch;
      if (current && (await current) === token && epoch === current)
        epoch = undefined;
      throw new Error("Local data was cleared");
    }
  };
  const checkpoint = async (
    raw: TrainingSnapshot,
    settling = false,
  ): Promise<void> => {
    const s = snapshotSchema.parse(raw);
    validSnapshot(s);
    const existing = sessionSchema.parse(await db.sessions.get(s.sessionId));
    if (
      existing.status !== "in_progress" ||
      !sameContext(existing, s) ||
      !existing.checkpoint
    )
      throw new Error("Stale or invalid checkpoint");
    const old = existing.checkpoint;
    if (!settling && s.revision < old.revision) return;
    if (!settling && s.revision === old.revision) {
      const semantic = (value: TrainingSnapshot): unknown => ({
        ...value,
        updatedAt: "",
        activeDurationMs: 0,
        attempt: value.attempt
          ? { ...value.attempt, activeDurationMs: 0 }
          : null,
      });
      if (!equal(semantic(old), semantic(s))) return;
      if (
        s.activeDurationMs < old.activeDurationMs ||
        (s.attempt?.activeDurationMs ?? 0) <
          (old.attempt?.activeDurationMs ?? 0)
      )
        return;
    }
    if (!advances(old, s)) throw new Error("Stale or invalid checkpoint");
    if (
      !settling &&
      old.settled &&
      s.index === old.index &&
      s.revision !== old.revision
    )
      throw new Error("Settled checkpoint cannot change");
    if (
      !settling &&
      (s.awardedStars !== old.awardedStars ||
        (s.index === old.index && s.settled !== old.settled) ||
        (s.index > old.index &&
          (!old.settled || s.index !== old.index + 1 || s.settled)))
    )
      throw new Error("Invalid checkpoint progress");
    if (
      s.index === old.index &&
      old.attempt &&
      s.attempt &&
      (s.attempt.hintCount < old.attempt.hintCount ||
        s.attempt.replayCount < old.attempt.replayCount ||
        s.attempt.modelCount < old.attempt.modelCount ||
        s.attempt.retryCount < old.attempt.retryCount ||
        s.attempt.activeDurationMs < old.attempt.activeDurationMs)
    )
      throw new Error("Stale checkpoint");
    const saved =
      s.revision === old.revision && s.updatedAt < old.updatedAt
        ? { ...s, updatedAt: old.updatedAt }
        : s;
    await db.sessions.put({
      ...existing,
      checkpoint: saved,
      activeDurationMs: saved.activeDurationMs,
    });
  };
  return {
    async getOrCreateProfile(input = {}) {
      const token = await getEpoch();
      return db.transaction("rw", db.children, db.settings, async () => {
        await check(token);
        const all = z.array(profileSchema).parse(await db.children.toArray());
        if (all.length > 1) throw new Error("Multiple local profiles");
        if (all[0]) return all[0];
        const now = timestamp();
        const profile = profileSchema.parse({
          ...input,
          id: input.id ?? createId(),
          createdAt: now,
          updatedAt: now,
        });
        await db.children.add(profile);
        return profile;
      });
    },
    async startSession(raw, plan) {
      const s = snapshotSchema.parse(raw);
      validSnapshot(s);
      if (
        s.index !== 0 ||
        s.settled ||
        s.awardedStars !== 0 ||
        s.attempt?.result !== null
      )
        throw new Error("Invalid initial session");
      const token = await getEpoch();
      return db.transaction(
        "rw",
        db.children,
        db.sessions,
        db.settings,
        async () => {
          await check(token);
          profileSchema.parse(await db.children.get(s.childId));
          const session = sessionSchema.parse({
            id: s.sessionId,
            childId: s.childId,
            moduleId: s.moduleId,
            difficulty: s.difficulty,
            mode: s.mode,
            plannedDifficulty: plan?.plannedDifficulty,
            plannedMode: plan?.plannedMode,
            startedAt: s.startedAt,
            status: "in_progress",
            questionRefs: s.refs,
            activeDurationMs: s.activeDurationMs,
            checkpoint: s,
          });
          await db.sessions.add(session);
          return session;
        },
      );
    },
    async saveCheckpoint(s) {
      const token = await getEpoch();
      await db.transaction("rw", db.sessions, db.settings, async () => {
        await check(token);
        await checkpoint(s);
      });
    },
    async findResumableSession(childId, moduleId) {
      const all = await this.listHistory(childId);
      return all.find(
        (s) =>
          s.status === "in_progress" && (!moduleId || s.moduleId === moduleId),
      );
    },
    async finalizeAttempt(raw) {
      const input = settlementSchema.parse(raw);
      const { attempt, stars, checkpoint: s } = input;
      validSnapshot(s);
      if (
        !s.settled ||
        !s.attempt ||
        !equal(attempt, s.attempt) ||
        attempt.result === null ||
        (attempt.result === "not_completed" && stars !== 0)
      )
        throw new Error("Invalid settlement");
      const token = await getEpoch();
      return db.transaction(
        "rw",
        db.sessions,
        db.attempts,
        db.rewards,
        db.settings,
        async () => {
          await check(token);
          const prior = await db.attempts.get(attempt.id);
          if (prior) {
            const p = attemptRecordSchema.parse(prior);
            if (
              p.sessionId !== attempt.sessionId ||
              p.exerciseId !== attempt.exerciseId ||
              p.exerciseVersion !== attempt.exerciseVersion ||
              p.position !== attempt.position ||
              p.checkpoint.childId !== s.childId ||
              p.checkpoint.moduleId !== s.moduleId ||
              p.checkpoint.difficulty !== s.difficulty ||
              p.checkpoint.mode !== s.mode ||
              p.checkpoint.startedAt !== s.startedAt ||
              !equal(p.checkpoint.refs, s.refs)
            )
              throw new Error("Attempt identity mismatch");
            return {
              attempt: attemptSchema.parse(
                Object.fromEntries(
                  Object.entries(p).filter(
                    ([key]) =>
                      ![
                        "childId",
                        "completedAt",
                        "stars",
                        "checkpoint",
                      ].includes(key),
                  ),
                ),
              ),
              stars: p.stars,
              checkpoint: p.checkpoint,
            };
          }
          const session = sessionSchema.parse(
            await db.sessions.get(attempt.sessionId),
          );
          if (
            session.status !== "in_progress" ||
            !sameContext(session, s) ||
            !session.checkpoint ||
            !advances(session.checkpoint, s) ||
            session.checkpoint.index !== s.index ||
            session.checkpoint.attempt?.id !== attempt.id ||
            s.awardedStars !== session.checkpoint.awardedStars + stars
          )
            throw new Error("Invalid settlement context");
          const canonical = {
            ...s,
            revision: Math.max(session.checkpoint.revision + 1, s.revision),
          };
          const now = timestamp();
          await db.attempts.add(
            attemptRecordSchema.parse({
              ...attempt,
              childId: s.childId,
              completedAt: now,
              stars,
              checkpoint: canonical,
            }),
          );
          await db.rewards.add(
            rewardSchema.parse({
              id: attempt.id,
              attemptId: attempt.id,
              sessionId: s.sessionId,
              childId: s.childId,
              stars,
              createdAt: now,
            }),
          );
          await checkpoint(canonical, true);
          return { attempt, stars, checkpoint: canonical };
        },
      );
    },
    async completeSession(id) {
      const token = await getEpoch();
      await db.transaction(
        "rw",
        db.sessions,
        db.attempts,
        db.rewards,
        db.settings,
        async () => {
          await check(token);
          const s = sessionSchema.parse(await db.sessions.get(id));
          if (s.status === "completed") return;
          if (
            s.status !== "in_progress" ||
            !s.checkpoint?.settled ||
            s.checkpoint.index !== s.questionRefs.length - 1
          )
            throw new Error("Session is incomplete");
          const attempts = z
            .array(attemptRecordSchema)
            .parse(await db.attempts.where("sessionId").equals(id).toArray());
          const rewards = z
            .array(rewardSchema)
            .parse(await db.rewards.where("sessionId").equals(id).toArray());
          if (
            attempts.length !== s.questionRefs.length ||
            rewards.length !== attempts.length ||
            attempts.some((a) => {
              const ref = s.questionRefs[a.position];
              const reward = rewards.find((r) => r.attemptId === a.id);
              return (
                !ref ||
                a.childId !== s.childId ||
                a.exerciseId !== ref.id ||
                a.exerciseVersion !== ref.version ||
                !reward ||
                reward.childId !== s.childId ||
                reward.stars !== a.stars
              );
            }) ||
            new Set(attempts.map((a) => a.position)).size !==
              s.questionRefs.length ||
            rewards.reduce((sum, r) => sum + r.stars, 0) !==
              s.checkpoint.awardedStars
          )
            throw new Error("Session results are incomplete");
          await db.sessions.put(
            sessionSchema.parse({
              ...s,
              checkpoint: undefined,
              status: "completed",
              endedAt: timestamp(),
            }),
          );
        },
      );
    },
    async abandonSession(id) {
      const token = await getEpoch();
      await db.transaction("rw", db.sessions, db.settings, async () => {
        await check(token);
        const s = sessionSchema.parse(await db.sessions.get(id));
        if (s.status === "abandoned") return;
        if (s.status !== "in_progress")
          throw new Error("Session is not in progress");
        await db.sessions.put(
          sessionSchema.parse({
            ...s,
            checkpoint: undefined,
            status: "abandoned",
            endedAt: timestamp(),
          }),
        );
      });
    },
    async getSession(id) {
      const row = await db.sessions.get(id);
      return row ? sessionSchema.parse(row) : undefined;
    },
    async listRewards(filter = {}) {
      return z
        .array(rewardSchema)
        .parse(await db.rewards.toArray())
        .filter(
          (r) =>
            (!filter.childId || r.childId === filter.childId) &&
            (!filter.sessionId || r.sessionId === filter.sessionId),
        );
    },
    async listHistory(childId) {
      const rows = z
        .array(sessionSchema)
        .parse(await db.sessions.where("childId").equals(childId).toArray());
      return rows.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    },
    async listAttempts(sessionId) {
      return z
        .array(attemptRecordSchema)
        .parse(
          await db.attempts.where("sessionId").equals(sessionId).toArray(),
        );
    },
    async listPlayedRefs(childId, moduleId) {
      const sessions = await this.listHistory(childId);
      const relevant = sessions.filter(
        (session) =>
          session.status === "completed" && session.moduleId === moduleId,
      );
      const refs = new Map<string, { id: string; version: number }>();
      let recorded = 0;
      for (const session of relevant) {
        const attempts = z
          .array(attemptRecordSchema)
          .parse(await db.attempts.where("sessionId").equals(session.id).toArray());
        for (const attempt of attempts) {
          recorded += 1;
          if (attempt.result === "not_completed") continue;
          refs.set(
            `${attempt.exerciseId}:${attempt.exerciseVersion}`,
            { id: attempt.exerciseId, version: attempt.exerciseVersion },
          );
        }
      }
      // Older databases may not have per-question attempt records; fall back to
      // whole-session questionRefs so historical progress is not lost.
      if (!recorded) {
        for (const session of relevant)
          for (const ref of session.questionRefs)
            refs.set(`${ref.id}:${ref.version}`, ref);
      }
      return [...refs.values()];
    },
    async listObservations(childId) {
      return z
        .array(observationSchema)
        .parse(
          await db.observations.where("childId").equals(childId).toArray(),
        );
    },
    async totalStars(childId) {
      return z
        .array(rewardSchema)
        .parse(await db.rewards.toArray())
        .filter((r) => r.childId === childId)
        .reduce((n, r) => n + r.stars, 0);
    },
    async saveObservation(raw) {
      const o = observationSchema.parse(raw);
      const token = await getEpoch();
      return db.transaction(
        "rw",
        db.children,
        db.observations,
        db.settings,
        async () => {
          await check(token);
          profileSchema.parse(await db.children.get(o.childId));
          await db.observations.put(o);
          return o;
        },
      );
    },
    async readSettings() {
      const token = await getEpoch();
      return db.transaction("r", db.settings, async () => {
        await check(token);
        const row = await db.settings.get("preferences");
        return row
          ? settingRecordSchema.parse(row).value
          : settingsSchema.parse(defaultSettings);
      });
    },
    async updateSettings(raw) {
      const update = settingsUpdateSchema.parse(raw);
      const token = await getEpoch();
      return db.transaction("rw", db.settings, async () => {
        await check(token);
        const row = await db.settings.get("preferences");
        const current = row
          ? settingRecordSchema.parse(row).value
          : settingsSchema.parse(defaultSettings);
        const value = settingsSchema.parse({
          ...current,
          ...update,
          modules: {
            listen: { ...current.modules.listen, ...update.modules?.listen },
            speak: { ...current.modules.speak, ...update.modules?.speak },
            story: { ...current.modules.story, ...update.modules?.story },
          },
        });
        await db.settings.put({
          key: "preferences",
          value,
          updatedAt: timestamp(),
        });
        return value;
      });
    },
    async exportBackup(appVersion) {
      z.string().min(1).parse(appVersion);
      const token = await getEpoch();
      return db.transaction(
        "r",
        [
          db.children,
          db.sessions,
          db.attempts,
          db.observations,
          db.rewards,
          db.settings,
        ],
        async () => {
          await check(token);
          return {
            formatVersion: 1 as const,
            exportedAt: timestamp(),
            appVersion,
            children: z.array(profileSchema).parse(await db.children.toArray()),
            sessions: z.array(sessionSchema).parse(await db.sessions.toArray()),
            attempts: z
              .array(attemptRecordSchema)
              .parse(await db.attempts.toArray()),
            observations: z
              .array(observationSchema)
              .parse(await db.observations.toArray()),
            rewards: z.array(rewardSchema).parse(await db.rewards.toArray()),
            settings: z
              .array(settingRecordSchema)
              .parse(
                (await db.settings.toArray()).filter(
                  (s) => s.key !== "__generation",
                ),
              ),
          };
        },
      );
    },
    async clearLocalData() {
      const token = await getEpoch();
      const next = createId();
      await db.transaction(
        "rw",
        [
          db.children,
          db.sessions,
          db.attempts,
          db.observations,
          db.rewards,
          db.settings,
        ],
        async () => {
          await check(token);
          await Promise.all([
            db.children.clear(),
            db.sessions.clear(),
            db.attempts.clear(),
            db.observations.clear(),
            db.rewards.clear(),
            db.settings.clear(),
          ]);
          await db.settings.put({
            key: "__generation",
            value: next,
            updatedAt: timestamp(),
          });
        },
      );
      epoch = Promise.resolve(next);
    },
  };
}
