import { notFound } from 'next/navigation';
import { ModulePage } from '@/features/child-app/module';
export default async function Page({ params }: { params: Promise<{ moduleId: string }> }): Promise<React.JSX.Element> {
 const { moduleId } = await params;
 if (moduleId !== 'listen' && moduleId !== 'speak' && moduleId !== 'story') notFound();
 return <ModulePage moduleId={moduleId} />;
}
