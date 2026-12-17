import { describe, expect, it } from 'vitest';
import {
  D4_DESK_BIN, D4_GAME_ID, D4_LADDER, D4_STORAGE_KEY, D4_TELEMETRY_VERSION,
  adaptD4Level, averageD4Rt, buildD4Items, createD4Item, d4Accuracy, d4Bins, d4Score,
  describeD4, emptyD4Tally, judgeD4, makeD4Event, parseD4Config, recordD4Result,
} from '@/features/play/d4-logic';

describe('D4 配置与格子', () => {
  it('默认 90 秒，五档从 2 格 8 件到 6 格 + 放回桌上 24 件', () => {
    expect(parseD4Config('')).toMatchObject({ startLevel: 0, timeLimitSec: 90, autosolve: false });
    expect(D4_GAME_ID).toBe('D4');
    expect(D4_STORAGE_KEY).toBe('tt_d4');
    expect(D4_TELEMETRY_VERSION).toBe(1);
    expect(D4_LADDER.map(level => level.items)).toEqual([8, 12, 16, 20, 24]);
    expect(D4_LADDER.map(level => level.distractors)).toEqual([0, 0, 0, 4, 6]);
    expect([0, 1, 2, 3, 4].map(index => d4Bins(D4_LADDER[index]).length)).toEqual([2, 4, 6, 7, 7]);
  });

  it('格子按维度组合：只分科目时 2 格，科目 + 类型时 4 / 6 格', () => {
    expect(d4Bins(D4_LADDER[0]).map(bin => bin.id)).toEqual(['chinese', 'math']);
    expect(d4Bins(D4_LADDER[1]).map(bin => bin.id)).toEqual([
      'chinese-textbook', 'chinese-workbook', 'math-textbook', 'math-workbook',
    ]);
    const top = d4Bins(D4_LADDER[4]);
    expect(top.at(-1)).toEqual(D4_DESK_BIN);
    expect(top.filter(bin => !bin.desk)).toHaveLength(6);
  });

  it('URL 覆盖并钳制 items 6–40、distractors 0–12，且干扰物不超过物品数', () => {
    const parsed = parseD4Config('?level=3&items=10&distractors=99&limit=20&autosolve=1');
    expect(parsed.startLevel).toBe(3);
    expect(parsed.timeLimitSec).toBe(30);
    expect(parsed.levels.every(level => level.items === 10)).toBe(true);
    expect(parsed.levels.every(level => level.distractors === 9)).toBe(true);
    expect(parsed.autosolve).toBe(true);
  });

  it('前段物品按格子轮流生成，后段是「不用带」干扰物', () => {
    const spec = D4_LADDER[3];
    const items = buildD4Items(spec);
    expect(items).toHaveLength(20);
    const real = items.filter(item => !item.distractor);
    const distractors = items.filter(item => item.distractor);
    expect(real).toHaveLength(16);
    expect(distractors).toHaveLength(4);
    expect(distractors.every(item => item.binId === 'desk' && item.subject === null)).toBe(true);
    const covered = new Set(real.map(item => item.binId));
    expect(covered.size).toBe(6);
  });

  it('物品的目标属性与格子标签对应', () => {
    const item = createD4Item(0, D4_LADDER[1]);
    expect(item.subject).toBe('chinese');
    expect(item.use).toBe('textbook');
    expect(item.binId).toBe('chinese-textbook');
    expect(judgeD4(item, 'chinese-textbook')).toBe(true);
    expect(judgeD4(item, 'math-textbook')).toBe(false);
  });

  it('每件非干扰物品的名称和图标都与目标格子的科目、类型一致', () => {
    const textbookName: Record<string, string> = { chinese: '语文书', math: '数学书', english: '英语书' };
    const textbookEmoji: Record<string, string> = { chinese: '📕', math: '📘', english: '📗' };
    const workbookNames: Record<string, string[]> = {
      chinese: ['语文练习本', '生字本'], math: ['数学练习本', '口算本'], english: ['英语练习本', '单词卡'],
    };
    const workbookEmoji: Record<string, string> = { chinese: '📓', math: '📒', english: '📔' };
    for (const spec of D4_LADDER) {
      for (const item of buildD4Items(spec)) {
        if (item.distractor) {
          expect(item.binId).toBe('desk');
          continue;
        }
        const subject = item.subject;
        expect(subject).not.toBeNull();
        if (subject === null) continue;
        if (item.use === 'textbook') {
          expect(item.name).toBe(textbookName[subject]);
          expect(item.emoji).toBe(textbookEmoji[subject]);
        } else if (item.use === 'workbook') {
          expect(workbookNames[subject]).toContain(item.name);
          expect(workbookEmoji[subject]).toBe(item.emoji);
          expect(item.name.endsWith('书')).toBe(false);
        }
      }
    }
    expect(new Set(Object.values(textbookEmoji)).size).toBe(3);
    expect(new Set(Object.values(workbookEmoji)).size).toBe(3);
  });
});

describe('D4 判分与埋点', () => {
  it('放对累计正确数，放错只扣分不放行', () => {
    let tally = emptyD4Tally();
    expect(judgeD4(createD4Item(0, D4_LADDER[0]), 'chinese')).toBe(true);
    tally = recordD4Result(tally, true, 1200);
    tally = recordD4Result(tally, false, 800);
    tally = recordD4Result(tally, true, 900);
    expect(tally).toMatchObject({ correct: 2, attempts: 3, misses: 1 });
    expect(d4Accuracy(tally, 8)).toBe(0.25);
    expect(d4Score(tally, 8)).toBe(22);
    expect(d4Accuracy(tally, 2)).toBe(1);
    expect(averageD4Rt(tally)).toBe(1050);
    expect(averageD4Rt(emptyD4Tally())).toBeNull();
  });

  it('成绩不低于 0，放错很多次也不会变负', () => {
    let tally = emptyD4Tally();
    for (let index = 0; index < 10; index += 1) tally = recordD4Result(tally, false, 600);
    expect(d4Score(tally, 8)).toBe(0);
  });

  it('埋点带档位、物品数、尝试次数与得分', () => {
    let tally = recordD4Result(emptyD4Tally(), true, 1000);
    tally = recordD4Result(tally, false, 700);
    const config = parseD4Config('?level=2');
    const event = makeD4Event({
      type: 'end', config, levelIndex: 1, tally, total: 12, elapsedMs: 30000,
    });
    expect(event).toMatchObject({
      type: 'end', accuracy: 1 / 12, elapsedMs: 30000, misses: 1,
      level: 2, items: 12, attempts: 2, averageRtMs: 1000,
    });
    expect(event.score).toBe(5);
    expect(event.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('自适应沿用最近三局 >90% 升档、<60% 降档', () => {
    expect(adaptD4Level([], 0)).toBe(0);
    expect(adaptD4Level([1, 1, 1], 0)).toBe(1);
    expect(adaptD4Level([0.1, 0.2, 0.3], 4)).toBe(3);
  });

  it('文案区分未作答、优秀与掉队', () => {
    expect(describeD4(88, null)).toContain('下一局');
    expect(describeD4(95, 900)).toContain('井井有条');
    expect(describeD4(75, 1500)).toContain('大部分');
    expect(describeD4(40, 2500)).toContain('看串行');
  });
});
