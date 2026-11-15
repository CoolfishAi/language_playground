import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { audioTextEntries } from '../../src/lib/content/audio-text.ts';
import { collectReferences } from '../../src/lib/content/assets.ts';
import { isValidPublicAsset } from '../../src/lib/content/file-validation.ts';
import { manifestSchema, validateBank, type Exercise } from '../../src/lib/content/schema.ts';
import { missingTopicSkills, parseTopicCatalog, registerTopicSkill, type TopicDifficulty, type TopicMode, type TopicModuleId } from '../../src/lib/content/topics.ts';

export const STAGE_IDS = ['plan', 'draft', 'artwork', 'audio', 'verify', 'commit'] as const;
export type StageId = (typeof STAGE_IDS)[number];
export const STAGE_STATES = ['pending', 'running', 'succeeded', 'awaiting_delivery', 'failed', 'skipped', 'rolled_back'] as const;
export type StageState = (typeof STAGE_STATES)[number];

const difficulty = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]);
export const instructionSchema = z.object({
 raw: z.string().min(1), topic: z.string().min(1), moduleId: z.enum(['listen', 'speak', 'story']),
 categoryId: z.string().min(1), skillId: z.string().min(1), skillTitle: z.string().min(1),
 difficulty, mode: z.enum(['teaching', 'generalization']), count: z.number().int().min(1).max(6),
 type: z.string().min(1), newSkill: z.boolean(),
});
export type Instruction = z.infer<typeof instructionSchema>;

export const planSchema = z.object({ schemaVersion: z.literal(1), runId: z.string().min(1), instruction: instructionSchema, ids: z.array(z.string().min(1)).min(1), stages: z.array(z.enum(STAGE_IDS)), existingQuestionCount: z.number().int().nonnegative(), createdAt: z.string() });
export type WorkflowPlan = z.infer<typeof planSchema>;
export const assetTaskSchema = z.object({ key: z.string().min(1), kind: z.enum(['images', 'audio']), exerciseId: z.string().min(1), targetFile: z.string().min(1), prompt: z.string().optional(), text: z.string().optional(), availability: z.enum(['missing', 'generated', 'verified']), sha256: z.string().optional() });
export type AssetTask = z.infer<typeof assetTaskSchema>;
export const assetDeliverySchema = z.object({ key: z.string().min(1), kind: z.enum(['images', 'audio']), src: z.string().min(1), sha256: z.string().optional(), durationMs: z.number().int().positive().optional(), width: z.number().int().positive().optional(), height: z.number().int().positive().optional(), prompt: z.string().optional(), sourceSvg: z.string().optional(), text: z.string().optional(), source: z.object({ file: z.string(), sha256: z.string(), url: z.string(), durationMs: z.number().int().positive() }).optional() });
export type AssetDelivery = z.infer<typeof assetDeliverySchema>;
export const runStateSchema = z.object({ schemaVersion: z.literal(1), runId: z.string().min(1), instruction: z.string().min(1), stages: z.record(z.enum(STAGE_IDS), z.object({ state: z.enum(STAGE_STATES), startedAt: z.string(), finishedAt: z.string().optional(), artifact: z.string().optional(), error: z.string().optional() })), updatedAt: z.string() });
export type RunState = z.infer<typeof runStateSchema>;
export const verificationSchema = z.object({ schemaVersion: z.literal(1), runId: z.string().min(1), passed: z.boolean(), checks: z.array(z.object({ name: z.string().min(1), passed: z.boolean(), detail: z.string() })), errors: z.array(z.string()) });
export const commitSchema = z.object({ schemaVersion: z.literal(1), runId: z.string().min(1), questionIds: z.array(z.string()), changedFiles: z.array(z.string()), rebuilt: z.boolean(), rebuildOutput: z.string(), finishedAt: z.string() });

export class WorkflowError extends Error {
 code: string;
 constructor(code: string, message: string) { super(`[${code}] ${message}`); this.code = code; }
}

