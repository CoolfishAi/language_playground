import { readFileSync } from 'node:fs';
import { validateBank } from '../src/lib/content/schema.ts';
const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
try {
  const all = ['listen', 'speak', 'story'].flatMap(name => { const value = read(`content/question-bank/${name}.json`); if (!Array.isArray(value)) throw new Error(`${name} must be an array`); return value as unknown[]; });
  const exercises = validateBank(all);
  console.log(`Content valid: ${exercises.length} exercises`);
} catch (error) { console.error(error); process.exitCode = 1; }
