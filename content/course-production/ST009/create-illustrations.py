from pathlib import Path

out = Path(__file__).parent
base = '''<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360"><rect width="480" height="360" rx="28" fill="#fff9f1"/><ellipse cx="240" cy="310" rx="200" ry="27" fill="#e6f5ec"/><g stroke="#665b59" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">{body}</g></svg>'''
def child(x, shirt, hair):
    return f'''<g transform="translate({x} 68)"><path d="M-26 180 L-32 228 M26 180 L32 228" fill="none" stroke-width="9"/><path d="M-32 97 Q0 80 32 97 L38 181 H-38 Z" fill="{shirt}"/><circle cx="0" cy="45" r="36" fill="#f3c8a7"/><path d="M-35 37 Q-35 -2 0 9 Q35 -2 35 37 Q20 19 0 25 Q-20 19 -35 37" fill="{hair}"/><circle cx="-12" cy="46" r="3" fill="#665b59"/><circle cx="12" cy="46" r="3" fill="#665b59"/><path d="M-9 59 Q0 66 9 59" fill="none"/></g>'''
a=child(112,'#f3b9a1','#68585a')
b=child(368,'#a9d5ed','#493f40')
car='''<g><path d="M-52 0 H52 Q65 0 65 16 V29 H-65 V16 Q-65 0 -52 0 Z M-36 0 L-23 -20 H22 L38 0" fill="#e98580"/><circle cx="-38" cy="30" r="11" fill="#665b59"/><circle cx="38" cy="30" r="11" fill="#665b59"/></g>'''
def arm(path): return f'<path d="{path}" fill="none" stroke="#f3c8a7" stroke-width="13"/>'
# Symbols inside speech bubbles are intentionally illustrative, not mandatory words.
bubble='''<path d="M165 28 H315 Q327 28 327 40 V83 Q327 95 315 95 H259 L241 110 L244 95 H165 Q153 95 153 83 V40 Q153 28 165 28 Z" fill="#fff"/><path d="M182 54 H215 M207 45 L216 54 L207 63 M298 71 H265 M273 62 L264 71 L273 80" fill="none" stroke="#578a6a" stroke-width="5"/><circle cx="240" cy="62" r="10" fill="#e98580"/>'''
clock='''<circle cx="258" cy="140" r="22" fill="#fff"/><path d="M258 126 V140 L268 146" fill="none" stroke-width="4"/>'''
scenes=[
 a+b+f'<g transform="translate(240 237)">{car}</g>'+arm('M144 172 Q170 184 190 219')+arm('M336 172 Q309 184 290 219'),
 a+b+f'<g transform="translate(240 250)">{car}</g>'+arm('M144 171 Q165 159 185 150')+arm('M336 171 Q315 159 295 150')+bubble,
 a+b+f'<g transform="translate(153 241)">{car}</g>'+arm('M132 171 Q151 190 156 220')+arm('M336 171 Q324 191 321 209')+clock,
 a+b+f'<g transform="translate(290 238)">{car}</g>'+arm('M144 171 Q185 190 221 219')+arm('M336 171 Q323 190 315 218')+'''<path d="M199 198 Q240 173 280 198 M270 185 L280 198 L265 199" fill="none" stroke="#578a6a" stroke-width="5"/>'''
]
for i, body in enumerate(scenes,1):
    (out / f'card{i}.svg').write_text(base.format(body=body)+'\n', encoding='utf-8')
