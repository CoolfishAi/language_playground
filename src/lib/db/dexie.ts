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
        await tx
          .table("sessions")
          .toCollection()
          .modify((row: unknown) => {
            const legacySnapshot = snapshotSchema
              .omit({ revision: true })
              .extend({ revision: z.number().int().nonnegative().optional() });
            const legacy = z
              .object({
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
              .passthrough()
              .parse(row);
            if (!legacy.questionRefs && !legacy.checkpoint)
              throw new Error(
                "Cannot migrate session without question references",
              );
            if (typeof row === "object" && row !== null) {
              const checkpoint = legacy.checkpoint
                ? snapshotSchema.parse({
                    ...legacy.checkpoint,
                    revision: legacy.checkpoint.revision ?? 0,
                  })
                : undefined;
              Object.assign(row, {
                ...(legacy.questionRefs
                  ? {}
                  : { questionRefs: checkpoint?.refs }),
                ...(checkpoint ? { checkpoint } : {}),
              });
            }
          });
        await tx
          .table("settings")
          .put({
            key: "__generation",
            value: createId(),
            updatedAt: new Date().toISOString(),
          });
      });
    this.version(3).stores({
      attempts:
        "id,sessionId,exerciseId,[sessionId+exerciseId],&[sessionId+position]",
    });
  }
}
