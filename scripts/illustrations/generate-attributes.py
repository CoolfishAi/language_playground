"""Create the colour and size comparison drafts for L011–L012."""
from pathlib import Path
import json
import runpy

shared = runpy.run_path('scripts/illustrations/generate-samples.py')
wrap = shared['wrap']
root = Path('public/assets/images')
path = Path('content/manifest.json')
manifest = json.loads(path.read_text(encoding='utf-8'))
questions = json.loads(Path('content/question-bank/listen.json').read_text(encoding='utf-8'))
colours = ['#e98580', '#8cccf2', '#ffd17a']
sizes = [150, 110, 70]
for index, question in enumerate(questions[10:12]):
    for i, option in enumerate(question['options']):
        name = f"{question['id'].lower()}-{i+1}.svg"
        if index == 0:
            body = f'<circle cx="240" cy="195" r="85" fill="{colours[i]}"/><path d="M184 136 Q225 185 185 255 M296 136 Q255 185 295 255" fill="none" stroke="#fff9f1" stroke-width="9"/>'
        else:
            size = sizes[i]
            x, y = 240-size/2, 287-size
            body = f'<path d="M91 287 H389" fill="none" stroke="#c7c0b8"/><rect x="{x}" y="{y}" width="{size}" height="{size}" rx="8" fill="#8cccf2"/><path d="M86 123 V287 M80 123 H93 M80 164 H93 M80 205 H93 M80 246 H93 M80 287 H93" fill="none" stroke="#aab5b3"/>'
        (root/name).write_text(wrap(body), encoding='utf-8')
        manifest['images'][f'listen.{question["id"]}.option{i+1}.v1'] = {'src':'/assets/images/'+name,'alt':option['label'],'width':480,'height':360,'version':1,'status':'draft'}
path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
print('Registered six colour and size option references')
