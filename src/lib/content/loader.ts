import { manifestSchema, validateBank } from './schema.ts';
import type { Exercise } from './schema.ts';
import { validateAssets } from './assets.ts';
import type { ResourceKind } from './assets.ts';

export function loadPublished(input: unknown, manifestInput: unknown, fileExists: (src: string, kind: ResourceKind) => boolean): Exercise[] {
  const exercises = validateBank(input);
  const manifest = manifestSchema.parse(manifestInput);
  const errors = validateAssets(exercises, manifest, fileExists);
  if (errors.length) throw new Error(errors.join('\n'));
  return exercises.filter(q => q.status === 'published');
}
export interface ExerciseQuery { id?: string; moduleId?: Exercise['moduleId']; difficulty?: Exercise['difficulty']; mode?: Exercise['mode']; skillId?: string }
export function queryExercises(exercises: readonly Exercise[], query: ExerciseQuery): Exercise[] {
  return exercises.filter(q => q.status === 'published' && (query.id === undefined || q.id === query.id) && (query.moduleId === undefined || q.moduleId === query.moduleId) && (query.difficulty === undefined || q.difficulty === query.difficulty) && (query.mode === undefined || q.mode === query.mode) && (query.skillId === undefined || q.skillId === query.skillId));
}