export interface WorkflowHooks {
 generateImages?: (tasks: AssetTask[], context: { root: string; outDir: string }) => AssetDelivery[];
 generateAudio?: (tasks: AssetTask[], context: { root: string; outDir: string }) => AssetDelivery[];
 runVerification?: (context: { root: string; outDir: string }) => { name: string; passed: boolean; detail: string }[];
}
export interface WorkflowOptions {
 instruction: string;
 root?: string;
 outDir?: string;
 resume?: boolean | string;
 rollback?: boolean | string;
 rebuild?: boolean;
 dryRun?: boolean;
 hooks?: WorkflowHooks;
}
export interface WorkflowResult { runId: string; outDir: string; state: RunState; plan?: WorkflowPlan; verification?: z.infer<typeof verificationSchema>; commit?: z.infer<typeof commitSchema> }

const MODULE_ALIASES: Record<string, TopicModuleId> = { listen: 'listen', speak: 'speak', story: 'story', '听一听': 'listen', '说一说': 'speak', '讲故事': 'story' };
const MODE_ALIASES: Record<string, TopicMode> = { teaching: 'teaching', generalization: 'generalization', '教学': 'teaching', '泛化': 'generalization' };
const DEFAULT_TYPES: Record<TopicModuleId, string> = { listen: 'picture_select', speak: 'picture_description', story: 'picture_order' };
const ID_PREFIX: Record<TopicModuleId, string> = { listen: 'L', speak: 'S', story: 'ST' };

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
const writeJson = (path: string, value: unknown): void => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8'); };
const sha256 = (path: string): string => createHash('sha256').update(readFileSync(path)).digest('hex');
const slug = (value: string): string => value.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'topic';
const pick = (raw: string, patterns: RegExp[]): string | undefined => { for (const pattern of patterns) { const match = pattern.exec(raw); if (match?.[1]) return match[1].trim(); } return undefined; };

export function parseInstruction(raw: string, catalogInput: unknown): Instruction {
 const catalog = parseTopicCatalog(catalogInput);
 const topic = pick(raw, [/新增(?:一个)?主题\s*[:：]?\s*([^，,；;]+)/, /(?:^|[，,；;\s])主题\s*[:：]\s*([^，,；;]+)/]);
 if (!topic) throw new WorkflowError('INVALID_INSTRUCTION', '指令需包含「新增主题：<主题名>」，说明要新增的主题内容');
 const moduleRaw = pick(raw, [/(?:模块|训练模块)\s*[:：]?\s*(听一听|说一说|讲故事|listen|speak|story)/i]);
 const moduleId = (moduleRaw ? MODULE_ALIASES[moduleRaw] : undefined) ?? 'listen';
 const categories = catalog.categories.filter(category => catalog.skills.some(skill => skill.categoryId === category.id && skill.moduleId === moduleId));
 const categoryRaw = pick(raw, [/(?:分类|主题分类)\s*[:：]?\s*([^，,；;]+)/]);
 const category = categoryRaw ? catalog.categories.find(item => item.id === categoryRaw || item.title === categoryRaw) : categories[0];
 if (!category) throw new WorkflowError('INVALID_CATEGORY', `模块 ${moduleId} 没有可用主题分类：${categoryRaw ?? '未指定'}`);
 if (categoryRaw && !categories.some(item => item.id === category.id)) throw new WorkflowError('INVALID_CATEGORY', `分类「${categoryRaw}」不属于模块 ${moduleId}`);
 const skillRaw = pick(raw, [/(?:技能|技能主题)\s*[:：]?\s*([^，,；;]+)/]);
 const knownSkill = skillRaw ? catalog.skills.find(item => item.id === skillRaw || item.title === skillRaw) : catalog.skills.find(item => item.moduleId === moduleId && item.categoryId === category.id);
 if (skillRaw && knownSkill && knownSkill.moduleId !== moduleId) throw new WorkflowError('INVALID_SKILL', `技能主题「${skillRaw}」属于 ${knownSkill.moduleId}，与指定模块不一致`);
 const newSkill = Boolean(skillRaw && !knownSkill);
 const skillId = knownSkill?.id ?? `custom_${createHash('sha256').update(skillRaw ?? '').digest('hex').slice(0, 8)}`;
 const skillTitle = knownSkill?.title ?? skillRaw ?? topic;
 const levelRaw = pick(raw, [/(?:难度|级别)\s*[:：]?\s*L?([1-5])/, /L([1-5])\s*(?:级|难度)?/]);
 const countRaw = pick(raw, [/题量\s*[:：]?\s*(\d+)/, /(\d+)\s*(?:道|个|条)\s*(?:题|内容|主题)/]);
 const modeRaw = pick(raw, [/(教学|泛化)\s*模式/]);
 const typeRaw = pick(raw, [/题型\s*[:：]?\s*([a-z_]+)/i]);
 const count = countRaw ? Number(countRaw) : 3;
 if (count < 1 || count > 6) throw new WorkflowError('INVALID_COUNT', '单次新增题量需在 1～6 之间');
 return instructionSchema.parse({
  raw, topic, moduleId, categoryId: category.id, skillId, skillTitle,
  difficulty: (levelRaw ? Number(levelRaw) : 2) as TopicDifficulty,
  mode: (modeRaw ? MODE_ALIASES[modeRaw] : undefined) ?? 'teaching',
  count, type: typeRaw ?? DEFAULT_TYPES[moduleId], newSkill,
 });
}

