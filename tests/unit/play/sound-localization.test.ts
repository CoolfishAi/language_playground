import { describe, expect, it } from 'vitest';
import {
  DIRECTION_SHORTCUTS, SOUND_LOCALIZATION_CONFIG, SOUND_LOCALIZATION_LADDER,
  adaptSoundLocalizationLevel, createLocalizationTrials, directionLabel,
  emptyLocalizationTally, encouragementForLocalization, judgeLocalization,
  localizationAccuracy, parseSoundLocalizationConfig, tallyLocalization,
} from '@/features/play/sound-localization-logic';

describe('听声辨位参数阶梯', () => {
  it('四档精度 90° → 15°，默认 45 秒', () => {
    expect(SOUND_LOCALIZATION_LADDER.map(level => level.precisionDeg)).toEqual([90, 45, 30, 15]);
    expect(SOUND_LOCALIZATION_CONFIG.seconds).toBe(45);
    expect(DIRECTION_SHORTCUTS.map(item => item.angle)).toEqual([0, 45, 90, 135, 180, 225, 270, 315]);
  });

  it('URL 可覆盖精度、轮时长、耳机、静音和自动作答', () => {
    expect(parseSoundLocalizationConfig('?level=2&precision=30&trial=1000&noise=0&seconds=8&headphones=1&mute=1&autosolve=1')).toMatchObject({
      startLevel: 2, seconds: 8, headphones: true, mute: true, autosolve: true,
    });
    expect(parseSoundLocalizationConfig('?level=2&precision=30').levels[2].precisionDeg).toBe(30);
  });

  it('最近三局准确率高升档、低降档', () => {
    expect(adaptSoundLocalizationLevel([0.95, 0.96, 1], 1, 4)).toBe(2);
    expect(adaptSoundLocalizationLevel([0.2, 0.3, 0.4], 2, 4)).toBe(1);
  });
});

describe('空间角度与定位判定', () => {
  it('试次落在档位角度网格上，同一 seed 可复现', () => {
    const trials = createLocalizationTrials({ precisionDeg: 90, trialMs: 3000, noise: 0 }, 45, 'space');
    const again = createLocalizationTrials({ precisionDeg: 90, trialMs: 3000, noise: 0 }, 45, 'space');
    expect(trials).toEqual(again);
    expect(trials).toHaveLength(15);
    expect(trials.every(trial => trial.angle % 90 === 0)).toBe(true);
  });

  it('圆误差跨 0°/360° 计算，落在精度内算命中', () => {
    expect(judgeLocalization(10, 350, 30)).toEqual({ errorDeg: 20, correct: true });
    expect(judgeLocalization(0, 180, 90)).toEqual({ errorDeg: 180, correct: false });
    expect(judgeLocalization(90, 90, 15)).toEqual({ errorDeg: 0, correct: true });
    expect(directionLabel(80)).toBe('右');
    expect(directionLabel(300)).toBe('左前');
  });

  it('未作答计入试次但不计入回答，成绩为定位正确率', () => {
    let tally = emptyLocalizationTally();
    tally = tallyLocalization(tally, judgeLocalization(90, 90, 30));
    tally = tallyLocalization(tally, judgeLocalization(90, 180, 30));
    tally = tallyLocalization(tally, null);
    expect(tally).toMatchObject({ correct: 1, trials: 3, answers: 2, totalError: 90 });
    expect(localizationAccuracy(tally)).toBeCloseTo(1 / 3);
    expect(encouragementForLocalization(0.95)).toContain('方向感');
  });
});
