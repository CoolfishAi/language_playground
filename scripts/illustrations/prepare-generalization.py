"""Create SVG composition references for P03; these are never final comics."""
from pathlib import Path
import json
import re

root = Path('public/assets/images')
manifest = json.loads(Path('content/manifest.json').read_text(encoding='utf-8-sig'))

def save(name, svg):
    path = root / name
    if path.exists() and path.read_text(encoding='utf-8-sig') != svg:
        raise RuntimeError(f'Refusing to replace existing source: {path}')
    path.write_text(svg, encoding='utf-8')

for index, animal in enumerate(['cat', 'dog', 'rabbit'], 1):
    asset = manifest['images'][f'listen.L001.option{index}.v1']
    svg = Path('public' + asset['artwork']['sourceSvg']).read_text(encoding='utf-8-sig')
    svg = re.sub(r'<title>.*?</title>', f'<title>New park scene: {animal}</title>', svg)
    svg = svg.replace('</svg>', '<path d="M40 316 Q90 300 140 316 M338 316 Q380 300 430 316" fill="none" stroke="#b7d7ad" stroke-width="6"/></svg>')
    save(f'lg001-{animal}-source-v1.svg', svg)

girl = '''<g stroke="#665b59" stroke-width="4" stroke-linecap="round">
<ellipse cx="127" cy="116" rx="18" ry="35" fill="#68585a"/><ellipse cx="193" cy="116" rx="18" ry="35" fill="#68585a"/>
<circle cx="160" cy="97" r="33" fill="#f3c8a7"/><path d="M129 86 Q160 38 191 86" fill="#68585a"/>
<circle cx="149" cy="98" r="3"/><circle cx="171" cy="98" r="3"/><path d="M149 112 Q160 120 171 112" fill="none"/>
<path d="M137 134 H183 L191 203 H129Z" fill="#78cda9"/><path d="M131 203 H189 L182 236 H163 L160 220 L156 236 H138Z" fill="#f3b9a1"/>
<path d="M143 238 V275 M178 238 V275" fill="none" stroke="#f3c8a7" stroke-width="13"/>
<path d="M130 279 H151 M170 279 H192" stroke="#e7d5b9" stroke-width="16"/>
<path d="M138 151 L113 190 M181 151 L220 193" fill="none" stroke="#f3c8a7" stroke-width="12"/></g>'''
plot = '<path d="M236 211 H410 L440 293 H212Z" fill="#ae7953" stroke="#665b59" stroke-width="4"/>'
seed = '<g fill="#765843"><ellipse cx="260" cy="239" rx="6" ry="3"/><ellipse cx="307" cy="239" rx="6" ry="3"/><ellipse cx="355" cy="239" rx="6" ry="3"/></g>'
water = '<path d="M220 159 H254 V190 H220Z M220 166 Q204 152 204 175 Q204 189 220 181 M254 170 L281 157 L286 166 L254 184" fill="#8cccf2" stroke="#665b59" stroke-width="3"/><path d="M281 177 L294 225 M287 174 L307 225" stroke="#69b9e1" stroke-width="4"/>'
shoots = ''.join(f'<g stroke="#6ba975" stroke-width="4" fill="#78cda9"><path d="M{x} 257 V222"/><ellipse cx="{x-9}" cy="230" rx="12" ry="6"/><ellipse cx="{x+9}" cy="223" rx="12" ry="6"/></g>' for x in [263,317,371])
calendar = '<g fill="#ffd17a"><circle cx="333" cy="62" r="7"/><circle cx="358" cy="62" r="7"/><circle cx="383" cy="62" r="7"/></g>'
for index, details in enumerate(['<path d="M238 232 L397 232 M227 260 L419 260" stroke="#765843" stroke-width="3"/>', seed, water, shoots + calendar], 1):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360"><title>Vegetable garden story frame {index}</title><rect width="480" height="360" rx="28" fill="#fff9f1"/><path d="M0 290 Q240 268 480 290 V360 H0Z" fill="#e6f5ec"/>{girl}{plot}{details}</svg>'
    save(f'stg001-garden-{index}-source-v1.svg', svg)
print('Prepared seven SVG composition references; no final images or approvals created')
