import { z } from 'zod';

export const focusGameGroups = [
  '视觉搜索与选择性注意',
  '持续警觉与抗干扰',
  '工作记忆',
  '抑制控制与认知灵活性',
  '听觉注意与多通道',
  '执行功能与综合任务',
] as const;
export type FocusGameGroup = (typeof focusGameGroups)[number];

export const focusGamePriorities = ['P0', 'P1', 'P2'] as const;
export type FocusGamePriority = (typeof focusGamePriorities)[number];

export const focusGameSchema = z.strictObject({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1),
  intro: z.string().trim().min(1),
  focus: z.string().trim().min(1),
  secondaryFocus: z.string().trim().min(1),
  duration: z.string().trim().min(1),
  scenario: z.string().trim().min(1),
  group: z.enum(focusGameGroups),
  priority: z.enum(focusGamePriorities),
});

export const focusGameCatalogSchema = z.strictObject({
  version: z.number().int().positive(),
  source: z.string().trim().min(1),
  note: z.string().trim().min(1),
  games: z.array(focusGameSchema).min(1),
}).superRefine((catalog, ctx) => {
  const ids = new Set(catalog.games.map(game => game.id));
  if (ids.size !== catalog.games.length) ctx.addIssue({ code: 'custom', message: '专注力游戏编号重复' });
  const names = new Set(catalog.games.map(game => game.name));
  if (names.size !== catalog.games.length) ctx.addIssue({ code: 'custom', message: '专注力游戏名称重复' });
});

export type FocusGame = z.infer<typeof focusGameSchema>;
export type FocusGameCatalog = z.infer<typeof focusGameCatalogSchema>;

export function parseFocusGameCatalog(input: unknown): FocusGameCatalog {
  return focusGameCatalogSchema.parse(input);
}
