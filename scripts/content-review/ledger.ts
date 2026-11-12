import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { isAbsolute, relative, resolve } from 'node:path';
import { manifestSchema, validateBank } from '../../src/lib/content/schema.ts';
import { ledgerSchema, makeEntry, validateEntry } from './review.ts';

const path = 'content/reviews/ledger.json';
const read = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'));
const questions = validateBank(['listen', 'speak', 'story'].flatMap(name => {
  const data = read(`content/question-bank/${name}.json`);
  if (!Array.isArray(data)) throw new Error(`${name} must be an array`);
  return data;
}));
const manifest = manifestSchema.parse(read('content/manifest.json'));
function fileHash(src: string): string | null {
  if (!src.startsWith('/') || src.startsWith('//') || /[\\?#]/.test(src)) return null;
  const root = resolve('public');
  const target = resolve(root, `.${src}`);
  if (!existsSync(target) || !existsSync(root)) return null;
  const rel = relative(realpathSync(root), realpathSync(target));
  if (!rel || rel.startsWith('..') || isAbsolute(rel) || !statSync(target).isFile()) return null;
  return createHash('sha256').update(readFileSync(target)).digest('hex');
}
const ledger = existsSync(path) ? ledgerSchema.parse(read(path)) : { formatVersion: 1 as const, entries: [] };
if (new Set(ledger.entries.map(e => e.id)).size !== ledger.entries.length) throw new Error('duplicate ledger IDs');
if (process.argv[2] === 'add-missing') {
  const known = new Set(ledger.entries.map(e => e.id));
  for (const q of questions) if (!known.has(q.id)) ledger.entries.push(makeEntry(q, manifest, fileHash));
  writeFileSync(path, `${JSON.stringify(ledger, null, 2)}\n`);
} else if (process.argv[2] !== 'check') throw new Error('usage: node --experimental-strip-types scripts/content-review/ledger.ts add-missing|check');
const byId = new Map(ledger.entries.map(e => [e.id, e]));
const ids = new Set(questions.map(q => q.id));
const errors = ledger.entries.filter(e => !ids.has(e.id)).map(e => `${e.id}: no longer in bank`);
for (const q of questions) {
  const entry = byId.get(q.id);
  if (!entry) errors.push(`${q.id}: missing ledger entry`);
  else for (const issue of validateEntry(q, manifest, entry, fileHash)) errors.push(`${q.id}: ${issue}`);
}
console.log(`Ledger: ${ledger.entries.length} entries, ${questions.length} questions, ${errors.length} issues`);
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
