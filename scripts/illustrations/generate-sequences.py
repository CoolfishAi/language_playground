"""Draw each distinct action used in the six listening sequence exercises."""
from pathlib import Path
import json
import runpy

lib=runpy.run_path('scripts/illustrations/generate-actions.py')
wrap, table, book, person, ball = (lib[x] for x in ('wrap','table','book','person','ball'))
sample=runpy.run_path('scripts/illustrations/generate-samples.py')
cat=sample['cat']
handwash=sample['handwash']
root=Path('public/assets/images'); path=Path('content/manifest.json')
manifest=json.loads(path.read_text(encoding='utf-8'))
questions=json.loads(Path('content/question-bank/listen.json').read_text(encoding='utf-8'))

def icon(body,x,y,s=1): return f'<g transform="translate({x} {y}) scale({s})">{body}</g>'
child=person(145)
reach='<path d="M177 170 Q203 171 224 175" fill="none" stroke="#f3c8a7" stroke-width="12"/><circle cx="226" cy="175" r="7" fill="#f3c8a7"/>'
apple='''<path d="M0 -12 Q-22 -29 -30 -5 Q-33 20 -13 27 Q0 21 13 27 Q33 20 30 -5 Q22 -29 0 -12 Z" fill="#e98580"/><path d="M0 -15 Q2 -29 9 -35" fill="none"/>'''
plate='<ellipse cx="265" cy="244" rx="76" ry="19" fill="#f8ffff"/>'
def block(color): return f'<rect x="-27" y="-27" width="54" height="54" rx="4" fill="{color}"/>'
box='<path d="M211 188 H349 L337 270 H223 Z" fill="#e6c7aa"/>'
door='<rect x="250" y="90" width="105" height="210" rx="4" fill="#d9b38f"/><circle cx="332" cy="195" r="5" fill="#ffd17a"/>'
shoe='<path d="M-27 -14 H6 V0 Q18 8 31 11 L31 22 H-27 Z" fill="#8cccf2"/>'
bed='<path d="M80 207 H378 V269 H80 Z" fill="#b7e0f2"/><path d="M80 174 V290 M378 174 V290" fill="none" stroke-width="9"/><path d="M90 206 Q125 167 174 206" fill="#fff"/>'
snack='<ellipse cx="273" cy="235" rx="70" ry="17" fill="#f8ffff"/><path d="M229 226 Q233 190 251 196 Q266 177 282 196 Q306 188 315 226 Z" fill="#e6b47b"/>'
bowl='<path d="M222 222 Q229 267 279 267 Q329 267 336 222 Z" fill="#b7e0f2"/><ellipse cx="279" cy="222" rx="57" ry="12" fill="#f8ffff"/>'
kitten=icon(cat(),275,90,.42)
pitcher='<path d="M177 137 H222 L229 196 H170 Z" fill="#b7e0f2"/><path d="M222 145 Q245 142 241 165 Q238 181 227 177" fill="none"/>'
scene={
 '拿苹果':child+reach+icon(apple,232,175,.9), '拿着苹果':child+reach+icon(apple,232,175,.9),
 '把苹果放进盘子':child+plate+icon(apple,266,220,.75)+'<path d="M177 171 Q220 182 258 208" fill="none" stroke="#f3c8a7" stroke-width="12"/>',
 '拿蓝色积木':child+reach+icon(block('#8cccf2'),235,175), '拿红色积木':child+reach+icon(block('#e98580'),235,175), '拿着红色积木':child+reach+icon(block('#e98580'),235,175),
 '把红色积木放进盒子':child+box+icon(block('#e98580'),280,193,.8)+'<path d="M176 171 Q218 170 255 191" fill="none" stroke="#f3c8a7" stroke-width="12"/><path d="M216 215 H345 L337 270 H223 Z" fill="#e6c7aa"/>',
 '把书放在桌上':table+book(190,130)+person(90)+'<path d="M121 167 Q155 163 194 156" fill="none" stroke="#f3c8a7" stroke-width="12"/>', '书留在桌上':table+book(190,130),
 '拿起球':child+reach+icon(ball,0,-3,1),
 '穿鞋':'''<circle cx="190" cy="134" r="31" fill="#f3c8a7"/><path d="M160 125 Q162 94 190 103 Q218 96 220 125" fill="#68585a"/><path d="M174 166 Q210 160 219 194 L248 225 L217 242 L190 214 L168 231 L139 218 Z" fill="#f3b9a1"/><path d="M213 220 Q230 235 244 250" fill="none" stroke="#f3c8a7" stroke-width="20"/>'''+icon(shoe,259,256,1)+'''<path d="M187 185 Q208 215 240 235 Q247 242 249 249" fill="none" stroke="#f3c8a7" stroke-width="13"/>''',
 '出门':'''<path d="M240 85 H361 V296 H240 Z" fill="#b7e0f2"/><path d="M240 85 L324 105 V282 L240 296 Z" fill="#d9b38f"/><circle cx="306" cy="194" r="5" fill="#ffd17a"/>'''+person(265),
 '睡觉':bed+icon('<circle cx="0" cy="0" r="26" fill="#f3c8a7"/><path d="M-15 0 Q-8 6 -1 0 M6 0 Q13 6 20 0" fill="none"/>',145,207)+ '<path d="M172 210 Q240 190 335 220 V262 H172 Z" fill="#edb6a8"/>',
 '继续睡觉':bed+icon('<circle cx="0" cy="0" r="26" fill="#f3c8a7"/><path d="M-15 0 Q-8 6 -1 0 M6 0 Q13 6 20 0" fill="none"/>',145,207)+ '<path d="M172 210 Q240 190 335 220 V262 H172 Z" fill="#edb6a8"/>',
 '洗手':handwash(2), '擦干双手':handwash(4),
 '吃点心':child+snack+'''<path d="M177 167 Q193 142 152 120" fill="none" stroke="#f3c8a7" stroke-width="12"/><circle cx="151" cy="118" r="9" fill="#e6b47b"/><circle cx="147" cy="117" r="3" fill="#fff9f1" stroke="none"/>''',
 '给小猫倒水':person(95)+kitten+bowl+'<path d="M126 171 Q180 139 224 130" fill="none" stroke="#f3c8a7" stroke-width="12"/>'+icon(pitcher,78,-48,.84)+'<path d="M245 145 Q255 184 267 211" fill="none" stroke="#69b9e1" stroke-width="7"/>',
 '把水碗放在地上':person(95)+kitten+bowl+'<path d="M125 175 Q175 194 229 229" fill="none" stroke="#f3c8a7" stroke-width="12"/><path d="M150 283 H358" fill="none" stroke="#b1c4b5"/>',
 '拿着水碗':child+bowl+'<path d="M176 171 Q208 185 231 216" fill="none" stroke="#f3c8a7" stroke-width="12"/>',
}
files={}
for q in questions[18:24]:
    for option in q['options']:
        for frame in option['frames']:
            description=frame['description']; body=scene[description]
            if description not in files:
                name=f'seq-{len(files)+1:02}.svg'; files[description]=name
                (root/name).write_text(wrap(body),encoding='utf-8')
            manifest['images'][frame['imageKey']]={'src':'/assets/images/'+files[description],'alt':description,'width':480,'height':360,'version':1,'status':'draft'}
path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(f'Registered 36 sequence frames using {len(files)} distinct drawings')
