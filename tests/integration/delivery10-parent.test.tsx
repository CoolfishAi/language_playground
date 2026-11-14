import {chooseParentOption} from '../fixtures/parent-control';
import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createLocalRepository } from '@/lib/db/repository';
import { History, Observation, Plan, Settings } from '@/features/parent/views';

const repository = () => createLocalRepository({ name: `delivery10-${crypto.randomUUID()}` });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('delivery 10 parent regression with isolated data', () => {
 it('persists independent module plans and preserves input after a failed save', async () => {
  const r = repository();
  const update = r.updateSettings.bind(r);
  vi.spyOn(r, 'updateSettings').mockRejectedValueOnce(new Error('offline')).mockImplementation(update);
  render(<Plan repository={r}/>);
  fireEvent.change(await screen.findByLabelText('每日训练时间（分钟）'), {target:{value:'15'}});
  fireEvent.click(screen.getByRole('button', {name:'保存时间'}));
  expect(await screen.findByText('保存失败，请重试。')).toBeInTheDocument();
  expect(screen.getByLabelText('每日训练时间（分钟）')).toHaveValue(15);
  fireEvent.click(screen.getByRole('button', {name:'保存时间'}));
  await screen.findByText('每日时间已保存');
  chooseParentOption(screen.getByLabelText('建议难度', {selector:'#speak-difficulty'}),'L4');
  chooseParentOption(screen.getByLabelText('训练模式', {selector:'#speak-mode'}),'泛化模式');
  fireEvent.click(screen.getByLabelText('主动提问'));
  fireEvent.click(screen.getByRole('button', {name:'保存说一说'}));
  await vi.waitFor(async () => expect((await r.readSettings()).modules.speak.mode).toBe('generalization'));
  const saved = await r.readSettings();
  expect(saved.dailyMinutes).toBe(15);
  expect(saved.modules.speak).toMatchObject({difficulty:4, mode:'generalization', themes:['active_question']});
  expect(saved.modules.listen.difficulty).toBe(1);
  expect(saved.modules.story.difficulty).toBe(2);
 });
 it('distinguishes empty history from a failed load and supports retry', async () => {
  const r = repository();
  const list = r.listHistory.bind(r);
  vi.spyOn(r, 'listHistory').mockRejectedValueOnce(new Error('offline')).mockImplementation(list);
  render(<History repository={r}/>);
  expect(await screen.findByRole('alert')).toHaveTextContent('无法读取训练记录');
  expect(screen.queryByText('还没有训练记录')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', {name:'重新读取'}));
  expect(await screen.findByText('还没有训练记录')).toBeInTheDocument();
 });
 it('validates, saves and reloads an observation in the local repository', async () => {
  const r = repository();
  const view = render(<Observation repository={r}/>);
  fireEvent.click(await screen.findByRole('button', {name:'保存观察'}));
  expect(screen.getByRole('alert')).toHaveTextContent('请填写具体观察');
  chooseParentOption(screen.getByLabelText('观察场景'),'按顺序讲述');
  fireEvent.change(screen.getByLabelText('具体表现和补充说明'), {target:{value:'  测试观察  '}});
  fireEvent.click(screen.getByRole('button', {name:'保存观察'}));
  expect(await screen.findByText('测试观察')).toBeInTheDocument();
  view.unmount();
  render(<Observation repository={r}/>);
  expect(await screen.findByText('测试观察')).toBeInTheDocument();
  expect(within(screen.getByRole('article')).getByText('按顺序讲述')).toBeInTheDocument();
 });
 it('exports and clears isolated settings and observations through the repository', async () => {
  const r = repository();
  const profile = await r.getOrCreateProfile({id:'isolated-backup-child'});
  await r.updateSettings({dailyMinutes: 20});
  await r.saveObservation({id:'isolated-observation', childId:profile.id, category:'initiative', note:'测试记录', createdAt:new Date().toISOString()});
  const backup = await r.exportBackup('test');
  expect(backup.children.map(child => child.id)).toEqual([profile.id]);
  expect(backup.observations.map(observation => observation.note)).toEqual(['测试记录']);
  expect(backup.settings[0].value.dailyMinutes).toBe(20);
  await r.clearLocalData();
  const cleared = await r.exportBackup('test');
  expect(cleared.children).toHaveLength(0);
  expect(cleared.observations).toHaveLength(0);
  expect(cleared.settings).toHaveLength(0);
 });
 it('reports export and clear failures and permits retry without deleting data', async () => {
  const r = repository();
  await r.getOrCreateProfile({id:'isolated-test-child'});
  vi.spyOn(r, 'exportBackup').mockRejectedValueOnce(new Error('offline'));
  vi.spyOn(r, 'clearLocalData').mockRejectedValueOnce(new Error('offline'));
  render(<Settings repository={r}/>);
  fireEvent.click(await screen.findByRole('button', {name:'导出 JSON'}));
  expect(await screen.findByText('导出失败，请重试。')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', {name:'清除本地数据'}));
  const group = screen.getByRole('group', {name:'确认清除本地数据'});
  fireEvent.click(within(group).getByRole('button', {name:'确认清除'}));
  expect(await screen.findByText('清除失败，请重试。')).toBeInTheDocument();
  expect((await r.exportBackup('test')).children).toHaveLength(1);
  expect(within(group).getByRole('button', {name:'重试清除'})).toBeEnabled();
 });
});
