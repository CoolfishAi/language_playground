"""Create scene-specific discussion and dialogue drafts S013–S024."""
from pathlib import Path
import json
import runpy

lib=runpy.run_path('scripts/illustrations/generate-story-objects.py')
wrap,person,icon=lib['wrap'],lib['person'],lib['icon']
root=Path('public/assets/images'); path=Path('content/manifest.json')
manifest=json.loads(path.read_text(encoding='utf-8'))
questions=json.loads(Path('content/question-bank/speak.json').read_text(encoding='utf-8'))
one=person(145); two=person(315)
slide='''<path d="M237 111 V256 M283 111 V165 L356 255 H319 L254 177 V111 Z" fill="#8cccf2"/><path d="M233 128 H286 M236 159 H260 M237 190 H270 M238 222 H289" fill="none"/>'''
blocks='''<rect x="207" y="237" width="37" height="37" fill="#8cccf2"/><rect x="246" y="237" width="37" height="37" fill="#ffd17a"/><rect x="285" y="237" width="37" height="37" fill="#e98580"/><rect x="227" y="198" width="37" height="37" fill="#b7d7ad"/><rect x="266" y="198" width="37" height="37" fill="#c4add9"/>'''
car='''<path d="M220 220 H320 Q335 220 335 239 V251 H205 V239 Q205 220 220 220 Z M235 220 L249 202 H294 L309 220" fill="#8cccf2"/><circle cx="232" cy="253" r="12" fill="#665b59"/><circle cx="308" cy="253" r="12" fill="#665b59"/>'''
sad=person(315).replace('M-8 48 Q0 54 8 48','M-8 53 Q0 46 8 53')
bubble='''<path d="M217 65 H335 Q349 65 349 79 V121 Q349 135 335 135 H266 L244 150 L249 135 H217 Q203 135 203 121 V79 Q203 65 217 65 Z" fill="#fff"/>'''
question='''<path d="M262 85 Q263 75 277 75 Q290 75 290 87 Q290 96 279 101 V107 M279 118 V120" fill="none" stroke="#78b88b" stroke-width="7"/>'''
small_bubble='<g transform="translate(105 -20) scale(.55)">'+bubble+question+'</g>'
fallen='''<g transform="translate(250 212) rotate(75)">'''+person(0)+'''</g>'''
arms='''<path d="M176 171 Q207 184 231 215 M282 171 Q254 185 235 213" fill="none" stroke="#f3c8a7" stroke-width="12"/>'''
scenes={
 'S013':one+slide, 'S014':one+two+slide,
 'S015':one+blocks, 'S016':one+lib['window']+blocks+'<g transform="translate(140 37) scale(.5)">'+lib['rain']+'</g>',
 'S017':one+sad+'<path d="M176 171 Q213 155 279 171" fill="none" stroke="#f3c8a7" stroke-width="12"/>',
 'S018':one+two+small_bubble,
 'S019':person(105)+person(244)+person(365)+blocks,
 'S020':one+two+car+arms,
 'S021':one+two+car+'<circle cx="267" cy="114" r="24" fill="#fff"/><path d="M267 99 V114 L277 120" fill="none"/>',
 'S022':one+two+car+arms+'<path d="M209 190 Q265 157 320 190 M310 179 L320 190 L306 193" fill="none" stroke="#78b88b"/>',
 'S023':one+fallen+'<path d="M176 171 Q203 186 232 207" fill="none" stroke="#f3c8a7" stroke-width="12"/>',
 'S024':one+two+small_bubble,
}
for q in questions:
 if q['id'] not in scenes: continue
 name=q['id'].lower()+'-scene.svg'; (root/name).write_text(wrap(scenes[q['id']]),encoding='utf-8')
 manifest['images'][q['sceneImageKey']]={'src':'/assets/images/'+name,'alt':q['title'],'width':480,'height':360,'version':1,'status':'draft'}
path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Registered twelve social speaking scenes')
