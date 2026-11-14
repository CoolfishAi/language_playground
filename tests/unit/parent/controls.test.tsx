import {useState} from 'react';
import {afterEach,expect,it,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';
import {ParentSelect,ParentToggle} from '@/features/parent/controls';

afterEach(cleanup);
const options=[1,2,3,4,5].map(n=>({value:String(n),label:`L${n}`}));
function Field({changed=()=>{}}:{changed?:(value:string)=>void}){
 const [value,setValue]=useState('2');return <><ParentSelect id="level" label="建议难度" options={options} value={value} onChange={next=>{changed(next);setValue(next);}}/><button>后续操作</button></>;
}
const control=()=>screen.getByRole('combobox',{name:'建议难度'});
const key=(key:string,extra:Record<string,unknown>={})=>fireEvent.keyDown(control(),{key,...extra});

it('associates its label, listbox and active option and commits one pointer choice',()=>{
 const change=vi.fn();render(<Field changed={change}/>);const input=control();fireEvent.click(input);
 const list=screen.getByRole('listbox',{name:'建议难度'});expect(input).toHaveAttribute('aria-controls',list.id);
 expect(input).toHaveAttribute('aria-activedescendant',screen.getByRole('option',{name:'L2'}).id);
 fireEvent.click(screen.getByRole('option',{name:'L4'}));expect(change).toHaveBeenCalledExactlyOnceWith('4');expect(control()).toHaveTextContent('L4');expect(control()).toHaveFocus();expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
});
it('explores with arrows without changing the value and confirms with Enter',()=>{
 const change=vi.fn();render(<Field changed={change}/>);control().focus();key('ArrowDown');key('ArrowDown');
 expect(screen.getByRole('option',{name:'L3'})).toHaveAttribute('aria-selected','true');expect(control()).toHaveTextContent('L2');expect(change).not.toHaveBeenCalled();key('Enter');expect(control()).toHaveTextContent('L3');expect(control()).toHaveFocus();
});
it('cancels provisional selection with Escape',()=>{
 const change=vi.fn();render(<Field changed={change}/>);key('ArrowDown');key('ArrowDown');key('Escape');expect(control()).toHaveTextContent('L2');expect(control()).toHaveAttribute('aria-expanded','false');expect(change).not.toHaveBeenCalled();
});
it('commits with Tab without cancelling native focus traversal',()=>{
 const change=vi.fn();render(<Field changed={change}/>);key('ArrowDown');key('ArrowDown');expect(key('Tab')).toBe(true);expect(change).toHaveBeenCalledExactlyOnceWith('3');expect(control()).toHaveAttribute('aria-expanded','false');
});
it.each(['Enter',' '])('ignores auto-repeat of the %s activation key',activation=>{
 const change=vi.fn();render(<Field changed={change}/>);key(activation);key(activation,{repeat:true});expect(control()).toHaveAttribute('aria-expanded','true');key('ArrowDown');key(activation,{repeat:true});expect(change).not.toHaveBeenCalled();key(activation);expect(change).toHaveBeenCalledExactlyOnceWith('3');
});
it('handles several navigation keys and confirmation before a render',()=>{
 const change=vi.fn();render(<Field changed={change}/>);act(()=>{key('ArrowDown');key('ArrowDown');key('ArrowDown');key('ArrowDown');key('ArrowDown');key('Enter');});expect(change).toHaveBeenCalledExactlyOnceWith('5');
});
it('supports Home, End and page keys with bounded positions',()=>{
 render(<Field/>);key('End');expect(screen.getByRole('option',{name:'L5'})).toHaveAttribute('aria-selected','true');key('Home');key('PageDown');expect(screen.getByRole('option',{name:'L5'})).toHaveAttribute('aria-selected','true');key('PageUp');key('Enter');expect(control()).toHaveTextContent('L1');
});
it('supports typeahead and repeated initial letters',()=>{
 render(<Field/>);key('L');key('4');expect(screen.getByRole('option',{name:'L4'})).toHaveAttribute('aria-selected','true');key('Escape');key('L');key('L');key('L');expect(screen.getByRole('option',{name:'L3'})).toHaveAttribute('aria-selected','true');key('Enter');expect(control()).toHaveTextContent('L3');
});
it('cancels outside pointer interaction without stealing the new focus',()=>{
 const change=vi.fn();render(<Field changed={change}/>);control().focus();key('ArrowDown');key('ArrowDown');const next=screen.getByRole('button',{name:'后续操作'});fireEvent.pointerDown(next);next.focus();expect(next).toHaveFocus();expect(change).not.toHaveBeenCalled();expect(control()).toHaveTextContent('L2');
});
it('accepts the active option when focus is moved out programmatically',()=>{
 const change=vi.fn();render(<Field changed={change}/>);control().focus();key('ArrowDown');key('ArrowDown');screen.getByRole('button',{name:'后续操作'}).focus();expect(change).toHaveBeenCalledExactlyOnceWith('3');
});
it('drops an open menu on replacement or disabling and does not reopen it later',()=>{
 const change=vi.fn();const props={id:'level',label:'建议难度',options,value:'2',onChange:change};const {rerender}=render(<ParentSelect {...props}/>);key('ArrowDown');key('ArrowDown');rerender(<ParentSelect {...props} options={options.slice(0,2)}/>);expect(control()).toHaveAttribute('aria-expanded','false');expect(control()).not.toHaveAttribute('aria-activedescendant');
 fireEvent.click(control());rerender(<ParentSelect {...props} disabled/>);expect(control()).toBeDisabled();expect(screen.queryByRole('listbox')).not.toBeInTheDocument();rerender(<ParentSelect {...props}/>);expect(control()).toHaveAttribute('aria-expanded','false');expect(change).not.toHaveBeenCalled();
});
it('disables an empty list without manufacturing a choice',()=>{
 const change=vi.fn();render(<ParentSelect id="level" label="建议难度" value="" options={[]} onChange={change}/>);expect(control()).toBeDisabled();expect(control()).toHaveTextContent('请选择');fireEvent.click(control());expect(change).not.toHaveBeenCalled();
});
it('renders plain observation options without selected checkmarks',()=>{
 render(<ParentSelect id="category" label="观察场景" value="narrative" plain options={[{value:'narrative',label:'按顺序讲述'}]} onChange={()=>{}}/>);fireEvent.click(screen.getByRole('combobox'));expect(screen.getByRole('option',{name:'按顺序讲述'}).textContent).toBe('按顺序讲述');
});
it('keeps native checkbox naming and state text in sync',()=>{
 const change=vi.fn();function Toggle(){const [checked,setChecked]=useState(true);return <ParentToggle label="开启动画" checked={checked} onChange={next=>{change(next);setChecked(next);}}/>;}
 render(<Toggle/>);const checkbox=screen.getByRole('checkbox',{name:'开启动画'});expect(checkbox).toBeChecked();expect(screen.getByText('开启')).toBeVisible();fireEvent.click(checkbox);expect(checkbox).not.toBeChecked();expect(screen.getByText('关闭')).toBeVisible();expect(change).toHaveBeenCalledExactlyOnceWith(false);
});
