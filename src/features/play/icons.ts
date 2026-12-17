export type PlayIconId =
  | 'rabbit'
  | 'bear'
  | 'cat'
  | 'dog'
  | 'lion'
  | 'panda'
  | 'apple'
  | 'strawberry'
  | 'star'
  | 'heart'
  | 'sun'
  | 'moon';

export interface PlayIcon {
  id: PlayIconId;
  label: string;
}

/**
 * 记忆翻翻乐图标清单：每关取前 pairs 个，各两张。
 * 图案由 icon-art.tsx 的内联 SVG 绘制，不依赖系统 Emoji 字体，避免不同设备上图标显示不一致。
 */
export const playIcons: readonly PlayIcon[] = [
  { id: 'rabbit', label: '小兔' },
  { id: 'bear', label: '小熊' },
  { id: 'cat', label: '小猫' },
  { id: 'dog', label: '小狗' },
  { id: 'lion', label: '狮子' },
  { id: 'panda', label: '熊猫' },
  { id: 'apple', label: '苹果' },
  { id: 'strawberry', label: '草莓' },
  { id: 'star', label: '星星' },
  { id: 'heart', label: '爱心' },
  { id: 'sun', label: '太阳' },
  { id: 'moon', label: '月亮' },
];

export function playIcon(id: string): PlayIcon {
  const icon = playIcons.find(item => item.id === id);
  if (!icon) throw new Error(`Unknown play icon: ${id}`);
  return icon;
}