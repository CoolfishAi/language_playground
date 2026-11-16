import { createId } from '../id';
import Dexie, { type Table } from "dexie";
import { z } from "zod";
import { snapshotSchema } from "../../types/training";
import type {
  ChildProfile,
  TrainingSession,
  AttemptRecord,
  ParentObservation,
  RewardRecord,
  SettingRecord,
} from "../../types/database";

export class LocalDatabase extends Dexie {
  children!: Table<ChildProfile, string>;
  sessions!: Table<TrainingSession, string>;
  attempts!: Table<AttemptRecord, string>;
  observations!: Table<ParentObservation, string>;
  rewards!: Table<RewardRecord, string>;
  settings!: Table<
    SettingRecord | { key: "__generation"; value: string; updatedAt: string },
    string
  >;
  constructor(name = "language-playground") {
    super(name);
    this.version(1).stores({
      children: "id",
      sessions: "id,childId,moduleId,startedAt,status",
      attempts: "id,sessionId,exerciseId,[sessionId+exerciseId]",
      observations: "id,childId,createdAt",
      rewards: "id,&attemptId,sessionId",
      settings: "key",
    });
    this.version(2)
      .stores({
        children: "id",
        sessions: "id,childId,moduleId,startedAt,status",
        attempts: "id,sessionId,exerciseId,[sessionId+exerciseId]",
        observations: "id,childId,createdAt",
        rewards: "id,&attemptId,sessionId",
        settings: "key",
      })
      .upgrade(async (tx) => {
        const sessions = tx.table("sessions");
        const legacySnapshot = snapshotSchema
          .omit({ revision: true })
          .extend({ revision: z.number().int().nonnegative().optional() });
        const legacySchema = z
          .object({
            id: z.string().min(1).optional(),
            checkpoint: legacySnapshot.optional(),
            questionRefs: z
              .array(
                z.strictObject({
                  id: z.string().min(1),
                  version: z.number().int().positive(),
                }),
              )
              .min(1)
              .optional(),
          })
          .passthrough();
        const rows = (await sessions.toArray()) as Array<Record<string, unknown>>;
        for (const row of rows) {
          const parsed = legacySchema.safeParse(row);
          const usable =
            parsed.success &&
            Boolean(parsed.data.questionRefs || parsed.data.checkpoint);
          // Isolate unrecoverable rows instead of failing the whole upgrade.
          if (!usable) {
            await sessions.delete(String(row.id));
            continue;
          }
          const legacy = parsed.data;
          const checkpoint = legacy.checkpoint
            ? snapshotSchema.parse({
                ...legacy.checkpoint,
                revision: legacy.checkpoint.revision ?? 0,
              })
            : undefined;
          await sessions.put({
            ...row,
            ...(legacy.questionRefs ? {} : { questionRefs: checkpoint?.refs }),
            ...(checkpoint ? { checkpoint } : {}),
          });
        }
        await tx
          .table("settings")
          .put({
            key: "__generation",
            value: createId(),
            updatedAt: new Date().toISOString(),
          });
      });
    this.version(3)
      .stores({
        children: "id",
        sessions: "id,childId,moduleId,startedAt,status",
        attempts: "id,sessionId,exerciseId,[sessionId+exerciseId]",
        observations: "id,childId,createdAt",
        rewards: "id,&attemptId,sessionId",
        settings: "key",
      })
      .upgrade(async (tx) => {
        // Deduplicate by (sessionId, position) before the unique index is created.
        const attempts = tx.table("attempts");
        const seen = new Set<string>();
        for (const row of (await attempts.toArray()) as Array<{
          id: string;
          sessionId: string;
          position: number;
        }>) {
          const key = `${row.sessionId}:${row.position}`;
          if (!seen.has(key)) {
            seen.add(key);
            continue;
          }
          await attempts.delete(row.id);
        }
      });
    this.version(4).stores({
      attempts:
        "id,sessionId,exerciseId,[sessionId+exerciseId],&[sessionId+position]",
    });
  }
}
