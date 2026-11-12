import { z } from 'zod';
import type { Difficulty, Exercise, ModuleId } from './exercise';

export const resultSchema = z.enum(['independent', 'prompted', 'modeled', 'not_completed']);
export type CompletionResult = z.infer<typeof resultSchema>;
export const phaseSchema = z.enum(['loading', 'presenting', 'answering', 'hinting', 'reviewing', 'completed']);
export const sessionContextSchema = z.strictObject({
  childId: z.string().trim().min(1),
  moduleId: z.enum(['listen', 'speak', 'story']),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  mode: z.enum(['teaching', 'generalization']),
});
export type TrainingSessionContext = z.infer<typeof sessionContextSchema>;
export const attemptSchema = z.strictObject({
  id: z.string().min(1), sessionId: z.string().min(1), exerciseId: z.string().min(1),
  exerciseVersion: z.number().int().positive(), position: z.number().int().nonnegative(),
  result: resultSchema.nullable(), selectedOptionId: z.string().nullable(),
  optionOrder: z.array(z.string()), cardOrder: z.array(z.string()),
  orderResult: resultSchema.nullable(), recallResult: resultSchema.nullable(),
  dialogueTurn: z.number().int().nonnegative(), hintCount: z.number().int().nonnegative(),
  replayCount: z.number().int().nonnegative(), modelCount: z.number().int().nonnegative(),
  retryCount: z.number().int().nonnegative(), activeDurationMs: z.number().int().nonnegative(),
});
export type TrainingAttempt = z.infer<typeof attemptSchema>;
export const snapshotSchema = sessionContextSchema.extend({
  version: z.literal(1), revision: z.number().int().nonnegative(), sessionId: z.string().min(1),
  startedAt: z.iso.datetime(), updatedAt: z.iso.datetime(),
  refs: z.array(z.strictObject({ id: z.string().min(1), version: z.number().int().positive() })).min(1),
  index: z.number().int().nonnegative(), phase: phaseSchema, attempt: attemptSchema.nullable(),
  activeDurationMs: z.number().int().nonnegative(),
  awardedStars: z.number().int().nonnegative(), settled: z.boolean(),
});
export type TrainingSnapshot = z.infer<typeof snapshotSchema>;
export type TrainingState = TrainingSnapshot & { saving: boolean; saveError: boolean };
export const settlementSchema = z.strictObject({ attempt: attemptSchema, stars: z.union([z.literal(0), z.literal(1)]), checkpoint: snapshotSchema });
export type TrainingSettlement = z.infer<typeof settlementSchema>;
export interface TrainingRepository {
  finalizeAttempt(input: TrainingSettlement): Promise<TrainingSettlement>;
}
export interface TrainingAudio { play(audioKey: string): Promise<void>; stop(): void; getState?(): { key: string | null; status: string } }
export interface TrainingPorts { repository: TrainingRepository; audio: TrainingAudio; id: () => string; now: () => number }
export type DifficultyRule = (input: { moduleId: ModuleId; current: Difficulty; attempts: readonly TrainingAttempt[] }) => Difficulty;
export function resolveDifficulty(moduleId: ModuleId, current: Difficulty, manual: Difficulty | undefined, attempts: readonly TrainingAttempt[], rule?: DifficultyRule): Difficulty {
  return manual ?? rule?.({ moduleId, current, attempts }) ?? current;
}
export type { Exercise };
