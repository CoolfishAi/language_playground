import { describe, expect, it } from 'vitest';
import {
  CORSI_LADDER, adaptCorsiLevel, corsiAnswer, corsiPresentationPlan,
  createCorsiPads, createCorsiSequence, emptyCorsiTally, judgeCorsiInput,
  makeCorsiEvent, makeCorsiConfig, padToneHz, parseCorsiConfig,
  resolveCorsiLayer, scoreCorsi,
} from '@/features/play/corsi-logic';

const fixedRandom = () => 0.5;

describe('共享 Corsi 题板逻辑', () => {
  it('阶梯序列长 3→9、干扰荷叶 9→20、呈现间隔递减', () => {
    expect(CORSI_LADDER[0]).toMatchObject({ span: 3, padCount: 9, intervalMs: 600 });
    expect(CORSI_LADDER[CORSI_LADDER.length - 1]).toMatchObject({ span: 9, padCount: 20, intervalMs: 320 });
    for (let index = 1; index < CORSI_LADDER.length; index++) {
      expect(CORSI_LADDER[index].span).toBeGreaterThan(CORSI_LADDER[index - 1].span);
      expect(CORSI_LADDER[index].padCount).toBeGreaterThan(CORSI_LADDER[index - 1].padCount);
      expect(CORSI_LADDER[index].intervalMs).toBeLessThan(CORSI_LADDER[index - 1].intervalMs);
    }
    expect(CORSI_LADDER.every(level => level.intervalMs >= 120)).toBe(true);
  });

  it('荷叶均匀分布且 id 唯一、坐标在 0-100 内', () => {
    const pads = createCorsiPads(20, fixedRandom);
    expect(pads).toHaveLength(20);
    expect(new Set(pads.map(pad => pad.id)).size).toBe(20);
    expect(pads.every(pad => pad.x >= 0 && pad.x <= 100 && pad.y >= 0 && pad.y <= 100)).toBe(true);
  });

  it('序列生成取不重复的目标数，逆序答案为正序反转', () => {
    const pads = createCorsiPads(9, fixedRandom);
    const sequence = createCorsiSequence(pads, 4, fixedRandom);
    expect(sequence).toHaveLength(4);
    expect(new Set(sequence).size).toBe(4);
    expect(corsiAnswer(sequence, 'forward')).toEqual(sequence);
    expect(corsiAnswer(sequence, 'reverse')).toEqual([...sequence].reverse());
  });

  it('呈现计划按间隔排列', () => {
    expect(corsiPresentationPlan(['a', 'b', 'c'], 600)).toEqual([
      { padId: 'a', atMs: 0 }, { padId: 'b', atMs: 600 }, { padId: 'c', atMs: 1200 },
    ]);
  });

  it('严格按位置判分：顺序错误算失败，漏点不算完成', () => {
    const answer = ['pad-1', 'pad-2', 'pad-3'];
    expect(judgeCorsiInput(['pad-1', 'pad-2', 'pad-3'], answer)).toEqual({ complete: true, success: true, wrongClick: false });
    expect(judgeCorsiInput(['pad-2', 'pad-1', 'pad-3'], answer)).toMatchObject({ success: false, wrongClick: true });
    expect(judgeCorsiInput(['pad-1', 'pad-2'], answer)).toMatchObject({ complete: false, wrongClick: false });
  });

  it('阶梯成功加一层并记录最广序列，失败退一层并清连对', () => {
    const first = resolveCorsiLayer(emptyCorsiTally(), 0, 7, true, 4, false);
    expect(first.tally).toMatchObject({ passed: 1, breadth: 4, streak: 1 });
    expect(first.nextIndex).toBe(1);
    const second = resolveCorsiLayer(first.tally, 1, 7, true, 5, false);
    expect(second.tally.breadth).toBe(5);
    const failed = resolveCorsiLayer(second.tally, 2, 7, false, 6, true);
    expect(failed.tally).toMatchObject({ failedLayers: 1, wrongClicks: 1, streak: 0, breadth: 5 });
    expect(failed.nextIndex).toBe(1);
    expect(failed.demoted).toBe(true);
  });

  it('综合成绩以正确率为主、广度加成封顶', () => {
    const perfect = resolveCorsiLayer(emptyCorsiTally(), 0, 7, true, 9, false).tally;
    expect(scoreCorsi(perfect)).toBe(1);
    expect(scoreCorsi(emptyCorsiTally())).toBe(0);
  });

  it('音高随荷叶序号单调上升且有界', () => {
    expect(padToneHz(0, 9)).toBeLessThan(padToneHz(4, 9));
    expect(padToneHz(4, 9)).toBeLessThan(padToneHz(8, 9));
    expect(padToneHz(999, 9)).toBeLessThan(2000);
  });

  it('URL 覆盖对所有档位生效且 direction 不可被覆盖', () => {
    const base = makeCorsiConfig(CORSI_LADDER, 'forward', 75);
    const parsed = parseCorsiConfig('?level=2&span=3&pads=9&interval=120&voice=0&direction=reverse', base, 'reverse');
    expect(parsed.direction).toBe('reverse');
    expect(parsed.startLevel).toBe(2);
    expect(parsed.levels.every(level => level.span === 3 && level.padCount === 9 && level.intervalMs === 120)).toBe(true);
    expect(parsed.voice).toBe(false);
    expect(parsed.timeLimitSec).toBe(75);
  });

  it('span 覆盖后被干扰荷叶数钳制，间隔不低于 120ms', () => {
    const base = makeCorsiConfig(CORSI_LADDER, 'forward', 75);
    const parsed = parseCorsiConfig('?span=50&pads=9&interval=1', base, 'forward');
    expect(parsed.levels[0].span).toBe(9);
    expect(parsed.levels[0].intervalMs).toBe(120);
  });

  it('自适应：近三局全对升档、全错降档', () => {
    expect(adaptCorsiLevel([1, 1, 1], 2, 7)).toBe(3);
    expect(adaptCorsiLevel([0, 0, 0], 2, 7)).toBe(1);
    expect(adaptCorsiLevel([0.8, 0.8, 0.8], 2, 7)).toBe(2);
  });

  it('埋点携带方向、广度与档位信息', () => {
    const base = makeCorsiConfig(CORSI_LADDER, 'reverse', 60);
    const tally = resolveCorsiLayer(emptyCorsiTally(), 0, 7, true, 3, false).tally;
    const event = makeCorsiEvent({ type: 'end', config: base, levelIndex: 0, tally, elapsedMs: 5000 });
    expect(event).toMatchObject({ type: 'end', direction: 'reverse', level: 1, span: 3, pads: 9, breadth: 3, attempts: 1, passed: 1 });
  });
});
