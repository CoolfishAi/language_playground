# DESIGN v1.1 应用同步（2026-11-15）

本轮接续 DESIGN.md 的 Awesome DESIGN.md 增补与既有 Figma 更新，将剩余布局差异落实到应用。依据为 [Figma 平板首页](https://www.figma.com/design/HuIvVh5j9utuhRATgRGOua?node-id=28-286)、[手机首页](https://www.figma.com/design/HuIvVh5j9utuhRATgRGOua?node-id=6-2)、[模块入口](https://www.figma.com/design/HuIvVh5j9utuhRATgRGOua?node-id=20-105)、[训练题面](https://www.figma.com/design/HuIvVh5j9utuhRATgRGOua?node-id=4-44)、[结果](https://www.figma.com/design/HuIvVh5j9utuhRATgRGOua?node-id=4-141)、[手机结果](https://www.figma.com/design/HuIvVh5j9utuhRATgRGOua?node-id=6-194)和[家长概览](https://www.figma.com/design/HuIvVh5j9utuhRATgRGOua?node-id=4-251)的实际设计上下文与截图。

## 修正与验收条件

- 首页移除旧页头分隔线和额外底部内边距，欢迎卡与导航保持 24px。页面顶部随手机／平板／桌面使用 16／24／32px。
- 768～1023px 首页下方模块使用 96px 图标和 16px 图文间距，避免说明末字独占一行；听一听图标宽度对照平板稿为 128px。宽屏模块标题 32px，手机首页标题 28px。
- 手机断点统一到 767px：首页网格 16px 间距、模块主题竖排、语音与重听各一行、训练主操作和结果操作全宽。额外覆盖 700px，检查旧 600px 断点留下的中间宽度。
- 模块介绍卡使用公共 24px 圆角，距导航和后续区块 24px；宽屏品牌文字 26px。
- 结果奖励块去除两层重复的 12px 内边距，由共享 StarReward 提供 64px 最小高度；保留真实星数和完整庆祝图。
- 补齐浏览器 favicon：将已有品牌 logo 转为 16／32／48px ICO，修复独立浏览器预览中的 `/favicon.ico` 404，不更换品牌素材。
- 继续复用原有组件、题库、插画、音频、Repository 和训练状态。没有新增产品流程、内容审核或发布门槛。

先添加首页节奏、说明单行和结果奖励尺寸断言，修正前 5 项失败；随后补充 700px 手机断点，修正前另有 2 项失败。首轮全量运行 350 项通过、3 项结果尺寸失败：共享奖励继承 1.6 正文行高，实际 65.6px；改为动作行高 1.5，保留文字放大时自然增长，最终定向 13/13 通过。

图片截图检查仍要求成功解码，将冷启动等待从 5 秒扩至 15 秒，并在失败信息中记录具体资源路径。Firefox／WebKit 初轮各出现一项暂停断言期望`paused`却收到`ended`；改为先循环真实测试音频，检查暂停、续播后显式解除循环，继续验证原生结束事件，不替换播放器状态或音频解码。已验证修正后的夹具可通过三引擎检查，未凭复验单独确定并发负载等唯一根因。

这些问题已转为持续规范：实现约束见 [DESIGN.md](../DESIGN.md) 的「UI 回归约束」和 [组件约定](UI_COMPONENT_CONTRACT.md) 的「已知 UI 缺陷的防复发约定」；检查矩阵、真实媒体夹具与证据要求见 [TESTING.md](../TESTING.md) 的「UI 已知问题防复发」。后续修复同步维护规则与回归用例。

## 逐页检查范围

320、360、375、430、768、1024、1440px：儿童首页、听／说／故事入口、九题型及对应家长完成确认、结果、家长入口、概览／计划／历史／观察／设置、提示和退出。另检查播放器状态、提示重试、图片缺失、加载与失败、表单错误及保存、导出／清除的既有状态。

所有 10 个 Figma UI 归档资源本地文件及 SHA-256 与 manifest 一致。截图使用应用实际题目及记录，因此题文、题图、排序顺序、星数和历史条数可与 Figma 示例不同。系统中文字体继续遵循 DESIGN.md，不引入远程字体。

## 验证记录

- 生产构建：通过，正式包 73 题。
- lint、typecheck：通过。
- Vitest：88 个文件，473 项通过，包含单元和集成。
- 内容／资源引用校验：通过；浏览器图标 HTTP 200、`image/x-icon`，16／32／48px 方形 ICO。
- 最终构建 ID：`-SkX1GAxKlIiw6QFAl3N8`。
- Firefox／桌面 WebKit 定向：首轮 78/80 通过，均为同一个音频暂停时序用例失败；修正测试播放阶段后，Chromium／Firefox／WebKit 三引擎专项 3/3 通过。Firefox 和 WebKit 各 40 项均有最终通过证据；不将失败轮次改写成单轮全绿。
- Chromium 最终全量：353/353 通过（8.8 分钟，无失败、重试或跳过），包含 73 题实际流程、九题型、七宽度截图、音频、刷新恢复、键盘与 200% 文字、家长数据操作。修正结果奖励后重新跑完整套件，未用定向复验代替此结论。

环境为 Windows 10.0.19045，Playwright Chromium 158、Firefox 159.0、桌面 WebKit 27.2；具体版本、UA 与真实媒体 200／206 响应记录于各项目 `browser-environment.json`。本地预览为 `http://127.0.0.1:3000/child`，使用上述最终构建。

原始记录位于 `output/qa/ui-v11-*.log`，七宽度逐页截图位于 `output/qa/figma/<width>/`。截图总览用于逐页检查布局，不能替代原尺寸细节检查。

- [最终 Chromium 结构化报告](../output/qa/ui-v11-chromium.json)、[日志](../output/qa/ui-v11-chromium.log)
- [跨浏览器初轮报告](../output/qa/ui-v11-compat.json)、[音频三引擎复验](../output/qa/ui-v11-audio.json)
- [截图索引](../output/qa/ui-v11/screenshots.json)、[手机首页](../output/qa/ui-v11/home-375.png)、[平板首页](../output/qa/ui-v11/home-768.png)

桌面浏览器视口模拟不代表手机／iPad 真机、系统软键盘或真实读屏验收；以上物理设备场景本轮无法实测。不宣称所有 Figma 状态逐像素完全一致。

## 修改文件

- `src/components/ui/ui.module.css`：共享奖励文字行高。
- `src/features/child-app/child.module.css`、`home.module.css`、`module.module.css`、`exercise.module.css`、`result.module.css`：页头、首页、模块介绍、手机断点与结果奖励布局。
- `public/favicon.ico`：现有品牌图标的浏览器格式。
- `tests/e2e/unified-design.spec.ts`、`result-layout.spec.ts`：首页、说明、奖励尺寸和 700px 回归。
- `tests/e2e/figma-visual.spec.ts`：解码等待与资源诊断；`ui-component-consistency.spec.ts`：真实音频状态检查的可控播放阶段。
- 本文及 `TESTING.md`：本轮验收证据与范围。

## 规范固化验证（2026-11-15）

后续按用户要求将已发现问题写入AGENTS.md、DESIGN.md、组件约定及TESTING.md，并在本文补充入口。本次只修改这5份Markdown：新增14个本地链接与9个引用的E2E文件检查通过，两个定向命令通过`--list`分别发现31项及三引擎3项用例，lint、typecheck、`git diff --check`通过。用例发现不计作执行通过；本次未重跑单元、E2E或生产构建，上文产品验收数字保持为前轮实际结果。
