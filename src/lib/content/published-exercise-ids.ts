import { readFileSync } from 'node:fs';

// 构建期专用：读取 courses.json 的正式包题目 ID，供静态导出生成 /child/exercise/[exerciseId] 路径。
// 仅在 Node 构建环境（generateStaticParams）中使用，禁止客户端引用。
export function publishedExerciseIds(): string[] {
  try {
    const raw = JSON.parse(readFileSync('content/demo/courses.json', 'utf8')) as { exerciseIds?: unknown };
    return Array.isArray(raw.exerciseIds) ? raw.exerciseIds.filter((id): id is string => typeof id === 'string' && id.length > 0) : [];
  } catch {
    return [];
  }
}
