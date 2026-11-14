import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';
import { parseDemoBundle } from '../../src/lib/content/demo-bundle.ts';
import { parsePublishedBundle } from '../../src/lib/content/published-bundle.ts';
import { manifestSchema } from '../../src/lib/content/schema.ts';
import { isValidPublicAsset } from '../../src/lib/content/file-validation.ts';
import type { Manifest } from '../../src/lib/content/schema.ts';
import type { ResourceKind } from '../../src/lib/content/assets.ts';

type Role = 'demo' | 'published' | 'character-library' | 'illustration-library' | 'content-bundle';
type Status = 'draft' | 'review' | 'published';
type Exclusion = 'original-audio' | 'delivery-metadata' | 'svg-source' | 'registered-unused' | 'unreferenced';
interface FileSnapshot { src: string; bytes: number; sha256: string }
interface RuntimeFile extends FileSnapshot { roles: Role[]; statuses: Status[] }
export interface PublicInventory {
 version: 1;
 scope: 'current-app-including-draft-demo';
 releaseDecision: 'not-evaluated';
 sources: Array<{ path: string; sha256: string }>;
 summary: { demoQuestions: number; publishedQuestions: number; publicFiles: number; publicBytes: number; runtimeFiles: number; runtimeBytes: number; excludedFiles: number; excludedBytes: number };
 runtime: RuntimeFile[];
 excluded: Array<FileSnapshot & { reason: Exclusion }>;
}

const sha = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');
// These projections validate only the deployment fields; component-specific
// appearance/family facts remain governed by the existing UI catalog schemas.
const charactersSchema = z.object({ version: z.literal(1), characters: z.record(z.string(), z.object({ poses: z.record(z.string(), z.object({ src: z.string().min(1) })) })) });
const librarySchema = z.object({ version: z.literal(1), images: z.record(z.string(), z.object({ src: z.string().min(1), sha256: z.string().regex(/^[a-f0-9]{64}$/), status: z.enum(['draft','review','published']) })) });

function plainPath(root: string, relativePath: string): string {
 const parts = relativePath.split('/');
 if (parts.some(part => !part || part === '.' || part === '..' || /[\\:\0]/.test(part))) throw new Error(`Unsafe path: ${relativePath}`);
 let target = root;
 for (const part of parts) {
  target = join(target, part);
  if (existsSync(target) && lstatSync(target).isSymbolicLink()) throw new Error(`Linked path is not allowed: ${relativePath}`);
 }
 return target;
}

/** Read-only inventory; this deliberately does not evaluate human approvals. */
export function auditPublicAssets(projectRoot: string): PublicInventory {
 const root = realpathSync(projectRoot);
 const publicRoot = plainPath(root, 'public');
 const sources: PublicInventory['sources'] = [];
 const readJson = (path: string): unknown => {
  const bytes = readFileSync(plainPath(root, path));
  sources.push({ path, sha256: sha(bytes) });
  return JSON.parse(bytes.toString('utf8'));
 };
 const demo = parseDemoBundle(readJson('public/content/demo.json'));
 const published = parsePublishedBundle(readJson('public/content/published.json'));
 const characters = charactersSchema.parse(readJson('content/characters/catalog.json'));
 const library = librarySchema.parse(readJson('content/illustrations/library.json'));
 const registered = manifestSchema.parse(readJson('content/manifest.json'));
 const files = new Map<string, FileSnapshot>();
 const walk = (directory: string, prefix: string): void => {
  for (const entry of readdirSync(directory).sort()) {
   const path = join(directory, entry); const stat = lstatSync(path);
   if (stat.isSymbolicLink()) throw new Error(`Linked public path is not allowed: ${prefix}/${entry}`);
   if (stat.isDirectory()) walk(path, `${prefix}/${entry}`);
   else if (stat.isFile()) {
    const src = `${prefix}/${entry}`;
    files.set(src, { src, bytes: stat.size, sha256: sha(readFileSync(path)) });
   } else throw new Error(`Unsupported public file: ${prefix}/${entry}`);
  }
 };
 walk(publicRoot, '');
 const runtime = new Map<string, RuntimeFile>();
 const add = (src: string, role: Role, kind?: ResourceKind, expectedHash?: string, status?: Status): void => {
  if (!/^\/(?:assets|content)\/[A-Za-z0-9/._-]+$/.test(src) || src.split('/').some(part=>part==='.' || part==='..')) throw new Error(`Unsafe runtime path: ${src}`);
  if (/\.wav$/i.test(src) || /^\/assets\/(?:images\/|audio\/.*\.(?:csv|json|md)$)/i.test(src)) throw new Error(`Archive/reference file cannot be a runtime asset: ${src}`);
  const file = files.get(src);
  if (!file) throw new Error(`Runtime file missing: ${src}`);
  if (kind && !isValidPublicAsset(src, kind, publicRoot)) throw new Error(`Invalid runtime format: ${src}`);
  if (expectedHash && file.sha256 !== expectedHash) throw new Error(`Runtime hash mismatch: ${src}`);
  const item = runtime.get(src) ?? { ...file, roles: [], statuses: [] };
  if (!item.roles.includes(role)) item.roles.push(role);
  if (status && !item.statuses.includes(status)) item.statuses.push(status);
  runtime.set(src, item);
 };
 const addManifest = (manifest: Manifest, role: 'demo' | 'published'): void => {
  for (const asset of Object.values(manifest.images)) add(asset.src,role,'images',asset.artwork?.sha256,asset.status);
  for (const asset of Object.values(manifest.audio)) add(asset.src,role,'audio',asset.contentHash,asset.status);
  for (const asset of Object.values(manifest.animations ?? {})) add(asset.src,role,'animations',undefined,asset.status);
 };
 add('/content/demo.json','content-bundle'); add('/content/published.json','content-bundle');
 addManifest(demo.manifest,'demo'); addManifest(published.manifest,'published');
 for (const character of Object.values(characters.characters)) for (const pose of Object.values(character.poses)) add(pose.src,'character-library','images');
 for (const image of Object.values(library.images)) add(image.src,'illustration-library','images',image.sha256,image.status);
 const registeredSources = new Set([...Object.values(registered.images),...Object.values(registered.audio),...Object.values(registered.animations ?? {})].map(item=>item.src));
 const excluded = [...files.values()].filter(file=>!runtime.has(file.src)).map(file=>{
  let reason: Exclusion = 'unreferenced';
  if (/\.wav$/i.test(file.src)) reason = 'original-audio';
  else if (/^\/assets\/audio\/.*\.(?:csv|json|md)$/i.test(file.src)) reason = 'delivery-metadata';
  else if (file.src.startsWith('/assets/images/')) reason = 'svg-source';
  else if (registeredSources.has(file.src)) reason = 'registered-unused';
  return { ...file, reason };
 });
 const required = [...runtime.values()].sort((a,b)=>a.src < b.src ? -1 : a.src > b.src ? 1 : 0);
 for (const item of required) { item.roles.sort(); item.statuses.sort(); }
 const totalBytes = (list: readonly FileSnapshot[]): number => list.reduce((total,item)=>total+item.bytes,0);
 return {
  version: 1, scope: 'current-app-including-draft-demo', releaseDecision: 'not-evaluated', sources,
  summary: { demoQuestions: demo.questions.length, publishedQuestions: published.questions.length, publicFiles: files.size, publicBytes: totalBytes([...files.values()]), runtimeFiles: required.length, runtimeBytes: totalBytes(required), excludedFiles: excluded.length, excludedBytes: totalBytes(excluded) },
  runtime: required, excluded,
 };
}

