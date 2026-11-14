import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';
import { parseDemoBundle } from '../../src/lib/content/demo-bundle.ts';
import { manifestSchema, validateBank } from '../../src/lib/content/schema.ts';
import { collectReferences } from '../../src/lib/content/assets.ts';
import { ledgerSchema, validateEntry } from '../content-review/review.ts';

const digest = (value: string | Uint8Array): string => createHash('sha256').update(value).digest('hex');
const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const csv = (rows: readonly (readonly (string | number)[])[]): string => '\uFEFF' + rows.map(row => row.map(cell => {
 const value = String(cell);
 return '"' + (/^[=+@\-\t\r]/.test(value) ? "'" + value : value).replace(/"/g, '""') + '"';
}).join(',')).join('\n') + '\n';
const checkNames: Record<string, string> = { objective: '目标与原文', image: '漫画图意与顺序', hints: '提示线索与示范', audio: '逐字配音与图文', parent: '家长说明与开放答案', childUnderstanding: '实际儿童理解' };

export interface ReviewKit {
 snapshot: {
  version: 1; fingerprint: string; origin: string; buildId: string; approval: 'not-evaluated';
  sources: Array<{ path: string; sha256: string }>;
  assets: Array<{ src: string; sha256: string }>;
  audio: Array<{ key: string; text: string; src: string; version: number; sha256: string }>;
  questions: Array<{ id: string; version: number; questionHash: string; checks: Array<{ key: string; status: 'pending' | 'passed' | 'needs_changes'; evidence: string }> }>;
 };
 files: Record<string, string>;
}

export function prepareReviewKit(projectRoot: string, previewOrigin: string): ReviewKit {
 const url = new URL(previewOrigin);
 const local = /^(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(url.hostname);
 if (url.username || url.password || url.pathname !== '/' || url.search || url.hash || !['http:', 'https:'].includes(url.protocol) || url.protocol === 'http:' && !local) throw new Error('使用本机/私有局域网或 HTTPS 根地址');
 const origin = url.origin;
 const root = realpathSync(projectRoot);
 const sources: Array<{ path: string; sha256: string }> = [];
 const read = (path: string): Buffer => {
  const target = join(root, path);
  const rel = relative(root, realpathSync(target));
  if (rel.startsWith('..') || isAbsolute(rel) || lstatSync(target).isSymbolicLink()) throw new Error(`文件越界: ${path}`);
  const bytes = readFileSync(target);
  sources.push({ path, sha256: digest(bytes) });
  return bytes;
 };
 const json = (path: string): unknown => JSON.parse(read(path).toString('utf8'));
 const demo = parseDemoBundle(json('public/content/demo.json'));
 const manifest = manifestSchema.parse(json('content/manifest.json'));
 const ledger = ledgerSchema.parse(json('content/reviews/ledger.json'));
 const bank = validateBank(['listen', 'speak', 'story'].flatMap(name => z.array(z.unknown()).parse(json(`content/question-bank/${name}.json`))));
 const assets = new Map<string, string>();
 const fileHash = (src: string): string => {
  if (!/^\/assets\/[A-Za-z0-9/._-]+$/.test(src) || src.split('/').includes('..')) throw new Error(`非法资源路径: ${src}`);
  if (!assets.has(src)) {
   read(`public${src}`);
   assets.set(src, sources[sources.length - 1].sha256);
  }
  return assets.get(src)!;
 };
 if (new Set(ledger.entries.map(e => e.id)).size !== bank.length || ledger.entries.length !== bank.length) throw new Error('审核台账与题库数量不一致');
 const entries = new Map(ledger.entries.map(e => [e.id, e]));
 for (const q of bank) {
  const entry = entries.get(q.id);
  if (!entry || validateEntry(q, manifest, entry, fileHash).length) throw new Error(`台账版本不一致: ${q.id}`);
  const candidate = demo.questions.find(item => item.id === q.id);
  if (!candidate || JSON.stringify(candidate) !== JSON.stringify(q)) throw new Error(`演示题目与原题不一致: ${q.id}`);
 }
 const audio = Object.entries(demo.manifest.audio).map(([key, a]) => {
  const sha256 = fileHash(a.src);
  if (sha256 !== a.contentHash) throw new Error(`音频文件指纹不一致: ${key}`);
  return { key, text: a.text, src: a.src, version: a.version, sha256 };
 });
 for (const [key, image] of Object.entries(demo.manifest.images)) if (fileHash(image.src) !== image.artwork?.sha256) throw new Error(`漫画文件指纹不一致: ${key}`);
 const walkSource = (directory: string): void => {
  for (const item of readdirSync(join(root, directory), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
   const path = `${directory}/${item.name}`;
   if (item.isSymbolicLink()) throw new Error(`源文件不支持链接: ${path}`);
   if (item.isDirectory()) walkSource(path); else read(path);
  }
 };
 walkSource('src');
 for (const path of ['next.config.ts', 'package.json', 'pnpm-lock.yaml', 'tsconfig.json', 'scripts/qa/prepare-review-kit.ts']) read(path);
 const buildId = existsSync(join(root, '.next/BUILD_ID')) ? read('.next/BUILD_ID').toString('utf8').trim() : 'not-built';
 const questions = bank.map(q => ({ id: q.id, version: q.version, questionHash: entries.get(q.id)!.questionHash, checks: Object.entries(entries.get(q.id)!.checks).map(([key, c]) => ({ key, ...c })) }));
 const fingerprint = digest(JSON.stringify({ origin, sources, assets: [...assets].sort(), buildId }));
 const snapshot = { version: 1 as const, fingerprint, origin, buildId, approval: 'not-evaluated' as const, sources, assets: [...assets].map(([src, sha256]) => ({ src, sha256 })), audio, questions };
 const exerciseUrl = (id: string, moduleId: string): string => `${origin}/demo/child/exercise/${id}?module=${moduleId}&new=1&single=1`;
 const audioRows = audio.map(a => [fingerprint, a.key, a.version, a.sha256, a.text, origin + a.src, 'pending', '', '', '', '', '', '', '']);
 const contentRows = bank.flatMap(q => questions.find(item => item.id === q.id)!.checks.map(c => [fingerprint, q.id, q.version, entries.get(q.id)!.questionHash, c.key, checkNames[c.key], c.status, '', '', c.evidence, exerciseUrl(q.id, q.moduleId)]));
 const card = (q: typeof bank[number]): string => {
  const images = [...new Set(collectReferences(q).filter(r => r.kind === 'images').map(r => r.key))];
  return `<article id="${q.id}"><h2>${escapeHtml(q.id + ' · ' + q.title)}（v${q.version}）</h2><a href="${escapeHtml(exerciseUrl(q.id, q.moduleId))}">打开单题演示</a><div class="images">${images.map(key => { const i = demo.manifest.images[key]; return `<figure><img loading="lazy" src="${origin}${i.src}" alt="${escapeHtml(i.alt)}"><figcaption>${escapeHtml(i.alt)}<br>${escapeHtml(key)}</figcaption></figure>`; }).join('')}</div><details><summary>完整原题、提示、参考表达和顺序（仅家长核对）</summary><pre>${escapeHtml(JSON.stringify(q, null, 2))}</pre></details></article>`;
 };
 const files: Record<string, string> = {
  'snapshot.json': JSON.stringify(snapshot, null, 2) + '\n',
  'audio-checks.csv': csv([['包指纹', 'audioKey', '版本', 'SHA256', '原文', '试听URL', '结论', '审核人', '日期', '增漏字读音', '音色一致', '停顿音量噪声', '图文对应', '证据或修改意见'], ...audioRows]),
  'content-checks.csv': csv([['包指纹', '题号', '版本', '题目哈希', '检查项', '说明', '结论', '审核人', '日期', '证据或修改意见', '单题URL'], ...contentRows]),
  'device-accessibility-family.csv': csv([['包指纹', '类别', '检查步骤', '结论', '设备型号', '系统', '浏览器及版本', '辅助技术及版本', '构建ID', '人员代号', '日期', '实际现象与证据'],
   ...[
    ['手机', '三题首次手势播放、暂停重播、前后台、锁屏、刷新不自播；图意/提示/重试/家长记录/星星与恢复'],
    ['iPad', '三题横竖屏、触摸排序和位置按钮、长页/键盘遮挡、家长计划/历史/导出/删除取消'],
    ['读屏', '使用实际 VoiceOver/TalkBack，首页至三题/家长表单；名称/顺序/提示播报/排序位置/弹窗焦点/退出返回'],
    ['无障碍', '实际文字放大、键盘、触屏目标、减少动态效果与静音；不能仅靠颜色判断或只测桌面视口'],
    ['家庭 L001', '家长陪同、不提示答案；能否理解找小猫、错选重试、愿意继续；记录需解释处，不按用时评分'],
    ['家庭 S001', '允许不同表达；观察能否描述、追问/示范的帮助，以及家长能否正确记录帮助程度'],
    ['家庭 ST001', '四幅洗手图能否辨识并排序、复述与示范；整组仅一次奖励；可暂未完成、不扣星'],
   ].map(([category, step]) => [fingerprint, category, step, 'pending', '', '', '', '', buildId, '', '', ''])]),
  'index.html': `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>语言小乐园 · 人工验收准备</title><style>body{overflow-wrap:anywhere;font:18px/1.65 system-ui;margin:auto;padding:24px;max-width:1100px;background:#fff9f1;color:#344054}a{color:#175c46}article,section{background:white;padding:20px;margin:20px 0;border:1px solid #ddd;border-radius:16px}audio{max-width:100%;width:420px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}.images{display:flex;flex-wrap:wrap;gap:16px}figure{width:240px;margin:0}img{width:100%;height:180px;object-fit:contain}figcaption{font-size:14px;overflow-wrap:anywhere}summary,a{min-height:48px;display:inline-block;padding:8px}code{overflow-wrap:anywhere}</style><h1>语言小乐园 · 人工验收准备</h1><p>草稿演示，所有结论待人工填写。此页面不保存输入、不接入产品数据库；填写相邻 CSV 并另存副本，不能将本包当作正式批准。不要记录儿童真实姓名、照片、录音或精确生日。</p><p>版本指纹 <code>${fingerprint}</code><br>构建 ${escapeHtml(buildId)} · 演示地址 ${escapeHtml(origin)}</p><p><a href="audio-checks.csv" download>141 条听检空表</a> · <a href="content-checks.csv" download>70 题六项检查表</a> · <a href="device-accessibility-family.csv" download>设备/读屏/家庭表</a> · <a href="snapshot.json">版本快照</a></p><section><h2>先做三题小批</h2><p>${['L001', 'S001', 'ST001'].map(id => `<a href="#${id}">${id}</a>`).join(' · ')}。先核对七段配音和八张漫画，再做完整训练与家长记录。公共鼓励单独听检。观察自主表达与需要何种帮助，不判断医学能力；孩子可停止。正式包仍未发布。</p><p>真机与电脑同一可信网络，打开上方地址；电脑自身访问成功不能代替手机验证。不能连接时记录实际网络/浏览器现象。正式复验前比对 snapshot 的构建和指纹，内容修改后重新生成包。</p></section><h2>逐字听检 ${audio.length} 段</h2>${audio.map(a => `<section><h3>${escapeHtml(a.key)}</h3><p>${escapeHtml(a.text)}</p><audio controls preload="none" src="${origin}${a.src}"></audio><p><small>v${a.version} · ${a.sha256}</small></p></section>`).join('')}<h2>逐题核对 ${bank.length} 题</h2>${bank.map(card).join('')}</html>`,
  'README.md': `# 人工与真机验收包\n\n指纹：${fingerprint}\n构建：${buildId}\n地址：${origin}\n\n先在电脑双击 index.html，确保预览服务在线；手机从 URL 进入三题演示。音频和漫画使用相同预览地址的真实资源，页面不自动播放。CSV 为 UTF-8 BOM，可用表格工具填写后另存带日期副本，勿覆盖原始空表。141 条音频、70 题/420 项检查、7 项设备/无障碍/家庭记录均未审批。\n\n结论填 pending / passed / needs_changes，记录审核人代号、日期、设备版本、实际证据。发现问题后修订并重新生成版本，再复查。工程解码、桌面浏览器和视口模拟不能代替人耳、真人读屏、真机或孩子理解。原题、正式台账和发布包只读；本工具不导入审批、不存储儿童数据。正式批准仍由现有 content-review 门禁完成。\n\n音频：增漏字/读音、已选音色一致、停顿/音量/噪声、与题图对应。内容：目标原文、漫画图意/顺序、提示递进、音频、家长指导及开放答案、实际儿童理解。先 L001/S001/ST001 七段八图，再扩全量。\n`,
 };
 return { snapshot, files };
}

export function writeReviewKit(kit: ReturnType<typeof prepareReviewKit>, outputRoot: string): string {
 const folder = resolve(outputRoot, kit.snapshot.fingerprint.slice(0, 16));
 if (existsSync(folder)) throw new Error(`验收包已存在，保留其中可能填写的人工记录: ${folder}`);
 mkdirSync(folder, { recursive: true });
 for (const [name, text] of Object.entries(kit.files)) writeFileSync(join(folder, name), text, { flag: 'wx' });
 return folder;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
 const [origin = 'http://127.0.0.1:3100', output = 'output/qa/acceptance'] = process.argv.slice(2);
 const kit = prepareReviewKit(process.cwd(), origin);
 console.log(JSON.stringify({ directory: writeReviewKit(kit, output), fingerprint: kit.snapshot.fingerprint, buildId: kit.snapshot.buildId, audio: kit.snapshot.audio.length, questions: kit.snapshot.questions.length, humanApproval: 'pending' }, null, 2));
}
