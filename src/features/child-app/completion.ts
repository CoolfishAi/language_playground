import type { TrainingSession } from '@/types/database';
import type { TrainingSessionContext } from '@/types/training';
export type LevelScope = Omit<TrainingSessionContext,'difficulty'|'mode'> & {difficulty?:number;mode?:TrainingSessionContext['mode']};
export interface LevelQuestion { id:string; version:number; skillId:string; difficulty:number }
export function hasCoverage(questions: readonly LevelQuestion[], refs: readonly {id:string;version:number}[], theme = ''): boolean {
 const selected = questions.filter(question => !theme || question.skillId === theme);
 if (!selected.length) return false;
 const covered = new Set(refs.map(ref => JSON.stringify([ref.id,ref.version])));
 return selected.every(question => covered.has(JSON.stringify([question.id,question.version])));
}
export function completedReferences(sessions: readonly TrainingSession[], scope: LevelScope): {id:string;version:number}[] {
 const refs: {id:string;version:number}[] = [];
 for (const session of sessions) {
  if (session.status !== 'completed' || session.childId !== scope.childId || session.moduleId !== scope.moduleId) continue;
  if (scope.difficulty !== undefined && session.difficulty !== scope.difficulty) continue;
  if (scope.mode !== undefined && session.mode !== scope.mode) continue;
  refs.push(...session.questionRefs);
 }
 return refs;
}
