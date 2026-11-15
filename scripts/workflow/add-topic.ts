import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';
import { z } from 'zod';
import { assetDeliverySchema, runWorkflow, WorkflowError, type AssetDelivery, type AssetTask, type WorkflowHooks } from './topic-workflow.ts';

const args = process.argv.slice(2);
const VALUE_FLAGS = new Set(['instruction', 'root', 'run-dir', 'resume', 'rollback', 'delivery', 'assets', 'image-generator', 'audio-generator']);
const flag = (name: string): string | undefined => { const index = args.indexOf(`--${name}`); return index >= 0 ? args[index + 1] : undefined; };
const has = (name: string): boolean => args.includes(`--${name}`);
const readJson = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
const writeJson = (path: string, value: unknown): void => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8'); };
let positional: string | undefined;
for (let index = 0; index < args.length; index++) {
 const value = args[index];
 if (value.startsWith('--')) { if (VALUE_FLAGS.has(value.slice(2))) index += 1; continue; }
 if (!positional) positional = value;
}
const root = resolve(flag('root') ?? process.cwd());
const explicitDir = flag('run-dir');
const runIdOrDir = flag('resume') ?? flag('rollback');
const outDir = explicitDir ?? (runIdOrDir ? join(root, 'content/topic-workflow', runIdOrDir) : undefined);
const previousInstruction = outDir && existsSync(join(outDir, 'run.json')) ? (readJson(join(outDir, 'run.json')) as { instruction: string }).instruction : undefined;
const instruction = flag('instruction') ?? positional ?? previousInstruction;
if (!instruction && !flag('rollback')) throw new WorkflowError('INVALID_INSTRUCTION', '用法：pnpm topic:add "新增主题：安全过马路，模块 听一听，分类 动作与指令，难度 L2，3 道题"');
const deliveryPath = flag('delivery');
const assetsDir = flag('assets');

function prepareDeliveries(): { images: AssetDelivery[]; audio: AssetDelivery[] } {
 if (!deliveryPath) return { images: [], audio: [] };
 const file = isAbsolute(deliveryPath) ? deliveryPath : join(root, deliveryPath);
 const parsed = z.object({ images: z.array(assetDeliverySchema).default([]), audio: z.array(assetDeliverySchema).default([]) }).parse(readJson(file));
 for (const delivery of [...parsed.images, ...parsed.audio]) {
  const source = assetsDir ? join(assetsDir, basename(delivery.src)) : undefined;
  if (source && existsSync(source)) {
   const target = join(root, 'public', delivery.src.replace(/^\//, ''));
   mkdirSync(dirname(target), { recursive: true });
   copyFileSync(source, target);
  }
 }
 return parsed;
}

function commandHook(command: string | undefined, deliveries: AssetDelivery[]): ((tasks: AssetTask[]) => AssetDelivery[]) | undefined {
 if (!command && !deliveries.length) return undefined;
 return (tasks: AssetTask[]): AssetDelivery[] => {
  if (deliveries.length) return deliveries.filter(delivery => tasks.some(task => task.key === delivery.key));
  const dir = outDir ?? join(root, 'content/topic-workflow');
  mkdirSync(dir, { recursive: true });
  const kind = tasks[0]?.kind ?? 'images';
  const tasksPath = join(dir, `${kind}-generator-tasks.json`);
  writeJson(tasksPath, tasks);
  const result = spawnSync(command ?? '', [tasksPath, dir], { shell: true, cwd: root, encoding: 'utf8' });
  if (result.status !== 0) throw new WorkflowError('GENERATOR_FAILED', `${result.stderr ?? result.stdout ?? '生成器执行失败'}`.trim().slice(0, 1000));
  const deliveryFile = join(dir, kind === 'images' ? 'image-delivery.json' : 'audio-delivery.json');
  if (!existsSync(deliveryFile)) throw new WorkflowError('GENERATOR_FAILED', `生成器未写出交付清单 ${deliveryFile}`);
  return z.array(assetDeliverySchema).parse(readJson(deliveryFile));
 };
}

const prepared = prepareDeliveries();
const hooks: WorkflowHooks = {
 generateImages: commandHook(flag('image-generator'), prepared.images),
 generateAudio: commandHook(flag('audio-generator'), prepared.audio),
};

async function main(): Promise<void> {
 const result = await runWorkflow({
  instruction: instruction ?? '',
  root,
  outDir,
  resume: has('resume'),
  rollback: flag('rollback'),
  rebuild: !has('no-rebuild'),
  dryRun: has('dry-run'),
  hooks,
 });
 console.log(`工作流 ${result.runId}`);
 for (const [id, stage] of Object.entries(result.state.stages)) console.log(`  ${id.padEnd(8)} ${stage.state}${stage.error ? ` — ${stage.error}` : ''}`);
 console.log(`产物目录：${result.outDir}`);
 if (result.commit) console.log(`回填题目：${result.commit.questionIds.join(', ')} · 变更文件 ${result.commit.changedFiles.length} 个 · 正式包重建 ${result.commit.rebuilt ? '成功' : '未执行'}`);
 const waiting = Object.values(result.state.stages).some(stage => stage.state === 'awaiting_delivery');
 if (waiting) console.log('素材未齐备：已保留阶段产物，备好配图/音频后用 --delivery 与 --resume 继续；未写入任何正式题库。');
 const failed = Object.values(result.state.stages).some(stage => stage.state === 'failed');
 if (failed) process.exitCode = 1;
}
void main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; });
