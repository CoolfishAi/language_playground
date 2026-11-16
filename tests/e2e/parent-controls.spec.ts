import {test,expect,type Page,type Locator} from '@playwright/test';
import { solveParentGate } from '../fixtures/parent-gate';
import {mkdirSync} from 'node:fs';
import {chooseParentOption} from '../fixtures/parent-select';

test.use({hasTouch:true});
const errors=new WeakMap<Page,string[]>();
test.beforeEach(({page})=>{const messages:string[]=[];errors.set(page,messages);page.on('pageerror',error=>messages.push(error.message));page.on('console',message=>{if(message.type()==='error')messages.push(message.text());});});
test.afterEach(({page})=>{expect(errors.get(page)).toEqual([]);});
async function enter(page:Page,path:string):Promise<void>{
 await page.goto(`/parent/gate?next=/parent/${path}`);await solveParentGate(page);await page.getByRole('button',{name:'进入家长模式'}).click();await expect(page.getByRole('navigation',{name:'家长中心导航'})).toBeVisible();
}
async function capture(page:Page,field:Locator,width:number,name:string,engine:string):Promise<void>{
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const directory=`output/qa/parent-controls/${engine}/${width}`;mkdirSync(directory,{recursive:true});
 await field.screenshot({path:`${directory}/${name}.png`});
}
for(const {width,height} of [{width:320,height:700},{width:360,height:800},{width:375,height:1024},{width:430,height:932},{width:768,height:1024},{width:1024,height:768},{width:1440,height:900}]){
 test(`难度展开面板与保存 ${width}px`,async({page},info)=>{
  await page.setViewportSize({width,height});await enter(page,'plan');const control=page.locator('#listen-difficulty');await control.click();
  const list=page.getByRole('listbox',{name:'建议难度'});await expect(list.getByRole('option')).toHaveCount(5);
  const geometry=[];for(const option of await list.getByRole('option').all()){const rect=await option.boundingBox();if(!rect)throw new Error('Option has no box');geometry.push({height:rect.height,top:rect.y,bottom:rect.y+rect.height});}
  for(let index=0;index<geometry.length;index++){expect(geometry[index].height).toBeCloseTo(48,2);if(index)expect(geometry[index].top-geometry[index-1].bottom).toBeCloseTo(8,2);}
  await expect(list.getByRole('option',{name:'L1',exact:true})).toHaveAttribute('aria-selected','true');await capture(page,control.locator('..'),width,'difficulty-open',info.project.name);
  await list.getByRole('option',{name:'L5',exact:true}).tap();await expect(control).toContainText('L5');await expect(control).toBeFocused();await expect(control).toBeInViewport();
  await page.getByRole('button',{name:'保存听一听'}).click();await expect(page.getByText('已保存',{exact:true})).toBeVisible();await page.reload();await expect(control).toContainText('L5');
  await control.click();await list.getByRole('option',{name:'L1',exact:true}).hover();await expect(list.getByRole('option',{name:'L5',exact:true})).toHaveAttribute('aria-selected','true');
  await capture(page,control.locator('..'),width,'difficulty-selected',info.project.name);await expect(list.getByRole('option',{name:'L5',exact:true})).toHaveAttribute('aria-selected','true');await control.press('Enter');await expect(control).toContainText('L5');
 });
 test(`模式键盘、重复按键与触摸 ${width}px`,async({page},info)=>{
  await page.setViewportSize({width,height});await enter(page,'plan');const control=page.locator('#listen-mode');await control.focus();
  await page.keyboard.down('Enter');await page.keyboard.down('Enter');await expect(control).toHaveAttribute('aria-expanded','true');await page.keyboard.press('ArrowDown');await page.keyboard.up('Enter');
  await expect(page.getByRole('option',{name:'泛化模式'})).toHaveAttribute('aria-selected','true');await expect(control).toContainText('教学模式');await capture(page,control.locator('..'),width,'mode-keyboard',info.project.name);
  await page.keyboard.press('Escape');await expect(control).toContainText('教学模式');await expect(control).toBeFocused();await expect(control).toBeInViewport();
  await page.keyboard.down('Space');await page.keyboard.down('Space');await page.keyboard.press('ArrowDown');await page.keyboard.up('Space');await expect(control).toHaveAttribute('aria-expanded','true');
  await page.keyboard.press('Space');await expect(control).toContainText('泛化模式');await expect(control).toHaveAttribute('aria-expanded','false');
  await chooseParentOption(page,control,'教学模式');
  await control.tap();await page.getByRole('option',{name:'泛化模式'}).tap();await expect(control).toContainText('泛化模式');
  await control.focus();await page.keyboard.press('Home');await page.keyboard.press('Tab');await expect(control).toContainText('教学模式');await expect(page.getByLabel('认识动物')).toBeFocused();
  await chooseParentOption(page,control,'泛化模式');await page.getByRole('button',{name:'保存听一听'}).click();await expect(page.getByText('已保存',{exact:true})).toBeVisible();await page.reload();await expect(control).toContainText('泛化模式');
  await control.click();await capture(page,control.locator('..'),width,'mode-selected',info.project.name);
 });
 test(`观察场景选择保留内容且不提前提交 ${width}px`,async({page},info)=>{
  await page.setViewportSize({width,height});await enter(page,'observation');const control=page.getByRole('combobox',{name:'观察场景'});const note=page.getByLabel('具体表现和补充说明');await note.fill('测试观察：讲述今天的游戏。');
  await control.tap();await expect(page.getByRole('listbox',{name:'观察场景'}).getByRole('option')).toHaveCount(5);await capture(page,control.locator('..'),width,'observation-open',info.project.name);
  await page.getByRole('option',{name:'按顺序讲述'}).tap();await expect(note).toHaveValue('测试观察：讲述今天的游戏。');await expect(page.getByRole('article')).toHaveCount(0);
  await control.focus();await page.keyboard.press('End');await page.keyboard.press('Escape');await expect(control).toContainText('按顺序讲述');
  await page.keyboard.press('End');await page.keyboard.press('Enter');await expect(control).toContainText('与小朋友交流');await expect(page.getByRole('article')).toHaveCount(0);await capture(page,control.locator('..'),width,'observation-selected',info.project.name);
  await page.getByRole('button',{name:'保存观察'}).click();await expect(page.getByRole('article')).toContainText('与小朋友交流');await expect(page.getByRole('article')).toContainText('测试观察：讲述今天的游戏。');
 });
 test(`动画开关状态文字、触摸和键盘 ${width}px`,async({page},info)=>{
  await page.setViewportSize({width,height});await enter(page,'settings');const control=page.getByRole('checkbox',{name:'开启动画',exact:true});const row=page.locator('label').filter({has:control});
  await expect(control).toBeChecked();await expect(row.getByText('开启',{exact:true})).toBeVisible();const box=await row.boundingBox();expect(box).toBeTruthy();expect(box!.height).toBeGreaterThanOrEqual(48);await capture(page,row,width,'toggle-on',info.project.name);
  await row.getByText('开启',{exact:true}).tap();await expect(control).not.toBeChecked();await expect(row.getByText('关闭',{exact:true})).toBeVisible();await capture(page,row,width,'toggle-off',info.project.name);
  await control.focus();await control.press('Space');await expect(control).toBeChecked();await capture(page,row,width,'toggle-focus',info.project.name);
  await row.getByText('开启',{exact:true}).tap();await page.getByRole('button',{name:'保存设置'}).click();await expect(page.getByText('设置已保存')).toBeVisible();await page.reload();await expect(control).not.toBeChecked();await expect(row.getByText('关闭',{exact:true})).toBeVisible();
 });
}
