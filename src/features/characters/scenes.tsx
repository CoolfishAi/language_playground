import { AppIllustration, illustrationIds, illustrationLibrary } from '@/components/illustrations';

export function SceneLibrary({ group }: { group: 'family' | 'ui' }): React.JSX.Element {
 const title = group === 'family' ? '家庭互动场景' : '全局 UI 插画';
 return <section id={group === 'family' ? 'scenes' : 'ui-art'} aria-label={title} className="my-10 scroll-mt-6">
  <h2 className="text-2xl font-bold mb-3">{title}</h2>
  <p className="mb-5">{group === 'family' ? '这些是供看图聊天使用的虚构活动示例，沿用已知角色设定；不代表新增的真实家庭经历或爱好。' : '芽芽和小女孩陪你开始游戏、等待和庆祝。当前插画供草稿演示，仍待正式内容审核。'}</p>
  <div className="grid gap-6 sm:grid-cols-2">{illustrationIds.filter(id => illustrationLibrary.images[id].category === group).map(id => <figure key={id} className="rounded-3xl bg-white p-4 shadow-sm">
   <AppIllustration illustrationId={id} className="w-full h-auto rounded-2xl" />
   <figcaption className="p-3 text-lg font-bold">{illustrationLibrary.images[id].title}</figcaption>
  </figure>)}</div>
 </section>;
}
