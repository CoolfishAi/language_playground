import { describe, expect, it } from 'vitest';
import {
  D3_BINS, D3_CONFIG, D3_GAME_ID, D3_LADDER, D3_STORAGE_KEY, D3_TELEMETRY_VERSION,
  adaptD3Level, binFor, buildD3Items, createD3Item, d3Accuracy, d3SwitchCost, dimensionAt,
  judgeD3, makeD3Event, parseD3Config, recordD3Sample, describeD3, type D3Sample,
} from '@/features/play/d3-logic';

describe('D3 配置与规则块', () => {
  it('默认 90 秒，五档从 1 条规则每 6 次切换，走到 3 条规则每 1 次切换', () => {
    expect(parseD3Config('')).toMatchObject({ startLevel: 0, timeLimitSec: 90, autosolve: false });
    expect(D3_CONFIG.timeLimitSec).toBe(90);
    expect(D3_GAME_ID).toBe('D3');
    expect(D3_STORAGE_KEY).toBe('tt_d3');
    expect(D3_TELEMETRY_VERSION).toBe(1);
    expect(D3_LADDER.map(level => level.dimensions.length)).toEqual([1, 2, 2, 3, 3]);
    expect(D3_LADDER.map(level => level.switchEvery)).toEqual([6, 5, 3, 2, 1]);
    expect(D3_LADDER.map(level => level.items)).toEqual([18, 24, 24, 30, 30]);
  });

  it('URL 覆盖并钳制：items 6–60、switch 1–12、limit 20–300，dims 过滤非法值', () => {
    const parsed = parseD3Config('?level=4&items=10&switch=2&limit=10&dims=shape,color,bogus&autosolve=1');
    expect(parsed.startLevel).toBe(4);
    expect(parsed.timeLimitSec).toBe(20);
    expect(parsed.levels.every(level => level.items === 10 && level.switchEvery === 2)).toBe(true);
    expect(parsed.levels.every(level => level.dimensions.join(',') === 'shape,color')).toBe(true);
    expect(parsed.autosolve).toBe(true);

    const clamped = parseD3Config('?level=99&items=999&switch=0&limit=999');
    expect(clamped.startLevel).toBe(4);
    expect(clamped.levels[0].items).toBe(60);
    expect(clamped.levels[0].switchEvery).toBe(1);
    expect(clamped.timeLimitSec).toBe(300);
  });

  it('规则按块轮换，块首是切换试次', () => {
    const spec = D3_LADDER[1];
    expect([0, 1, 2, 3, 4].map(index => dimensionAt(index, spec))).toEqual(['color', 'color', 'color', 'color', 'color']);
    expect(dimensionAt(5, spec)).toBe('shape');
    expect(dimensionAt(10, spec)).toBe('color');
    expect(createD3Item(5, spec).isSwitch).toBe(true);
    expect(createD3Item(6, spec).isSwitch).toBe(false);
    expect(buildD3Items(D3_LADDER[0]).every(item => item.isSwitch === false)).toBe(true);
  });

  it('每个图形的目标属性与目标框一致，其余属性随机变化', () => {
    const spec = D3_LADDER[3];
    const items = buildD3Items(spec);
    expect(items).toHaveLength(30);
    for (const item of items) {
      const bins = D3_BINS[item.dimension];
      const bin = binFor(item.dimension, item.id);
      expect(item.binId).toBe(bin.id);
      expect(bins.some(candidate => candidate.id === item.binId)).toBe(true);
      if (item.dimension === 'color') expect(item.color).toBe(item.binId);
      if (item.dimension === 'shape') expect(item.shape).toBe(item.binId);
      if (item.dimension === 'size') expect(item.size).toBe(item.binId);
    }
  });
});

describe('D3 判分与切换代价', () => {
  const sample = (overrides: Partial<D3Sample>): D3Sample => ({
    index: 0, correct: true, rtMs: 900, isSwitch: false, ...overrides,
  });

  it('只有颜色对才进颜色框，形状另有归属', () => {
    const spec = D3_LADDER[1];
    const item = createD3Item(0, spec);
    expect(judgeD3(item, item.binId)).toBe(true);
    expect(judgeD3(item, 'circle')).toBe(item.binId === 'circle');
  });

  it('切换代价 = 切换试次平均 RT − 稳定试次平均 RT，样本不足返回 null', () => {
    const samples = [
      sample({ isSwitch: true, rtMs: 1200 }),
      sample({ isSwitch: true, rtMs: 1400 }),
      sample({ isSwitch: false, rtMs: 800 }),
    ];
    expect(d3SwitchCost(samples)).toBe(500);
    expect(d3SwitchCost([sample({})])).toBeNull();
    expect(d3SwitchCost([sample({ correct: false, isSwitch: true }), sample({})])).toBeNull();
    expect(d3Accuracy(samples)).toBe(1);
    expect(d3Accuracy(recordD3Sample(samples, sample({ correct: false })))).toBe(0.75);
  });

  it('埋点带档位、切换次数与切换代价', () => {
    let samples: D3Sample[] = [];
    samples = recordD3Sample(samples, sample({ isSwitch: true, rtMs: 1300 }));
    samples = recordD3Sample(samples, sample({ isSwitch: false, rtMs: 900 }));
    const event = makeD3Event({
      type: 'end', config: parseD3Config('?level=2'), levelIndex: 1, samples, elapsedMs: 20000,
    });
    expect(event).toMatchObject({
      type: 'end', accuracy: 1, elapsedMs: 20000, misses: 0, level: 2,
      trials: 2, switches: 1, switchCostMs: 400,
    });
    expect(event.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('自适应沿用最近三局 >90% 升档、<60% 降档', () => {
    expect(adaptD3Level([], 0)).toBe(0);
    expect(adaptD3Level([1, 1, 1], 0)).toBe(1);
    expect(adaptD3Level([0.2, 0.3, 0.4], 4)).toBe(3);
  });

  it('切换代价文案区分样本不足、更快与明显变慢', () => {
    expect(describeD3(null)).toContain('样本不足');
    expect(describeD3(0)).toContain('注意力');
    expect(describeD3(600)).toContain('不到 1 秒');
    expect(describeD3(1200)).toContain('慢下来');
  });
});
