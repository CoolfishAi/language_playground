import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { demoAudioCatalogSchema } from '../../src/lib/content/demo-audio.ts';
import { audioDeliverySchema, voiceSelectionSchema } from './delivery-schema.ts';

const hash = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');
async function immutableWrite(path: string, bytes: Uint8Array): Promise<void> {
 try { await writeFile(path, bytes, { flag: 'wx' }); }
 catch (error: unknown) {
  if (!(error instanceof Error && 'code' in error && error.code === 'EEXIST') || hash(await readFile(path)) !== hash(bytes)) throw error;
 }
}

try {
 const catalog = demoAudioCatalogSchema.parse(JSON.parse(await readFile('content/demo/audio.json', 'utf8')));
 const selection = voiceSelectionSchema.parse(JSON.parse(await readFile('content/audio-deliveries/2026-11-13/voice-selection.json', 'utf8')));
 const selectionBytes = Buffer.from(JSON.stringify(selection, null, 2) + '\n');
 if (selection.provider !== catalog.provenance.provider) throw new Error('Voice provider mismatch');
 const fingerprint = hash(Buffer.from(JSON.stringify([catalog, selectionBytes.toString('utf8')]))).slice(0, 16);
 const root = resolve('output/audio-import', `${catalog.provenance.generatedDate}-${fingerprint}`);
 // Only an ignored, immutable package is written; the importer remains dry-run by default.
 const source = await Promise.all(catalog.items.map(async item => {
  const bytes = await readFile(`public${item.src}`);
  if (hash(bytes) !== item.sha256) throw new Error(`Candidate checksum mismatch: ${item.key}`);
  return { item, bytes };
 }));
 await mkdir(`${root}/audio`, { recursive: true });
 await immutableWrite(`${root}/voice-selection.json`, selectionBytes);
 const items = [];
 for (const { item, bytes } of source) {
  const file = `audio/${item.key}-${item.sha256}.mp3`;
  await immutableWrite(`${root}/${file}`, bytes);
  items.push({ audioKey: item.key, text: item.text, file, sha256: item.sha256 });
 }
 const receipt = audioDeliverySchema.parse({ schemaVersion: 2, source: 'ai-generated-speech', provider: catalog.provenance.provider, model: catalog.provenance.model, voiceId: catalog.provenance.voiceId, speed: catalog.provenance.speed, generatedAt: null, generatedDate: catalog.provenance.generatedDate, voiceSelection: { file: 'voice-selection.json', sha256: hash(selectionBytes) }, items });
 await immutableWrite(`${root}/receipt.json`, Buffer.from(JSON.stringify(receipt, null, 2) + '\n'));
 console.log(`Prepared ${items.length} existing MP3 files; not imported or approved.\n${root}/receipt.json`);
} catch (error: unknown) { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; }
