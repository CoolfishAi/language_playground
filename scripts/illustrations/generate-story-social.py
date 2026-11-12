"""Draw cooperative and personal-narrative story frames."""
from pathlib import Path
import json
import runpy

lib=runpy.run_path('scripts/illustrations/generate-speak-social.py')
wrap,person=lib['wrap'],lib['person']
root=Path('public/assets/images'); path=Path('content/manifest.json')
manifest=json.loads(path.read_text(encoding='utf-8'))
questions=json.loads(Path('content/question-bank/story.json').read_text(encoding='utf-8'))
one=person(145); two=person(315); sad=lib['sad']; car=lib['car']; blocks=lib['blocks']; bubble=lib['small_bubble']
reach='''<path d="M176 171 Q205 185 231 215 M282 171 Q255 185 235 213" fill="none" stroke="#f3c8a7" stroke-width="12"/>'''
castle='''<path d="M189 272 V195 H218 V176 H243 V195 H284 V176 H309 V195 H338 V272 Z" fill="#8cccf2"/><path d="M247 272 V242 Q264 220 281 242 V272" fill="#fff9f1"/><path d="M189 220 H338 M218 195 H309" fill="none"/>'''
response='''<path d="M286 56 H356 Q369 56 369 68 V103 Q369 115 356 115 H333 L320 129 L321 115 H286 Q275 115 275 103 V68 Q275 56 286 56 Z" fill="#fff"/><path d="M302 77 Q307 65 318 76 Q329 65 334 77 Q335 85 318 96 Q301 85 302 77 Z" fill="#e98580"/>'''
clock='''<circle cx="265" cy="111" r="25" fill="#fff"/><path d="M265 95 V111 L276 118" fill="none"/>'''
house='''<path d="M226 170 L289 119 L352 170 V269 H226 Z" fill="#f0d7b6"/><path d="M214 169 L289 108 L364 169" fill="none" stroke="#d79586" stroke-width="12"/><rect x="269" y="209" width="40" height="60" fill="#b7e0f2"/>'''
sun='''<circle cx="365" cy="72" r="25" fill="#ffd17a"/>'''
moon='''<path d="M342 70 Q352 39 375 49 Q354 58 363 80 Q369 91 382 91 Q350 109 342 70 Z" fill="#ffd17a"/>'''
scenes={
 'ST008':[one+two+bubble,one+two+blocks+reach,one+two+castle+reach+'<path d="M235 193 Q264 173 293 193" fill="none" stroke="#78b88b"/>',one+two+castle],
 'ST009':[one+two+car+reach,one+two+car+bubble,one+two+'<g transform="translate(-50 0)">'+car+'</g>'+clock,one+two+'<g transform="translate(35 0)">'+car+'</g>'+'<path d="M209 190 Q265 157 320 190 M310 179 L320 190 L306 193" fill="none" stroke="#78b88b"/>'],
 'ST010':[one+sad,one+sad+bubble,one+sad+'<path d="M176 171 Q211 160 282 170" fill="none" stroke="#f3c8a7" stroke-width="12"/>',one+sad+'<g transform="translate(127 -18) scale(.6)">'+response+'</g>'],
 'ST012':[house+sun+person(125)+person(215,True),lib['slide']+sun+one+two,house+moon+person(125)+person(215,True)+bubble],
}
for q in questions:
 if q['id'] not in scenes: continue
 for i,(card,body) in enumerate(zip(q['cards'],scenes[q['id']]),1):
  name=f'{q["id"].lower()}-{i}.svg'; (root/name).write_text(wrap(body),encoding='utf-8')
  manifest['images'][f'story.{q["id"]}.card{i}.v1']={'src':'/assets/images/'+name,'alt':card['description'],'width':480,'height':360,'version':1,'status':'draft'}
path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Registered fifteen social-story frames')
