"""Draw individually composed speaking scenes with distinct actions."""
from pathlib import Path
import json
import runpy

lib=runpy.run_path('scripts/illustrations/generate-daily-actions.py')
wrap,person=lib['wrap'],lib['person']
root=Path('public/assets/images'); path=Path('content/manifest.json')
manifest=json.loads(path.read_text(encoding='utf-8'))
questions=json.loads(Path('content/question-bank/speak.json').read_text(encoding='utf-8'))
tree='''<path d="M350 280 V133" fill="none" stroke="#b88e6b" stroke-width="24"/><circle cx="350" cy="112" r="51" fill="#b5dfbd"/><circle cx="318" cy="134" r="37" fill="#b5dfbd"/><circle cx="381" cy="134" r="37" fill="#b5dfbd"/>'''
child=person(152)
rope=lib['rope']
wash=lib['wash']
kitchen='''<rect x="220" y="113" width="155" height="161" rx="6" fill="#e6c7aa"/><path d="M220 192 H375 M297 192 V274" fill="none"/><path d="M245 159 H350 L337 184 H257 Z" fill="#a9c4c9"/><path d="M248 147 H347" fill="none" stroke="#665b59" stroke-width="7"/><path d="M273 129 Q260 115 274 102 M319 129 Q306 115 320 102" fill="none" stroke="#b3c9c5"/>'''
dogrun='''<path d="M147 193 Q95 190 97 152" fill="none" stroke="#a87158" stroke-width="17"/><ellipse cx="208" cy="196" rx="70" ry="48" fill="#e7b88f"/><path d="M167 224 L128 255 M195 231 L169 265 M245 224 L280 255 M258 212 L300 226" fill="none" stroke="#b78365" stroke-width="17"/><ellipse cx="286" cy="157" rx="25" ry="43" fill="#a87158"/><circle cx="273" cy="164" r="40" fill="#e7b88f"/><circle cx="291" cy="158" r="5" fill="#665b59"/><ellipse cx="309" cy="174" rx="8" ry="6" fill="#665b59"/><circle cx="374" cy="224" r="28" fill="#e98580"/><path d="M357 204 Q375 224 357 244" fill="none" stroke="#fff9f1"/>'''
blocks='''<rect x="194" y="239" width="42" height="42" fill="#8cccf2"/><rect x="238" y="239" width="42" height="42" fill="#ffd17a"/><rect x="282" y="239" width="42" height="42" fill="#e98580"/><rect x="216" y="195" width="42" height="42" fill="#b7d7ad"/><rect x="260" y="195" width="42" height="42" fill="#c4add9"/>'''
scenes={
 'S002':tree+rope,
 'S003':wash,
 'S004':person(149,True)+kitchen+'<path d="M182 191 L246 174" fill="none" stroke="#f3c8a7" stroke-width="12"/>',
 'S005':tree+dogrun,
 'S006':person(137)+person(358)+blocks+'<path d="M175 184 L213 211 M320 184 L300 211" fill="none" stroke="#f3c8a7" stroke-width="11"/>',
}
for q in questions:
 if q['id'] not in scenes: continue
 name=q['id'].lower()+'-scene.svg'; (root/name).write_text(wrap(scenes[q['id']]),encoding='utf-8')
 manifest['images'][f'speak.{q["id"]}.scene.v1']={'src':'/assets/images/'+name,'alt':q['title'],'width':480,'height':360,'version':1,'status':'draft'}
path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Registered five speaking scenes')