export function allocateIds(existingIds: readonly string[], moduleId: TopicModuleId, count: number): string[] {
 const prefix = ID_PREFIX[moduleId];
 const pattern = new RegExp(`^${prefix}(\\d+)$`);
 let max = 0;
 for (const id of existingIds) { const match = pattern.exec(id); if (match) max = Math.max(max, Number(match[1])); }
 const ids: string[] = [];
 for (let index = 1; ids.length < count; index++) {
  const candidate = `${prefix}${String(max + index).padStart(3, '0')}`;
  if (!existingIds.includes(candidate) && !ids.includes(candidate)) ids.push(candidate);
 }
 return ids;
}

export function buildPlan(instruction: Instruction, existingIds: readonly string[]): WorkflowPlan {
 const ids = allocateIds(existingIds, instruction.moduleId, instruction.count);
 const runId = `topic-${createHash('sha256').update(`${instruction.raw}|${ids.join(',')}`).digest('hex').slice(0, 10)}`;
 return planSchema.parse({ schemaVersion: 1, runId, instruction, ids, stages: [...STAGE_IDS], existingQuestionCount: existingIds.length, createdAt: new Date().toISOString() });
}

/** Deterministic, schema-valid draft content. All text is derived from the instruction, never from an external service. */
export function buildQuestions(plan: WorkflowPlan): Exercise[] {
 const { instruction: spec, ids } = plan;
 const key = (id: string, usage: string): string => `${spec.moduleId}.${id}.${usage}.v1`;
 const common = (id: string, index: number): Record<string, unknown> => ({
  id, title: `${spec.topic} · 第${index + 1}题`, moduleId: spec.moduleId, skillId: spec.skillId,
  difficulty: spec.difficulty, mode: spec.mode,
  objective: `围绕「${spec.topic}」完成${spec.moduleId === 'listen' ? '听音辨图' : spec.moduleId === 'speak' ? '看图表达' : '排序讲述'}练习`,
  prompt: { text: `我们一起来看${spec.topic}，听一听，再找出对应的图片。`, audioKey: key(id, 'prompt') },
  hints: [
   { level: 1, type: 'text', text: `再听一次，想一想${spec.topic}里有什么。` },
   { level: 2, type: 'text', text: '看看每张图片，找出和听到的一样的一张。' },
   { level: 3, type: 'example', text: `家长指着对应图片说：这是${spec.topic}，我们一起再试一次。` },
  ],
  parentGuide: { instruction: '先让孩子独立听题作答，需要时再逐级提示；开放式表达接纳不同说法。', exampleAnswers: [`我看到${spec.topic}。`], observationPoints: ['是否理解任务', '是否需要重听或提示'] },
  rewardStars: 1, version: 1, status: 'draft',
 });
 const questions = ids.map((id, index): unknown => {
  const base = common(id, index);
  if (spec.moduleId === 'listen' && spec.type === 'sequence_select') {
   return { ...base, type: 'sequence_select', options: [1, 2, 3].map(n => ({ id: `option${n}`, label: `${spec.topic} 顺序 ${n}`, frames: [{ imageKey: key(id, `seq${n}a`), description: `${spec.topic}第一步` }, { imageKey: key(id, `seq${n}b`), description: `${spec.topic}第二步` }] })), acceptedOptionIds: ['option1'] };
  }
  if (spec.moduleId === 'listen') {
   return { ...base, type: 'picture_select', options: [1, 2, 3].map(n => ({ id: `option${n}`, label: `${spec.topic} 选项 ${n}`, imageKey: key(id, `option${n}`) })), acceptedOptionIds: ['option1'] };
  }
  if (spec.moduleId === 'speak') {
   return { ...base, type: spec.type === 'sentence_expansion' ? 'sentence_expansion' : 'picture_description', sceneImageKey: key(id, 'scene'), followUpQuestions: [{ text: `你能再说一说${spec.topic}吗？`, audioKey: key(id, 'follow1') }], assessmentMode: 'parent_review', ...(spec.type === 'sentence_expansion' ? { baseSentence: `这是${spec.topic}。` } : {}) };
  }
  const cards = [1, 2, 3, 4].map(n => ({ id: `card${n}`, imageKey: key(id, `card${n}`), description: `${spec.topic}第${n}步` }));
  return { ...base, type: spec.type === 'story_recall' ? 'story_recall' : 'picture_order', cards, ...(spec.type === 'story_recall' ? {} : { orderRule: { kind: 'accepted_sequences', sequences: [cards.map(card => card.id)] }, recallPrompt: `请讲一讲${spec.topic}。` }), modelStory: `先准备${spec.topic}，接着做第一步，然后做第二步，最后完成。`, modelAudioKey: key(id, 'model'), assessmentMode: spec.type === 'story_recall' ? 'parent_review' : 'auto_order_parent_recall' };
 });
 return validateBank(questions);
}

