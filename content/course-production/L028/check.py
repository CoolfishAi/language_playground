import json, pathlib, xml.etree.ElementTree as ET
root = pathlib.Path.cwd()
q = next(x for x in json.loads((root/'content/question-bank/listen.json').read_text(encoding='utf-8')) if x['id']=='L028')
m = json.loads((root/'content/manifest.json').read_text(encoding='utf-8'))
assert q['status']=='draft' and q['type']=='picture_select' and q['acceptedOptionIds']==['option1']
for i in range(1,4):
    entry=m['images'][f'listen.L028.option{i}.v1']
    assert entry['status']=='draft' and (root/'public'/entry['src'].lstrip('/')).is_file()
    for path in [root/'public'/entry['src'].lstrip('/'), root/f'content/course-production/L028/option{i}-candidate.svg']:
        svg=ET.parse(path).getroot()
        assert svg.attrib['viewBox']=='0 0 480 360'
assert not m['audio'].get(q['prompt']['audioKey'])
print('L028: 题型、答案、draft、原图引用及 3 张候选 SVG 结构通过；题目音频未配置。')
