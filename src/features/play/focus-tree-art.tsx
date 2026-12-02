import { speciesById, type TreeSpeciesId } from './focus-tree-logic';

/** Hand-made SVG tree: seed → sprout → sapling → full tree, with a withered tint. */
export function FocusTreeArt({
  species, stage, withered = false,
}: { species: TreeSpeciesId; stage: number; withered?: boolean }): React.JSX.Element {
  const info = speciesById(species);
  const leaf = withered ? '#b99a72' : info.leaf;
  const leafDark = withered ? '#96774f' : info.leafDark;
  const fruit = withered ? '#b9a488' : info.fruit;
  return <svg viewBox="0 0 300 300" className="focus-tree-svg" aria-hidden="true" focusable="false">
    <rect width="300" height="300" fill="#f4fbf7" />
    <circle cx="240" cy="62" r="30" fill="#ffe8a3" opacity="0.9" />
    <path d="M0 250 Q80 222 150 245 T300 232 V300 H0 Z" fill="#cbe8bd" />
    <ellipse cx="150" cy="268" rx="86" ry="16" fill="#a9d79b" />
    {stage === 0 && <g>
      <ellipse cx="150" cy="250" rx="30" ry="12" fill="#a97a4e" />
      <ellipse cx="150" cy="243" rx="12" ry="16" fill="#8a5a3b" />
      <path d="M150 232 Q150 214 158 206" fill="none" stroke="#5f8f57" strokeWidth="3" />
      <ellipse cx="162" cy="204" rx="9" ry="5" fill={leaf} transform="rotate(-24 162 204)" />
      <text x="150" y="288" textAnchor="middle" fontSize="14" fill="#5d7a6e">种子在土里等你</text>
    </g>}
    {stage === 1 && <g>
      <ellipse cx="150" cy="252" rx="28" ry="10" fill="#a97a4e" />
      <path d="M150 252 V212" stroke="#7a5236" strokeWidth="7" />
      <ellipse cx="135" cy="213" rx="18" ry="9" fill={leaf} transform="rotate(-22 135 213)" />
      <ellipse cx="166" cy="207" rx="19" ry="10" fill={leafDark} transform="rotate(20 166 207)" />
      <circle cx="150" cy="208" r="6" fill={fruit} />
      <text x="150" y="288" textAnchor="middle" fontSize="14" fill="#5d7a6e">冒出了小芽</text>
    </g>}
    {stage === 2 && <g>
      <ellipse cx="150" cy="256" rx="36" ry="12" fill="#a97a4e" />
      <path d="M150 256 V196" stroke="#7a5236" strokeWidth="10" />
      <path d="M150 224 L128 206" stroke="#7a5236" strokeWidth="6" />
      <path d="M150 214 L174 198" stroke="#7a5236" strokeWidth="6" />
      <circle cx="150" cy="174" r="34" fill={leaf} />
      <circle cx="124" cy="186" r="22" fill={leafDark} />
      <circle cx="176" cy="186" r="23" fill={leafDark} />
      <circle cx="133" cy="164" r="8" fill={fruit} />
      <circle cx="166" cy="178" r="7" fill={fruit} />
      <text x="150" y="288" textAnchor="middle" fontSize="14" fill="#5d7a6e">长成小树苗</text>
    </g>}
    {stage >= 3 && <g>
      <ellipse cx="150" cy="260" rx="42" ry="13" fill="#a97a4e" />
      <path d="M150 260 V176" stroke="#7a5236" strokeWidth="15" />
      <path d="M150 210 L116 184" stroke="#7a5236" strokeWidth="7" />
      <path d="M150 196 L186 170" stroke="#7a5236" strokeWidth="7" />
      {info.id === 'pine' ? <g>
        <path d="M150 52 L92 176 L208 176 Z" fill={leafDark} />
        <path d="M150 84 L102 196 L198 196 Z" fill={leaf} />
        <path d="M150 126 L112 232 L188 232 Z" fill={leafDark} />
      </g> : <g>
        <circle cx="150" cy="128" r="64" fill={leaf} />
        <circle cx="96" cy="158" r="44" fill={leafDark} />
        <circle cx="204" cy="158" r="46" fill={leafDark} />
        <circle cx="124" cy="94" r="36" fill={leaf} />
        <circle cx="182" cy="100" r="34" fill={leaf} />
        {[[124, 118], [172, 132], [148, 168], [100, 146], [198, 140], [158, 96]].map(([cx, cy], index) =>
          <circle key={index} cx={cx} cy={cy} r={info.id === 'cherry' ? 7 : 9} fill={fruit} />)}
        {info.id === 'cherry' && <g>
          <circle cx="112" cy="88" r="5" fill="#fff2c8" />
          <circle cx="196" cy="104" r="4" fill="#fff2c8" />
          <circle cx="142" cy="72" r="3" fill="#fff2c8" />
        </g>}
      </g>}
      <text x="150" y="288" textAnchor="middle" fontSize="14" fill="#5d7a6e">{withered ? '小树有点蔫了' : '专注小树长成啦'}</text>
    </g>}
    {withered && stage < 3 && <text x="150" y="42" textAnchor="middle" fontSize="16" fill="#a06a32">🍂 枯萎中</text>}
  </svg>;
}
