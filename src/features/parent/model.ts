import type { TrainingSession } from '@/types/database';
const paths = ['/parent','/parent/plan','/parent/themes','/parent/history','/parent/observation','/parent/settings'];
export function safeParentPath(path: string | null): string { return path && paths.includes(path) ? path : '/parent'; }
export function summarizeToday(sessions: TrainingSession[], now = new Date()) {
 const today = sessions.filter(s => s.status === 'completed' && s.endedAt && new Date(s.endedAt).toDateString() === now.toDateString());
 return { count: today.length, durationMs: today.reduce((sum,s) => sum+s.activeDurationMs,0), modules: { listen: today.filter(s=>s.moduleId==='listen').length, speak: today.filter(s=>s.moduleId==='speak').length, story: today.filter(s=>s.moduleId==='story').length } };
}
