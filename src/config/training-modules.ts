import type { ModuleId } from '@/types/exercise';

export interface TrainingModule {
  id: ModuleId;
  title: string;
  description: string;
  color: string;
  skills: { id: string; title: string }[];
}

export const trainingModules: Record<ModuleId, TrainingModule> = {
  listen: {
    id: 'listen', title: '听一听', description: '听声音，找一找', color: 'var(--color-primary-light)',
    skills: [
      { id: 'animal_recognition', title: '认识动物' },
      { id: 'object_recognition', title: '认识物品' },
      { id: 'action_comprehension', title: '理解动作' },
      { id: 'attribute_comprehension', title: '颜色和大小' },
      { id: 'spatial_comprehension', title: '认识位置' },
      { id: 'single_instruction', title: '一步指令' },
      { id: 'two_step_sequence', title: '连续指令' },
      { id: 'cause_effect', title: '原因和结果' },
      { id: 'social_comprehension', title: '生活与交流' },
    ],
  },
  speak: {
    id: 'speak', title: '说一说', description: '看一看，说一说', color: 'var(--color-secondary-light)',
    skills: [
      { id: 'picture_description', title: '看图说话' },
      { id: 'sentence_expansion', title: '说完整句子' },
      { id: 'cause_expression', title: '表达原因' },
      { id: 'experience_expression', title: '分享经历' },
      { id: 'reason_and_repair', title: '想法与解决办法' },
      { id: 'turn_taking', title: '轮流交流' },
      { id: 'caring_expression', title: '关心别人' },
      { id: 'active_question', title: '主动提问' },
    ],
  },
  story: {
    id: 'story', title: '讲故事', description: '排一排，讲故事', color: 'var(--color-yellow-light)',
    skills: [
      { id: 'daily_sequence', title: '日常顺序' },
      { id: 'cause_sequence', title: '原因和结果' },
      { id: 'event_sequence', title: '事情经过' },
      { id: 'problem_solution', title: '解决问题' },
      { id: 'cooperative_sequence', title: '一起合作' },
      { id: 'social_narrative', title: '朋友之间' },
      { id: 'experience_narrative', title: '讲述经历' },
    ],
  },
};
