import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { resolve, relative, isAbsolute } from 'node:path';
import { manifestSchema, validateBank } from '../src/lib/content/schema.ts';
import { validateAssets } from '../src/lib/content/assets.ts';
import type { ResourceKind } from '../src/lib/content/assets.ts';
const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
try {
  const all = ['listen', 'speak', 'story'].flatMap(name => { const value = read(`content/question-bank/${name}.json`); if (!Array.isArray(value)) throw new Error(`${name} must be an array`); return value as unknown[]; });
  const root = resolve('public');
  const fileExists = (src: string, kind: ResourceKind): boolean => {
    if (!src.startsWith('/') || src.startsWith('//') || src.includes('\\') || src.includes('?') || src.includes('#')) return false;
    const target = resolve(root, `.${src}`);
    if (!existsSync(target) || !existsSync(root)) return false;
    const rel = relative(realpathSync(root), realpathSync(target));
    if (!rel || rel.startsWith('..') || isAbsolute(rel) || !statSync(target).isFile()) return false;
    const bytes = readFileSync(target);
    if (kind === 'images') return bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) || bytes.subarray(0, 3).equals(Buffer.from([255,216,255])) || (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') || /^\s*(?:<\?xml[^>]*>\s*)?<svg[\s>]/i.test(bytes.toString('utf8'));
    if (kind === 'audio') return bytes.toString('ascii', 0, 3) === 'ID3' || (bytes.length > 1 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) || bytes.toString('ascii', 4, 8) === 'ftyp' || (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WAVE');
    try { const parsed: unknown = JSON.parse(bytes.toString('utf8')); return typeof parsed === 'object' && parsed !== null; } catch { return false; }
  };
  const errors = validateAssets(validateBank(all), manifestSchema.parse(read('content/manifest.json')), fileExists);
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('Published resource references valid');
} catch (error) { console.error(error); process.exitCode = 1; }