export function buildAssetTasks(questions: readonly Exercise[]): AssetTask[] {
 const audioText = new Map(questions.flatMap(question => audioTextEntries(question).map(entry => [entry.key, entry.text] as const)));
 const tasks: AssetTask[] = [];
 for (const question of questions) for (const ref of collectReferences(question)) {
  const name = slug(ref.key);
  if (ref.kind === 'images') tasks.push(assetTaskSchema.parse({ key: ref.key, kind: ref.kind, exerciseId: ref.exerciseId, targetFile: `/assets/demo/${name}.png`, prompt: `为 5～7 岁儿童绘制温暖手绘漫画插画，主题「${question.title}」，用途 ${ref.key}；画面主体清晰、无文字与答案标记、4:3 构图。`, availability: 'missing' }));
  else tasks.push(assetTaskSchema.parse({ key: ref.key, kind: ref.kind, exerciseId: ref.exerciseId, targetFile: `/assets/demo-audio/${name}.mp3`, text: audioText.get(ref.key) ?? '', availability: 'missing' }));
 }
 return tasks;
}

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const bankPaths = (root: string): string[] => ['listen', 'speak', 'story'].map(name => join(root, 'content/question-bank', `${name}.json`));
const readBank = (root: string): Exercise[] => validateBank(bankPaths(root).flatMap(path => existsSync(path) ? z.array(z.unknown()).parse(readJson(path)) as unknown[] : []));
const contentPath = (root: string, ...parts: string[]): string => join(root, 'content', ...parts);
const publicPath = (root: string, src: string): string => join(root, 'public', src.replace(/^\//, ''));

function applyDeliveries(tasks: AssetTask[], deliveries: AssetDelivery[], root: string): void {
 const byKey = new Map(deliveries.map(delivery => [delivery.key, delivery]));
 for (const task of tasks) {
  const delivery = byKey.get(task.key);
  if (!delivery || delivery.kind !== task.kind) continue;
  if (!isValidPublicAsset(delivery.src, task.kind, resolve(root, 'public'))) throw new WorkflowError('INVALID_DELIVERY', `${task.key} 的交付文件不存在或格式不正确：${delivery.src}`);
  task.availability = 'verified';
  task.sha256 = delivery.sha256 ?? sha256(publicPath(root, delivery.src));
  task.targetFile = delivery.src;
 }
}

function stageArtifact(outDir: string, name: string): string { return join(outDir, name); }

function verifyStage(plan: WorkflowPlan, questions: Exercise[], tasks: AssetTask[], deliveries: AssetDelivery[], options: WorkflowOptions, root: string, outDir: string): z.infer<typeof verificationSchema> {
 const checks: { name: string; passed: boolean; detail: string }[] = [];
 const errors: string[] = [];
 const check = (name: string, passed: boolean, detail: string): void => { checks.push({ name, passed, detail }); if (!passed) errors.push(`${name}: ${detail}`); };
 check('题目结构 Zod 校验', (() => { try { validateBank(questions); return true; } catch { return false; } })(), `${questions.length} 道题`);
 check('题目 ID 不冲突', questions.every(question => !readBankIds(root).includes(question.id) || plan.ids.includes(question.id)), plan.ids.join(', '));
 const refs = questions.flatMap(question => collectReferences(question));
 const taskKeys = new Set(tasks.map(task => task.key));
 check('资源键与任务清单一致', refs.every(ref => taskKeys.has(ref.key)), `${refs.length} 个引用 / ${tasks.length} 个任务`);
 const missing = tasks.filter(task => task.availability !== 'verified');
 check('配图与音频素材齐备', missing.length === 0, missing.length ? `待交付 ${missing.length} 项：${missing.slice(0, 3).map(task => task.key).join(', ')}` : `${tasks.length} 项已校验`);
 const deliveryByKey = new Map(deliveries.map(delivery => [delivery.key, delivery]));
 const audioEntries = questions.flatMap(audioTextEntries);
 check('音频文本逐字对齐', audioEntries.every(entry => { const delivery = deliveryByKey.get(entry.key); return !delivery || !delivery.text || delivery.text.trim() === entry.text.trim(); }), `${audioEntries.length} 段语音文本`);
 const audioMissingSource = tasks.filter(task => task.kind === 'audio' && !deliveryByKey.get(task.key)?.source);
 check('音频来源元数据真实登记', audioMissingSource.length === 0, audioMissingSource.length ? `${audioMissingSource.length} 段缺少交付来源` : '来源元数据齐备');
 const imageMissingShape = tasks.filter(task => task.kind === 'images' && (!deliveryByKey.get(task.key)?.width || !deliveryByKey.get(task.key)?.height || !deliveryByKey.get(task.key)?.sourceSvg));
 check('配图尺寸与源稿登记', imageMissingShape.length === 0, imageMissingShape.length ? `${imageMissingShape.length} 张缺少尺寸或源稿` : '尺寸与源稿齐备');
 for (const extra of options.hooks?.runVerification?.({ root, outDir }) ?? []) check(extra.name, extra.passed, extra.detail);
 return verificationSchema.parse({ schemaVersion: 1, runId: plan.runId, passed: errors.length === 0, checks, errors });
}

function readBankIds(root: string): string[] {
 try { return readBank(root).map(question => question.id); } catch { return bankPaths(root).flatMap(path => existsSync(path) ? (z.array(z.object({ id: z.string() })).parse(readJson(path))).map(row => row.id) : []); }
}

function commitStage(plan: WorkflowPlan, questions: Exercise[], tasks: AssetTask[], deliveries: AssetDelivery[], options: WorkflowOptions, root: string, outDir: string): z.infer<typeof commitSchema> {
 const spec = plan.instruction;
 const changed: string[] = [];
 const backupDir = join(outDir, 'backup');
 mkdirSync(backupDir, { recursive: true });
 const backup = (relativePath: string): void => { const source = join(root, relativePath); if (!existsSync(source)) return; const target = join(backupDir, relativePath); mkdirSync(dirname(target), { recursive: true }); copyFileSync(source, target); };
 const touched = ['content/question-bank/listen.json', 'content/question-bank/speak.json', 'content/question-bank/story.json', 'content/manifest.json', 'content/question-index.json', 'content/topic-catalog.json', 'content/demo/courses.json', 'content/demo/audio.json', 'content/demo/illustrations.json', 'public/content/published.json'];
 for (const path of touched) backup(path);
 const write = (relativePath: string, value: unknown): void => { writeJson(join(root, relativePath), value); changed.push(relativePath); };
 const bankFile = `content/question-bank/${spec.moduleId}.json`;
 const original = existsSync(join(root, bankFile)) ? z.array(z.unknown()).parse(readJson(join(root, bankFile))) : [];
 if ((original as { id: string }[]).some(row => plan.ids.includes(row.id))) throw new WorkflowError('ID_CONFLICT', `题库中已存在本次分配的 ID：${plan.ids.join(', ')}`);
 write(bankFile, [...original, ...questions]);
 const catalog = parseTopicCatalog(readJson(contentPath(root, 'topic-catalog.json')));
 if (spec.newSkill) registerTopicSkill(catalog, { id: spec.skillId, moduleId: spec.moduleId, title: spec.skillTitle, categoryId: spec.categoryId });
 if (!spec.newSkill && missingTopicSkills(catalog, questions).length) throw new WorkflowError('CATALOG_MISSING', `主题分类台账缺少技能：${missingTopicSkills(catalog, questions).join(', ')}`);
 if (spec.newSkill) write('content/topic-catalog.json', registerTopicSkill(catalog, { id: spec.skillId, moduleId: spec.moduleId, title: spec.skillTitle, categoryId: spec.categoryId }));
 const manifest = manifestSchema.parse(readJson(contentPath(root, 'manifest.json')));
 const audioCatalog = z.object({ items: z.array(z.unknown()) }).passthrough().parse(readJson(contentPath(root, 'demo/audio.json')));
 const artworkCatalog = z.object({ images: z.array(z.unknown()), generator: z.string(), model: z.string().nullable() }).passthrough().parse(readJson(contentPath(root, 'demo/illustrations.json')));
 const deliveryByKey = new Map(deliveries.map(delivery => [delivery.key, delivery]));
 for (const task of tasks) {
  const delivery = deliveryByKey.get(task.key);
  if (!delivery) continue;
  const hash = delivery.sha256 ?? sha256(publicPath(root, delivery.src));
  if (task.kind === 'images') {
   const width = delivery.width ?? 1448; const height = delivery.height ?? 1086;
   const sourceSvg = delivery.sourceSvg ?? `/assets/images/${slug(task.key)}.svg`;
   const prompt = delivery.prompt ?? task.prompt ?? '';
   manifest.images[task.key] = { src: delivery.src, alt: `${spec.topic} · ${task.key}`, width, height, version: 1, status: 'draft', artwork: { generator: 'built-in-image_gen', model: artworkCatalog.model, sourceSvg, prompt, sha256: hash } };
   (artworkCatalog.images as unknown[]).push({ key: task.key, src: delivery.src, width, height, sourceSvg, prompt, sha256: hash });
  } else {
   const text = delivery.text ?? task.text ?? '';
   const durationMs = delivery.durationMs ?? 1000;
   if (!delivery.source) throw new WorkflowError('INVALID_DELIVERY', `${task.key} 缺少真实音频来源元数据`);
   manifest.audio[task.key] = { src: delivery.src, version: 1, status: 'draft', text, locale: 'zh-CN', voiceId: 'unconfirmed', provider: 'unconfirmed-delivery', durationMs, contentHash: hash };
   (audioCatalog.items as unknown[]).push({ key: task.key, text, src: delivery.src, sha256: hash, durationMs, source: delivery.source });
  }
 }
 write('content/manifest.json', manifestSchema.parse(manifest));
 write('content/demo/audio.json', audioCatalog);
 write('content/demo/illustrations.json', artworkCatalog);
 const courses = z.object({ version: z.literal(1), exerciseIds: z.array(z.string()) }).parse(readJson(contentPath(root, 'demo/courses.json')));
 write('content/demo/courses.json', { ...courses, exerciseIds: [...courses.exerciseIds.filter(id => !plan.ids.includes(id)), ...plan.ids] });
 const index = readBank(root).map(({ id, version, status, moduleId, difficulty: level, mode, skillId, type }) => ({ id, version, status, moduleId, difficulty: level, mode, skillId, type }));
 write('content/question-index.json', index);
 let rebuilt = false; let rebuildOutput = 'skipped (rebuild=false)';
 if (options.rebuild !== false) {
  const result = spawnSync(process.execPath, ['--experimental-strip-types', join(projectRoot, 'scripts/build-published-content.ts'), '--', spec.moduleId], { cwd: root, encoding: 'utf8' });
  rebuilt = result.status === 0;
  rebuildOutput = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim().slice(0, 2000);
  if (!rebuilt) throw new WorkflowError('REBUILD_FAILED', `正式包重建失败：${rebuildOutput}`);
  changed.push('public/content/published.json');
 }
 return commitSchema.parse({ schemaVersion: 1, runId: plan.runId, questionIds: plan.ids, changedFiles: [...new Set(changed)], rebuilt, rebuildOutput, finishedAt: new Date().toISOString() });
}

export function rollback(root: string, outDir: string): string[] {
 const backupDir = join(outDir, 'backup');
 if (!existsSync(backupDir)) throw new WorkflowError('ROLLBACK_UNAVAILABLE', '没有找到回填前的备份，无法回滚');
 const restored: string[] = [];
 const walk = (dir: string): void => { for (const entry of readdirSync(dir, { withFileTypes: true })) { const path = join(dir, entry.name); if (entry.isDirectory()) walk(path); else { const relativePath = path.slice(backupDir.length + 1); copyFileSync(path, join(root, relativePath)); restored.push(relativePath); } } };
 walk(backupDir);
 const statePath = stageArtifact(outDir, 'run.json');
 if (existsSync(statePath)) { const state = runStateSchema.parse(readJson(statePath)); for (const stage of Object.values(state.stages)) if (stage.state === 'succeeded') stage.state = 'rolled_back'; state.updatedAt = new Date().toISOString(); writeJson(statePath, state); }
 return restored;
}

export async function runWorkflow(options: WorkflowOptions): Promise<WorkflowResult> {
 const root = options.root ?? process.cwd();
 if (options.rollback) {
  const outDir = options.outDir;
  if (!outDir) throw new WorkflowError('INVALID_ROLLBACK', '回滚需提供 --run-dir 或 --rollback <runId>');
  const runId = typeof options.rollback === 'string' ? options.rollback : basename(outDir);
  const restored = rollback(root, outDir);
  return { runId, outDir, state: runStateSchema.parse(readJson(stageArtifact(outDir, 'run.json'))), commit: commitSchema.parse({ schemaVersion: 1, runId, questionIds: [], changedFiles: restored, rebuilt: false, rebuildOutput: 'rolled back', finishedAt: new Date().toISOString() }) };
 }
 if (options.resume && !options.outDir) throw new WorkflowError('INVALID_RESUME', '继续运行需指定 --run-dir 或 --resume <runId>');
 const catalog = parseTopicCatalog(readJson(contentPath(root, 'topic-catalog.json')));
 const instruction = parseInstruction(options.instruction, catalog);
 const provisional = buildPlan(instruction, readBankIds(root));
 const outDir = options.outDir ?? join(root, 'content/topic-workflow', provisional.runId);
 const planPath = stageArtifact(outDir, 'plan.json');
 const plan = options.resume && existsSync(planPath) ? planSchema.parse(readJson(planPath)) : provisional;
 mkdirSync(outDir, { recursive: true });
 const statePath = stageArtifact(outDir, 'run.json');
 const state: RunState = options.resume && existsSync(statePath) ? runStateSchema.parse(readJson(statePath)) : runStateSchema.parse({ schemaVersion: 1, runId: plan.runId, instruction: options.instruction, stages: Object.fromEntries(STAGE_IDS.map(id => [id, { state: 'pending', startedAt: new Date().toISOString() }])), updatedAt: new Date().toISOString() });
 const save = (): void => { state.updatedAt = new Date().toISOString(); writeJson(statePath, state); };
 const result: WorkflowResult = { runId: plan.runId, outDir, state };
 const cache = (name: string): unknown => { const path = stageArtifact(outDir, name); return existsSync(path) ? readJson(path) : undefined; };
 const stage = (id: StageId): RunState['stages'][StageId] => state.stages[id];
 try {
  if (stage('plan').state !== 'succeeded') {
   stage('plan').state = 'running'; stage('plan').startedAt = new Date().toISOString(); save();
   writeJson(stageArtifact(outDir, 'plan.json'), plan);
   stage('plan').state = 'succeeded'; stage('plan').artifact = 'plan.json';
  }
  result.plan = plan;
  const questions = (cache('questions.json') as Exercise[] | undefined) ?? (() => { stage('draft').state = 'running'; stage('draft').startedAt = new Date().toISOString(); save(); const built = buildQuestions(plan); writeJson(stageArtifact(outDir, 'questions.json'), built); stage('draft').state = 'succeeded'; stage('draft').artifact = 'questions.json'; return built; })();
  const allTasks = buildAssetTasks(questions);
  const imageTasks = allTasks.filter(task => task.kind === 'images');
  const audioTasks = allTasks.filter(task => task.kind === 'audio');
  const deliveries: AssetDelivery[] = [];
  for (const [id, tasks, artifact, hook] of [
   ['artwork', imageTasks, 'image-tasks.json', options.hooks?.generateImages],
   ['audio', audioTasks, 'audio-tasks.json', options.hooks?.generateAudio],
  ] as const) {
   const current = stage(id);
   if (current.state !== 'succeeded') {
    current.state = 'running'; current.startedAt = new Date().toISOString(); save();
    const produced = hook ? hook(tasks, { root, outDir }) : [];
    for (const delivery of produced) deliveries.push(assetDeliverySchema.parse(delivery));
    applyDeliveries(tasks, deliveries, root);
    writeJson(stageArtifact(outDir, artifact), tasks);
    if (deliveries.length) writeJson(stageArtifact(outDir, id === 'artwork' ? 'image-delivery.json' : 'audio-delivery.json'), deliveries);
    const pending = tasks.filter(task => task.availability !== 'verified').length;
    current.artifact = artifact;
    current.state = pending ? 'awaiting_delivery' : 'succeeded';
    current.error = pending ? `${pending} 项素材待生成或交付` : undefined;
    save();
    if (pending) return result;
   } else {
    for (const name of [id === 'artwork' ? 'image-delivery.json' : 'audio-delivery.json']) { const path = stageArtifact(outDir, name); if (existsSync(path)) deliveries.push(...z.array(assetDeliverySchema).parse(readJson(path))); }
   }
  }
  applyDeliveries(allTasks, deliveries, root);
  const verification = verifyStage(plan, questions, allTasks, deliveries, options, root, outDir);
  writeJson(stageArtifact(outDir, 'verification.json'), verification);
  result.verification = verification;
  const verifyStageRow = stage('verify');
  verifyStageRow.state = verification.passed ? 'succeeded' : 'failed'; verifyStageRow.artifact = 'verification.json'; verifyStageRow.error = verification.errors.join(' | ') || undefined; save();
  if (!verification.passed) throw new WorkflowError('VALIDATION_FAILED', verification.errors.join(' | '));
  if (options.dryRun) { stage('commit').state = 'skipped'; stage('commit').error = 'dry-run：未回填正式题库'; save(); return result; }
  if (stage('commit').state === 'succeeded') { result.commit = commitSchema.parse(cache('commit.json')); return result; }
  stage('commit').state = 'running'; stage('commit').startedAt = new Date().toISOString(); save();
  const commit = commitStage(plan, questions, allTasks, deliveries, options, root, outDir);
  writeJson(stageArtifact(outDir, 'commit.json'), commit);
  result.commit = commit;
  stage('commit').state = 'succeeded'; stage('commit').artifact = 'commit.json'; save();
  return result;
 } catch (error) {
  const failed = STAGE_IDS.find(id => stage(id).state === 'running');
  const message = error instanceof Error ? error.message : String(error);
  if (failed) { stage(failed).state = 'failed'; stage(failed).error = message; }
  save();
  throw error;
 }
}
