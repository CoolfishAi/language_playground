"""Generate the first hand-drawn draft illustrations; run from the project root."""
from pathlib import Path
import json

ROOT = Path('public/assets/images')
ROOT.mkdir(parents=True, exist_ok=True)
MANIFEST = Path('content/manifest.json')

def wrap(body):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360">
<rect width="480" height="360" rx="28" fill="#fff9f1"/>
<ellipse cx="240" cy="307" rx="175" ry="24" fill="#e6f5ec"/>
<g stroke="#665b59" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">{body}</g></svg>\n'''

def cat():
    return '''<path d="M325 243 Q390 244 372 181" fill="none" stroke="#d9986a" stroke-width="24"/>
<ellipse cx="240" cy="238" rx="84" ry="70" fill="#efbb87"/><path d="M169 132 L167 78 L207 103 Q240 91 273 103 L313 78 L310 135" fill="#efbb87"/>
<path d="M176 99 L181 123 L198 111 M304 99 L299 123 L282 111" fill="#ed9e9b" stroke="none"/>
<ellipse cx="240" cy="147" rx="82" ry="67" fill="#efbb87"/><ellipse cx="211" cy="145" rx="6" ry="9" fill="#665b59" stroke="none"/><ellipse cx="269" cy="145" rx="6" ry="9" fill="#665b59" stroke="none"/>
<path d="M233 162 L247 162 L240 170 Z" fill="#df8a86"/><path d="M240 170 Q233 181 224 173 M240 170 Q247 181 256 173 M190 164 L153 157 M190 176 L153 180 M290 164 L327 157 M290 176 L327 180" fill="none"/>
<ellipse cx="208" cy="290" rx="27" ry="13" fill="#f8d7b0"/><ellipse cx="272" cy="290" rx="27" ry="13" fill="#f8d7b0"/>'''

def dog():
    return '''<path d="M310 242 Q364 237 369 194" fill="none" stroke="#b78365" stroke-width="22"/><ellipse cx="240" cy="238" rx="80" ry="70" fill="#e7b88f"/>
<ellipse cx="171" cy="141" rx="32" ry="58" transform="rotate(24 171 141)" fill="#a87158"/><ellipse cx="309" cy="141" rx="32" ry="58" transform="rotate(-24 309 141)" fill="#a87158"/>
<ellipse cx="240" cy="147" rx="78" ry="70" fill="#e7b88f"/><ellipse cx="211" cy="143" rx="6" ry="9" fill="#665b59" stroke="none"/><ellipse cx="269" cy="143" rx="6" ry="9" fill="#665b59" stroke="none"/>
<ellipse cx="240" cy="168" rx="26" ry="19" fill="#f7d8b4"/><ellipse cx="240" cy="159" rx="10" ry="7" fill="#665b59"/><path d="M240 167 Q240 179 229 179 M240 167 Q240 179 251 179" fill="none"/>
<ellipse cx="208" cy="290" rx="27" ry="13" fill="#f7d8b4"/><ellipse cx="272" cy="290" rx="27" ry="13" fill="#f7d8b4"/>'''

def rabbit():
    return '''<ellipse cx="240" cy="238" rx="79" ry="70" fill="#f5eee8"/>
<ellipse cx="204" cy="80" rx="21" ry="69" transform="rotate(-12 204 80)" fill="#f5eee8"/><ellipse cx="276" cy="80" rx="21" ry="69" transform="rotate(12 276 80)" fill="#f5eee8"/>
<ellipse cx="204" cy="79" rx="8" ry="48" transform="rotate(-12 204 79)" fill="#eebdc0" stroke="none"/><ellipse cx="276" cy="79" rx="8" ry="48" transform="rotate(12 276 79)" fill="#eebdc0" stroke="none"/>
<ellipse cx="240" cy="148" rx="77" ry="65" fill="#f5eee8"/><ellipse cx="211" cy="145" rx="6" ry="9" fill="#665b59" stroke="none"/><ellipse cx="269" cy="145" rx="6" ry="9" fill="#665b59" stroke="none"/>
<path d="M234 162 L246 162 L240 170 Z" fill="#df8a86"/><path d="M240 170 Q232 180 226 174 M240 170 Q248 180 254 174" fill="none"/>
<ellipse cx="209" cy="290" rx="27" ry="13" fill="#fff"/><ellipse cx="271" cy="290" rx="27" ry="13" fill="#fff"/>'''

