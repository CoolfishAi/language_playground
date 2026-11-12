"""Build an adult review index for listen/speak drafts, without modifying the bank."""
from html import escape
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / 'content/course-production'
manifest = json.loads((ROOT / 'content/manifest.json').read_text(encoding='utf-8'))

def references(question):
    keys = []
    if question.get('sceneImageKey'):
        keys.append(question['sceneImageKey'])
    for option in question.get('options', []):
        if option.get('imageKey'):
            keys.append(option['imageKey'])
        for frame in option.get('frames', []):
            keys.append(frame['imageKey'])
    return list(dict.fromkeys(keys))

def image(src, alt, caption):
    return f'<figure><img loading="lazy" src="{escape(src, quote=True)}" alt="{escape(alt, quote=True)}"><figcaption>{escape(caption)}</figcaption></figure>'

parts = []
count = 0
for module, label in [('listen', '听一听'), ('speak', '说一说')]:
    questions = json.loads((ROOT / f'content/question-bank/{module}.json').read_text(encoding='utf-8'))
    parts.append(f'<h2 id="{module}">{label}</h2>')
    for q in questions:
        count += 1
        course = OUTPUT / q['id']
        drafts = [course / name for name in ('README.md', 'course.md', 'review.md', '课程审阅稿.md')]
        readme = next((draft for draft in drafts if draft.is_file()), None)
        link = f'<a href="{q["id"]}/{escape(readme.name, quote=True)}">查看课程审阅稿</a>' if readme else '课程审阅稿制作中'
        current = []
        for key in references(q):
            entry = manifest['images'].get(key)
            if entry:
                src = '../../public' + entry['src']
                current.append(image(src, entry['alt'], key))
            else:
                current.append(f'<p>未登记图片：{escape(key)}</p>')
        candidate = []
        if course.is_dir():
            images = list(course.glob('*.svg')) + list(course.glob('*candidate*.png'))
            for item in sorted(images):
                candidate.append(image(f'{q["id"]}/{item.name}', f'{q["title"]}候选图 {item.stem}', item.name))
        proposed = ''.join(candidate) if candidate else '<p>未提供独立候选图；请查看审阅稿。</p>'
        parts.append(f'<section id="{q["id"]}"><h3>{escape(q["id"])} · {escape(q["title"])}</h3><p>{link} · {escape(q["type"])} · L{q["difficulty"]} · {escape(q["status"])}</p><p>现有任务：{escape(q["prompt"]["text"])}</p><h4>题库当前图片</h4><div class="grid">{"".join(current) or "<p>本题没有图片引用。</p>"}</div><h4>独立候选图</h4><div class="grid">{proposed}</div></section>')

page = '''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>听说课程审阅</title><style>body{font-family:system-ui,sans-serif;color:#403633;background:#faf5ed;max-width:1200px;margin:auto;padding:1rem}section{background:#fff;border-radius:1rem;padding:1rem;margin:1.5rem 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:1rem}figure{margin:0}img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:contain;background:#faf5ed;border-radius:.75rem}figcaption{font-size:.85rem;overflow-wrap:anywhere;padding:.4rem}a{color:#79543b}nav{display:flex;gap:1rem}</style></head><body><h1>听一听与说一说 · 内容审阅</h1><p>供成人对照题库现图和独立候选图。所有内容均为草稿；候选图不代表已接入、审核或发布。重新运行脚本可更新本页。</p><nav><a href="#listen">听一听</a><a href="#speak">说一说</a><a href="index.html">故事课程</a></nav>''' + ''.join(parts) + '</body></html>'
OUTPUT.mkdir(parents=True, exist_ok=True)
(OUTPUT / 'listen-speak-review.html').write_text(page, encoding='utf-8')
print(f'Built listen/speak review for {count} exercises')
