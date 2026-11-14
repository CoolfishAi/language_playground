import Link from '@/components/navigation/link';
import rawDemo from '../../../public/content/demo.json';
import { parseDemoBundle } from '@/lib/content/demo-bundle';
import { DemoCourseLinks } from '@/features/child-app/demo-courses';
const demo = parseDemoBundle(rawDemo);
import { CharacterIllustration, characterCatalog, type CharacterPose } from '@/components/characters';
import { ResponsiveContainer } from '@/components/ui';
import { AnimalLibrary } from './animals';
import { PeopleLibrary } from './people';
import { SceneLibrary } from './scenes';
const poses: Array<{ id: CharacterPose; title: string }> = [
 { id: 'portrait', title: '默认人物' }, { id: 'wash-start', title: '打开水龙头' },
 { id: 'wash-wet', title: '打湿双手' }, { id: 'wash-soap', title: '搓手起泡' }, { id: 'wash-finish', title: '冲洗、关水、擦干' },
 { id: 'jump-rope', title: '公园跳绳' }, { id: 'read-book', title: '公园看书' }, { id: 'draw-picture', title: '公园画画' },
 { id: 'shoes-ready', title: '准备鞋子' }, { id: 'shoes-on', title: '穿好鞋子' }, { id: 'go-out', title: '和妈妈出门' },
];
export function CharacterLibrary(): React.JSX.Element {
 const girl = characterCatalog.characters[characterCatalog.defaultChild];
 return <main><ResponsiveContainer className="py-8"><nav className="flex flex-wrap gap-6 mb-8"><Link className="inline-flex min-h-12 items-center underline" href="/demo/child">返回演示首页</Link><Link className="inline-flex min-h-12 items-center underline" href="/demo/child/module/story">试试讲故事</Link><Link className="inline-flex min-h-12 items-center underline" href="#animals">动物角色</Link><Link className="inline-flex min-h-12 items-center underline" href="#family">家庭成员</Link><Link className="inline-flex min-h-12 items-center underline" href="#kindergarten">幼儿园角色</Link><Link className="inline-flex min-h-12 items-center underline" href="#scenes">家庭互动场景</Link><Link className="inline-flex min-h-12 items-center underline" href="#ui-art">全局 UI 插画</Link></nav><h1 className="text-3xl font-bold">人物与插画 UI 库</h1><p className="my-4 text-lg">默认人物：6 岁女孩。后续儿童人物沿用同一份角色设定，保持发型、衣服和画风一致。</p><section aria-label="角色设定" className="rounded-3xl bg-white p-6 mb-8 shadow-sm"><h2 className="text-xl font-bold">{girl.name}</h2><ul className="list-disc pl-6 my-3">{girl.traits.map(trait => <li key={trait}>{trait}</li>)}</ul><p>温暖的漫画绘本风格，主体清楚、背景简洁。当前素材供草稿演示使用，仍待正式内容审核。</p></section><AnimalLibrary /><details className="my-8"><summary className="min-h-12 cursor-pointer py-3 text-xl font-bold">查看全部 {demo.questions.length} 个主题</summary><DemoCourseLinks questions={demo.questions} /></details><PeopleLibrary group="family" /><PeopleLibrary group="kindergarten" /><SceneLibrary group="family" /><SceneLibrary group="ui" /><section aria-label="角色姿态" className="grid gap-6 sm:grid-cols-2">{poses.map(pose => <figure key={pose.id} className="rounded-3xl bg-white p-4 shadow-sm"><CharacterIllustration pose={pose.id} className="w-full h-auto rounded-2xl" /><figcaption className="p-3 text-lg font-bold">{pose.title}</figcaption></figure>)}</section><section className="my-8"><h2 className="text-xl font-bold mb-3">组件用法</h2><pre className="overflow-x-auto rounded-2xl bg-white p-4 text-sm"><code>{'<CharacterIllustration />\n<CharacterIllustration pose="wash-soap" />\n<CharacterIllustration decorative />\n<CharacterIllustration characterId="animal-cat" />\n<CharacterIllustration characterId="animal-cat" pose="sleeping" />\n<CharacterIllustration characterId="animal-dog" />\n<CharacterIllustration characterId="animal-rabbit" />\n<CharacterIllustration characterId="family-sister" />\n<CharacterIllustration characterId="family-brother" />\n<CharacterIllustration characterId="kindergarten-teacher" />'}</code></pre><p className="mt-3">人物规范与生成提示词见项目文档 CHARACTERS.md。默认参数展示女孩；家长使用 <code>characterId=&quot;parent-mother&quot;</code>；装饰图不重复朗读。</p></section></ResponsiveContainer></main>;
}
