import { readFileSync } from 'node:fs';
// L16：孤儿资源只读报告——manifest 中登记但未被正式包与源题库引用的图片键。
// 不删除资源；新增删除流程前先人工核对本报告。
const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
const manifest = read('content/manifest.json') as { images: Record<string, unknown> };
const bundle = read('public/content/published.json') as { questions: unknown[] };
const banks = ['listen', 'speak', 'story'].flatMap(name => read(`content/question-bank/${name}.json`) as unknown[]);
const haystack = JSON.stringify(bundle.questions) + JSON.stringify(banks);
const orphans = Object.keys(manifest.images).filter(key => !haystack.includes(`"${key}"`));
console.log(`Manifest images: ${Object.keys(manifest.images).length}, referenced: ${Object.keys(manifest.images).length - orphans.length}, orphan: ${orphans.length}`);
for (const key of orphans) console.log(`  orphan: ${key}`);
