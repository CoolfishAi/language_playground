"""Generate location-comparison drafts for L013–L015."""
from pathlib import Path
import json
import runpy

wrap = runpy.run_path('scripts/illustrations/generate-samples.py')['wrap']
root = Path('public/assets/images')
path = Path('content/manifest.json')
manifest = json.loads(path.read_text(encoding='utf-8'))
questions = json.loads(Path('content/question-bank/listen.json').read_text(encoding='utf-8'))
table = '<path d="M105 174 H375 V193 H105 Z M132 193 V289 M348 193 V289" fill="#d9b38f"/>'
chair = '<path d="M173 100 H307 V223 H173 Z M160 221 H320 V238 H160 Z M180 238 V294 M300 238 V294" fill="#e3c1a1"/>'
box = '<path d="M148 182 H332 L316 282 H164 Z" fill="#e6c7aa"/><path d="M148 182 Q240 166 332 182" fill="#f4dfc6"/>'
def book(x, y):
    return f'<g transform="translate({x} {y})"><path d="M0 0 Q25 -7 50 0 V39 Q25 32 0 39 Z M50 0 Q75 -7 100 0 V39 Q75 32 50 39 Z" fill="#b7e0f2"/></g>'
def ball(x, y, colour):
    return f'<circle cx="{x}" cy="{y}" r="29" fill="{colour}"/><path d="M{x-18} {y-22} Q{x} {y} {x-18} {y+22}" fill="none" stroke="#fff9f1"/>'
scenes = [
    [table+book(190,130), table+book(190,238), '<path d="M165 159 Q165 110 240 110 Q315 110 315 159 V275 H165 Z" fill="#d4b6df"/>'+book(190,188)+'<path d="M165 173 H315 V275 H165 Z" fill="#e6cae9" opacity=".75"/>'],
    [chair+ball(240,270,'#e98580'), table+ball(240,143,'#e98580'), box+ball(240,207,'#e98580')+'<path d="M148 215 H332 L316 282 H164 Z" fill="#e6c7aa"/>'],
    [box+ball(240,206,'#e98580')+'<path d="M148 230 H332 L316 282 H164 Z" fill="#e6c7aa"/>', box+ball(240,206,'#8cccf2')+'<path d="M148 230 H332 L316 282 H164 Z" fill="#e6c7aa"/>',box+ball(240,145,'#e98580')],
]
for q, images in zip(questions[12:15], scenes):
    for i,(option,body) in enumerate(zip(q['options'], images), 1):
        name=f'{q["id"].lower()}-{i}.svg'
        (root/name).write_text(wrap(body),encoding='utf-8')
        manifest['images'][f'listen.{q["id"]}.option{i}.v1']={'src':'/assets/images/'+name,'alt':option['label'],'width':480,'height':360,'version':1,'status':'draft'}
path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Registered nine spatial option references')
