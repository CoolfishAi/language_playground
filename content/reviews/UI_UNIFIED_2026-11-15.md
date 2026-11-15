# 统一 UI 实施与验收（2026-11-15）

## 范围与参考

按用户“Awesome-design-md 参考改造统一 UI”要求实施。参考 [Awesome DESIGN.md](https://github.com/VoltAgent/awesome-design-md) 的设计语言、Token、组件与页面规则组织方式，以及其 [Notion 参考页](https://getdesign.md/notion/design-md) 的温暖、简洁、柔和表面方向，结合本项目已有儿童漫画与奶油/薄荷/蓝/黄色体系。

本轮没有新增依赖；复用现有插画、音频、公共控件与训练流程。工作区其他任务正在修改的素材、覆盖率文档和测试保持原状，不计入本轮 UI 修改。

## 修改文件与效果

| 文件 | 改动 |
|---|---|
| `src/styles/tokens.css` | 补齐模块底色、提示底色、浅边框、媒体/胶囊圆角、卡片悬停与按钮阴影 |
| `src/config/training-modules.ts` | 模块背景统一引用语义 Token |
| `src/components/ui/ui.module.css` | 公共按钮、音频控件、图片、提示与奖励复用 Token；加载与禁用状态保留原语义 |
| `src/features/child-app/home.tsx`、`home.module.css` | 欢迎语、真实进度、欢迎插画组成顶部欢迎区；保留上 1 下 2 布局与窄屏单列；模块入口使用薄荷/蓝/黄色 |
| `src/features/child-app/child.module.css` | 页头分隔及公共圆角 Token |
| `src/features/child-app/module.module.css` | 宽屏模块介绍和插画横排，手机维持竖排 |
| `src/features/child-app/exercise.module.css` | 任务区统一白色卡片、边框和留白；提示、图片与反馈引用 Token |
| `src/features/child-app/result.module.css` | 结果页居中卡片，限制窄屏图片和奖励宽度，保留真实星数和既有操作 |
| `src/features/child-app/exit-dialog.module.css` | 弹窗反馈复用提示底色 Token |
| `src/features/parent/parent.module.css`、`controls.module.css` | 家长卡片、导航、表单与反馈共用视觉变量；窄屏导航保留原有操作空间 |
| `tests/e2e/unified-design.spec.ts` | 四档首页布局与图片就绪截图；儿童、音频和家长主操作的共享样式及 reduced motion 回归 |
| `DESIGN.md` | 补充本轮视觉、布局、组件与验收规则 |

## 验收证据

- 新增 5 项回归先在改造前执行，均失败：欢迎图尺寸/位置和公共按钮阴影尚未满足新规则；实现后定向 5/5 通过。
- `pnpm test --maxWorkers=2`：最终完整运行 **88 文件、473 项通过**，包含单元与集成。默认并发的早期轮次中断，不作为通过证据。
- `pnpm lint`、`pnpm typecheck`：通过。
- `pnpm build`：通过；本轮构建 ID `4rw8rJ5Km9nHBWfv0AkVy`。仅通过进程环境变量降低构建并发，没有改动项目配置。
- `pnpm exec playwright test --workers=4`：完整 Chromium E2E **347/347 通过**，耗时 9.6 分钟，无失败、重试或跳过；包含新增的 5 项回归。覆盖三模块正式全题库、九题型、音频播放、提示重试、刷新恢复、奖励、本地记录、家长页面、异常状态、键盘和 reduced motion，以及 320/360/375/430/768/1024/1440 宽度。
- 手动查看了桌面和 375px 首页、1440px 模块入口、768px 选择题、320px 结果页及 375px 家长概览截图。
- 截图等待图片实际加载/解码；不以图片元素已占位代替资源就绪。

原始日志：`output/playwright/unified-design/{build,lint,typecheck,unit-integration,full-e2e-final}.log`。本轮逐屏证据：`output/qa/figma/{320,360,375,430,768,1024,1440}/`。

[桌面首页预览](../../output/playwright/unified-design/preview-desktop.png) · [手机首页预览](../../output/playwright/unified-design/preview-mobile.png)

## 覆盖范围与限制

本轮浏览器检查为桌面 Chromium 和视口/文字放大/减少动态效果模拟。没有执行 iOS、Android、iPad 真机或真人读屏，不将截图与桌面自动化标称为真机通过；本轮也未重跑 Firefox、WebKit。历史其他浏览器结果不替代本轮验收。
