export interface PlayEmojiIcon {
  id: string;
  emoji: string;
  label: string;
}

/** 小游戏道具统一用系统 Emoji：无需新增图片资源，形状与名称都能区分。 */
export const playEmojiIcons: readonly PlayEmojiIcon[] = [
  { id: 'rabbit', emoji: '🐰', label: '小兔' },
  { id: 'bear', emoji: '🐻', label: '小熊' },
  { id: 'cat', emoji: '🐱', label: '小猫' },
  { id: 'dog', emoji: '🐶', label: '小狗' },
  { id: 'lion', emoji: '🦁', label: '狮子' },
  { id: 'panda', emoji: '🐼', label: '熊猫' },
  { id: 'apple', emoji: '🍎', label: '苹果' },
  { id: 'strawberry', emoji: '🍓', label: '草莓' },
  { id: 'star', emoji: '⭐', label: '星星' },
  { id: 'heart', emoji: '❤️', label: '爱心' },
  { id: 'sun', emoji: '☀️', label: '太阳' },
  { id: 'moon', emoji: '🌙', label: '月亮' },
];

export function emojiIcon(id: string): PlayEmojiIcon {
  const icon = playEmojiIcons.find(item => item.id === id);
  if (!icon) throw new Error(`Unknown play icon: ${id}`);
  return icon;
}
