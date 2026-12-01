import { beforeEach, describe, expect, it } from 'vitest';
import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readBoundedNumber, readFlag,
  type FocusTelemetryEvent,
} from '@/features/play/focus-game-kit';

const event = (type: FocusTelemetryEvent['type'], accuracy: number): FocusTelemetryEvent => ({
  type, timestamp: new Date().toISOString(), accuracy, elapsedMs: 1000, misses: 0,
});

beforeEach(() => {
  localStorage.clear();
  delete window.__telemetry;
});

describe('专注力游戏自适应难度', () => {
  it('最近三局平均高于 90% 升一档、低于 60% 降一档', () => {
    const levels = [3, 4, 5, 6];
    expect(adaptLevel([0.95, 0.92, 0.93], 1, levels)).toBe(2);
    expect(adaptLevel([0.4, 0.5, 0.55], 2, levels)).toBe(1);
    expect(adaptLevel([0.7, 0.8, 0.7], 1, levels)).toBe(1);
  });

  it('不足三局不动，且升降档不越界', () => {
    expect(adaptLevel([0.99, 0.99], 1, [3, 4, 5])).toBe(1);
    expect(adaptLevel([0.99, 0.99, 0.99], 2, [3, 4, 5])).toBe(2);
    expect(adaptLevel([0.1, 0.1, 0.1], 0, [3, 4, 5])).toBe(0);
    expect(adaptLevel([0.9, 0.9, 0.9], 0, [])).toBe(0);
  });
});

describe('专注力游戏 URL 参数解析', () => {
  it('缺失或非有限数值回退，有效值按边界裁剪', () => {
    const params = new URLSearchParams('?size=3&limit=999&penalty=-2&bad=abc');
    expect(readBoundedNumber(params, 'size', 5, 3, 8)).toBe(3);
    expect(readBoundedNumber(params, 'limit', 60, 0, 300)).toBe(300);
    expect(readBoundedNumber(params, 'penalty', 0.5, 0, 2)).toBe(0);
    expect(readBoundedNumber(params, 'bad', 7, 0, 10)).toBe(7);
    expect(readBoundedNumber(params, 'missing', 7, 0, 10)).toBe(7);
    expect(readBoundedInt(params, 'size', 5, 3, 8)).toBe(3);
  });

  it('布尔开关只在 1 或 true 时打开', () => {
    expect(readFlag(new URLSearchParams('?unlock8=1'), 'unlock8')).toBe(true);
    expect(readFlag(new URLSearchParams('?unlock8=true'), 'unlock8')).toBe(true);
    expect(readFlag(new URLSearchParams('?unlock8=0'), 'unlock8')).toBe(false);
    expect(readFlag(new URLSearchParams(''), 'unlock8', true)).toBe(true);
  });
});

describe('专注力游戏共享埋点', () => {
  it('init 建立单槽并按 gameId 守卫，不匹配时重建', () => {
    const kit = createFocusTelemetry('T1', 1, 'tt_t1');
    kit.init();
    kit.push(event('start', 0));
    expect(window.__telemetry).toMatchObject({ gameId: 'T1', version: 1 });
    expect(window.__telemetry?.events).toHaveLength(1);

    const other = createFocusTelemetry('T2', 1, 'tt_t2');
    other.push(event('start', 0));
    expect(window.__telemetry?.gameId).toBe('T2');
    expect(window.__telemetry?.events).toHaveLength(1);
  });

  it('只有 end 事件进入最近三局正确率窗口', () => {
    const kit = createFocusTelemetry('T3', 1, 'tt_t3');
    kit.save(event('start', 0.1));
    kit.save(event('end', 0.9));
    kit.save(event('exit', 0.2));
    const record = kit.read();
    expect(record.recentAccuracy).toEqual([0.9]);
    expect(record.events.map(item => item.type)).toEqual(['start', 'end', 'exit']);

    kit.save(event('end', 0.8));
    kit.save(event('end', 0.7));
    kit.save(event('end', 0.6));
    expect(kit.read().recentAccuracy).toEqual([0.8, 0.7, 0.6]);
  });

  it('本地数据损坏或 gameId 不匹配时回退到空记录', () => {
    localStorage.setItem('tt_t4', '{bad-json');
    const kit = createFocusTelemetry('T4', 1, 'tt_t4');
    expect(kit.read()).toEqual({ gameId: 'T4', version: 1, recentAccuracy: [], events: [] });

    localStorage.setItem('tt_t4', JSON.stringify({ gameId: 'OTHER', events: [] }));
    expect(kit.read().events).toEqual([]);
  });
});
