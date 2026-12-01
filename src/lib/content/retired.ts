import { z } from 'zod';

/**
 * 2026-12-01 去重登记：源题库保留历史题目与音频交付证据，本清单只登记“不再编入正式包”的重复题。
 * 退役题必须指向仍在正式包中的代表题；正式包与源题库的差集必须与本源清单完全一致。
 */
export const retiredExercisesSchema = z.strictObject({
  version: z.literal(1),
  note: z.string().trim().min(1),
  entries: z.array(z.strictObject({
    id: z.string().trim().min(1),
    duplicateOf: z.string().trim().min(1),
    reason: z.string().trim().min(1),
  })).min(1),
}).superRefine((retired, ctx) => {
  const ids = retired.entries.map(entry => entry.id);
  if (new Set(ids).size !== ids.length) ctx.addIssue({ code: 'custom', message: '退役题号重复' });
  for (const entry of retired.entries) {
    if (entry.id === entry.duplicateOf) ctx.addIssue({ code: 'custom', message: `退役题不能是自己: ${entry.id}` });
    if (ids.includes(entry.duplicateOf)) ctx.addIssue({ code: 'custom', message: `代表题也退役了: ${entry.duplicateOf}` });
  }
});

export type RetiredExercises = z.infer<typeof retiredExercisesSchema>;

export function parseRetiredExercises(input: unknown): RetiredExercises {
  return retiredExercisesSchema.parse(input);
}

export function retiredIds(retired: RetiredExercises): string[] {
  return retired.entries.map(entry => entry.id).sort();
}
