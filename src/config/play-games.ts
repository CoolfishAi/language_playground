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
    minutes: '约 2 分钟',
    color: 'var(--color-secondary-light)',
    rules: [
      '先找 1，再找 2、3、4……一直找到最后一个数字。',
      '点错了不扣分，看清下一个要找到数字再点。',
      '第一关 3×3，第二关 4×4，两关都完成就通关。',
    ],
  },
  find: {
    id: 'find',
    title: '火眼金睛',
    tagline: '在一堆图形里，找出所有目标',
    description: '图形混在一起，把题目说的那种图形全部找出来，看看有没有漏掉。',
    focus: '选择性注意 · 观察比较',
    minutes: '约 2 分钟',
    color: 'var(--color-yellow-light)',
    rules: [
      '先看题目要找哪种图形，再在格子里找。',
      '找到的图形会打上勾，找齐全部就过关。',
      '点错不扣分，慢慢看，再找一次。',
    ],
  },
  memory: {
    id: 'memory',
    title: '记忆翻翻乐',
    tagline: '翻开两张一样的图形',
    description: '记住图形的位置，把相同的一对一对翻出来。',
    focus: '工作记忆 · 持续专注',
    minutes: '约 3 分钟',
    color: 'var(--color-primary-light)',
    rules: [
      '一次翻两张，图形一样就配对成功，不一样会盖回去。',
      '记住刚才翻过的位置，下一轮更容易找到。',
      '第一关 4 对，第二关 6 对，全部配对就通关。',
    ],
  },
};

export const playGameList: PlayGame[] = playGameIds.map(id => playGames[id]);

export function isPlayGameId(value: string): value is PlayGameId {
  return (playGameIds as readonly string[]).includes(value);
}
