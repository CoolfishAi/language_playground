import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ParentShell, exitParent } from '@/features/parent/shell';
vi.mock('next/navigation',()=>({usePathname:()=>'/parent/settings',useRouter:()=>({replace:vi.fn()}),useSearchParams:()=>new URLSearchParams()}));
afterEach(()=>{exitParent();cleanup();vi.restoreAllMocks();});
// M21：算式随机生成——从页面 label 动态解析题目与答案。
async function quiz(): Promise<{ labelText: string; answer: string; wrong: string }> {
 const label = await screen.findByText(/= \?/);
 const text = (label.textContent ?? '').trim();
 const m = text.match(/(\d+)\s*([+\-])\s*(\d+)/)!;
 const a = Number(m[1]); const b = Number(m[3]);
 const answer = String(m[2] === '+' ? a + b : a - b);
 return { labelText: text, answer, wrong: String(Number(answer) + 1) };
}
describe('parent gate',()=>{
 it('关联错误提示并在修改后清除',async()=>{render(<ParentShell><p>管理内容</p></ParentShell>);const q=await quiz();const input=await screen.findByLabelText(q.labelText);fireEvent.click(screen.getByRole('button',{name:'进入家长模式'}));expect(input).toHaveAttribute('aria-invalid','true');expect(input).toHaveAccessibleDescription('答案不对，请再试一次。');fireEvent.change(input,{target:{value:q.answer}});expect(input).not.toHaveAttribute('aria-invalid');expect(input).not.toHaveAttribute('aria-describedby');});
 it('protects management, supports retry and exit',async()=>{render(<ParentShell><p>管理内容</p></ParentShell>);const q=await quiz();expect(await screen.findByText('家长确认')).toBeInTheDocument();expect(screen.queryByText('管理内容')).not.toBeInTheDocument();fireEvent.change(screen.getByLabelText(q.labelText),{target:{value:q.wrong}});fireEvent.click(screen.getByRole('button',{name:'进入家长模式'}));expect(screen.getByRole('alert')).toHaveTextContent('再试一次');fireEvent.change(screen.getByLabelText(q.labelText),{target:{value:q.answer}});fireEvent.submit(screen.getByLabelText(q.labelText).closest('form')!);expect(screen.getByText('管理内容')).toBeInTheDocument();fireEvent.click(screen.getByRole('link',{name:'返回儿童模式'}));cleanup();render(<ParentShell><p>管理内容</p></ParentShell>);expect(await screen.findByText('家长确认')).toBeInTheDocument();});
 it('falls back to memory when storage throws',async()=>{vi.spyOn(Storage.prototype,'getItem').mockImplementation(()=>{throw new Error('denied');});vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('denied');});render(<ParentShell><p>管理内容</p></ParentShell>);const q=await quiz();fireEvent.change(await screen.findByLabelText(q.labelText),{target:{value:q.answer}});fireEvent.click(screen.getByRole('button',{name:'进入家长模式'}));expect(screen.getByText('管理内容')).toBeInTheDocument();cleanup();render(<ParentShell><p>管理内容</p></ParentShell>);expect(await screen.findByText('管理内容')).toBeInTheDocument();});
});
