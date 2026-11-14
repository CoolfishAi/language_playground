import { render, cleanup } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ChildHomeView } from '@/features/child-app/home';
import { DemoRuntimeProvider } from '@/features/child-app/runtime';
afterEach(cleanup);
it('Figma 待审 UI 素材只在明确草稿演示中使用',()=>{
 const view=render(<ChildHomeView stats={{todayCount:0,stars:0}}/>);
 expect(view.container.querySelector('img[src*="figma-draft"]')).toBeNull();
 view.rerender(<DemoRuntimeProvider><ChildHomeView stats={{todayCount:0,stars:0}}/></DemoRuntimeProvider>);
 expect(view.container.querySelectorAll('img[src*="figma-draft"]')).toHaveLength(5);
});
