import type { TrainingSession } from '@/types/database';
import type { TrainingSessionContext } from '@/types/training';
type LevelScope = Omit<TrainingSessionContext,'difficulty'> & {difficulty:number};
export interface LevelQuestion { id:string; version:number; skillId:string }
export function hasCoverage(questions: readonly LevelQuestion[], refs: readonly {id:string;version:number}[], theme = ''): boolean {
 const selected = questions.filter(question => !theme || question.skillId === theme);
 if (!selected.length) return false;
 const covered = new Set(refs.map(ref => JSON.stringify([ref.id,ref.version])));
 return selected.every(question => covered.has(JSON.stringify([question.id,question.version])));
}
export function completedReferences(sessions: readonly TrainingSession[], scope: LevelScope): {id:string;version:number}[] {
 const refs: {id:string;version:number}[] = [];
 for (const session of sessions) {
  if (session.status !== 'completed' || session.childId !== scope.childId || session.moduleId !== scope.moduleId || session.difficulty !== scope.difficulty || session.mode !== scope.mode) continue;
  refs.push(...session.questionRefs);
 }
 return refs;
}
