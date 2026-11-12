"""Write local review sheets, explicitly marking missing references."""
from pathlib import Path
import html
import json

root = Path('output/content-review')
root.mkdir(parents=True, exist_ok=True)
images = json.loads(Path('content/manifest.json').read_text(encoding='utf-8'))['images']
for module in ('listen', 'speak', 'story'):
    questions = json.loads(Path(f'content/question-bank/{module}.json').read_text(encoding='utf-8'))
    parts = ['<meta charset="utf-8"><style>body{font:16px Arial;background:#fff9f1;color:#344054}section{display:flex;flex-wrap:wrap;gap:12px;border-bottom:1px solid #ddd;padding-bottom:20px}h2{width:100%}figure{width:180px;margin:0}img,.missing{width:180px;height:135px;object-fit:contain}.missing{background:#eee;display:grid;place-items:center}</style>']
    for q in questions:
        refs = []
        if q.get('sceneImageKey'): refs.append((q['sceneImageKey'], q['title']))
        for option in q.get('options', []):
            if option.get('imageKey'): refs.append((option['imageKey'], option['label']))
            for frame in option.get('frames', []): refs.append((frame['imageKey'], option['label']+'：'+frame['description']))
        for card in q.get('cards', []): refs.append((card['imageKey'], card['description']))
        parts.append('<section><h2>'+html.escape(q['id']+' '+q['prompt']['text'])+'</h2>')
        for key, label in refs:
            entry = images.get(key)
            visual = '<img src="../../public'+html.escape(entry['src'])+'">' if entry else '<div class="missing">未制作</div>'
            parts.append('<figure>'+visual+'<figcaption>'+html.escape(label)+'</figcaption></figure>')
        parts.append('</section>')
    (root / f'{module}.html').write_text(''.join(parts), encoding='utf-8')
