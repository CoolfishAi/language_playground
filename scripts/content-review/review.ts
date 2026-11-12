import { createHash } from 'node:crypto';
import { z } from 'zod';
import { collectReferences } from '../../src/lib/content/assets.ts';
import type { Exercise, Manifest } from '../../src/lib/content/schema.ts';

const check = z.strictObject({ status: z.enum(['pending', 'passed', 'needs_changes']), evidence: z.string() });
const review = z.strictObject({ reviewedAt: z.iso.datetime({ offset: true }), reviewer: z.string().trim().min(1), note: z.string().optional() });
export const entrySchema = z.strictObject({
  id: z.string().min(1), version: z.number().int().positive(), questionHash: z.string(),
  resources: z.array(z.strictObject({ kind: z.enum(['images', 'audio', 'animations']), key: z.string(), version: z.number().int().positive().nullable(), metadataHash: z.string().nullable(), fileHash: z.string().nullable() })),
  machineStructure: z.literal('passed'),
  checks: z.strictObject({ objective: check, image: check, hints: check, audio: check, parent: check, childUnderstanding: check }),
  changeReason: z.string(), conclusion: z.enum(['pending', 'needs_changes', 'approved']), review: review.nullable(),
});
export const ledgerSchema = z.strictObject({ formatVersion: z.literal(1), entries: z.array(entrySchema) });
export type Entry = z.infer<typeof entrySchema>;
type FileHash = (src: string) => string | null;
const hash = (value: unknown): string => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const questionHash = (q: Exercise): string => { const { status: _status, review: _review, ...content } = q; void _status; void _review; return hash(content); };
function resources(q: Exercise, manifest: Manifest, fileHash: FileHash): Entry['resources'] {
  const refs = collectReferences(q);
  const unique = new Map(refs.map(ref => [`${ref.kind}:${ref.key}`, ref]));
  return [...unique.values()].sort((a, b) => `${a.kind}:${a.key}`.localeCompare(`${b.kind}:${b.key}`, 'en')).map(ref => {
    const asset = manifest[ref.kind]?.[ref.key];
    if (!asset) return { kind: ref.kind, key: ref.key, version: null, metadataHash: null, fileHash: null };
    const { status: _status, ...metadata } = asset; void _status;
    return { kind: ref.kind, key: ref.key, version: asset.version, metadataHash: hash(metadata), fileHash: fileHash(asset.src) };
  });
}
export function makeEntry(q: Exercise, manifest: Manifest, fileHash: FileHash): Entry {
  const pending = () => ({ status: 'pending' as const, evidence: '' });
  return { id: q.id, version: q.version, questionHash: questionHash(q), resources: resources(q, manifest, fileHash), machineStructure: 'passed', checks: { objective: pending(), image: pending(), hints: pending(), audio: pending(), parent: pending(), childUnderstanding: pending() }, changeReason: '', conclusion: 'pending', review: null };
}
export function validateEntry(q: Exercise, manifest: Manifest, entry: Entry, fileHash: FileHash): string[] {
  const errors: string[] = [];
  if (q.id !== entry.id || q.version !== entry.version || questionHash(q) !== entry.questionHash) errors.push('question changed');
  const current = resources(q, manifest, fileHash);
  if (JSON.stringify(current) !== JSON.stringify(entry.resources)) errors.push('resources changed');
  if (q.status === 'published') {
    if (entry.conclusion !== 'approved' || !entry.review || !q.review || JSON.stringify(entry.review) !== JSON.stringify(q.review)) errors.push('human approval missing');
    if (Object.values(entry.checks).some(c => c.status !== 'passed' || !c.evidence.trim())) errors.push('human checks incomplete');
    if (current.some(r => !r.metadataHash || !r.fileHash)) errors.push('resources missing');
  }
  return errors;
}
