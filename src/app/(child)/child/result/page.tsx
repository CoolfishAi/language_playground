import { ResultPage } from '@/features/child-app/result';
export default async function Page({searchParams}: {searchParams:Promise<{session?:string}>}):Promise<React.JSX.Element> { const {session} = await searchParams; return <ResultPage sessionId={session ?? ''} />; }
