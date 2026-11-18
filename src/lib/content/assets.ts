import type { Exercise, Manifest } from './schema.ts';

export type ResourceKind = 'images' | 'audio' | 'animations';
export interface ResourceReference { exerciseId: string; kind: ResourceKind; key: string }
export function collectReferences(q: Exercise): ResourceReference[] {
  const refs: ResourceReference[] = [];
  const add = (kind: ResourceKind, key?: string) => { if (key) refs.push({ exerciseId: q.id, kind, key }); };
  add('audio', q.prompt.audioKey); add('images', q.prompt.imageKey);
  for (const h of q.hints) { add('audio', h.audioKey); add('images', h.imageKey); }
  if ('sceneImageKey' in q) add('images', q.sceneImageKey);
  if ('options' in q) for (const o of q.options) {
    if ('imageKey' in o) add('images', o.imageKey);
    else for (const frame of o.frames) add('images', frame.imageKey);
  }
  if ('cards' in q) for (const c of q.cards) add('images', c.imageKey);
  if ('modelAudioKey' in q) add('audio', q.modelAudioKey);
  if ('followUpQuestions' in q) for (const f of q.followUpQuestions) add('audio', f.audioKey);
  if (q.type === 'dialogue') for (const turn of q.dialogueTurns) if (turn.role !== 'child') add('audio', turn.audioKey);
  return refs;
}
export interface ValidateAssetsOptions {
  /**
   * Pending audio delivery: audio references whose key has no manifest entry are
   * tolerated (the runtime shows a "音频暂缺" fallback). Image/animation references
   * remain strict. Default false keeps every caller fully strict.
   */
  allowMissingAudio?: boolean;
}
export function validateAssets(exercises: Exercise[], manifest: Manifest, fileExists: (src: string, kind: ResourceKind) => boolean, options: ValidateAssetsOptions = {}): string[] {
  const errors: string[] = [];
  for (const q of exercises) if (q.status === 'published') for (const ref of collectReferences(q)) {
    const resource = manifest[ref.kind]?.[ref.key];
    const label = `${ref.exerciseId}: ${ref.kind} ${ref.key}`;
    if (!resource) {
      if (!(options.allowMissingAudio && ref.kind === 'audio')) errors.push(`${label}: missing manifest entry`);
    } else if (resource.status !== 'published') errors.push(`${label}: resource is not published`);
    else if (!fileExists(resource.src, ref.kind)) errors.push(`${label}: missing or invalid file ${resource.src}`);
  }
  return errors;
}
