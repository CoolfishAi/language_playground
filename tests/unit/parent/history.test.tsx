import { expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { createLocalRepository } from '@/lib/db/repository';
import { History } from '@/features/parent/views';
import type { AttemptRecord, TrainingSession } from '@/types/database';
import { afterEach } from 'vitest';
afterEach(cleanup);
it('renders all four completion methods and their actual counters',async()=>{
 const repo=createLocalRepository({name:'history-view'});
 vi.spyOn(repo,'getOrCreateProfile').mockResolvedValue({id:'child',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});
 vi.spyOn(repo,'listHistory').mockResolvedValue([{id:'session',moduleId:'listen',startedAt:new Date().toISOString(),activeDurationMs:120000,status:'completed'} as TrainingSession]);
 vi.spyOn(repo,'listAttempts').mockResolvedValue((['independent','prompted','modeled','not_completed'] as const).map((result,i)=>({id:`a${i}`,exerciseId:`L00${i+1}`,result,hintCount:i,replayCount:i+1,activeDurationMs:30000} as AttemptRecord)));
 render(<History repository={repo}/>);
 for(const label of ['独立完成','提示后完成','示范后完成','本次未完成']) expect(await screen.findByText(`完成方式：${label}`)).toBeInTheDocument();
 expect(screen.getByText('提示 2 次 · 重播 3 次 · 0.5 分钟')).toBeInTheDocument();
 expect(screen.getByText('题目 L004')).toBeInTheDocument();
});
