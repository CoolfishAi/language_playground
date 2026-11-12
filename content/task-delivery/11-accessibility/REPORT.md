# 任务 11 交付与观察记录

> 后续复核：在当前工作树运行 `pnpm exec playwright test tests/e2e/delivery11-accessibility.spec.ts --project=chromium --workers=1`，4 项通过。现有 `StoryCards` 已在边界移动后将键盘焦点转到同一卡片可用的反向按钮；下方第 1 项是旧版静态观察，不再描述当前实现。该用例文件当前仍为未跟踪草稿；浏览器模拟不等于真实读屏器或设备验证。

## 范围与验收

检查键盘及排序替代、焦点/朗读、非颜色反馈、48px 触摸目标、文字放大、减少动画和不同屏幕。新增独立回归用例与自愿试用材料；共享 UI 和业务源码未修改。本任务未改变题库发布状态。

## 已实施

- `tests/unit/delivery11-accessibility.test.tsx`：验证故事排序替代按钮名称、两端禁用、图片名称及相邻移动。
- `tests/e2e/delivery11-accessibility.spec.ts`：四条用例覆盖边界移动后的焦点、错误和完成文字、320/768px 文字放大、音频按钮尺寸及 reduced motion。夹具的合成音和图片仅用于测试，不是正式素材。
- `OBSERVATION.md`：监护人陪伴、儿童自愿参与的脚本、匿名观察表及可随时退出流程。

## 静态检查发现与最小建议

1. `src/features/story/cards.tsx`：移动到首位/末位后，刚触发的上移/下移按钮变为 disabled；当前没有显式焦点转移。建议移动后将焦点放到同卡片仍可用的反向按钮（或明确的卡片焦点目标），并验证连续键盘操作；新增 E2E 对此设立预期，目前尚未运行，不能宣称失败或通过。
2. 同文件排序后没有专用的 live region 描述卡片新位置。建议添加简洁的 `aria-live="polite"` 状态，如卡片名称和当前位置/总数，避免与 dnd-kit 自带拖动播报重复；通过真实读屏器检查两种操作。
3. `src/features/child-app/exercise.tsx` 错误重试文字是普通段落，动态出现后没有明确 live region；建议使用现有语义的 polite 状态提示，并检查不会重复播报。完成反馈已有 `role=status` 和文字；提示内容当前也没有明确动态播报，应一并验证。
4. 训练页头部返回链接未见明确 48px 最小尺寸声明；其他页面及全部状态仍需逐控件实测，不能由音频按钮测试推断全部达标。
5. `PictureOptionCard` 有 `aria-pressed`，但 `ListenChoices` 未传选择状态；选择后是否需要选中语义应结合真实流程检查，避免为一次性选择虚构持续选中状态。错误重试和完成现有文字提供非颜色信息。

这些是源码静态观察和最小建议，非屏幕阅读器或真机实测结论。共享组件由协调会话整合。

## 已执行与待执行

- `pnpm exec vitest run tests/unit/delivery11-accessibility.test.tsx`：通过，1 文件 1 测试。
- `pnpm exec playwright test tests/e2e/delivery11-accessibility.spec.ts --list`：成功发现 4 条测试；仅列举，没有运行浏览器。
- 等协调会话分配独立 Playwright 运行窗口与隔离输出目录，且提供可用服务后运行；现有默认配置会启动 3100 并使用共享产物，未擅自执行。
- 全仓 lint、typecheck、build 和 E2E 由协调会话集中排程。本次没有运行。
- 屏幕阅读器实际播报、真实儿童理解、手机/iPad 真机、完整 48px 清单和实际字体缩放尚未验证；需实际辅助技术、监护人及设备。CSS 根字号放大测试不等价于系统字体放大或浏览器缩放。
