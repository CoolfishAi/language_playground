import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ModuleView } from '@/features/child-app/module';
import { DemoCourseLinks } from '@/features/child-app/demo-courses';
import type { TopicEntry } from '@/lib/content/topics';
afterEach(cleanup);
const topic = (id: string, skillId: string, difficulty: 1|2|3|4|5): TopicEntry => ({ id, title: id, moduleId: 'listen', moduleTitle: '听一听', skillId, skillTitle: skillId, categoryId: 'basics', categoryTitle: '词汇与认识', difficulty, mode: 'teaching', type: 'picture_select', objective: '目标', status: 'published', version: 1, imageCount: 0, audioCount: 0, availability: 'available' });
const { push } = vi.hoisted(() => ({push:vi.fn()}));
vi.mock('next/navigation', () => ({useRouter: () => ({push})}));
describe('模块页面', () => {
 it('identifies a generalization preview without changing its level or creating another mode setting',()=>{
  render(<DemoCourseLinks questions={[{id:'LG001',title:'请找到小猫',moduleId:'listen',difficulty:1,mode:'generalization',objective:'辨认小猫'}]}/>);
  expect(screen.getByRole('link',{name:/L1 · 换个场景 · 请找到小猫/})).toHaveAttribute('href','/demo/child/exercise/LG001?module=listen&new=1&single=1');
 });
 it('正式题库为空时展示插画空态', () => {
  render(<ModuleView moduleId="listen" status="empty" />);
  expect(screen.getByRole('heading', {name:'听一听'})).toBeInTheDocument();
  expect(screen.getByText('这里的游戏还在准备中')).toBeInTheDocument();
  expect(screen.getByRole('link',{name:'请家长调整计划'})).toHaveAttribute('href','/parent/gate?next=/parent/plan');
 });
 it('加载失败与空题库分开', () => {
  render(<ModuleView moduleId="story" status="error" />);
  expect(screen.getByText('暂时无法加载游戏')).toBeInTheDocument();
 });
 it('全量展示所有主题卡片，下拉筛选只改变浏览可见性', () => {
  render(<ModuleView moduleId="listen" status="ready" questions={[{id:'L001',version:1,skillId:'animal_recognition',difficulty:1}]} />);
  expect(screen.getByRole('button',{name:'认识物品'})).toBeInTheDocument();
  expect(screen.getByLabelText('主题分类')).toHaveValue('');
  fireEvent.change(screen.getByLabelText('主题分类'), {target:{value:'instruction'}});
  expect(screen.queryByRole('button',{name:'认识动物'})).not.toBeInTheDocument();
  expect(screen.getByRole('button',{name:'一步指令'})).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('主题分类'), {target:{value:''}});
  fireEvent.click(screen.getByRole('button',{name:'认识动物'}));
  fireEvent.click(screen.getByRole('button',{name:'开始新游戏 →'}));
  expect(push).toHaveBeenCalledWith(expect.stringMatching(/^\/child\/exercise\/L001\?module=listen&session=.+&new=1&level=1&theme=animal_recognition$/));
 });
 it('按难度筛选只显示该难度存在内容的主题', () => {
  render(<ModuleView moduleId="listen" status="ready" topics={[topic('A','animal_recognition',1),topic('B','object_recognition',2)]} questions={[{id:'A',version:1,skillId:'animal_recognition',difficulty:1},{id:'B',version:1,skillId:'object_recognition',difficulty:2}]} />);
  fireEvent.change(screen.getByLabelText('难度'), {target:{value:'2'}});
  expect(screen.getByRole('button',{name:'认识物品'})).toBeInTheDocument();
  expect(screen.queryByRole('button',{name:'认识动物'})).not.toBeInTheDocument();
  expect(screen.getByText('当前显示 1 / 9 个主题')).toBeInTheDocument();
 });
 it('任何主题卡片都能直接选中并开始，难度只作为卡片右上角标注', () => {
  render(<ModuleView moduleId="listen" status="ready" questions={[{id:'L001',version:1,skillId:'animal_recognition',difficulty:1},{id:'L101',version:1,skillId:'object_recognition',difficulty:2}]} topics={[topic('L001','animal_recognition',1),topic('L101','object_recognition',2)]} />);
  expect(screen.getByRole('button',{name:'认识动物'}).textContent).toContain('L1');
  expect(screen.getByRole('button',{name:'认识物品'}).textContent).toContain('L2');
  expect(screen.queryByText(/当前 L\d 关卡还没有题目/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'认识物品'}));
  expect(screen.getByRole('button',{name:'认识物品'})).toHaveAttribute('aria-pressed','true');
  fireEvent.click(screen.getByRole('button',{name:'开始新游戏 →'}));
  expect(push).toHaveBeenCalledWith(expect.stringMatching(/^\/child\/exercise\/L101\?module=listen&session=.+&new=1&level=2&theme=object_recognition$/));
 });
 it('所选主题没有内容时开始入口禁用，回到全部主题后可用', () => {
  render(<ModuleView moduleId="listen" status="ready" questions={[{id:'L001',version:1,skillId:'animal_recognition',difficulty:1}]} />);
  fireEvent.click(screen.getByRole('button',{name:'认识物品'}));
  expect(screen.getByRole('button',{name:'开始新游戏 →'})).toBeDisabled();
  fireEvent.click(screen.getByRole('button',{name:'全部主题'}));
  expect(screen.getByRole('button',{name:'全部主题'})).toHaveAttribute('aria-pressed','true');
  expect(screen.getByRole('button',{name:'开始新游戏 →'})).toBeEnabled();
 });
 it('优先使用家长计划难度，该难度无内容时回退最低可用难度', () => {
  const questions = [{id:'L1a',version:1,skillId:'animal_recognition',difficulty:1},{id:'L2a',version:1,skillId:'animal_recognition',difficulty:2}];
  const {rerender} = render(<ModuleView moduleId="listen" status="ready" preferredLevel={2} questions={questions} />);
  fireEvent.click(screen.getByRole('button',{name:'开始新游戏 →'}));
  expect(push).toHaveBeenLastCalledWith(expect.stringMatching(/^\/child\/exercise\/L2a\?module=listen&session=.+&new=1&level=2$/));
  rerender(<ModuleView moduleId="listen" status="ready" preferredLevel={3} questions={questions} />);
  fireEvent.click(screen.getByRole('button',{name:'开始新游戏 →'}));
  expect(push).toHaveBeenLastCalledWith(expect.stringMatching(/^\/child\/exercise\/L1a\?module=listen&session=.+&new=1&level=1$/));
 });
 it('有未完成训练时优先提供继续入口，同时保留开始新游戏', () => {
  render(<ModuleView moduleId="listen" status="ready" questions={[{id:'L001',version:1,skillId:'animal_recognition',difficulty:1}]} resume={{sessionId:'resume-1',exerciseId:'L001'}} />);
  expect(screen.getByText('还有一场游戏没玩完')).toBeInTheDocument();
  const resume = screen.getByRole('link',{name:'继续上次游戏 →'});
  const start = screen.getByRole('button',{name:'开始新游戏 →'});
  expect(resume).toHaveAttribute('href','/child/exercise/L001?module=listen&session=resume-1');
  expect(resume.compareDocumentPosition(start) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 });
});
it('不显示关卡横幅，训练进度随主题切换', () => {
 const questions = [{id:'A',version:1,skillId:'animal_recognition',difficulty:2},{id:'B',version:1,skillId:'object_recognition',difficulty:2}];
 render(<ModuleView moduleId="listen" status="ready" questions={questions} completedRefs={[{id:'A',version:1}]} />);
 expect(screen.queryByText(/L\d 关卡/)).not.toBeInTheDocument();
 expect(screen.getByText('还没全部玩过')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'认识动物'})); expect(screen.getByText('已完成')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'认识物品'})); expect(screen.getByText('还没全部玩过')).toBeInTheDocument();
});
it('题目池变化后保持已选主题并禁用开始，回到全部主题后可用', () => {
 const {rerender} = render(<ModuleView moduleId="listen" status="ready" questions={[{id:'A',version:1,skillId:'animal_recognition',difficulty:1}]} />);
 fireEvent.click(screen.getByRole('button',{name:'认识动物'}));
 rerender(<ModuleView moduleId="listen" status="ready" questions={[{id:'B',version:1,skillId:'object_recognition',difficulty:1}]} />);
 expect(screen.getByRole('button',{name:'认识动物'})).toHaveAttribute('aria-pressed','true');
 expect(screen.getByRole('button',{name:'开始新游戏 →'})).toBeDisabled();
 fireEvent.click(screen.getByRole('button',{name:'全部主题'}));
 expect(screen.getByRole('button',{name:'全部主题'})).toHaveAttribute('aria-pressed','true');
 fireEvent.click(screen.getByRole('button',{name:'开始新游戏 →'})); expect(push).toHaveBeenLastCalledWith(expect.stringMatching(/^\/child\/exercise\/B\?module=listen&session=.+&new=1&level=1$/));
});
