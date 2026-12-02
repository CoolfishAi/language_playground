import { describe, expect, it } from 'vitest';
import {
  ANIMAL_WORDS, DISTRACTOR_WORDS, FRUIT_WORDS, RULE_REVERSAL_CONFIG, RULE_REVERSAL_LADDER,
  adaptRuleReversalLevel, correctSide, createWordStream, emptyRuleReversalTally,
  encouragementForRule, judgeWordAnswer, parseRuleReversalConfig, scoreRuleReversal, tallyWord,
} from '@/features/play/rule-reversal-logic';

describe('规则反转词库与阶梯', () => {
  it('动物、水果各 8 个词，干扰词 12 个', () => {
    expect(ANIMAL_WORDS).toHaveLength(8);
    expect(FRUIT_WORDS).toHaveLength(8);
    expect(DISTRACTOR_WORDS).toHaveLength(12);
    expect(RULE_REVERSAL_LADDER.map(level => level.wordMs)).toEqual([1700, 1500, 1300, 1100]);
    expect(RULE_REVERSAL_CONFIG.seconds).toBe(60);
  });

  it('动物先左、水果先右，反转后交换', () => {
    expect(correctSide('animal', false)).toBe('left');
    expect(correctSide('fruit', false)).toBe('right');
    expect(correctSide('animal', true)).toBe('right');
    expect(correctSide('fruit', true)).toBe('left');
    expect(correctSide('distractor', true)).toBeNull();
  });

  it('URL 可覆盖语速、词长、反转间隔和干扰比例', () => {
    expect(parseRuleReversalConfig('?level=2&rate=1.2&wordms=1200&flip=6&distractor=0.2&seconds=8&voice=0&autosolve=1')).toMatchObject({
      startLevel: 2, seconds: 8, voice: false, autosolve: true,
    });
    expect(parseRuleReversalConfig('?level=2&wordms=1200&flip=6&distractor=0.2').levels[2]).toMatchObject({
      rate: 1.25, wordMs: 1200, flipEvery: 6, distractorRatio: 0.2,
    });
  });

  it('最近三局正确率高升档、低降档', () => {
    expect(adaptRuleReversalLevel([0.95, 0.96, 1], 1, 4)).toBe(2);
    expect(adaptRuleReversalLevel([0.2, 0.3, 0.4], 2, 4)).toBe(1);
  });
});

describe('词语流与计分', () => {
  it('同一 seed 生成同一词序，且每词记录当时生效的规则', () => {
    const plain = { ...RULE_REVERSAL_LADDER[0], distractorRatio: 0 };
    const first = createWordStream(plain, 60, 'rule-seed');
    const second = createWordStream(plain, 60, 'rule-seed');
    expect(first).toEqual(second);
    expect(first[0].reversed).toBe(false);
    expect(first[16]?.reversed).toBe(true);
  });

  it('干扰词不计入相关词，点干扰词记虚警', () => {
    expect(judgeWordAnswer({ text: '小猫', category: 'animal', reversed: false }, 'left')).toBe('correct');
    expect(judgeWordAnswer({ text: '小猫', category: 'animal', reversed: true }, 'left')).toBe('wrong_side');
    expect(judgeWordAnswer({ text: '小猫', category: 'animal', reversed: false }, null)).toBe('miss');
    expect(judgeWordAnswer({ text: '桌子', category: 'distractor', reversed: false }, 'right')).toBe('false_alarm');
    expect(judgeWordAnswer({ text: '桌子', category: 'distractor', reversed: false }, null)).toBe('none');
  });

  it('综合分 = 正确率 − 虚警率，漏拍和虚警都进入统计', () => {
    let tally = emptyRuleReversalTally();
    tally = tallyWord(tally, 'correct');
    tally = tallyWord(tally, 'correct');
    tally = tallyWord(tally, 'wrong_side');
    tally = tallyWord(tally, 'miss');
    tally = tallyWord(tally, 'false_alarm');
    tally = tallyWord(tally, 'none');
    expect(tally).toMatchObject({ totalWords: 6, relevant: 4, correct: 2, misses: 1, falseAlarms: 2 });
    const score = scoreRuleReversal(tally);
    expect(score.accuracy).toBe(0.5);
    expect(score.falseAlarmRate).toBeCloseTo(2 / 6);
    expect(score.composite).toBeCloseTo(0.5 - 2 / 6);
    expect(encouragementForRule({ accuracy: 0.95, falseAlarmRate: 0.05, composite: 0.9 })).toContain('耳朵和手');
  });
});
