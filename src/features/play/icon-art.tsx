import type { PlayIconId } from './icons';

/**
 * 记忆翻翻乐的图标图案：全部用内联 SVG 绘制，不依赖系统 Emoji 字体。
 * 同一套图案同时用于牌面和玩一玩卡片封面，保证在任何设备上看到的是同一个图标。
 */
export function PlayIconGlyph({ id }: { id: PlayIconId }): React.JSX.Element {
  if (id === 'rabbit') {
    return <svg viewBox="0 0 64 64" aria-hidden="true">
      <ellipse cx="22" cy="17" rx="7.5" ry="16" transform="rotate(-10 22 17)" fill="#b8b2ad" />
      <ellipse cx="42" cy="17" rx="7.5" ry="16" transform="rotate(10 42 17)" fill="#b8b2ad" />
      <ellipse cx="22" cy="18" rx="3.6" ry="10.5" transform="rotate(-10 22 18)" fill="#f6a9bd" />
      <ellipse cx="42" cy="18" rx="3.6" ry="10.5" transform="rotate(10 42 18)" fill="#f6a9bd" />
      <ellipse cx="32" cy="41" rx="19" ry="17" fill="#d8d2cc" />
      <ellipse cx="32" cy="47" rx="9.5" ry="6.5" fill="#f7f4f0" />
      <circle cx="24" cy="38" r="2.8" fill="#2f2a28" />
      <circle cx="40" cy="38" r="2.8" fill="#2f2a28" />
      <path d="M28.5 44.5 Q32 42.3 35.5 44.5 Q32 48.5 28.5 44.5 Z" fill="#ef8ea3" />
      <path d="M32 47.8 v2.4 M32 50.2 q-3 2.4 -5.5 0.3 M32 50.2 q3 2.4 5.5 0.3" fill="none" stroke="#2f2a28" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M13.5 43 h5.5 M13.5 47.5 h5.5 M45 43 h5.5 M45 47.5 h5.5" stroke="#a9a19a" strokeWidth="1.6" strokeLinecap="round" />
    </svg>;
  }
  if (id === 'bear') {
    return <svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="16.5" cy="19" r="9.5" fill="#8b5a3a" />
      <circle cx="47.5" cy="19" r="9.5" fill="#8b5a3a" />
      <circle cx="16.5" cy="19" r="4.8" fill="#d09a6f" />
      <circle cx="47.5" cy="19" r="4.8" fill="#d09a6f" />
      <circle cx="32" cy="37" r="21.5" fill="#a56e48" />
      <ellipse cx="32" cy="45.5" rx="11.5" ry="8.8" fill="#f0d6b6" />
      <circle cx="23.5" cy="33.5" r="3" fill="#2b211b" />
      <circle cx="40.5" cy="33.5" r="3" fill="#2b211b" />
      <ellipse cx="32" cy="42.5" rx="4.4" ry="3.2" fill="#2b211b" />
      <path d="M32 45.7 v2.6 M32 48.3 q-3.2 2.6 -6 0.6 M32 48.3 q3.2 2.6 6 0.6" fill="none" stroke="#2b211b" strokeWidth="1.7" strokeLinecap="round" />
    </svg>;
  }
  if (id === 'cat') {
    return <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M12.5 27 L15.5 7.5 L29.5 18.5 Z" fill="#f3a23c" stroke="#f3a23c" strokeWidth="4" strokeLinejoin="round" />
      <path d="M51.5 27 L48.5 7.5 L34.5 18.5 Z" fill="#f3a23c" stroke="#f3a23c" strokeWidth="4" strokeLinejoin="round" />
      <path d="M17.5 21.5 L19 12.5 L25.5 18.5 Z" fill="#f8b8c6" />
      <path d="M46.5 21.5 L45 12.5 L38.5 18.5 Z" fill="#f8b8c6" />
      <ellipse cx="32" cy="38.5" rx="20.5" ry="18.5" fill="#f3a23c" />
      <path d="M32 21.5 v5.5 M25.5 22.5 l1.6 4.8 M38.5 22.5 l-1.6 4.8" stroke="#c87a1d" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <ellipse cx="32" cy="45.5" rx="9.5" ry="6.2" fill="#fde4c6" />
      <circle cx="23.5" cy="36" r="2.9" fill="#2b211b" />
      <circle cx="40.5" cy="36" r="2.9" fill="#2b211b" />
      <path d="M29.4 42.2 L34.6 42.2 L32 45.4 Z" fill="#e8697d" />
      <path d="M32 45.4 q-3 2.5 -5.5 0.8 M32 45.4 q3 2.5 5.5 0.8" fill="none" stroke="#2b211b" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M10.5 40 h6 M10.5 45 h6 M53.5 40 h-6 M53.5 45 h-6" stroke="#b06a22" strokeWidth="1.6" strokeLinecap="round" />
    </svg>;
  }
  if (id === 'dog') {
    return <svg viewBox="0 0 64 64" aria-hidden="true">
      <ellipse cx="13.5" cy="33" rx="7.5" ry="15" fill="#7b4a26" />
      <ellipse cx="50.5" cy="33" rx="7.5" ry="15" fill="#7b4a26" />
      <ellipse cx="32" cy="35.5" rx="19" ry="18" fill="#cf9a67" />
      <ellipse cx="32" cy="43.5" rx="11.5" ry="9.5" fill="#faf3ea" />
      <circle cx="23.5" cy="32.5" r="2.9" fill="#2b211b" />
      <circle cx="40.5" cy="32.5" r="2.9" fill="#2b211b" />
      <ellipse cx="32" cy="39.5" rx="4.2" ry="3.1" fill="#2b211b" />
      <path d="M32 42.6 v2.4 M32 45 q-3 2.4 -5.5 0.6 M32 45 q3 2.4 5.5 0.6" fill="none" stroke="#2b211b" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M28.8 48.6 q3.2 5.4 6.4 0 Z" fill="#ef7c8e" />
    </svg>;
  }
  if (id === 'lion') {
    return <svg viewBox="0 0 64 64" aria-hidden="true">
      <g fill="#8a431c">
        <circle cx="32" cy="10" r="9" />
        <circle cx="47" cy="15" r="9" />
        <circle cx="54.5" cy="28" r="9" />
        <circle cx="54.5" cy="43" r="9" />
        <circle cx="45" cy="54" r="9" />
        <circle cx="19" cy="54" r="9" />
        <circle cx="9.5" cy="43" r="9" />
        <circle cx="9.5" cy="28" r="9" />
        <circle cx="17" cy="15" r="9" />
      </g>
      <circle cx="32" cy="34" r="20" fill="#8a431c" />
      <circle cx="32" cy="34" r="16.5" fill="#f9c64f" />
      <circle cx="21.5" cy="24.5" r="4.4" fill="#f9c64f" />
      <circle cx="42.5" cy="24.5" r="4.4" fill="#f9c64f" />
      <ellipse cx="32" cy="42" rx="8.5" ry="6" fill="#fde6b8" />
      <circle cx="25" cy="32" r="2.7" fill="#2b211b" />
      <circle cx="39" cy="32" r="2.7" fill="#2b211b" />
      <path d="M29.6 38.6 L34.4 38.6 L32 41.6 Z" fill="#8a431c" />
      <path d="M32 41.6 q-2.8 2.4 -5 0.8 M32 41.6 q2.8 2.4 5 0.8" fill="none" stroke="#2b211b" strokeWidth="1.6" strokeLinecap="round" />
    </svg>;
  }
  if (id === 'panda') {
    return <svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="15.5" cy="17.5" r="9" fill="#2d2a2a" />
      <circle cx="48.5" cy="17.5" r="9" fill="#2d2a2a" />
      <ellipse cx="32" cy="36.5" rx="21" ry="19.5" fill="#ffffff" stroke="#c3bdb5" strokeWidth="2" />
      <ellipse cx="22.5" cy="34" rx="6.8" ry="8" transform="rotate(-20 22.5 34)" fill="#2d2a2a" />
      <ellipse cx="41.5" cy="34" rx="6.8" ry="8" transform="rotate(20 41.5 34)" fill="#2d2a2a" />
      <circle cx="23" cy="34" r="2.4" fill="#ffffff" />
      <circle cx="41" cy="34" r="2.4" fill="#ffffff" />
      <circle cx="23" cy="34" r="1.2" fill="#2d2a2a" />
      <circle cx="41" cy="34" r="1.2" fill="#2d2a2a" />
      <ellipse cx="32" cy="44.5" rx="3.6" ry="2.6" fill="#2d2a2a" />
      <path d="M32 47 v2.2 M32 49.2 q-3 2.2 -5.4 0.4 M32 49.2 q3 2.2 5.4 0.4" fill="none" stroke="#2d2a2a" strokeWidth="1.6" strokeLinecap="round" />
    </svg>;
  }
  if (id === 'apple') {
    return <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 18.5 C25 10.5 10.5 13.5 10.5 30 C10.5 44 20 56 28 56 C30 56 31 55 32 53.5 C33 55 34 56 36 56 C44 56 53.5 44 53.5 30 C53.5 13.5 39 10.5 32 18.5 Z" fill="#e8513f" />
      <path d="M32 19 C32 14 32 10 34.5 6" fill="none" stroke="#7a4b2a" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M35 13 C40 6.5 48 6.5 51.5 10 C47.5 15.5 40 16.5 35 13 Z" fill="#58ad49" />
      <ellipse cx="20.5" cy="28" rx="3.2" ry="6" transform="rotate(24 20.5 28)" fill="#ffffff" opacity="0.35" />
    </svg>;
  }
  if (id === 'strawberry') {
    return <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 55 C18.5 46.5 12 36.5 12 27.5 C12 19.5 19 15.5 26 17.5 C29 18.5 31 20.5 32 22.5 C33 20.5 35 18.5 38 17.5 C45 15.5 52 19.5 52 27.5 C52 36.5 45.5 46.5 32 55 Z" fill="#e23d4c" />
      <path d="M32 22.5 L20 17 L26 13 L21.5 6.5 L29.5 10.5 L32 3.5 L34.5 10.5 L42.5 6.5 L38 13 L44 17 Z" fill="#4fa845" />
      <path d="M32 8.5 q0.5 -4.5 3.5 -5.5" fill="none" stroke="#3d7a2e" strokeWidth="2.8" strokeLinecap="round" />
      <g fill="#ffe08a">
        <ellipse cx="22" cy="29" rx="1.7" ry="2.3" transform="rotate(-20 22 29)" />
        <ellipse cx="32" cy="27.5" rx="1.7" ry="2.3" />
        <ellipse cx="42" cy="29" rx="1.7" ry="2.3" transform="rotate(20 42 29)" />
        <ellipse cx="26.5" cy="38" rx="1.7" ry="2.3" transform="rotate(-12 26.5 38)" />
        <ellipse cx="37.5" cy="38" rx="1.7" ry="2.3" transform="rotate(12 37.5 38)" />
        <ellipse cx="32" cy="46.5" rx="1.7" ry="2.3" />
      </g>
    </svg>;
  }
  if (id === 'star') {
    return <svg viewBox="0 0 64 64" aria-hidden="true">
      <polygon points="32,5 40,23 59.5,25 45,38.5 49,58 32,48 15,58 19,38.5 4.5,25 24,23" fill="#f8c843" stroke="#e09a12" strokeWidth="3.4" strokeLinejoin="round" />
    </svg>;
  }
  if (id === 'heart') {
    return <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 55 C14 41 7.5 30.5 7.5 21.5 C7.5 13 13.5 7.5 21 7.5 C26 7.5 30 10.5 32 15 C34 10.5 38 7.5 43 7.5 C50.5 7.5 56.5 13 56.5 21.5 C56.5 30.5 50 41 32 55 Z" fill="#e84c6b" stroke="#c9314f" strokeWidth="2.6" strokeLinejoin="round" />
      <ellipse cx="20" cy="20" rx="3.4" ry="5.4" transform="rotate(35 20 20)" fill="#ffffff" opacity="0.35" />
    </svg>;
  }
  if (id === 'sun') {
    return <svg viewBox="0 0 64 64" aria-hidden="true">
      <g stroke="#f4a322" strokeWidth="4.4" strokeLinecap="round" fill="none">
        <path d="M32 6 v8" /><path d="M32 50 v8" /><path d="M6 32 h8" /><path d="M50 32 h8" />
        <path d="M13.6 13.6 l5.6 5.6" /><path d="M44.8 44.8 l5.6 5.6" />
        <path d="M50.4 13.6 l-5.6 5.6" /><path d="M19.2 44.8 l-5.6 5.6" />
      </g>
      <circle cx="32" cy="32" r="14" fill="#fbd04f" stroke="#f4a322" strokeWidth="3" />
    </svg>;
  }
  return <svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M41 7 C26 9.5 14 21 14 35 C14 47.5 25 58 39.5 57 C30 51 26 42.5 26 34 C26 24 31.5 14 41 7 Z" fill="#f7d154" stroke="#dfa71a" strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M46 18 l1.6 4.4 4.4 1.6 -4.4 1.6 -1.6 4.4 -1.6 -4.4 -4.4 -1.6 4.4 -1.6 Z" fill="#f7d154" opacity="0.9" />
  </svg>;
}