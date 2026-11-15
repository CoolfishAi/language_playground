import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { allocateIds, buildAssetTasks, buildPlan, buildQuestions, parseInstruction, runWorkflow, type AssetDelivery, type AssetTask, type WorkflowHooks } from '../../../scripts/workflow/topic-workflow.ts';

const catalog = JSON.parse(readFileSync('content/topic-catalog.json', 'utf8')) as unknown;
const instruction = '新增主题：安全过马路，模块 听一听，分类 动作与指令，技能 一步指令，难度 L2，3 道题';
const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
const write = (root: string, relativePath: string, value: unknown): void => {
 const target = join(root, relativePath);
 mkdirSync(dirname(target), { recursive: true });
 writeFileSync(target, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
};

function makeRoot(): string {
 const root = mkdtempSync(join(tmpdir(), 'lp-topic-workflow-'));
 for (const name of ['listen', 'speak', 'story']) write(root, `content/question-bank/${name}.json`, []);
 write(root, 'content/manifest.json', { version: 1, images: {}, audio: {}, animations: {} });
 write(root, 'content/question-index.json', []);
 write(root, 'content/topic-catalog.json', catalog);
 write(root, 'content/demo/courses.json', { version: 1, exerciseIds: [] });
 write(root, 'content/demo/audio.json', { version: 1, kind: 'unreviewed-audio-candidates', provenance: { provider: null, model: null, voiceId: null, speed: null, generatedDate: '2026-11-15', voiceDescription: 'test fixture', reviewStatus: 'pending' }, encoding: { format: 'mp3', sampleRate: 44100, channels: 1, bitRateKbps: 96 }, items: [] });
 write(root, 'content/demo/illustrations.json', { version: 1, generator: 'built-in-image_gen', model: null, images: [] });
 write(root, 'content/common-audio.json', { version: 1, encouragement: { key: 'common.encourage.v1', text: '太棒了！' } });
 write(root, 'content/audio-corrections.json', { version: 1, corrections: [] });
 return root;
}

const noHooks: WorkflowHooks = {};

/** Delivers real-on-disk fake media with valid signatures and real hashes. */
function generatorHooks(root: string): WorkflowHooks {
 const deliver = (tasks: AssetTask[], kind: 'images' | 'audio'): AssetDelivery[] => tasks.map(task => {
  const target = join(root, 'public', task.targetFile.replace(/^\//, ''));
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, kind === 'images'
   ? Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.from('fixture-png')])
   : Buffer.concat([Buffer.from('ID3'), Buffer.from('fixture-mp3')]));
  const hash = createHash('sha256').update(readFileSync(target)).digest('hex');
  const stem = basename(task.targetFile).replace(/\.(png|mp3)$/, '');
  if (kind === 'images') return { key: task.key, kind, src: task.targetFile, sha256: hash, width: 1448, height: 1086, prompt: task.prompt, sourceSvg: `/assets/images/${stem}.svg` };
  return { key: task.key, kind, src: task.targetFile, sha256: hash, text: task.text, durationMs: 1200, source: { file: `/assets/audio/listen/${stem}.wav`, sha256: hash, url: `https://example.invalid/delivery/${stem}.wav`, durationMs: 1200 } };
 });
 return { generateImages: tasks => deliver(tasks, 'images'), generateAudio: tasks => deliver(tasks, 'audio') };
}

