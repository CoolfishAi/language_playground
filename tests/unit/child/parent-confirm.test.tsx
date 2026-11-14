import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ParentConfirm } from '@/features/child-app/exercise';
afterEach(cleanup);
it('儿童表示完成只展开家长记录，不直接提交完成结果',()=>{const confirm=vi.fn();render(<ParentConfirm completionLabel="我说好了" onConfirm={confirm}/>);expect(screen.queryByRole('button',{name:'独立完成'})).not.toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'我说好了'}));expect(confirm).not.toHaveBeenCalled();expect(screen.getByRole('heading',{name:'请家长记录完成情况'})).toHaveFocus();fireEvent.click(screen.getByRole('button',{name:'示范后完成'}));expect(confirm).toHaveBeenCalledExactlyOnceWith('modeled');});
it('请求或图片失败期间不允许绕过儿童完成入口',()=>{render(<ParentConfirm completionLabel="我做好了" disabled onConfirm={vi.fn()}/>);expect(screen.getByRole('button',{name:'我做好了'})).toBeDisabled();});
