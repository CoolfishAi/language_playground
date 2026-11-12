import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { exerciseSchema } from '../../src/lib/content/schema';

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const bank = ['listen', 'speak', 'story'].flatMap(name => read(`content/question-bank/${name}.json`));
const revisions = read('content/task-delivery/07-guidance/revisions.json');

describe('guidance delivery', () => {
  it('uses comparison guidance for the largest-block draft', () => {
    const q = exerciseSchema.parse(bank.find((item: {id:string}) => item.id === 'L012'));
    if (q.type !== 'picture_select') throw new Error('Expected picture selection: L012');
    expect(q.version).toBe(4);
    expect(q.status).toBe('draft');
    expect(q.acceptedOptionIds).toEqual(['option1']);
    expect(q.hints[1].text).toContain('比较');
    expect(q.hints[2].text).toContain('大');
    expect(q.parentGuide.instruction).toContain('重听');
  });
  it.each([['L025', '挡雨', '遮阳'], ['L026', '猫粮', '其他'], ['L027', '擦水', '大人']])('keeps %s context and alternative discussion', (id, example, alternative) => {
    const q = exerciseSchema.parse(bank.find((item: {id:string}) => item.id === id));
    if (q.type !== 'picture_select') throw new Error(`Expected picture selection: ${id}`);
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.acceptedOptionIds).toEqual(['option1']);
    expect(q.hints[2].text).toContain(example);
    expect(q.parentGuide.instruction).toContain(alternative);
  });
  it.each([['L022', 3, '穿鞋'], ['L023', 4, '洗手'], ['L024', 3, '倒水']])('uses two-step draft guidance for %s', (id, version, example) => {
    const q = exerciseSchema.parse(bank.find((item: {id:string}) => item.id === id));
    if (q.type !== 'sequence_select') throw new Error(`Expected sequence: ${id}`);
    expect(q.version).toBe(version);
    expect(q.status).toBe('draft');
    expect(q.acceptedOptionIds).toEqual(['option1']);
    expect(q.hints[2].text).toContain(example);
    expect(q.parentGuide.instruction).toContain('重听');
  });
  it.each([['L019', '苹果'], ['L020', '蓝色积木'], ['L021', '书']])('uses sequence-specific guidance for %s', (id, example) => {
    const q = exerciseSchema.parse(bank.find((item: {id:string}) => item.id === id));
    if (q.type !== 'sequence_select') throw new Error(`Expected sequence: ${id}`);
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.acceptedOptionIds).toEqual(['option1']);
    expect(q.hints[2].text).toContain(example);
    expect(q.parentGuide.instruction).toContain('重听');
  });
  it.each([['S002', '跳绳'], ['S003', '洗手'], ['S004', '厨房'], ['S005', '追球']])('uses scene-specific open guidance for %s', (id, example) => {
    const q = exerciseSchema.parse(bank.find((item: {id:string}) => item.id === id));
    expect(q.type).toBe('picture_description');
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.hints[2].text).toContain(example);
    expect(q.parentGuide.instruction).toContain('不要求逐字');
    expect(q.parentGuide.instruction).toContain('可选');
  });
  it.each([['L008', '睡觉'], ['L011', '红色'], ['L014', '椅子下面']])('uses task-specific draft guidance for %s', (id, answer) => {
    const q = exerciseSchema.parse(bank.find((item: {id:string}) => item.id === id));
    if (q.type !== 'picture_select') throw new Error(`Expected picture selection: ${id}`);
    expect(q.version).toBe(2);
    expect(q.status).toBe('draft');
    expect(q.acceptedOptionIds).toEqual(['option1']);
    expect(q.hints[2].text).toContain(answer);
    expect(q.parentGuide.instruction).toContain('重听');
  });
  it.each([['L004', '苹果'], ['L005', '香蕉'], ['L006', '杯子']])('uses object-specific guidance for %s', (id, object) => {
    const q = exerciseSchema.parse(bank.find((item: {id:string}) => item.id === id));
    if (q.type !== 'picture_select') throw new Error(`Expected picture selection: ${id}`);
    expect(q.version).toBe(2);
    expect(q.status).toBe('draft');
    expect(q.acceptedOptionIds).toEqual(['option1']);
    expect(q.hints[2].text).toContain(object);
    expect(q.parentGuide.instruction).toContain('重听');
  });
  it.each([['L002', '小狗', '垂耳'], ['L003', '小兔', '耳朵']])('uses animal-specific draft guidance for %s', (id, animal, clue) => {
    const q = exerciseSchema.parse(bank.find((item: {id:string}) => item.id === id));
    if (q.type !== 'picture_select') throw new Error(`Expected picture selection: ${id}`);
    expect(q.version).toBe(2);
    expect(q.status).toBe('draft');
    expect(q.acceptedOptionIds).toEqual(['option1']);
    expect(q.hints[1].text).toContain(clue);
    expect(q.hints[2].text).toContain(animal);
    expect(q.parentGuide.instruction).toContain('重听');
  });
  it('keeps S011 location descriptions and imagined outcomes open', () => {
    const q = exerciseSchema.parse(bank.find((item: {id:string}) => item.id === 'S011'));
    expect(q.type).toBe('sentence_expansion');
    expect(q.version).toBe(2);
    expect(q.status).toBe('draft');
    expect(q.hints.map(h => h.type)).toEqual(['text', 'text', 'example']);
    expect(q.parentGuide.instruction).toContain('想象');
    expect(q.parentGuide.instruction).toContain('不要求逐字');
    expect(q.parentGuide.exampleAnswers).toContain('小猫在碗边喝水');
  });
  it('keeps S009 flower description open and imagination optional', () => {
    const q = exerciseSchema.parse(bank.find((item: {id:string}) => item.id === 'S009'));
    expect(q.type).toBe('sentence_expansion');
    expect(q.version).toBe(2);
    expect(q.status).toBe('draft');
    expect(q.hints.map(h => h.type)).toEqual(['text', 'text', 'example']);
    expect(q.parentGuide.instruction).toContain('想象');
    expect(q.parentGuide.instruction).toContain('不要求颜色');
    expect(q.parentGuide.exampleAnswers).toContain('她画了一朵花');
  });
  it('keeps S015 preferences open and distinguishes hints from examples', () => {
    const q = exerciseSchema.parse(bank.find((item: {id:string}) => item.id === 'S015'));
    expect(q.version).toBe(2);
    expect(q.status).toBe('draft');
    expect(q.hints.map(h => h.type)).toEqual(['text', 'text', 'example']);
    expect(q.parentGuide.instruction).toContain('没有最喜欢');
    expect(q.parentGuide.instruction).toContain('不限定积木');
    expect(q.parentGuide.instruction).toContain('不要求逐字');
  });
  it('covers the original 66 questions and flags superseded source versions', () => {
    expect(revisions).toHaveLength(66);
    expect(new Set(revisions.map((r: {id: string}) => r.id)).size).toBe(66);
    const stale: string[] = [];
    for (const r of revisions) {
      expect(Object.keys(r).sort()).toEqual(['changes', 'id', 'sourceVersion']);
      expect(Object.keys(r.changes).every(k => ['hints', 'parentGuide', 'objective'].includes(k))).toBe(true);
      const original = bank.find((q: {id: string}) => q.id === r.id);
      expect(original).toBeDefined();
      if (r.sourceVersion !== original.version) stale.push(r.id);
      else expect(exerciseSchema.safeParse({ ...original, ...r.changes }).success).toBe(true);
      expect(r.changes.hints.map((h: {type: string}) => h.type)).toEqual(['text', 'text', 'example']);
      expect(r.changes.hints.every((h: {audioKey?: string}) => !h.audioKey)).toBe(true);
    }
    expect(stale.sort()).toEqual(['L001', 'L002', 'L003', 'L004', 'L005', 'L006', 'L007', 'L008', 'L009', 'L010', 'L011', 'L012', 'L013', 'L014', 'L015', 'L016', 'L017', 'L019', 'L020', 'L021', 'L022', 'L023', 'L024', 'L025', 'L026', 'L027', 'S001', 'S002', 'S003', 'S004', 'S005', 'S006', 'S007', 'S008', 'S009', 'S010', 'S011', 'S012', 'S013', 'S014', 'S015', 'S016', 'S017', 'S018', 'S019', 'S020', 'S021', 'S022', 'S023', 'S024', 'ST001', 'ST002', 'ST003', 'ST004', 'ST005', 'ST006', 'ST007', 'ST008', 'ST009', 'ST010', 'ST011', 'ST012']);
  });
  it('keeps joining and negotiation open across both child turns', () => {
    for (const id of ['S019','S022']) {
      const q = exerciseSchema.parse(bank.find((item: {id:string}) => item.id === id));
      if (q.type !== 'dialogue') throw new Error(`Expected dialogue: ${id}`);
      expect(q.version).toBe(2);
      expect(q.status).toBe('draft');
      expect(q.dialogueTurns.map(turn => turn.role)).toEqual(['system','child','system','child']);
      expect(q.parentGuide.instruction).toContain('两次');
    }
    const guide = (id:string) => exerciseSchema.parse(bank.find((item: {id:string}) => item.id === id)).parentGuide.instruction;
    expect(guide('S019')).toContain('其他玩法');
    expect(guide('S022')).toContain('不强迫等待');
    expect(guide('S022')).toContain('选择轮流时');
  });
  it('preserves two child turns and open choices in the revised dialogues', () => {
    for (const id of ['S021','S023','S024']) {
      const q = exerciseSchema.parse(bank.find((item: {id:string}) => item.id === id));
      if (q.type !== 'dialogue') throw new Error(`Expected dialogue: ${id}`);
      expect(q.version).toBe(2);
      expect(q.status).toBe('draft');
      expect(q.dialogueTurns.map(turn => turn.role)).toEqual(['system','child','system','child']);
      expect(q.parentGuide.instruction).toContain('两次');
      expect(q.parentGuide.instruction).toContain('不要求逐字');
    }
    const guide = (id:string) => exerciseSchema.parse(bank.find((item: {id:string}) => item.id === id)).parentGuide.instruction;
    expect(guide('S021')).toContain('不强迫等待');
    expect(guide('S023')).toContain('不要求孩子处理伤情');
    expect(guide('S024')).toContain('喜好相同');
  });
  it('uses explicit examples that match the accepted image in revised listening drafts', () => {
    const expected: Record<string, string> = { L007:'刷牙', L009:'跳绳', L010:'洗手', L013:'书在桌子上', L015:'红球在盒子里', L016:'小熊在椅子上', L017:'书在桌子上' };
    for (const [id, answer] of Object.entries(expected)) {
      const q = exerciseSchema.parse(bank.find((item: {id:string}) => item.id === id));
      if (q.type !== 'picture_select') throw new Error(`Expected picture selection: ${id}`);
      expect(q.version).toBe(3);
      expect(q.status).toBe('draft');
      expect(q.acceptedOptionIds).toEqual(['option1']);
      expect(q.hints[2].type).toBe('example');
      expect(q.hints[2].text).toContain(answer);
    }
  });
  it('allows a child to say they did not play or cannot remember without inventing an experience', () => {
    const q = exerciseSchema.parse(bank.find((item: {id:string}) => item.id === 'S013'));
    expect(q.status).toBe('draft');
    expect(q.version).toBe(2);
    expect(q.parentGuide.exampleAnswers).toEqual(expect.arrayContaining(['今天没玩', '我忘了']));
    expect(q.parentGuide.instruction).toContain('不冒充当天经历');
    expect(q.parentGuide.instruction).toContain('可选');
    expect(q.hints[2].text).toContain('例如');
  });
  it('keeps picture clues and open parent review for the two speaking drafts', () => {
    for (const id of ['S006', 'S008']) {
      const q = exerciseSchema.parse(bank.find((item: {id:string}) => item.id === id));
      expect(q.status).toBe('draft');
      expect(q.version).toBe(3);
      expect(q.hints.map(h => h.type)).toEqual(['text', 'text', 'example']);
      expect(q.parentGuide.instruction).toContain('可选');
      expect(q.parentGuide.instruction).toContain('不要求逐字');
    }
    expect(exerciseSchema.parse(bank.find((item: {id:string}) => item.id === 'S006')).hints[0].text).toContain('手');
    expect(exerciseSchema.parse(bank.find((item: {id:string}) => item.id === 'S008')).hints[0].text).toContain('脚下');
  });
  it('aligns the social story example with all four cards without requiring a particular feeling', () => {
    const question = exerciseSchema.parse(bank.find((q: {id:string}) => q.id === 'ST010'));
    if (question.type !== 'picture_order') throw new Error('Expected story ordering');
    expect(question.status).toBe('draft');
    expect(question.orderRule.kind).toBe('parent_review');
    expect(question.modelStory).toContain('朋友又说了自己的感受');
    expect(question.modelAudioKey).toBe('story.ST010.model.v2');
    expect(question.hints[2].text).toContain(question.modelStory);
    expect(question.parentGuide.instruction).toContain('不要求朋友立刻开心');
  });
  it('keeps complete story examples and open ordering in the integrated story drafts', () => {
    for (const id of ['ST002','ST003','ST004','ST005','ST006','ST007','ST008','ST009','ST012']) {
      const question = exerciseSchema.parse(bank.find((q: {id:string}) => q.id === id));
      const proposal = revisions.find((r: {id:string}) => r.id === id);
      if (question.type !== 'picture_order') throw new Error(`Expected story ordering: ${id}`);
      expect(question.version).toBe(proposal.sourceVersion + (id === 'ST003' ? 2 : 1));
      expect(question.status).toBe('draft');
      expect(question.hints[2].text).toContain(question.modelStory);
      if (id === 'ST008' || id === 'ST009') expect(question.orderRule.kind).toBe('parent_review');
    }
  });
  it('aligns the shoe story model with its preparation picture and a new audio key', () => {
    const q = exerciseSchema.parse(bank.find((item: {id:string}) => item.id === 'ST003'));
    if (q.type !== 'picture_order') throw new Error('Expected story ordering');
    expect(q.modelStory).toContain('先准备好鞋子');
    expect(q.modelAudioKey).toBe('story.ST003.model.v2');
    expect(q.hints[2].text).toContain(q.modelStory);
    expect(q.parentGuide.exampleAnswers).toContain(q.modelStory);
    expect(q.status).toBe('draft');
  });
  it('integrates the selected drafts without turning examples into unique answers', () => {
    for (const id of ['S007','S010','S018','S020','ST011']) {
      const current = exerciseSchema.parse(bank.find((q: {id:string}) => q.id === id));
      const proposal = revisions.find((r: {id:string}) => r.id === id);
      expect(current.version).toBe(proposal.sourceVersion + 1);
      expect(current.status).toBe('draft');
      expect(current.hints.map(h => h.type)).toEqual(['text','text','example']);
    }
    const story = exerciseSchema.parse(bank.find((q: {id:string}) => q.id === 'ST011'));
    if (story.type !== 'picture_order') throw new Error('Expected story ordering');
    expect(story.orderRule.kind).toBe('parent_review');
    expect(story.hints[2].text).toContain(story.modelStory);
  });
  it('preserves special review and assistance semantics', () => {
    const get = (id: string) => revisions.find((r: {id: string}) => r.id === id).changes.parentGuide;
    expect(get('L001').instruction).toContain('重听');
    expect(get('S007').instruction).toContain('原任务');
    expect(get('S020').observationPoints.join()).toContain('两次');
    expect(get('ST011').instruction).toContain('合理');
    expect(get('ST002').instruction).toContain('一次');
  });
});
