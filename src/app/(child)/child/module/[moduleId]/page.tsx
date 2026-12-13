import { notFound } from 'next/navigation';
import { trainingModules } from '@/config/training-modules';
import { ModulePage } from '@/features/child-app/module';

// 静态导出：三个训练模块生成独立 HTML。
export function generateStaticParams(): { moduleId: string }[] {
  return Object.keys(trainingModules).map(moduleId => ({ moduleId }));
}

export default async function Page({ params }: { params: Promise<{ moduleId: string }> }): Promise<React.JSX.Element> {
  const { moduleId } = await params;
  if (moduleId !== 'listen' && moduleId !== 'speak' && moduleId !== 'story') notFound();
  return <ModulePage moduleId={moduleId} />;
}
