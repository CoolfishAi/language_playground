import { readFileSync, writeFileSync } from 'node:fs';
import { validateBank } from '../src/lib/content/schema.ts';
try {
  const all = ['listen', 'speak', 'story'].flatMap(name => { const value: unknown = JSON.parse(readFileSync(`content/question-bank/${name}.json`, 'utf8')); if (!Array.isArray(value)) throw new Error(`${name} must be an array`); return value as unknown[]; });
  const index = validateBank(all).map(({ id, version, status, moduleId, difficulty, mode, skillId, type }) => ({ id, version, status, moduleId, difficulty, mode, skillId, type }));
  writeFileSync('content/question-index.json', `${JSON.stringify(index, null, 2)}\n`, 'utf8');
  console.log(`Indexed ${index.length} exercises`);
} catch (error) { console.error(error); process.exitCode = 1; }