describe('主题内容自动化工作流', () => {
 it('解析一条中文指令并给出稳定规划', () => {
  const parsed = parseInstruction(instruction, catalog);
  expect(parsed).toMatchObject({ topic: '安全过马路', moduleId: 'listen', categoryId: 'instruction', skillId: 'single_instruction', difficulty: 2, count: 3, mode: 'teaching', type: 'picture_select', newSkill: false });
  expect(() => parseInstruction('随便做点内容', catalog)).toThrow(/INVALID_INSTRUCTION/);
  expect(() => parseInstruction('新增主题：测试，模块 听一听，分类 表达与交流', catalog)).toThrow(/INVALID_CATEGORY/);
  const plan = buildPlan(parsed, ['L001', 'L030', 'LA001', 'LG001']);
  expect(plan.ids).toEqual(['L031', 'L032', 'L033']);
  expect(plan.stages).toEqual(['plan', 'draft', 'artwork', 'audio', 'verify', 'commit']);
  expect(allocateIds(['S001', 'S024', 'SG001'], 'speak', 2)).toEqual(['S025', 'S026']);
 });

 it('撰写的题目通过题库 Schema，且资源任务覆盖全部引用', () => {
  const plan = buildPlan(parseInstruction(instruction, catalog), []);
  const questions = buildQuestions(plan);
  expect(questions).toHaveLength(3);
  expect(questions.every(question => question.status === 'draft' && question.hints.length === 3)).toBe(true);
  const tasks = buildAssetTasks(questions);
  expect(tasks.filter(task => task.kind === 'images')).toHaveLength(9);
  expect(tasks.filter(task => task.kind === 'audio')).toHaveLength(3);
  expect(new Set(tasks.map(task => task.key)).size).toBe(tasks.length);
 });

 it('素材未交付时停在等待阶段，不写入任何正式题库', async () => {
  const root = makeRoot();
  const result = await runWorkflow({ instruction, root, outDir: join(root, 'run'), rebuild: false, hooks: noHooks });
  expect(result.state.stages.plan.state).toBe('succeeded');
  expect(result.state.stages.draft.state).toBe('succeeded');
  expect(result.state.stages.artwork.state).toBe('awaiting_delivery');
  expect(result.state.stages.commit.state).toBe('pending');
  expect(existsSync(join(root, 'run/plan.json'))).toBe(true);
  expect(existsSync(join(root, 'run/questions.json'))).toBe(true);
  expect(existsSync(join(root, 'run/image-tasks.json'))).toBe(true);
  expect((read(join(root, 'content/question-bank/listen.json')) as unknown[])).toHaveLength(0);
  expect((read(join(root, 'content/demo/courses.json')) as { exerciseIds: string[] }).exerciseIds).toHaveLength(0);
 });

 it('六阶段全通过后回填题库、台账、分类目录与正式包', async () => {
  const root = makeRoot();
  const outDir = join(root, 'run');
  const hooks = generatorHooks(root);
  const result = await runWorkflow({ instruction, root, outDir, rebuild: false, hooks });
  expect(Object.values(result.state.stages).map(stage => stage.state)).toEqual(['succeeded', 'succeeded', 'succeeded', 'succeeded', 'succeeded', 'succeeded']);
  expect(result.verification?.passed).toBe(true);
  expect(result.commit?.questionIds).toEqual(['L001', 'L002', 'L003']);
  expect((read(join(root, 'content/question-bank/listen.json')) as unknown[])).toHaveLength(3);
  const courses = read(join(root, 'content/demo/courses.json')) as { exerciseIds: string[] };
  expect(courses.exerciseIds).toEqual(['L001', 'L002', 'L003']);
  expect((read(join(root, 'content/question-index.json')) as unknown[])).toHaveLength(3);
  expect(Object.keys((read(join(root, 'content/manifest.json')) as { images: Record<string, unknown>; audio: Record<string, unknown> }).images)).toHaveLength(9);
  expect(Object.keys((read(join(root, 'content/manifest.json')) as { images: Record<string, unknown>; audio: Record<string, unknown> }).audio)).toHaveLength(3);
  expect((read(join(root, 'content/demo/audio.json')) as { items: unknown[] }).items).toHaveLength(3);
  expect((read(join(root, 'content/demo/illustrations.json')) as { images: unknown[] }).images).toHaveLength(9);
  expect(existsSync(join(outDir, 'verification.json'))).toBe(true);
  expect(existsSync(join(outDir, 'commit.json'))).toBe(true);
  const resumed = await runWorkflow({ instruction, root, outDir, rebuild: false, resume: true, hooks });
  expect(resumed.state.stages.commit.state).toBe('succeeded');
  expect((read(join(root, 'content/question-bank/listen.json')) as unknown[])).toHaveLength(3);
 });

 it('dry-run 完成校验但不回填', async () => {
  const root = makeRoot();
  const result = await runWorkflow({ instruction, root, outDir: join(root, 'run'), rebuild: false, dryRun: true, hooks: generatorHooks(root) });
  expect(result.verification?.passed).toBe(true);
  expect(result.state.stages.commit.state).toBe('skipped');
  expect((read(join(root, 'content/question-bank/listen.json')) as unknown[])).toHaveLength(0);
 });

 it('回填后可回滚到原始题库', async () => {
  const root = makeRoot();
  const outDir = join(root, 'run');
  await runWorkflow({ instruction, root, outDir, rebuild: false, hooks: generatorHooks(root) });
  const result = await runWorkflow({ instruction, root, outDir, rollback: true });
  expect(result.commit?.changedFiles.length).toBeGreaterThan(0);
  expect((read(join(root, 'content/question-bank/listen.json')) as unknown[])).toHaveLength(0);
  expect(result.state.stages.commit.state).toBe('rolled_back');
 });
});
