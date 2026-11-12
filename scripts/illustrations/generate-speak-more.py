"""Create concrete speaking scenes S007–S012."""
from pathlib import Path
import json
import runpy

daily=runpy.run_path('scripts/illustrations/generate-story-daily.py')
speak=runpy.run_path('scripts/illustrations/generate-speak-scenes.py')
wrap=daily['wrap']; person=daily['person']; icon=daily['icon']
root=Path('public/assets/images'); path=Path('content/manifest.json')
manifest=json.loads(path.read_text(encoding='utf-8'))
questions=json.loads(Path('content/question-bank/speak.json').read_text(encoding='utf-8'))
child=person(145); table=daily['table']; tree=speak['tree']; apple=daily['seq']['apple']
grass='''<path d="M75 291 H405 M125 286 L119 271 M135 286 L142 274 M347 286 L341 272 M355 286 L363 273" fill="none" stroke="#78b88b"/>'''
chair='''<path d="M235 118 H355 V222 H235 Z M224 221 H367 V238 H224 Z M241 238 V288 M350 238 V288" fill="#e3c1a1"/>'''
ball='''<circle cx="296" cy="267" r="24" fill="#e98580"/><path d="M281 250 Q295 267 281 284" fill="none" stroke="#fff9f1"/>'''
cat_drink=speak['lib']['cat_eat'].replace('fill="#b48767"','fill="#8cccf2"')
scenes={
 'S007':'''<path d="M103 170 V247 H196 M113 247 V285 M187 247 V285" fill="none" stroke="#d9b38f" stroke-width="12"/><circle cx="144" cy="126" r="30" fill="#f3c8a7"/><path d="M114 118 Q117 86 144 96 Q171 86 174 118" fill="#68585a"/><circle cx="153" cy="126" r="3" fill="#665b59"/><path d="M119 163 Q144 150 169 163 L178 211 H116 Z" fill="#f3b9a1"/><path d="M132 211 H179 L199 235 H166 L164 276" fill="none" stroke="#665b59" stroke-width="9"/><path d="M223 211 H391 V227 H223 Z M242 227 V288 M371 227 V288" fill="#d9b38f"/>'''+icon(apple,164,140,.48)+'<path d="M168 174 Q193 158 169 142" fill="none" stroke="#f3c8a7" stroke-width="12"/>',
 'S008':tree+grass+speak['dogrun'].replace('<circle cx="374" cy="224" r="28" fill="#e98580"/><path d="M357 204 Q375 224 357 244" fill="none" stroke="#fff9f1"/>',''),
 'S009':daily['scenes']['ST004'][2],
 'S010':speak['scenes']['S006'],
 'S011':cat_drink,
 'S012':child+chair+ball+'<circle cx="187" cy="132" r="5" fill="#665b59"/><path d="M178 165 Q207 177 230 205" fill="none" stroke="#f3c8a7" stroke-width="12"/>',
}
for q in questions:
 if q['id'] not in scenes: continue
 name=q['id'].lower()+'-scene.svg'; (root/name).write_text(wrap(scenes[q['id']]),encoding='utf-8')
 manifest['images'][f'speak.{q["id"]}.scene.v1']={'src':'/assets/images/'+name,'alt':q['title'],'width':480,'height':360,'version':1,'status':'draft'}
path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Registered six speaking scenes')
