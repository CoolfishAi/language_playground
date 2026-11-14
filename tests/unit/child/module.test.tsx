import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ModuleView } from '@/features/child-app/module';
import { DemoCourseLinks } from '@/features/child-app/demo-courses';
afterEach(cleanup);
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
 it('只提供已发布内容中的主题并带入开始入口', () => {
  render(<ModuleView moduleId="listen" status="ready" skills={['animal_recognition']} questions={[{id:'L001',version:1,skillId:'animal_recognition'}]} />);
  fireEvent.click(screen.getByRole('button',{name:'认识动物'}));
  fireEvent.click(screen.getByRole('button',{name:'开始新游戏 →'}));
  expect(push).toHaveBeenCalledWith(expect.stringMatching(/^\/child\/exercise\/L001\?module=listen&session=.+&new=1&theme=animal_recognition$/));
  expect(screen.queryByRole('button',{name:'认识物品'})).not.toBeInTheDocument();
 });
 it('有未完成训练时优先提供继续入口，同时保留开始新游戏', () => {
  render(<ModuleView moduleId="listen" status="ready" skills={['animal_recognition']} questions={[{id:'L001',version:1,skillId:'animal_recognition'}]} resume={{sessionId:'resume-1',exerciseId:'L001'}} />);
  expect(screen.getByText('还有一场游戏没玩完')).toBeInTheDocument();
  const resume = screen.getByRole('link',{name:'继续上次游戏 →'});
  const start = screen.getByRole('button',{name:'开始新游戏 →'});
  expect(resume).toHaveAttribute('href','/child/exercise/L001?module=listen&session=resume-1');
  expect(resume.compareDocumentPosition(start) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 });
});
it('显示当前关卡并随主题切换已完成状态', () => {
 const questions = [{id:'A',version:1,skillId:'animal_recognition'},{id:'B',version:1,skillId:'object_recognition'}];
 render(<ModuleView moduleId="listen" status="ready" difficulty={2} questions={questions} skills={questions.map(q=>q.skillId)} completedRefs={[{id:'A',version:1}]} />);
 expect(screen.getByText('L2 关卡')).toBeInTheDocument();
 expect(screen.getByText('还没全部玩过')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'认识动物'})); expect(screen.getByText('已完成')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'认识物品'})); expect(screen.getByText('还没全部玩过')).toBeInTheDocument();
});
it('可用主题变化后回退全部主题，开始入口仍可用', () => {
 const {rerender} = render(<ModuleView moduleId="listen" status="ready" difficulty={1} skills={['animal_recognition']} questions={[{id:'A',version:1,skillId:'animal_recognition'}]} />);
 fireEvent.click(screen.getByRole('button',{name:'认识动物'}));
 rerender(<ModuleView moduleId="listen" status="ready" difficulty={1} skills={['object_recognition']} questions={[{id:'B',version:1,skillId:'object_recognition'}]} />);
 expect(screen.getByRole('button',{name:'全部主题'})).toHaveAttribute('aria-pressed','true');
 fireEvent.click(screen.getByRole('button',{name:'开始新游戏 →'})); expect(push).toHaveBeenLastCalledWith(expect.stringMatching(/^\/child\/exercise\/B\?module=listen&session=.+&new=1$/));
});
