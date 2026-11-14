import { z } from 'zod';
import { artworkProvenanceSchema } from './artwork.ts';

const text = z.string().trim().min(1);
const status = z.enum(['draft', 'review', 'published']);
const hint = z.strictObject({ level: z.union([z.literal(1), z.literal(2), z.literal(3)]), type: z.enum(['audio', 'image', 'text', 'example']), text, audioKey: text.optional(), imageKey: text.optional() });
const common = {
  id: text, title: text, moduleId: z.enum(['listen', 'speak', 'story']), skillId: text,
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  mode: z.enum(['teaching', 'generalization']), objective: text,
  prompt: z.strictObject({ text, audioKey: text, imageKey: text.optional() }),
  hints: z.array(hint), parentGuide: z.strictObject({ instruction: text, exampleAnswers: z.array(text), observationPoints: z.array(text) }),
  rewardStars: z.union([z.literal(0), z.literal(1)]), version: z.number().int().positive(), status,
  review: z.strictObject({ reviewedAt: z.iso.datetime({ offset: true }), reviewer: text, note: text.optional() }).optional(),
  tags: z.array(text).optional(), variantOf: text.optional(),
};
const option = z.strictObject({ id: text, label: text, imageKey: text });
const sequenceOption = z.strictObject({ id: text, label: text, frames: z.array(z.strictObject({ imageKey: text, description: text })).min(1) });
const card = z.strictObject({ id: text, imageKey: text, description: text });
const followUpQuestions = z.array(z.strictObject({ text, audioKey: text }));
const turn = z.discriminatedUnion('role', [
  z.strictObject({ role: z.literal('system'), text, audioKey: text }),
  z.strictObject({ role: z.literal('parent'), text, audioKey: text }),
  z.strictObject({ role: z.literal('child'), expectedIntent: text, exampleAnswers: z.array(text) }),
]);
const orderRule = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('accepted_sequences'), sequences: z.array(z.array(text).min(1)).min(1) }),
  z.strictObject({ kind: z.literal('parent_review'), guidance: text }),
]);
const speakFields = { sceneImageKey: text, followUpQuestions, assessmentMode: z.literal('parent_review') };
const exerciseUnion = z.discriminatedUnion('type', [
  z.strictObject({ ...common, moduleId: z.literal('listen'), type: z.literal('picture_select'), options: z.array(option).min(1), acceptedOptionIds: z.array(text).min(1) }),
  z.strictObject({ ...common, moduleId: z.literal('listen'), type: z.literal('sequence_select'), options: z.array(sequenceOption).min(1), acceptedOptionIds: z.array(text).min(1) }),
  z.strictObject({ ...common, moduleId: z.literal('listen'), type: z.literal('instruction_parent_confirm'), sceneImageKey: text, steps: z.array(text).min(1) }),
  z.strictObject({ ...common, ...speakFields, moduleId: z.literal('speak'), type: z.literal('picture_description') }),
  z.strictObject({ ...common, ...speakFields, moduleId: z.literal('speak'), type: z.literal('sentence_expansion'), baseSentence: text }),
  z.strictObject({ ...common, ...speakFields, moduleId: z.literal('speak'), type: z.literal('question_answer') }),
  z.strictObject({ ...common, ...speakFields, moduleId: z.literal('speak'), type: z.literal('dialogue'), dialogueTurns: z.array(turn).min(1) }),
  z.strictObject({ ...common, moduleId: z.literal('story'), type: z.literal('picture_order'), cards: z.array(card).min(1), orderRule, modelStory: text, modelAudioKey: text, recallPrompt: text, assessmentMode: z.literal('auto_order_parent_recall') }),
  z.strictObject({ ...common, moduleId: z.literal('story'), type: z.literal('story_recall'), cards: z.array(card).min(1), modelStory: text, modelAudioKey: text, assessmentMode: z.literal('parent_review') }),
]);
export const exerciseSchema = exerciseUnion.superRefine((q, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
  if (q.status === 'published' && !q.review) fail('published requires review');
  if (q.hints.some((h, i) => i > 0 && h.level <= q.hints[i - 1].level)) fail('hint levels must be unique and increasing');
  if (q.status === 'published' && q.hints.some(h => (h.type === 'audio' && !h.audioKey) || (h.type === 'image' && !h.imageKey))) fail('published hint missing resource key');
  if ('options' in q) {
    const ids = q.options.map(o => o.id);
    if (new Set(ids).size !== ids.length || q.acceptedOptionIds.some(id => !ids.includes(id)) || new Set(q.acceptedOptionIds).size !== q.acceptedOptionIds.length) fail('invalid option IDs');
  }
  if ('cards' in q) {
    const ids = q.cards.map(c => c.id);
    if (new Set(ids).size !== ids.length) fail('duplicate card IDs');
    if (q.type === 'picture_order' && q.orderRule.kind === 'accepted_sequences' && q.orderRule.sequences.some(seq => seq.length !== ids.length || new Set(seq).size !== ids.length || seq.some(id => !ids.includes(id)))) fail('order must be a complete card permutation');
  }
});

const resource = { src: text, version: z.number().int().positive(), status };
export const manifestSchema = z.strictObject({
  version: z.number().int().positive(),
  images: z.record(text, z.strictObject({ ...resource, alt: text, width: z.number().int().positive(), height: z.number().int().positive(), artwork: artworkProvenanceSchema.optional() })),
  audio: z.record(text, z.strictObject({ ...resource, text, locale: z.literal('zh-CN'), voiceId: text, provider: text, durationMs: z.number().int().positive(), contentHash: text })),
  animations: z.record(text, z.strictObject(resource)).optional(),
});
export type Exercise = z.infer<typeof exerciseSchema>;
export type Manifest = z.infer<typeof manifestSchema>;
export function validateBank(input: unknown): Exercise[] {
  const exercises = z.array(exerciseSchema).parse(input);
  if (new Set(exercises.map(q => q.id)).size !== exercises.length) throw new Error('duplicate exercise ID');
  return exercises;
}
