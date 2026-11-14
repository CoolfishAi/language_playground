import {chooseParentOption} from '../../fixtures/parent-control';
import 'fake-indexeddb/auto';
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import {createLocalRepository} from '@/lib/db/repository';
import {Plan,Observation,Settings} from '@/features/parent/views';
afterEach(()=>{cleanup();vi.restoreAllMocks();});
const repository=()=>createLocalRepository({name:`parent-design-${crypto.randomUUID()}`});

it('retries only the failed module update and preserves the other unsaved plan',async()=>{
 const repo=repository();const update=repo.updateSettings.bind(repo);const save=vi.spyOn(repo,'updateSettings').mockRejectedValueOnce(new Error('offline')).mockImplementation(update);
 render(<Plan repository={repo}/>);
 chooseParentOption(await screen.findByLabelText('建议难度',{selector:'#listen-difficulty'}),'L3');
 chooseParentOption(screen.getByLabelText('建议难度',{selector:'#speak-difficulty'}),'L4');
 fireEvent.click(screen.getByRole('button',{name:'保存听一听'}));await screen.findByText('保存失败，请重试。');
 fireEvent.click(screen.getByRole('button',{name:'重试保存'}));await screen.findByText('已保存');
 expect(save).toHaveBeenCalledTimes(2);expect(save.mock.calls[0]).toEqual(save.mock.calls[1]);
 expect((await repo.readSettings()).modules.listen.difficulty).toBe(3);expect((await repo.readSettings()).modules.speak.difficulty).toBe(1);
 expect(screen.getByLabelText('建议难度',{selector:'#speak-difficulty'})).toHaveTextContent('L4');
});
it('shows a pending observation without clearing the entered note',async()=>{
 const repo=repository();let release=()=>{};vi.spyOn(repo,'saveObservation').mockImplementation(input=>new Promise<Awaited<ReturnType<typeof repo.saveObservation>>>(resolve=>{release=()=>resolve(input);}));
 render(<Observation repository={repo}/>);const note=await screen.findByLabelText('具体表现和补充说明');fireEvent.change(note,{target:{value:'今天主动打招呼'}});fireEvent.click(screen.getByRole('button',{name:'保存观察'}));
 expect(await screen.findByRole('button',{name:'正在保存…'})).toBeDisabled();expect(note).toHaveValue('今天主动打招呼');release();
 await screen.findByRole('button',{name:'保存观察'});
});
it('keeps a failed clear inside its confirmation and permits cancelling without deleting data',async()=>{
 const repo=repository();await repo.getOrCreateProfile();vi.spyOn(repo,'clearLocalData').mockRejectedValueOnce(new Error('offline'));
 render(<Settings repository={repo}/>);fireEvent.click(await screen.findByRole('button',{name:'清除本地数据'}));
 const group=screen.getByRole('group',{name:'确认清除本地数据'});fireEvent.click(within(group).getByRole('button',{name:'确认清除'}));
 expect(await within(group).findByText('清除失败，请重试。')).toBeInTheDocument();expect(within(group).getByRole('button',{name:'重试清除'})).toBeEnabled();
 fireEvent.click(within(group).getByRole('button',{name:'取消'}));expect((await repo.exportBackup('test')).children).toHaveLength(1);
});

it('preserves settings edited while an earlier save is pending',async()=>{
 const repo=repository();const update=repo.updateSettings.bind(repo);let release=()=>{};
 vi.spyOn(repo,'updateSettings').mockImplementation(input=>new Promise(resolve=>{release=()=>{void update(input).then(resolve);};}));
 render(<Settings repository={repo}/>);const daily=await screen.findByLabelText('每日训练时间（分钟）');
 fireEvent.change(daily,{target:{value:'15'}});fireEvent.click(screen.getByRole('button',{name:'保存设置'}));
 fireEvent.change(daily,{target:{value:'20'}});release();await screen.findByText('设置已保存');
 expect(daily).toHaveValue(20);expect((await repo.readSettings()).dailyMinutes).toBe(15);
});
