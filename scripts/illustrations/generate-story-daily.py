"""Draw three successive daily-life story groups with consistent characters."""
from pathlib import Path
import json
import runpy

seq=runpy.run_path('scripts/illustrations/generate-sequences.py')
wrap,person,icon,shoe,door,bed,snack=(seq[k] for k in ('wrap','person','icon','shoe','door','bed','snack'))
root=Path('public/assets/images'); path=Path('content/manifest.json')
manifest=json.loads(path.read_text(encoding='utf-8'))
questions=json.loads(Path('content/question-bank/story.json').read_text(encoding='utf-8'))
child=person(145); adult=person(305,True)
painting='''<rect x="223" y="142" width="128" height="112" fill="#fff"/><path d="M285 233 V204" fill="none"/><circle cx="285" cy="192" r="8" fill="#fff"/><circle cx="285" cy="178" r="7" fill="#fff"/><circle cx="272" cy="187" r="7" fill="#fff"/><circle cx="298" cy="187" r="7" fill="#fff"/><circle cx="277" cy="201" r="7" fill="#fff"/><circle cx="293" cy="201" r="7" fill="#fff"/>'''
coloured=painting.replace('r="7" fill="#fff"','r="7" fill="#e98580"').replace('r="8" fill="#fff"','r="8" fill="#ffd17a"')
wash=seq['sample']['handwash'](2)
plate=seq['plate']
table='<path d="M91 239 H391 V256 H91 Z M116 256 V298 M366 256 V298" fill="#d9b38f"/>'
seated='''<circle cx="156" cy="145" r="29" fill="#f3c8a7"/><path d="M127 137 Q131 106 156 116 Q181 106 185 137" fill="#68585a"/><circle cx="146" cy="145" r="3" fill="#665b59"/><circle cx="166" cy="145" r="3" fill="#665b59"/><path d="M129 180 Q156 160 183 180 L190 230 H124 Z" fill="#f3b9a1"/><path d="M144 229 H188 L205 258 H169 M142 229 V267" fill="none" stroke="#665b59" stroke-width="8"/>'''
scenes={
 'ST003':[child+icon(shoe,267,260,1)+icon(shoe,321,260,1)+'<path d="M173 181 Q216 203 249 243" fill="none" stroke="#f3c8a7" stroke-width="12"/>',seq['scene']['穿鞋'],door+person(180)+adult],
 'ST004':[child+'<rect x="230" y="152" width="120" height="91" fill="#fff"/><path d="M259 258 L333 167" fill="none" stroke="#e9b86d" stroke-width="9"/>',child+painting+'<path d="M177 188 L268 197" fill="none" stroke="#f3c8a7" stroke-width="12"/>',child+coloured+'<path d="M177 188 L268 197" fill="none" stroke="#f3c8a7" stroke-width="12"/>',child+coloured+adult],
 'ST005':[wash,child+table+snack+'<path d="M173 181 Q216 203 251 224" fill="none" stroke="#f3c8a7" stroke-width="12"/>',seated+table+snack+'<path d="M181 189 Q203 165 167 150" fill="none" stroke="#f3c8a7" stroke-width="12"/><circle cx="167" cy="150" r="8" fill="#e6b47b"/>',child+table+plate+'<path d="M174 183 Q230 196 265 237" fill="none" stroke="#f3c8a7" stroke-width="12"/>'],
}
for q in questions:
 if q['id'] not in scenes: continue
 for i,(card,body) in enumerate(zip(q['cards'],scenes[q['id']]),1):
  name=f'{q["id"].lower()}-{i}.svg'; (root/name).write_text(wrap(body),encoding='utf-8')
  manifest['images'][f'story.{q["id"]}.card{i}.v1']={'src':'/assets/images/'+name,'alt':card['description'],'width':480,'height':360,'version':1,'status':'draft'}
path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Registered eleven daily-story frames')
