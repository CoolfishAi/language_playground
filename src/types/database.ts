import { z } from "zod";
import {
  attemptSchema,
  resultSchema,
  sessionContextSchema,
  snapshotSchema,
} from "./training";

const id = z.string().trim().min(1);
const time = z.iso.datetime();
export const profileSchema = z.strictObject({
  id,
  nickname: z.string().max(40).optional(),
  avatarKey: z.enum(["bear", "cat", "rabbit"]).optional(),
  createdAt: time,
  updatedAt: time,
});
export const sessionSchema = sessionContextSchema.extend({
  id,
  startedAt: time,
  status: z.enum(["in_progress", "completed", "abandoned"]),
  questionRefs: z
    .array(z.strictObject({ id, version: z.number().int().positive() }))
    .min(1),
  activeDurationMs: z.number().int().nonnegative(),
  endedAt: time.optional(),
  checkpoint: snapshotSchema.optional(),
  plannedDifficulty: z.number().int().min(1).max(5).optional(),
  plannedMode: z.enum(["teaching", "generalization"]).optional(),
});
export const attemptRecordSchema = attemptSchema
  .extend({
    result: resultSchema,
    childId: id,
    completedAt: time,
    stars: z.union([z.literal(0), z.literal(1)]),
    checkpoint: snapshotSchema,
  })
  .superRefine((record, ctx) => {
    const checkpoint = record.checkpoint;
    const attempt = attemptSchema.parse(
      Object.fromEntries(
        Object.entries(record).filter(
          ([key]) =>
            !["childId", "completedAt", "stars", "checkpoint"].includes(key),
        ),
      ),
    );
    const ref = checkpoint.refs[record.position];
    if (
      !checkpoint.settled ||
      checkpoint.sessionId !== record.sessionId ||
      checkpoint.childId !== record.childId ||
      checkpoint.index !== record.position ||
      !ref ||
      ref.id !== record.exerciseId ||
      ref.version !== record.exerciseVersion ||
      JSON.stringify(checkpoint.attempt) !== JSON.stringify(attempt) ||
      (record.result === "not_completed" && record.stars !== 0) ||
      checkpoint.awardedStars < record.stars
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Settlement record does not match checkpoint",
      });
    }
  });
export const observationSchema = z.strictObject({
  id,
  childId: id,
  category: id,
  note: z.string(),
  sessionId: id.optional(),
  createdAt: time,
});
export const rewardSchema = z.strictObject({
  id,
  attemptId: id,
  sessionId: id,
  childId: id,
  stars: z.union([z.literal(0), z.literal(1)]),
  createdAt: time,
});
export const moduleSettingsSchema = z.strictObject({
  enabled: z.boolean(),
  difficulty: z.number().int().min(1).max(5),
  mode: z.enum(["teaching", "generalization"]),
  themes: z.array(z.string().min(1)),
});
export const settingsSchema = z.strictObject({
  volume: z.number().min(0).max(1),
  motionEnabled: z.boolean(),
  dailyMinutes: z.number().int().nonnegative(),
  modules: z.strictObject({
    listen: moduleSettingsSchema,
    speak: moduleSettingsSchema,
    story: moduleSettingsSchema,
  }),
});
export const settingsUpdateSchema = z.strictObject({
  volume: z.number().min(0).max(1).optional(),
  motionEnabled: z.boolean().optional(),
  dailyMinutes: z.number().int().nonnegative().optional(),
  modules: z
    .strictObject({
      listen: moduleSettingsSchema.partial().optional(),
      speak: moduleSettingsSchema.partial().optional(),
      story: moduleSettingsSchema.partial().optional(),
    })
    .optional(),
});
export const settingRecordSchema = z.strictObject({
  key: z.literal("preferences"),
  value: settingsSchema,
  updatedAt: time,
});
export type ChildProfile = z.infer<typeof profileSchema>;
export type TrainingSession = z.infer<typeof sessionSchema>;
export type AttemptRecord = z.infer<typeof attemptRecordSchema>;
export type ParentObservation = z.infer<typeof observationSchema>;
export type RewardRecord = z.infer<typeof rewardSchema>;
export type AppSettings = z.infer<typeof settingsSchema>;
export type SettingRecord = z.infer<typeof settingRecordSchema>;
export type SettingsUpdate = z.infer<typeof settingsUpdateSchema>;
export const defaultSettings: AppSettings = {
  volume: 1,
  motionEnabled: true,
  dailyMinutes: 10,
  modules: {
    listen: { enabled: true, difficulty: 1, mode: "teaching", themes: [] },
    speak: { enabled: true, difficulty: 1, mode: "teaching", themes: [] },
    story: { enabled: true, difficulty: 2, mode: "teaching", themes: [] },
  },
};