def sleeping_cat():
    return '''<rect x="75" y="168" width="330" height="110" rx="27" fill="#8cccf2"/><rect x="95" y="126" width="290" height="100" rx="28" fill="#b7e0f2"/>
<rect x="67" y="204" width="53" height="75" rx="22" fill="#8cccf2"/><rect x="360" y="204" width="53" height="75" rx="22" fill="#8cccf2"/>
<path d="M108 278 L105 296 M373 278 L376 296" fill="none" stroke-width="10"/>
<ellipse cx="250" cy="204" rx="91" ry="42" fill="#efbb87"/><path d="M185 178 L181 146 L209 160 M241 162 L262 146 L260 177" fill="#efbb87"/>
<ellipse cx="221" cy="181" rx="47" ry="36" fill="#efbb87"/><path d="M199 179 Q207 187 215 179 M231 179 Q239 187 247 179 M216 194 Q222 200 229 194" fill="none"/>
<path d="M314 213 Q352 222 339 192" fill="none" stroke="#d9986a" stroke-width="17"/>'''

def handwash(stage):
    base='''<rect x="45" y="63" width="390" height="197" rx="18" fill="#e6f5ec"/><path d="M64 231 H416 V298 H64 Z" fill="#e6c7aa"/><path d="M122 231 Q135 291 240 291 Q345 291 358 231" fill="#f8ffff"/>
<path d="M242 205 V147 Q242 126 220 126 H194" fill="none" stroke="#819ba0" stroke-width="18"/><path d="M191 126 V151" fill="none" stroke="#819ba0" stroke-width="14"/>
<path d="M258 157 H289" fill="none" stroke="#819ba0" stroke-width="13"/><circle cx="289" cy="157" r="10" fill="#a8bfc2"/>'''
    hands='''<path d="M119 204 Q157 189 186 205 L218 221 Q231 230 222 240 Q214 246 201 238 L175 228 Q153 244 124 232 Z" fill="#f3c8a7"/><path d="M335 202 Q298 189 270 205 L238 220 Q225 230 234 239 Q242 246 255 238 L282 228 Q306 244 335 231 Z" fill="#f3c8a7"/>'''
    if stage == 1:
        extra='''<path d="M346 187 Q319 177 301 160" fill="none" stroke="#f3c8a7" stroke-width="23"/><circle cx="295" cy="157" r="12" fill="#f3c8a7"/><path d="M303 139 Q311 128 317 136" fill="none" stroke="#8cccf2"/>'''
    elif stage == 2:
        extra='''<path d="M190 156 V202 M181 168 V192 M199 168 V192" fill="none" stroke="#69b9e1" stroke-width="7"/>'''+hands
    elif stage == 3:
        extra='''<rect x="86" y="154" width="38" height="63" rx="9" fill="#ffd17a"/><path d="M98 154 V144 H122" fill="none"/><circle cx="191" cy="198" r="12" fill="#fff"/><circle cx="215" cy="186" r="15" fill="#fff"/><circle cx="239" cy="198" r="10" fill="#fff"/>'''+hands
    else:
        extra='''<path d="M136 199 Q180 188 224 204 L265 235 Q277 244 265 252 Q252 258 235 247 L201 233 Q168 244 136 229 Z" fill="#f3c8a7"/><path d="M247 211 Q287 192 329 201 L343 232 Q309 249 276 233 Z" fill="#f3c8a7"/><path d="M199 217 Q239 191 275 216 L268 248 Q233 260 206 243 Z" fill="#ffd17a"/><path d="M289 157 L307 157" stroke="#665b59"/>'''
    if stage == 4:
        # Two large sequential vignettes: rinse, then turn off the tap and dry.
        return '<g transform="translate(-13 92) scale(.51)">' + handwash(2) + '</g><g transform="translate(232 92) scale(.51)">' + base + extra + '</g><path d="M231 184 L249 184 M243 177 L250 184 L243 191" fill="none" stroke="#665b59" stroke-width="4"/>'
    return base+extra

ART = {
 'listen.L001.option1.v1': ('l001-cat.svg', '一只坐着的小猫', cat()),
 'listen.L001.option2.v1': ('l001-dog.svg', '一只坐着的小狗', dog()),
 'listen.L001.option3.v1': ('l001-rabbit.svg', '一只坐着的小兔', rabbit()),
 'speak.S001.scene.v1': ('s001-sleeping-cat.svg', '小猫在沙发上睡觉', sleeping_cat()),
 **{f'story.ST001.card{i}.v1': (f'st001-wash-{i}.svg', alt, handwash(i)) for i, alt in enumerate(['打开水龙头','水流下，双手伸向水流','双手搓出洗手液泡沫','擦干双手，水龙头关闭'], 1)}
}
manifest=json.loads(MANIFEST.read_text(encoding='utf-8'))
for key,(name,alt,body) in ART.items():
    (ROOT/name).write_text(wrap(body), encoding='utf-8')
    manifest['images'][key]={'src':f'/assets/images/{name}','alt':alt,'width':480,'height':360,'version':1,'status':'draft'}
MANIFEST.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n', encoding='utf-8')
print(f'Generated {len(ART)} draft images')
