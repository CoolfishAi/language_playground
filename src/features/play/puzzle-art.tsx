import type { PuzzleSceneId } from './puzzle-logic';

/** Self-made SVG scenes: no external image files, so every tile is a pure vector crop. */
export function PuzzleSceneArt({
  scene, viewBox = '0 0 600 600', className,
}: { scene: PuzzleSceneId; viewBox?: string; className?: string }): React.JSX.Element {
  return <svg
    viewBox={viewBox}
    preserveAspectRatio="none"
    className={className}
    aria-hidden="true"
    focusable="false"
  >
    {scene === 'garden' && <GardenScene />}
    {scene === 'space' && <SpaceScene />}
    {scene === 'ocean' && <OceanScene />}
    {scene === 'forest' && <ForestScene />}
  </svg>;
}

function GardenScene(): React.JSX.Element {
  return <g>
    <rect width="600" height="600" fill="#dff3ff" />
    <circle cx="500" cy="90" r="54" fill="#ffd86b" />
    {[0, 1, 2].map(index => <ellipse key={index} cx={120 + index * 170} cy={80 + (index % 2) * 34} rx="58" ry="26" fill="#ffffff" opacity="0.9" />)}
    <path d="M0 420 Q150 330 300 410 T600 390 V600 H0 Z" fill="#a8e6b0" />
    <path d="M0 500 Q180 430 340 500 T600 480 V600 H0 Z" fill="#7fd494" />
    <rect x="250" y="520" width="18" height="70" fill="#8a5a3b" />
    <circle cx="259" cy="500" r="46" fill="#ff9fb2" />
    <circle cx="259" cy="500" r="20" fill="#fff2c8" />
    {[90, 150, 430, 510].map((x, index) => <g key={x}>
      <rect x={x - 3} y={520 + index % 2 * 16} width="6" height="42" fill="#4f9a5c" />
      <circle cx={x} cy={515 + index % 2 * 16} r="14" fill={index % 2 ? '#ffd166' : '#ff8da1'} />
      <circle cx={x} cy={515 + index % 2 * 16} r="6" fill="#fff8e6" />
    </g>)}
    <g>
      <ellipse cx="392" cy="418" rx="66" ry="48" fill="#fffdf7" stroke="#e7d8c8" strokeWidth="3" />
      <circle cx="418" cy="350" r="42" fill="#fffdf7" stroke="#e7d8c8" strokeWidth="3" />
      <ellipse cx="404" cy="295" rx="14" ry="44" fill="#fffdf7" stroke="#e7d8c8" strokeWidth="3" transform="rotate(-14 404 295)" />
      <ellipse cx="438" cy="295" rx="14" ry="44" fill="#fffdf7" stroke="#e7d8c8" strokeWidth="3" transform="rotate(12 438 295)" />
      <ellipse cx="404" cy="304" rx="6" ry="24" fill="#ffc7d2" transform="rotate(-14 404 304)" />
      <ellipse cx="438" cy="304" rx="6" ry="24" fill="#ffc7d2" transform="rotate(12 438 304)" />
      <circle cx="405" cy="345" r="5" fill="#5a4636" />
      <circle cx="431" cy="345" r="5" fill="#5a4636" />
      <path d="M410 361 Q418 368 426 361" fill="none" stroke="#c98d8d" strokeWidth="4" />
      <circle cx="388" cy="360" r="8" fill="#ffd8df" opacity="0.85" />
      <circle cx="448" cy="360" r="8" fill="#ffd8df" opacity="0.85" />
      <ellipse cx="372" cy="455" rx="22" ry="12" fill="#fffdf7" stroke="#e7d8c8" strokeWidth="3" />
      <ellipse cx="412" cy="455" rx="22" ry="12" fill="#fffdf7" stroke="#e7d8c8" strokeWidth="3" />
    </g>
    {[40, 70, 540, 570].map((x, index) => <g key={x}>
      <path d={`M${x} 590 Q${x - 10} 540 ${x + 6} 500`} fill="none" stroke="#4f9a5c" strokeWidth="6" />
      <circle cx={x + 4} cy={498} r="10" fill={index % 2 ? '#ffffff' : '#ffb7c5'} />
    </g>)}
  </g>;
}

function SpaceScene(): React.JSX.Element {
  return <g>
    <rect width="600" height="600" fill="#1b2148" />
    <circle cx="520" cy="500" r="130" fill="#2b3470" opacity="0.8" />
    {[[60, 70], [180, 40], [300, 90], [420, 45], [540, 130], [90, 210], [480, 250], [240, 170], [560, 340]].map(([x, y], index) => <g key={index}>
      <circle cx={x} cy={y} r={index % 3 === 0 ? 4 : 2.5} fill="#fff6c9" />
      {index % 3 === 0 && <path d={`M${x - 9} ${y} H${x + 9} M${x} ${y - 9} V${y + 9}`} stroke="#fff6c9" strokeWidth="2" opacity="0.8" />}
    </g>)}
    <circle cx="470" cy="170" r="62" fill="#ffb26b" />
    <ellipse cx="470" cy="170" rx="92" ry="22" fill="none" stroke="#ffe0a8" strokeWidth="8" transform="rotate(-16 470 170)" />
    <g>
      <path d="M300 150 Q340 190 330 330 L270 330 Q260 190 300 150 Z" fill="#f3f5ff" />
      <path d="M270 330 L330 330 L360 380 Q300 410 240 380 Z" fill="#ff8a7a" />
      <path d="M278 380 L322 380 L334 440 L300 462 L266 440 Z" fill="#ffd166" />
      <path d="M300 462 L282 520 L300 500 L318 520 Z" fill="#ff6b6b" />
      <path d="M300 462 L292 500 L300 488 L308 500 Z" fill="#ffe6a1" />
      <circle cx="300" cy="235" r="34" fill="#8fd6ff" stroke="#ffffff" strokeWidth="5" />
      <circle cx="288" cy="225" r="7" fill="#ffffff" opacity="0.8" />
      <path d="M300 150 L300 112 L318 132 L300 150" fill="#ff8a7a" />
      <path d="M300 185 L300 300" stroke="#d7ddf2" strokeWidth="4" />
    </g>
    <path d="M60 420 Q180 370 300 430 T560 400" fill="none" stroke="#3b478a" strokeWidth="14" opacity="0.7" />
    {[[100, 470], [160, 520], [480, 430], [520, 470]].map(([x, y], index) => <circle key={index} cx={x} cy={y} r={10 + index * 2} fill="#3b478a" opacity="0.65" />)}
  </g>;
}

