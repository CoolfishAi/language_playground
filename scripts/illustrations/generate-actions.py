"""Draw position and handover scenes for L016–L018."""
from pathlib import Path
import json
import runpy

shared=runpy.run_path('scripts/illustrations/generate-spatial.py')
wrap, table, chair, book = (shared[n] for n in ('wrap','table','chair','book'))
root=Path('public/assets/images'); path=Path('content/manifest.json')
manifest=json.loads(path.read_text(encoding='utf-8'))
questions=json.loads(Path('content/question-bank/listen.json').read_text(encoding='utf-8'))

bear='''<circle cx="-26" cy="-32" r="11" fill="#c9966e"/><circle cx="26" cy="-32" r="11" fill="#c9966e"/><ellipse cx="0" cy="13" rx="34" ry="35" fill="#c9966e"/><circle cx="0" cy="-26" r="33" fill="#d9ae87"/><circle cx="-11" cy="-29" r="3" fill="#665b59"/><circle cx="11" cy="-29" r="3" fill="#665b59"/><ellipse cx="0" cy="-15" rx="9" ry="6" fill="#eed1ae"/><path d="M-28 12 L-48 26 M28 12 L48 26 M-15 42 L-19 53 M15 42 L19 53" fill="none" stroke="#c9966e" stroke-width="12"/>'''
def teddy(x,y,scale=1): return f'<g transform="translate({x} {y}) scale({scale})">{bear}</g>'
bed='<path d="M95 212 H385 V271 H95 Z" fill="#b7e0f2"/><path d="M95 192 V290 M385 192 V290" fill="none" stroke-width="9"/><path d="M103 211 Q138 173 185 211" fill="#fff"/>'
bag='<path d="M165 159 Q165 110 240 110 Q315 110 315 159 V275 H165 Z" fill="#d4b6df"/>'
def person(x,adult=False):
    scale=1.15 if adult else .83
    return f'''<g transform="translate({x} 78) scale({scale})"><circle cx="0" cy="34" r="31" fill="#f3c8a7"/><path d="M-30 25 Q-27 -9 0 0 Q27 -9 30 25 Q12 8 -3 15 Q-18 8 -30 25" fill="#68585a"/><circle cx="-10" cy="35" r="3" fill="#665b59"/><circle cx="10" cy="35" r="3" fill="#665b59"/><path d="M-8 48 Q0 54 8 48" fill="none"/><path d="M-30 82 Q0 61 30 82 L39 150 H-39 Z" fill="{'#b6dcae' if adult else '#f3b9a1'}"/><path d="M-28 92 L-53 116 M28 92 L58 110 M-18 150 V193 M18 150 V193" fill="none" stroke="#665b59" stroke-width="7"/></g>'''
mom=person(310,True); dad=person(310,True).replace('<path d="M-30 82 Q0 61 30 82 L39 150 H-39 Z" fill="#b6dcae"/>', '<path d="M-30 82 Q0 61 30 82 L30 125 H-30 Z" fill="#8cccf2"/><path d="M-30 125 H30 V153 H-30 Z" fill="#b7b3cc"/>'); child=person(150)
cup='<path d="M213 167 H255 L251 205 H217 Z" fill="#b7e0f2"/><path d="M255 176 Q274 173 270 189 Q269 197 253 195" fill="none"/>'
ball='<circle cx="237" cy="185" r="25" fill="#e98580"/><path d="M220 168 Q239 186 220 203" fill="none" stroke="#fff9f1"/>'
scenes=[
 [chair+teddy(240,165,.78),chair+teddy(240,265,.62),bed+teddy(240,171,.78)],
 [table+book(190,130),table+book(190,250),bag+book(190,185)+'<path d="M165 173 H315 V275 H165 Z" fill="#e6cae9" opacity=".75"/>'],
 [child+mom+cup,child+dad+cup,child+mom+ball],
]
for q,variants in zip(questions[15:18],scenes):
    for i,(option,body) in enumerate(zip(q['options'],variants),1):
        name=f'{q["id"].lower()}-{i}.svg'; (root/name).write_text(wrap(body),encoding='utf-8')
        manifest['images'][f'listen.{q["id"]}.option{i}.v1']={'src':'/assets/images/'+name,'alt':option['label'],'width':480,'height':360,'version':1,'status':'draft'}
path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Registered nine position and handover references')
