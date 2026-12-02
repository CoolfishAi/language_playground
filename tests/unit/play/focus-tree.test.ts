import { describe, expect, it } from 'vitest';
import {
  FOCUS_TREE_CONFIG, FOCUS_TREE_LADDER, TREE_SPECIES, adaptFocusTreeLevel,
  chooseSpecies, durationMs, focusAccuracy, focusScore, growthStage, judgeAway,
  parseFocusTreeConfig, visibleTreeStage,
} from '@/features/play/focus-tree-logic';

describe('专注小树计时规则', () => {
  it('三档时长 15 / 25 / 45 分钟，默认 25 分钟', () => {
    expect(FOCUS_TREE_LADDER.map(level => level.minutes)).toEqual([15, 25, 45]);
    expect(FOCUS_TREE_CONFIG.startLevel).toBe(1);
    expect(durationMs(FOCUS_TREE_LADDER[1], null)).toBe(25 * 60_000);
    expect(durationMs(FOCUS_TREE_LADDER[0], 6)).toBe(6000);
  });

  it('连续切走超过 10 秒才算一次违约', () => {
    expect(judgeAway(9_999)).toBe(false);
    expect(judgeAway(10_000)).toBe(false);
    expect(judgeAway(10_001)).toBe(true);
  });

  it('小树随进度长高，每次违约枯萎一档', () => {
    expect(growthStage(0)).toBe(0);
    expect(growthStage(0.1)).toBe(1);
    expect(growthStage(0.4)).toBe(2);
    expect(growthStage(0.8)).toBe(3);
    expect(visibleTreeStage(0.8, 0)).toBe(3);
    expect(visibleTreeStage(0.8, 1)).toBe(2);
    expect(visibleTreeStage(0.1, 2)).toBe(0);
  });

  it('成绩为专注分钟数加违约次数', () => {
    expect(focusScore(25 * 60_000, 0)).toBe(25);
    expect(focusScore(24 * 60_000, 2)).toBe(26);
    expect(focusAccuracy(25 * 60_000, 25 * 60_000, 0)).toBe(1);
    expect(focusAccuracy(25 * 60_000, 25 * 60_000, 2)).toBeCloseTo(0.8);
  });

  it('完成后按顺序解锁未收集的树种，全部解锁后轮换', () => {
    expect(chooseSpecies([], 0)).toBe('apple');
    expect(chooseSpecies(['apple'], 0)).toBe('ginkgo');
    expect(chooseSpecies(['apple', 'ginkgo', 'pine'], 0)).toBe('cherry');
    expect(chooseSpecies(TREE_SPECIES.map(item => item.id), 2)).toBe('pine');
  });
});

describe('专注小树参数与自适应', () => {
  it('URL 覆盖时长、秒数测试、树种与通知', () => {
    expect(parseFocusTreeConfig('?level=0&seconds=6&species=pine&notify=0')).toMatchObject({
      startLevel: 0, seconds: 6, species: 'pine', notify: false,
    });
    expect(parseFocusTreeConfig('?minutes=15').levels[0].minutes).toBe(15);
    expect(parseFocusTreeConfig('')).toEqual(FOCUS_TREE_CONFIG);
  });

  it('最近三局正确率高于 0.9 升档、低于 0.6 降档', () => {
    expect(adaptFocusTreeLevel([0.95, 0.96, 1], 1, 3)).toBe(2);
    expect(adaptFocusTreeLevel([0.3, 0.4, 0.5], 2, 3)).toBe(1);
  });
});
