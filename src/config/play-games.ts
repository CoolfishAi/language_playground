import { focusGameGroups, focusGameList, focusGameRoutes, type FocusGameGroup } from '@/config/focus-game-catalog';

export const playGameIds = ['schulte', 'find', 'memory'] as const;
export type PlayGameId = (typeof playGameIds)[number];

export interface PlayGame {
  id: PlayGameId;
  title: string;
  tagline: string;
  description: string;
  focus: string;
  minutes: string;
  color: string;
  rules: string[];
}

export const playGames: Record<PlayGameId, PlayGame> = {
  schulte: {
    id: 'schulte',
    title: '数字小侦探',
    tagline: '从 1 开始，按顺序点数字',
    description: '数字打乱藏在格子里，按从小到大的顺序一个一个点出来。',
    focus: '视觉搜索 · 顺序专注',
    minutes: '约 3 分钟',
    color: 'var(--color-secondary-light)',
    rules: [
      '先找 1，再找 2、3、4……一直找到最后一个数字。',
      '点错了不扣分，看清下一个要找到数字再点。',
      '一共三关：3×3、4×4、5×5，一关比一关格子多。',
    ],
  },
  find: {
    id: 'find',
    title: '火眼金睛',
    tagline: '在一堆图形里，找出所有目标',
    description: '图形混在一起，把题目说的那种图形全部找出来，看看有没有漏掉。',
    focus: '选择性注意 · 观察比较',
    minutes: '约 3 分钟',
    color: 'var(--color-yellow-light)',
    rules: [
      '先看题目要找哪种图形，再在格子里找。',
      '找到的图形会打上勾，找齐全部就过关。',
      '一共六关，要先后找圆圈、星星、三角形、爱心、菱形和方块。',
      '点错不扣分，慢慢看，再找一次。',
    ],
  },
  memory: {
    id: 'memory',
    title: '记忆翻翻乐',
    tagline: '翻开两张一样的图案',
    description: '记住动物、水果和小星星的位置，把相同的一对一对翻出来。',
    focus: '工作记忆 · 持续专注',
    minutes: '约 5 分钟',
    color: 'var(--color-primary-light)',
    rules: [
      '一次翻两张，图案一样就配对成功，不一样会盖回去。',
      '记住刚才翻过的位置，下一轮更容易找到。',
      '一共四关：3 对、4 对、6 对、8 对，全部配对就通关。',
    ],
  },
};

export const playGameList: PlayGame[] = playGameIds.map(id => playGames[id]);

export function isPlayGameId(value: string): value is PlayGameId {
  return (playGameIds as readonly string[]).includes(value);
}

/** 统一游戏卡片的封面图案类型：三个小游戏沿用各自道具，选题游戏按玩法取名。 */
export type PlayCardArt = 'schulte' | 'find' | 'memory' | 'ice' | 'reverse' | 'afterimage' | 'stroke' | 'hanzi' | 'diff' | 'traffic' | 'brake' | 'firefly' | 'classroom' | 'ball' | 'matrix' | 'lotus' | 'lotusBack' | 'puzzle' | 'maze' | 'numberMaze' | 'tree' | 'ear' | 'word' | 'sound' | 'rhythm' | 'colorWord' | 'wordColor' | 'sortTask' | 'backpack' | 'sequence' | 'flash' | 'nback';

/** 已完成游戏的统一卡片描述：玩一玩首页与清单页的「现在就能玩」共用同一份注册表。 */
export interface PlayableGameCard {
  id: string;
  title: string;
  tagline: string;
  focus: string;
  minutes: string;
  color: string;
  route: string;
  art: PlayCardArt;
  /** 选题卡片所属的专注力训练方向；三个内置小游戏未分组（归入「先热身」）。 */
  group?: FocusGameGroup;
}

