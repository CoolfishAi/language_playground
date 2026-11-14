import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ExerciseProgress } from '@/components/ui';
import { ExitDialog } from '@/features/child-app/exit-dialog';
afterEach(cleanup);
it('按真实题量分段显示并保留辅助技术进度',()=>{const view=render(<ExerciseProgress current={2} total={7}/>);const bar=screen.getByRole('progressbar');expect(bar).toHaveAttribute('aria-valuenow','2');expect(bar).toHaveAttribute('aria-valuemax','7');expect(bar.querySelectorAll('[data-complete]')).toHaveLength(7);expect(bar.querySelectorAll('[data-complete="true"]')).toHaveLength(2);view.rerender(<ExerciseProgress current={NaN} total={Infinity}/>);expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow','0');});
it('保存失败提供重试和留在本题，操作不自动退出',()=>{const retry=vi.fn(),stay=vi.fn();render(<ExitDialog busy={false} error="保存未完成，答案已保留，请重试。" onSave={retry} onContinue={stay}/>);const dialog=screen.getByRole('dialog',{name:'保存未完成，答案已保留'});fireEvent.click(within(dialog).getByRole('button',{name:'重试保存'}));expect(retry).toHaveBeenCalledOnce();expect(stay).not.toHaveBeenCalled();fireEvent.click(within(dialog).getByRole('button',{name:'继续留在本题'}));expect(stay).toHaveBeenCalledOnce();});