function OceanScene(): React.JSX.Element {
  return <g>
    <rect width="600" height="600" fill="#79d0ea" />
    <rect y="360" width="600" height="240" fill="#3fa9d1" opacity="0.55" />
    <path d="M0 600 Q120 530 260 585 T600 560 V600 Z" fill="#f3dfa0" />
    <circle cx="500" cy="90" r="50" fill="#fff2b7" opacity="0.92" />
    {[0, 1, 2, 3, 4, 5].map(index => <circle key={index} cx={120 + index * 35} cy={200 - index * 24} r={8 + index % 3 * 4} fill="#e8f9ff" opacity="0.7" />)}
    {[70, 120, 150].map((x, index) => <path key={x} d={`M${x} 600 Q${x - 20} ${520 - index * 12} ${x + 10} ${440 - index * 20} Q${x + 26} ${480 - index * 8} ${x + 8} ${540}`} fill="none" stroke="#2d8f5f" strokeWidth="12" opacity="0.8" />)}
    <g>
      <ellipse cx="350" cy="300" rx="120" ry="78" fill="#ff9a76" />
      <ellipse cx="350" cy="300" rx="72" ry="44" fill="#ffc59e" />
      <path d="M470 300 L545 250 L545 350 Z" fill="#ff7f5c" />
      <circle cx="300" cy="278" r="16" fill="#ffffff" />
      <circle cx="304" cy="280" r="8" fill="#3b3b3b" />
      <path d="M318 330 Q350 352 386 330" fill="none" stroke="#b4523c" strokeWidth="5" />
      <path d="M330 220 Q350 190 380 220" fill="none" stroke="#ff7f5c" strokeWidth="10" />
    </g>
    {[[210, 400], [250, 430], [470, 420], [520, 460], [430, 370]].map(([cx, cy], index) => <circle key={index} cx={cx} cy={cy} r={10 + index % 3 * 4} fill="#ffffff" opacity="0.65" />)}
    {[0, 1, 2].map(index => <g key={index} transform={`translate(${80 + index * 28} ${470 + index * 20})`}>
      <path d="M0 0 Q22 -18 44 0 Q22 22 0 0 Z" fill="#ffcf6e" />
      <circle cx="8" cy="-2" r="3" fill="#4a3b2a" />
      <path d="M44 0 L60 -12 L58 12 Z" fill="#ffb84d" />
    </g>)}
  </g>;
}

function ForestScene(): React.JSX.Element {
  return <g>
    <rect width="600" height="600" fill="#e6f4d7" />
    <circle cx="110" cy="90" r="44" fill="#ffe082" />
    <path d="M0 300 Q140 210 290 290 T600 260 V600 H0 Z" fill="#bfe3a8" />
    <g>
      <rect x="270" y="330" width="180" height="140" fill="#f6dfb8" />
      <path d="M250 335 L360 230 L470 335 Z" fill="#d9825f" />
      <path d="M250 335 L360 245 L470 335 L470 355 L360 265 L250 355 Z" fill="#b96445" />
      <rect x="330" y="390" width="58" height="80" rx="6" fill="#8a5a3b" />
      <circle cx="377" cy="432" r="5" fill="#ffd166" />
      <rect x="292" y="366" width="28" height="28" rx="4" fill="#8fd6ff" stroke="#ffffff" strokeWidth="4" />
      <rect x="400" y="366" width="28" height="28" rx="4" fill="#8fd6ff" stroke="#ffffff" strokeWidth="4" />
      <path d="M360 310 Q400 300 420 320" fill="none" stroke="#f0f0f0" strokeWidth="8" opacity="0.7" />
    </g>
    {[70, 160, 500, 560].map((x, index) => <g key={x}>
      <rect x={x - 8} y={390 + index % 2 * 20} width="16" height="110" fill="#8a5a3b" />
      <path d={`M${x} ${190 + index % 2 * 20} L${x - 48} ${330 + index % 2 * 20} L${x + 48} ${330 + index % 2 * 20} Z`} fill={index % 2 ? '#5aa76c' : '#47945d'} />
      <path d={`M${x} ${250 + index % 2 * 20} L${x - 56} ${380 + index % 2 * 20} L${x + 56} ${380 + index % 2 * 20} Z`} fill={index % 2 ? '#6cbf7c' : '#5aa76c'} />
    </g>)}
    <path d="M360 470 Q340 520 300 600 L430 600 Q390 520 360 470 Z" fill="#e8d3a8" />
    {[320, 350, 390].map((x, index) => <circle key={x} cx={x} cy={540 + index * 14} r="9" fill="#c4a67d" />)}
    <ellipse cx="180" cy="560" rx="50" ry="16" fill="#9fd28a" />
    <ellipse cx="470" cy="580" rx="64" ry="18" fill="#9fd28a" />
  </g>;
}
