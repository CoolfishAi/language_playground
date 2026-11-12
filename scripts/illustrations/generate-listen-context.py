"""Draw the individual life and social options L025–L030."""
from pathlib import Path
import json
import runpy

lib=runpy.run_path('scripts/illustrations/generate-speak-social.py')
wrap,person=lib['wrap'],lib['person']
root=Path('public/assets/images'); path=Path('content/manifest.json')
manifest=json.loads(path.read_text(encoding='utf-8'))
questions=json.loads(Path('content/question-bank/listen.json').read_text(encoding='utf-8'))
one=person(145); two=person(315); adult=person(310,True)
umbrella=lib['lib']['umbrella']; rain=lib['lib']['rain']
sun='<circle cx="340" cy="82" r="36" fill="#ffd17a"/><path d="M340 27 V38 M340 126 V138 M285 82 H296 M384 82 H396" fill="none" stroke="#ffd17a" stroke-width="8"/>'
hot=one+sun+'<path d="M207 104 Q219 115 210 128 M218 98 Q232 115 221 133" fill="none" stroke="#e98580"/>'
cat=lib['lib']['lib']['speak']['lib']['cat_eat']+'''<ellipse cx="309" cy="228" rx="42" ry="9" fill="#b48767"/><circle cx="284" cy="226" r="5" fill="#8d614b"/><circle cx="298" cy="231" r="5" fill="#8d614b"/><circle cx="312" cy="225" r="5" fill="#8d614b"/><circle cx="326" cy="231" r="5" fill="#8d614b"/><circle cx="337" cy="226" r="5" fill="#8d614b"/>'''
cat_sleep=lib['lib']['lib']['speak']['lib']['cat_sleep']
swim='''<path d="M80 235 Q120 218 160 235 T240 235 T320 235 T400 235 V290 H80 Z" fill="#b7e0f2"/><path d="M182 219 L181 179 L209 194 L235 179 L239 219" fill="#efbb87"/><ellipse cx="210" cy="218" rx="40" ry="31" fill="#efbb87"/><path d="M196 216 Q201 220 206 216 M216 216 Q221 220 226 216" fill="none"/>'''
spill='''<path d="M220 215 Q265 201 321 225 Q333 234 307 242 H208 Q190 232 220 215 Z" fill="#b7e0f2"/><path d="M238 190 L277 180 L287 211 L245 221 Z" fill="#f8ffff"/>'''
wipe=one+spill+'<path d="M176 171 Q211 183 247 216" fill="none" stroke="#f3c8a7" stroke-width="12"/><path d="M231 220 L269 213 L279 228 L239 234 Z" fill="#ffd17a"/>'
pour=one+spill+'<path d="M232 140 H278 L283 197 H228 Z" fill="#b7e0f2"/><path d="M278 154 Q295 174 272 202" fill="none" stroke="#69b9e1" stroke-width="7"/>'
running='''<circle cx="189" cy="127" r="28" fill="#f3c8a7"/><path d="M164 154 L208 161 L225 207 L176 205 Z" fill="#f3b9a1"/><path d="M177 205 L144 241 M206 206 L244 245 M169 170 L142 188 M210 170 L239 158" fill="none" stroke="#665b59" stroke-width="9"/>'''
teacher=adult+'<rect x="290" y="150" width="35" height="28" rx="4" fill="#fff"/><path d="M300 164 H316 M308 157 V171" fill="none" stroke="#78b88b"/>'
classroom='''<rect x="60" y="48" width="100" height="63" rx="5" fill="#b7d7ad"/><path d="M72 63 H145 M72 76 H130 M72 89 H138" fill="none" stroke="#fff9f1"/>'''
fallen=lib['fallen']; car=lib['car']; bubble=lib['small_bubble']
laugh=two+'<path d="M339 102 Q355 112 342 120 M347 89 Q366 103 353 122" fill="none" stroke="#e7b96d" stroke-width="6"/>'
reach='''<path d="M176 171 Q204 184 232 214 M282 171 Q255 185 237 214" fill="none" stroke="#f3c8a7" stroke-width="12"/>'''
angry=one+two+car+'<path d="M202 100 L219 86 L223 101 L241 98 L231 112 L241 124 L222 121 L216 135 L210 120 L197 119 L205 108 Z" fill="#ffd17a"/>'
scenes=[
 ['<g transform="translate(-120 0)">'+rain+umbrella+'</g>'+one+'<path d="M175 171 Q165 182 150 201" fill="none" stroke="#f3c8a7" stroke-width="12"/>',hot,sun+'<g transform="translate(-120 0)">'+umbrella+'</g>'+one+'<path d="M175 171 Q165 182 150 201" fill="none" stroke="#f3c8a7" stroke-width="12"/>'],
 [cat,cat_sleep,swim],
 [wipe,pour,running+spill],
 [classroom+one+teacher+bubble,one+adult+reach,running],
 [one+fallen+teacher+bubble,laugh+fallen,person(95)+fallen],
 [one+two+car+bubble,one+two+car+reach,angry],
]
for q,variants in zip(questions[24:30],scenes):
 for i,(option,body) in enumerate(zip(q['options'],variants),1):
  name=f'{q["id"].lower()}-{i}.svg';(root/name).write_text(wrap(body),encoding='utf-8')
  manifest['images'][option['imageKey']]={'src':'/assets/images/'+name,'alt':option['label'],'width':480,'height':360,'version':1,'status':'draft'}
path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Registered eighteen life and social options')