/** 选题游戏的卡片展示信息：名称、玩法、训练重点与时长来自选题清单，配色与封面在此登记。 */
const playableFocusCardMeta: Record<string, { id: string; color: string; art: PlayCardArt }> = {
  A1: { id: 'a1', color: 'var(--color-secondary-light)', art: 'ice' },
  A2: { id: 'a2', color: 'var(--color-yellow-light)', art: 'reverse' },
  A3: { id: 'a3', color: 'var(--color-primary-light)', art: 'afterimage' },
  A4: { id: 'a4', color: 'var(--color-secondary-light)', art: 'stroke' },
  A5: { id: 'a5', color: 'var(--color-yellow-light)', art: 'hanzi' },
  A6: { id: 'a6', color: 'var(--color-primary-light)', art: 'diff' },
  B1: { id: 'b1', color: 'var(--color-yellow-light)', art: 'traffic' },
  B2: { id: 'b2', color: 'var(--color-primary-light)', art: 'brake' },
  B3: { id: 'b3', color: 'var(--color-yellow-light)', art: 'firefly' },
  B4: { id: 'b4', color: 'var(--color-primary-light)', art: 'classroom' },
  B5: { id: 'b5', color: 'var(--color-yellow-light)', art: 'ball' },
  C1: { id: 'c1', color: 'var(--color-primary-light)', art: 'matrix' },
  C2: { id: 'c2', color: 'var(--color-secondary-light)', art: 'lotus' },
  C3: { id: 'c3', color: 'var(--color-primary-light)', art: 'lotusBack' },
  C4: { id: 'c4', color: 'var(--color-yellow-light)', art: 'flash' },
  C5: { id: 'c5', color: 'var(--color-secondary-light)', art: 'nback' },
  D1: { id: 'd1', color: 'var(--color-yellow-light)', art: 'colorWord' },
  D2: { id: 'd2', color: 'var(--color-secondary-light)', art: 'wordColor' },
  D3: { id: 'd3', color: 'var(--color-primary-light)', art: 'sortTask' },
  D4: { id: 'd4', color: 'var(--color-yellow-light)', art: 'backpack' },
  D5: { id: 'd5', color: 'var(--color-secondary-light)', art: 'sequence' },
  E1: { id: 'e1', color: 'var(--color-yellow-light)', art: 'ear' },
  E2: { id: 'e2', color: 'var(--color-secondary-light)', art: 'word' },
  E3: { id: 'e3', color: 'var(--color-secondary-light)', art: 'sound' },
  E4: { id: 'e4', color: 'var(--color-yellow-light)', art: 'rhythm' },
  F1: { id: 'f1', color: 'var(--color-secondary-light)', art: 'puzzle' },
  F2: { id: 'f2', color: 'var(--color-yellow-light)', art: 'maze' },
  F3: { id: 'f3', color: 'var(--color-primary-light)', art: 'numberMaze' },
  F4: { id: 'f4', color: 'var(--color-secondary-light)', art: 'tree' },
};

const playableFocusGameCards: PlayableGameCard[] = Object.entries(focusGameRoutes)
  .filter(([code]) => playableFocusCardMeta[code] !== undefined)
  .map(([code, route]) => {
    const game = focusGameList.find(item => item.id === code);
    if (!game) throw new Error(`可玩选题 ${code} 不在专注力游戏清单中`);
    const meta = playableFocusCardMeta[code];
    return {
      id: meta.id,
      title: game.name,
      tagline: game.intro,
      focus: game.focus,
      minutes: game.duration,
      color: meta.color,
      route,
      art: meta.art,
      group: game.group,
    };
  });

/** 全部已完成游戏（三个小游戏 + 已接入选题），按接入顺序排列，卡片展示全项目唯一来源。 */
export const playableGameCards: PlayableGameCard[] = [
  ...playGameList.map((game): PlayableGameCard => ({
    id: game.id,
    title: game.title,
    tagline: game.tagline,
    focus: game.focus,
    minutes: game.minutes,
    color: game.color,
    route: `/child/play/${game.id}`,
    art: game.id,
  })),
  ...playableFocusGameCards,
];

/** 玩一玩首页的一个分区：一个童趣标题 + 一句说明 + 属于该方向的游戏卡片。 */
export interface PlayGameCategory {
  /** 分区稳定标识，同时作为页内锚点 id。 */
  id: string;
  title: string;
  description: string;
  /** 训练方向分组；「先热身」分区无对应训练方向。 */
  group?: FocusGameGroup;
  cards: PlayableGameCard[];
}

/** 各训练方向的锚点 id、童趣标题与一句话说明，键为清单中的训练方向原名。 */
const categoryCopy: Record<FocusGameGroup, { id: string; title: string; description: string }> = {
  '视觉搜索与选择性注意': { id: 'search', title: '找一找小学家', description: '在一堆图形和数字里，把目标一个个揪出来。' },
  '持续警觉与抗干扰': { id: 'alert', title: '专心小卫士', description: '外面再热闹，也能盯住眼前的目标不跑神。' },
  '工作记忆': { id: 'memory', title: '记忆小高手', description: '记住刚看过的位置和顺序，动动脑筋找出来。' },
  '抑制控制与认知灵活性': { id: 'control', title: '刹得住小司机', description: '该停就停、该换就换，学会管住自己。' },
  '听觉注意与多通道': { id: 'listening', title: '竖起小耳朵', description: '用耳朵听线索，眼睛和耳朵一起合作。' },
  '执行功能与综合任务': { id: 'planning', title: '小小规划师', description: '想办法、排顺序，完成一整个挑战。' },
};

/** 玩一玩首页分区注册表：先热身（内置三小游戏）+ 六个训练方向，顺序即页面展示顺序。 */
export const playGameCategories: PlayGameCategory[] = [
  {
    id: 'warmup',
    title: '先热身',
    description: '三个最简单的小游戏，先活动一下小脑筋。',
    cards: playableGameCards.filter(card => card.group === undefined),
  },
  ...focusGameGroups.map((group): PlayGameCategory => ({
    id: categoryCopy[group].id,
    title: categoryCopy[group].title,
    description: categoryCopy[group].description,
    group,
    cards: playableGameCards.filter(card => card.group === group),
  })),
];
