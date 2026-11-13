import type { Exercise } from './schema.ts';

export function audioTextEntries(question: Exercise): Array<{ key: string; text: string }> {
 const entries = [{ key: question.prompt.audioKey, text: question.prompt.text }];
 for (const hint of question.hints) if (hint.audioKey) entries.push({ key: hint.audioKey, text: hint.text });
 if ('followUpQuestions' in question) for (const item of question.followUpQuestions) entries.push({ key: item.audioKey, text: item.text });
 if (question.type === 'dialogue') for (const turn of question.dialogueTurns) if (turn.role !== 'child') entries.push({ key: turn.audioKey, text: turn.text });
 if ('modelAudioKey' in question) entries.push({ key: question.modelAudioKey, text: question.modelStory });
 return entries;
}