export function renderInventoryMarkdown(report: PublicInventory): string {
 const s = report.summary;
 const lines = [
  '# 当前应用的 public 资源盘点', '',
  '本报告包含草稿演示、人物 UI 库和现有正式入口；不代表内容审批或部署完成。它不是正式生产发布白名单，不包含 Next.js 服务端与静态构建产物。', '',
  `演示 ${s.demoQuestions} 题；正式 ${s.publishedQuestions} 题。空正式包不能作为已可发布的结论。`, '',
  '| 范围 | 文件数 | 字节 |', '|---|---:|---:|',
  `| public 全量 | ${s.publicFiles} | ${s.publicBytes} |`,
  `| 当前应用引用（含草稿演示） | ${s.runtimeFiles} | ${s.runtimeBytes} |`,
  `| 当前未引用，部署前应单独处理 | ${s.excludedFiles} | ${s.excludedBytes} |`, '',
  '## 排除分类', '', '| 分类 | 文件数 | 字节 |', '|---|---:|---:|',
 ];
 for (const reason of ['original-audio','delivery-metadata','svg-source','registered-unused','unreferenced'] as const) {
  const items = report.excluded.filter(file=>file.reason===reason);
  lines.push(`| ${reason} | ${items.length} | ${items.reduce((n,file)=>n+file.bytes,0)} |`);
 }
 lines.push('', '所有文件的实际 SHA-256、大小、使用角色和源清单指纹见相邻 JSON。报告生成不修改或删除任何原件，也不变更人工审核台账。', '',
  '原始 WAV、交付元数据和制作 SVG 保留在归档中；未引用不等于可以删除。当前正式目录中未被发布包引用的 MP3，以及未接入的种菜分镜，按 registered-unused 单独核对。', '',
  '部署正式产品前仍须核验真实人工批准、非空发布包、目标设备、演示路由及演示内容的发布范围，再准备独立发布目录；不要直接复制整个 public。', '');
 return lines.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
 try {
  if (process.argv.length > 2) throw new Error('Usage: node --experimental-strip-types scripts/release/public-inventory.ts');
  const root = realpathSync(process.cwd());
  const report = auditPublicAssets(root);
  const target = plainPath(root,'output/release'); mkdirSync(target,{recursive:true});
  for (const name of ['public-inventory.json','public-inventory.md']) plainPath(root,`output/release/${name}`);
  writeFileSync(join(target,'public-inventory.json'),JSON.stringify(report,null,2)+'\n');
  writeFileSync(join(target,'public-inventory.md'),renderInventoryMarkdown(report));
  console.log(`Public inventory: ${report.summary.runtimeFiles} runtime files; ${report.summary.excludedFiles} excluded; ${report.summary.publishedQuestions} published questions. Release approval not evaluated.`);
 } catch (error) { console.error(error); process.exitCode = 1; }
}
