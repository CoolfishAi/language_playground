import { describe, expect, it } from 'vitest';
import { makeEntry, validateEntry } from '../../scripts/content-review/review';
import { exerciseSchema, manifestSchema } from '../../src/lib/content/schema';
import listen from '../../content/question-bank/listen.json';

const question = exerciseSchema.parse(listen[0]);
if (question.type !== 'picture_select') throw new Error('fixture must be picture_select');
const manifest = manifestSchema.parse({ version: 1, images: {}, audio: {} });
const snapshot = () => null;

describe('content review ledger', () => {
  it('starts with pending human checks and refuses publication', () => {
    const entry = makeEntry(question, manifest, snapshot);
    expect(entry.checks.image.status).toBe('pending');
    expect(validateEntry({ ...question, status: 'published' }, manifest, entry, snapshot)).toContain('human approval missing');
  });
  it('detects changed content, resource entries and file bytes', () => {
    const resource = { src: '/x.png', alt: 'x', width: 1, height: 1, version: 1, status: 'draft' as const };
    const withImage = { ...manifest, images: { [question.options[0].imageKey]: resource } };
    const entry = makeEntry(question, withImage, () => 'old');
    expect(validateEntry({ ...question, objective: 'changed' }, withImage, entry, () => 'old')).toContain('question changed');
    expect(validateEntry(question, { ...withImage, images: { [question.options[0].imageKey]: { ...resource, version: 2 } } }, entry, () => 'old')).toContain('resources changed');
    expect(validateEntry(question, withImage, entry, () => 'new')).toContain('resources changed');
  });
  it('does not treat machine checks as human approval or accept missing resources', () => {
    const entry = makeEntry(question, manifest, snapshot);
    const reviewed = { ...entry, conclusion: 'approved' as const, review: { reviewer: 'editor', reviewedAt: '2026-01-01T00:00:00Z' } };
    const errors = validateEntry({ ...question, status: 'published', review: reviewed.review }, manifest, reviewed, snapshot);
    expect(errors).toContain('human checks incomplete');
    expect(errors).toContain('resources missing');
  });
});
