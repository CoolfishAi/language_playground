import type { PlayShape } from './logic';

const shapeColors: Record<PlayShape, string> = {
  circle: '#3f9e78',
  square: '#4a93d1',
  triangle: '#d98a1f',
  star: '#b8860b',
  heart: '#d96a6a',
  diamond: '#176644',
};

const shapePaths: Record<PlayShape, React.JSX.Element> = {
  circle: <circle cx="32" cy="32" r="22" />,
  square: <rect x="11" y="11" width="42" height="42" rx="6" />,
  triangle: <polygon points="32,8 57,54 7,54" />,
  star: <polygon points="32,5 39.5,23.5 59,24.5 43.5,37 48.5,56.5 32,45.5 15.5,56.5 20.5,37 5,24.5 24.5,23.5" />,
  heart: <path d="M32 56 C10 40 5 28 12 18 C18 10 29 11 32 20 C35 11 46 10 52 18 C59 28 54 40 32 56 Z" />,
  diamond: <polygon points="32,5 59,32 32,59 5,32" />,
};

/** 图形是游戏道具，本身不带文字含义；可访问名称由所在按钮提供。 */
export function ShapeGlyph({ shape, size = 64, className }: { shape: PlayShape; size?: number; className?: string }): React.JSX.Element {
  return <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false" className={className}><g fill={shapeColors[shape]}>{shapePaths[shape]}</g></svg>;
}

export const shapeColor = (shape: PlayShape): string => shapeColors[shape];
