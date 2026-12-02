import { describe, expect, it } from 'vitest';
import {
  C3_CONFIG, C3_LADDER, adaptC3Level, parseC3Config,
} from '@/features/play/c3-logic';
import { corsiAnswer } from '@/features/play/corsi-logic';

describe('C3 倒着跳配置', () => {
  it('阶梯最长 7 片，固定逆序方向，60 秒', () => {
    expect(C3_LADDER[C3_LADDER.length - 1].span).toBe(7);
    expect(C3_LADDER.every(level => level.span <= 7)).toBe(true);
    expect(C3_CONFIG.direction).toBe('reverse');
    expect(C3_CONFIG.timeLimitSec).toBe(60);
  });

  it('逆序方向不可被 URL 覆盖', () => {
    const parsed = parseC3Config('?direction=forward&level=2');
    expect(parsed.direction).toBe('reverse');
    expect(parsed.startLevel).toBe(2);
  });

  it('答案为呈现顺序的反转', () => {
    const sequence = ['pad-0', 'pad-1', 'pad-2', 'pad-3'];
    expect(corsiAnswer(sequence, C3_CONFIG.direction)).toEqual(['pad-3', 'pad-2', 'pad-1', 'pad-0']);
  });

  it('自适应复用共享规则', () => {
    expect(adaptC3Level([1, 1, 1], 1, C3_LADDER.length)).toBe(2);
    expect(adaptC3Level([0, 0, 0], 1, C3_LADDER.length)).toBe(0);
  });
});
