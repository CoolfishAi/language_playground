"""Draw connected rain, lost-ball, and backpack story frames."""
from pathlib import Path
import json
import runpy

lib=runpy.run_path('scripts/illustrations/generate-speak-more.py')
wrap,person,icon=lib['wrap'],lib['person'],lib['icon']
root=Path('public/assets/images'); path=Path('content/manifest.json')
manifest=json.loads(path.read_text(encoding='utf-8'))
questions=json.loads(Path('content/question-bank/story.json').read_text(encoding='utf-8'))
child=person(139); adult=person(318,True)
rain='''<path d="M244 82 Q266 49 294 78 Q325 62 342 94 Q375 94 373 118 H236 Q220 97 244 82 Z" fill="#cbdbe2"/><path d="M249 130 L239 155 M282 130 L272 155 M315 130 L305 155 M348 130 L338 155" stroke="#8cccf2"/>'''
window='''<rect x="246" y="76" width="150" height="124" fill="#f8ffff"/><path d="M321 76 V200 M246 139 H396" fill="none"/>'''
umbrella='''<path d="M207 130 Q269 38 332 130 Q310 117 290 130 Q270 117 250 130 Q229 117 207 130 Z" fill="#e98580"/><path d="M270 130 V226 Q270 246 254 239" fill="none" stroke-width="8"/>'''
closed='''<path d="M291 130 L313 250 L291 242 L272 250 Z" fill="#e98580"/><path d="M291 130 V108 Q291 95 277 102" fill="none"/>'''
chair=lib['chair']; ball=lib['ball']
box='''<path d="M230 212 H357 L343 282 H244 Z" fill="#e6c7aa"/>'''
bag='''<path d="M230 162 Q230 111 294 111 Q358 111 358 162 V275 H230 Z" fill="#d4b6df"/><path d="M242 203 H346 V261 H242 Z" fill="#e6cae9"/><path d="M270 111 Q271 91 294 91 Q317 91 318 111" fill="none"/>'''
book='<path d="M-32 -29 H26 V29 H-32 Z" fill="#8cccf2"/><path d="M-22 -19 H16 M-22 -8 H16" fill="none"/>'
cup='<path d="M-18 -27 H18 L15 28 H-15 Z" fill="#b7e0f2"/>'
scenes={
 'ST006':[child+window+'<g transform="translate(135 37) scale(.55)">'+rain+'</g>',child+umbrella+'<path d="M168 181 Q221 176 259 210" fill="none" stroke="#f3c8a7" stroke-width="12"/>',rain+'<g transform="translate(0 -45)">'+umbrella+'</g>'+person(242)+person(304,True),child+adult+closed],
 'ST007':[child+chair+'<path d="M187 104 Q202 83 218 97 Q232 109 214 122 L211 135 M211 147 V150" fill="none" stroke="#8cccf2" stroke-width="8"/>',chair+child+adult,child+chair+ball,child+icon(ball,0,-65,1)+box+'<path d="M168 182 Q216 190 264 221" fill="none" stroke="#f3c8a7" stroke-width="12"/>'],
 'ST011':[child+bag+icon(book,255,179,.55)+icon(cup,327,178,.55),child+bag+icon(book,277,174,.7)+'<path d="M170 182 Q211 177 254 174" fill="none" stroke="#f3c8a7" stroke-width="12"/>',child+bag+icon(cup,309,175,.8)+'<path d="M170 182 Q232 163 294 173" fill="none" stroke="#f3c8a7" stroke-width="12"/>',child+bag+'<path d="M239 166 H350 M168 182 Q205 179 240 166" fill="none" stroke="#f3c8a7" stroke-width="12"/>'],
}
for q in questions:
 if q['id'] not in scenes: continue
 for i,(card,body) in enumerate(zip(q['cards'],scenes[q['id']]),1):
  name=f'{q["id"].lower()}-{i}.svg'; (root/name).write_text(wrap(body),encoding='utf-8')
  manifest['images'][f'story.{q["id"]}.card{i}.v1']={'src':'/assets/images/'+name,'alt':card['description'],'width':480,'height':360,'version':1,'status':'draft'}
path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Registered twelve rain, search, and backpack frames')
