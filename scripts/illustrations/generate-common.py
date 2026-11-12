"""Create reusable, subject-specific draft illustrations for L001–L006."""
from pathlib import Path
import json
import runpy

shared = runpy.run_path('scripts/illustrations/generate-samples.py')
wrap = shared['wrap']
root = Path('public/assets/images')
manifest_path = Path('content/manifest.json')
manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
questions = json.loads(Path('content/question-bank/listen.json').read_text(encoding='utf-8'))

drawings = {
 '小猫': ('l001-cat.svg', None), '小狗': ('l001-dog.svg', None), '小兔': ('l001-rabbit.svg', None),
 '小鸟': ('bird.svg', '''<path d="M169 197 L117 171 L132 218 L174 226" fill="#8cccf2"/><ellipse cx="240" cy="194" rx="82" ry="66" fill="#a9d8ed"/><path d="M218 201 Q240 161 276 192 Q264 225 218 213 Z" fill="#78b9db"/><circle cx="293" cy="165" r="7" fill="#665b59"/><path d="M317 176 L348 188 L318 200 Z" fill="#ffd17a"/><path d="M221 258 L216 289 M256 258 L263 289 M204 291 H228 M252 291 H276" fill="none"/>'''),
 '小鱼': ('fish.svg', '''<path d="M175 180 L112 133 L118 245 L175 211 Z" fill="#ed9d82"/><ellipse cx="237" cy="195" rx="95" ry="63" fill="#f4bb8e"/><path d="M219 135 L249 95 L270 137 M220 254 L249 287 L270 252" fill="#ed9d82"/><path d="M200 176 Q226 195 200 215 M222 169 Q248 195 222 222" fill="none"/><circle cx="288" cy="181" r="7" fill="#665b59"/><path d="M317 206 Q306 214 297 205" fill="none"/>'''),
 '苹果': ('apple.svg', '''<path d="M239 145 Q231 106 255 83" fill="none" stroke-width="11"/><path d="M245 122 Q260 83 299 97 Q282 126 245 122" fill="#78cda9"/><path d="M239 145 C189 111 142 144 150 202 C157 264 193 292 239 277 C285 292 321 264 328 202 C336 144 289 111 239 145 Z" fill="#e98580"/><path d="M177 169 Q166 191 173 211" fill="none" stroke="#f7c7b9" stroke-width="9"/>'''),
 '香蕉': ('banana.svg', '''<path d="M108 143 Q173 258 310 168 Q324 158 331 142 L349 146 Q344 178 319 208 Q191 323 105 180 Q96 164 94 147 Z" fill="#ffd17a"/><path d="M112 166 Q183 260 310 183" fill="none" stroke="#eab45e"/><path d="M95 146 L104 128 L119 137 L112 156 M332 142 L345 128 L356 139 L349 150" fill="#9b785e"/>'''),
 '橘子': ('orange.svg', '''<circle cx="240" cy="203" r="88" fill="#f4a96d"/><path d="M237 115 Q241 95 255 86" fill="none" stroke-width="9"/><path d="M245 112 Q260 81 295 95 Q279 119 245 112" fill="#78cda9"/><path d="M184 173 Q176 191 178 207" fill="none" stroke="#ffd6a4" stroke-width="9"/>'''),
 '梨子': ('pear.svg', '''<path d="M241 111 Q242 91 254 78" fill="none" stroke-width="9"/><path d="M240 128 C206 123 206 159 192 179 C144 230 169 291 240 291 C311 291 336 230 288 179 C274 159 274 123 240 128 Z" fill="#c6d88d"/><path d="M239 120 Q261 91 288 106 Q267 127 239 120" fill="#78cda9"/><path d="M192 214 Q185 235 194 251" fill="none" stroke="#eef3bd" stroke-width="9"/>'''),
 '葡萄': ('grapes.svg', '''<path d="M240 120 Q239 98 258 83" fill="none" stroke-width="9"/><path d="M241 121 Q261 86 294 98 Q277 124 241 121" fill="#78cda9"/><g fill="#ad91c5"><circle cx="203" cy="151" r="24"/><circle cx="239" cy="151" r="24"/><circle cx="275" cy="151" r="24"/><circle cx="215" cy="187" r="24"/><circle cx="252" cy="187" r="24"/><circle cx="228" cy="223" r="24"/><circle cx="265" cy="223" r="24"/><circle cx="246" cy="259" r="24"/></g>'''),
 '杯子': ('cup.svg', '''<path d="M292 163 H322 Q350 163 350 189 Q350 218 319 218 H301" fill="none" stroke="#8abbd5" stroke-width="16"/><path d="M145 140 H304 L293 262 Q291 283 269 284 H180 Q158 283 156 262 Z" fill="#b7e0f2"/><path d="M145 140 Q224 158 304 140" fill="#e6f5ec"/>'''),
 '碗': ('bowl.svg', '''<path d="M122 176 Q133 279 240 282 Q347 279 358 176 Z" fill="#b7e0f2"/><ellipse cx="240" cy="176" rx="118" ry="27" fill="#f8ffff"/><path d="M200 282 H280" fill="none" stroke-width="9"/>'''),
 '盘子': ('plate.svg', '''<ellipse cx="240" cy="206" rx="145" ry="64" fill="#b7e0f2"/><ellipse cx="240" cy="197" rx="125" ry="48" fill="#f8ffff"/><ellipse cx="240" cy="197" rx="89" ry="28" fill="#fff9f1"/>'''),
}
for label, (filename, body) in drawings.items():
    if body is not None:
        (root / filename).write_text(wrap(body), encoding='utf-8')
for question in questions[:6]:
    for option in question['options']:
        filename, _ = drawings[option['label']]
        manifest['images'][option['imageKey']] = {'src': '/assets/images/' + filename, 'alt': option['label'], 'width': 480, 'height': 360, 'version': 1, 'status': 'draft'}
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('Registered 18 common-object option references')
