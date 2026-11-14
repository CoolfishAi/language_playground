import 'fake-indexeddb/auto';
import {afterEach,expect,it} from 'vitest';
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import {createLocalRepository} from '@/lib/db/repository';
import {Plan,Observation,Settings} from '@/features/parent/views';

afterEach(cleanup);
const repository=()=>createLocalRepository({name:`parent-controls-${crypto.randomUUID()}`});

it('opens the designed difficulty list and persists only the chosen module',async()=>{
 const repo=repository();render(<Plan repository={repo}/>);
 const difficulty=await screen.findByLabelText('建议难度',{selector:'#listen-difficulty'});
 fireEvent.click(difficulty);
 const list=screen.getByRole('listbox',{name:'建议难度'});
 expect(within(list).getAllByRole('option')).toHaveLength(5);
 fireEvent.click(within(list).getByRole('option',{name:'L4'}));
 fireEvent.click(screen.getByRole('button',{name:'保存听一听'}));await screen.findByText('已保存');
 const saved=await repo.readSettings();expect(saved.modules.listen.difficulty).toBe(4);expect(saved.modules.speak.difficulty).toBe(1);
});

it('selects an observation category without losing the note or submitting the form',async()=>{
 const repo=repository();render(<Observation repository={repo}/>);
 const category=await screen.findByLabelText('观察场景');const note=screen.getByLabelText('具体表现和补充说明');
 fireEvent.change(note,{target:{value:'主动说起今天的游戏'}});fireEvent.click(category);
 fireEvent.click(screen.getByRole('option',{name:'按顺序讲述'}));expect(note).toHaveValue('主动说起今天的游戏');
 const profile=await repo.getOrCreateProfile();expect(await repo.listObservations(profile.id)).toHaveLength(0);
 fireEvent.click(screen.getByRole('button',{name:'保存观察'}));await screen.findByText('主动说起今天的游戏');
 expect((await repo.listObservations(profile.id))[0].category).toBe('narrative');
});

it('shows the animation switch state and saves through the existing settings action',async()=>{
 const repo=repository();render(<Settings repository={repo}/>);
 const toggle=await screen.findByLabelText('开启动画');const row=toggle.closest('label');if(!row)throw new Error('Missing switch label');
 expect(within(row).getByText('开启')).toBeVisible();fireEvent.click(toggle);expect(within(row).getByText('关闭')).toBeVisible();
 expect((await repo.readSettings()).motionEnabled).toBe(true);
 fireEvent.click(screen.getByRole('button',{name:'保存设置'}));await screen.findByText('设置已保存');expect((await repo.readSettings()).motionEnabled).toBe(false);
});
