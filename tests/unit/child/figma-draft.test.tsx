import { render, cleanup } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ChildHomeView } from '@/features/child-app/home';
import { DemoRuntimeProvider } from '@/features/child-app/runtime';
afterEach(cleanup);
it('正式首页直接使用设计素材，无内容审核限制',()=>{
 const view=render(<ChildHomeView stats={{todayCount:0,stars:0}}/>);
 expect(view.container.querySelectorAll('img[src*="figma-draft"]')).toHaveLength(5);
 view.rerender(<DemoRuntimeProvider><ChildHomeView stats={{todayCount:0,stars:0}}/></DemoRuntimeProvider>);
 expect(view.container.querySelectorAll('img[src*="figma-draft"]')).toHaveLength(5);
});
