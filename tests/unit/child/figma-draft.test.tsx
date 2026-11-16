import { render, cleanup } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ChildHomeView } from '@/features/child-app/home';
afterEach(cleanup);
it('正式首页直接使用设计素材，无内容审核限制',()=>{
 const view=render(<ChildHomeView stats={{todayCount:0,stars:0}}/>);
 expect(view.container.querySelectorAll('img[src*="figma-draft"]')).toHaveLength(5);
});
