from pathlib import Path
p = Path(__file__).parent
base = '''<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360"><rect width="480" height="360" rx="28" fill="#fff9f1"/><path d="M25 278H455" stroke="#b5cdb8" stroke-width="4"/><rect x="32" y="42" width="118" height="76" rx="7" fill="#b7d7ad" stroke="#665b59" stroke-width="5"/><path d="M47 60H135M47 77H120M47 94H130" stroke="#fff9f1" stroke-width="5"/><g stroke="#665b59" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">{scene}</g></svg>'''
def person(x, y, scale, color, legs='M-17 150 V193 M17 150 V193', badge=''):
 return f'''<g transform="translate({x} {y}) scale({scale})"><circle cx="0" cy="34" r="31" fill="#f3c8a7"/><path d="M-30 25 Q-27 -9 0 0 Q27 -9 30 25 Q12 8 -3 15 Q-18 8 -30 25" fill="#68585a"/><circle cx="-10" cy="35" r="3" fill="#665b59"/><circle cx="10" cy="35" r="3" fill="#665b59"/><path d="M-8 48 Q0 54 8 48" fill="none"/><path d="M-30 82 Q0 61 30 82 L39 150 H-39 Z" fill="{color}"/><path d="M-28 92 L-50 112 M28 92 L50 110 {legs}" fill="none" stroke-width="7"/>{badge}</g>'''
child=person(180,92,.8,'#f3b9a1')
teacher=person(310,48,1.12,'#b6dcae',badge='<rect x="-13" y="90" width="26" height="20" rx="3" fill="#fff"/><path d="M-6 100H6 M0 94V106" stroke="#78b88b" stroke-width="3"/>')
visitor=person(305,48,1.12,'#a8c5df')
bubble='<path d="M210 47 H274 Q284 47 284 57 V78 Q284 88 274 88 H235 L221 99 L224 88 H210 Q200 88 200 78 V57 Q200 47 210 47Z" fill="white"/><path d="M235 65 Q238 57 247 60 Q255 62 252 69 Q250 73 245 75 M245 81V82" fill="none" stroke="#78b88b" stroke-width="4"/>'
arrow='<path d="M360 242 H425 M410 227 L425 242 L410 257" fill="none" stroke="#c47d55" stroke-width="8"/>'
scenes=[child+teacher+bubble,child+visitor+'<path d="M220 180 Q240 192 261 180" fill="none" stroke="#f3c8a7" stroke-width="12"/>'+arrow,person(206,92,.8,'#f3b9a1',legs='M-17 150 L-45 188 M17 150 L48 180')+arrow]
for i, scene in enumerate(scenes,1):
 (p/f'option{i}-candidate.svg').write_text(base.format(scene=scene),encoding='utf-8')
