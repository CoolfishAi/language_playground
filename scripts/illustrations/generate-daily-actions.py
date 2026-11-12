"""Draw daily activities for listening exercises L007–L010."""
from pathlib import Path
import json
import runpy

lib=runpy.run_path('scripts/illustrations/generate-actions.py')
sample=runpy.run_path('scripts/illustrations/generate-samples.py')
wrap,person=lib['wrap'],lib['person']
root=Path('public/assets/images'); path=Path('content/manifest.json')
manifest=json.loads(path.read_text(encoding='utf-8'))
questions=json.loads(Path('content/question-bank/listen.json').read_text(encoding='utf-8'))
child=person(160,True)
sink='''<path d="M235 217 H385 Q375 282 309 282 Q245 282 235 217 Z" fill="#f8ffff"/><path d="M310 207 V153 Q310 132 286 132 H268 V153" fill="none" stroke="#819ba0" stroke-width="15"/>'''
brush='''<path d="M208 119 L247 130" fill="none" stroke="#8cccf2" stroke-width="9"/><path d="M245 122 V139 M251 123 V139" fill="none" stroke="#fff" stroke-width="5"/><path d="M190 172 Q225 157 240 132" fill="none" stroke="#f3c8a7" stroke-width="13"/>'''
wash=child+sink+'''<path d="M268 155 V200 M260 166 V192 M276 166 V192" fill="none" stroke="#69b9e1" stroke-width="6"/><path d="M188 177 Q221 182 262 204 M190 191 Q224 204 267 211" fill="none" stroke="#f3c8a7" stroke-width="12"/><circle cx="265" cy="206" r="8" fill="#f3c8a7"/><circle cx="270" cy="212" r="8" fill="#f3c8a7"/>'''
eating='''<path d="M190 170 Q225 148 199 123" fill="none" stroke="#f3c8a7" stroke-width="13"/><circle cx="197" cy="121" r="9" fill="#e6b47b"/><ellipse cx="298" cy="247" rx="65" ry="15" fill="#f8ffff"/><path d="M260 238 Q277 206 296 226 Q314 208 333 238 Z" fill="#e6b47b"/>'''
facewash='''<path d="M190 170 Q219 152 199 128 M134 170 Q107 151 132 128" fill="none" stroke="#f3c8a7" stroke-width="15"/><path d="M216 104 Q227 112 218 119 M104 104 Q95 112 104 119" fill="none" stroke="#69b9e1"/>'''
rope='''<path d="M102 192 Q70 35 160 44 Q250 35 218 192 Q197 306 160 306 Q123 306 102 192" fill="none" stroke="#8cccf2" stroke-width="8"/><circle cx="160" cy="110" r="34" fill="#f3c8a7"/><path d="M127 100 Q130 64 160 75 Q190 64 193 100" fill="#68585a"/><circle cx="149" cy="110" r="3" fill="#665b59"/><circle cx="171" cy="110" r="3" fill="#665b59"/><path d="M-1 0" fill="none"/><path d="M132 158 Q160 139 188 158 L196 220 H124 Z" fill="#f3b9a1"/><path d="M132 168 L103 195 M188 168 L217 195 M144 220 L135 239 L147 249 M176 220 L186 239 L174 249" fill="none" stroke="#665b59" stroke-width="8"/>'''
book='''<path d="M210 152 Q242 143 273 152 V203 Q242 193 210 203 Z M273 152 Q304 143 336 152 V203 Q305 193 273 203 Z" fill="#b7e0f2"/><path d="M190 171 Q208 170 218 181" fill="none" stroke="#f3c8a7" stroke-width="12"/>'''
paint='''<rect x="242" y="126" width="103" height="101" fill="#fff"/><path d="M284 199 V171 M271 168 Q284 148 297 168 Q284 179 271 168" fill="#e98580"/><path d="M190 172 L260 196 L286 169" fill="none" stroke="#a87961" stroke-width="7"/>'''
cat=sample['cat']()
cat_sleep=sample['sleeping_cat']()
cat_run='''<path d="M148 179 Q99 180 104 140" fill="none" stroke="#d9986a" stroke-width="17"/><ellipse cx="215" cy="189" rx="77" ry="48" fill="#efbb87"/><path d="M168 215 L130 252 M200 222 L170 265 M251 218 L286 249 M264 207 L313 221" fill="none" stroke="#d9986a" stroke-width="17"/><path d="M257 157 L258 119 L286 135 L316 119 L323 160" fill="#efbb87"/><ellipse cx="291" cy="162" rx="44" ry="37" fill="#efbb87"/><circle cx="278" cy="159" r="4" fill="#665b59"/><circle cx="306" cy="159" r="4" fill="#665b59"/><path d="M286 173 Q292 178 298 173" fill="none"/><path d="M62 192 H112 M73 210 H121 M60 229 H109" fill="none" stroke="#b0c6bb"/>'''
cat_eat='''<path d="M137 200 Q92 197 96 166" fill="none" stroke="#d9986a" stroke-width="17"/><ellipse cx="188" cy="212" rx="70" ry="48" fill="#efbb87"/><path d="M168 245 V270 M210 245 V270" stroke="#d9986a" stroke-width="17"/><path d="M231 195 L229 161 L255 176 L281 162 L287 205" fill="#efbb87"/><ellipse cx="259" cy="205" rx="42" ry="35" fill="#efbb87"/><path d="M246 204 Q251 209 256 204 M268 204 Q273 209 278 204 M252 222 Q259 228 266 222" fill="none"/><path d="M260 230 Q268 276 309 276 Q350 276 358 230 Z" fill="#b7e0f2"/><ellipse cx="309" cy="230" rx="49" ry="12" fill="#f8ffff"/><circle cx="294" cy="228" r="5" fill="#b48767"/><circle cx="315" cy="230" r="5" fill="#b48767"/>'''
cat_food=cat_eat+'''<ellipse cx="309" cy="228" rx="42" ry="9" fill="#b48767"/><circle cx="284" cy="226" r="5" fill="#8d614b"/><circle cx="298" cy="231" r="5" fill="#8d614b"/><circle cx="312" cy="225" r="5" fill="#8d614b"/><circle cx="326" cy="231" r="5" fill="#8d614b"/><circle cx="337" cy="226" r="5" fill="#8d614b"/>'''
scenes=[
 [child+sink+brush,wash,child+eating],
 [cat_sleep,cat_run,cat_food],
 [rope,child+book,child+paint],
 [wash,child+sink+brush,child+facewash],
]
for q, variants in zip(questions[6:10],scenes):
 for i,(option,body) in enumerate(zip(q['options'],variants),1):
  name=f'{q["id"].lower()}-{i}.svg'; (root/name).write_text(wrap(body),encoding='utf-8')
  manifest['images'][f'listen.{q["id"]}.option{i}.v1']={'src':'/assets/images/'+name,'alt':option['label'],'width':480,'height':360,'version':1,'status':'draft'}
path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Registered twelve daily-action option references')
