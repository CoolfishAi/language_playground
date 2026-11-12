"""Generate the four coherent planting scenes for ST002."""
from pathlib import Path
import json
import runpy

lib=runpy.run_path('scripts/illustrations/generate-actions.py')
wrap, person = lib['wrap'], lib['person']
root=Path('public/assets/images'); path=Path('content/manifest.json')
manifest=json.loads(path.read_text(encoding='utf-8'))
q=json.loads(Path('content/question-bank/story.json').read_text(encoding='utf-8'))[1]
child=person(139)
pot='<path d="M225 218 H350 L332 291 H243 Z" fill="#d9a17c"/><path d="M220 213 H355 V230 H220 Z" fill="#e4b193"/>'
soil='<ellipse cx="287" cy="216" rx="63" ry="12" fill="#a97659"/>'
seed='<ellipse cx="287" cy="209" rx="8" ry="5" fill="#765843"/>'
watering='''<path d="M319 137 H359 V184 H319 Z" fill="#8cccf2"/><path d="M319 145 Q298 143 303 165 Q306 177 319 174 M359 157 L382 146 L386 155 L359 171" fill="none"/><path d="M380 160 Q365 184 350 205" fill="none" stroke="#69b9e1" stroke-width="7"/>'''
plant='''<path d="M287 213 V169" fill="none" stroke="#78b88b" stroke-width="8"/><path d="M287 188 Q264 155 247 174 Q258 194 287 188 M287 183 Q311 151 329 166 Q318 187 287 183" fill="#78cda9"/>'''
time_passing='''<rect x="345" y="48" width="77" height="59" rx="6" fill="#fff"/><path d="M345 65 H422 M356 47 V57 M409 47 V57" fill="none"/><circle cx="360" cy="77" r="4" fill="#ffd17a"/><circle cx="378" cy="77" r="4" fill="#ffd17a"/><circle cx="396" cy="77" r="4" fill="#ffd17a"/><circle cx="360" cy="94" r="4" fill="#ffd17a"/><circle cx="378" cy="94" r="4" fill="#ffd17a"/><circle cx="396" cy="94" r="4" fill="#ffd17a"/>'''
scenes=[child+pot+soil,child+pot+soil+seed+'<path d="M171 189 Q227 175 279 201" fill="none" stroke="#f3c8a7" stroke-width="13"/>',child+pot+soil+'<path d="M171 183 Q237 150 308 153" fill="none" stroke="#f3c8a7" stroke-width="13"/>'+watering,child+pot+soil+plant+time_passing]
for i,(card,body) in enumerate(zip(q['cards'],scenes),1):
 name=f'st002-plant-{i}.svg'; (root/name).write_text(wrap(body),encoding='utf-8')
 # This generator reconstructs the original v1 assets; newer draft references
 # must not be silently overwritten when the question uses a later image key.
 manifest['images'][f'story.ST002.card{i}.v1']={'src':'/assets/images/'+name,'alt':card['description'],'width':480,'height':360,'version':1,'status':'draft'}
path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Registered four planting frames')
