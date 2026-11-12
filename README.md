# 语言小乐园 · Language Playground

面向 5～7 岁儿童及家长的家庭语言互动练习 Web App。通过图片、预生成语音、简单互动与星星奖励，练习听懂、表达和讲述。

这是家庭练习辅助工具，不是医学诊断、言语治疗或标准化测评系统。

## 当前状态

2026-11-12：开发文档准备阶段。仓库已有以下 10 份 Markdown，尚未初始化 Next.js 工程，没有 package.json、应用代码、正式题库 JSON、图片或音频。

本次补齐文档不等于应用已经开发完成。66 组题目是内容制作草稿，尚未审核发布；应用自动化测试与构建待工程建立后执行。

## 文档导航

| 顺序 | 文档 | 用途 |
|---|---|---|
| 01 | [AGENTS.md](AGENTS.md) | 项目开发规范、架构、隐私与交付要求，含 gitmoji 中文提交规范 |
| 02 | [PRD.md](PRD.md) | 产品范围、路由、训练流程、家长功能与验收 |
| 03 | [DESIGN.md](DESIGN.md) | 颜色 Token、字体、组件、反馈、响应式与无障碍 |
| 04 | [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md) | 目录结构、T01～T10 依赖和分阶段验收 |
| 05 | [DATA_MODEL.md](DATA_MODEL.md) | 题库契约、manifest、引擎快照、Repository 与本地数据库 |
| 06 | [QUESTION_BANK.md](QUESTION_BANK.md) | 听一听 30、说一说 24、讲故事 12，共 66 组草稿规格 |
| 07 | [TTS_GUIDE.md](TTS_GUIDE.md) | 预生成语音制作、音色确认、资源管理与播放规则 |
| 08 | [TESTING.md](TESTING.md) | 单元、集成、E2E、设备、内容和发布验收 |
| 09 | [CODEX_TASKS.md](CODEX_TASKS.md) | 可按阶段执行的开发提示词 |
| 10 | [README.md](README.md) | 当前状态、文档入口和使用说明 |

## MVP 范围

- 儿童首页、听一听、说一说、讲故事与结果页。
- 固定 JSON 题库、Zod 校验、图片选择、图片排序、固定对话和家长确认。
- AI 在内容制作阶段生成音频，浏览器按 audioKey 播放、暂停和重播。
- 统一训练引擎、提示、重试、跳过、温和奖励和中断恢复。
- IndexedDB 本地记录、家长计划/难度/观察/历史、数据导出与删除。
- 手机、平板、PC 适配；大按钮、键盘替代操作与减少动态效果。

首版不做云端账号、云同步、实时 AI 对话、儿童录音采集/上传、语音识别自动评分、广告、排行榜或积分商城。备份导入、多儿童管理与完整 PWA 离线能力为后续增强。

每个单题作答实例最多奖励 1 颗星，答错不扣星；开放式表达不设唯一标准答案。家长入口只是防误操作界面，本地 PIN 不等于可靠身份认证。

## 技术方案

Next.js App Router、React、TypeScript strict、pnpm、Tailwind CSS、Motion、Zustand、Dexie/IndexedDB、Zod、dnd-kit、Vitest 与 Playwright。

当前没有锁定依赖版本。T01 核对框架、运行环境与包管理器版本后创建锁文件；新增依赖前先检查已有能力。无需后端、注册账号或实时 AI 服务即可完成 MVP。

## 开发方式

先读 AGENTS.md → PRD.md → DESIGN.md，再阅读本阶段涉及的数据、内容与测试文档。按 SDD + TDD 小步推进，每阶段定义验收条件、先写测试、实现、检查 diff 并报告结果。

开发顺序：T01 初始化 → T02 设计系统 → T03 题库 → T04 音频 → T05 引擎 → T06 三模块 → T07 本地存储 → T08 家长后台 → T09 适配 → T10 验收。

下一步可使用的任务：

> 请阅读项目 10 份开发文档，只执行 CODEX_TASKS.md 的 T01。先检查仓库，给出简短计划和验收条件，再初始化工程、配置测试并运行适用检查。保留所有文档，不提前实现训练业务，不自动进入 T02。

此处提示词是后续操作入口，本次文档整理没有执行 T01。

## 启动与检查（工程初始化后）

以下是目标脚本约定，当前不能运行。T01 实现基础脚本，T03/T04 补齐内容校验与 TTS 脚本后再使用。

```sh
pnpm install
pnpm dev
```

```sh
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm test:integration
pnpm test:e2e
pnpm validate:content
pnpm validate:assets
pnpm build
```

`pnpm test` 应单次执行全部 unit + integration。最终 E2E 针对 production build 启动的服务运行，实际端口、浏览器安装和配置在工程初始化后补充。详细用例见 TESTING.md。

真实 TTS 生成需已确认的服务商、音色与私有环境凭据；开发、测试和浏览页面不应隐式产生 TTS 请求。统一音色未确认前先做适配器与测试替身。

## 文档来源与补充范围

来源为用户引用的[《语言训练与成长建议》聊天](chatgpt-conversation://6af53861-b280-83ea-b4ee-ecde04ad0b14)，以及仓库现有 AGENTS.md。

- AGENTS.md 原有开发要求保留，按用户要求补充 gitmoji 图标、提交类型和中文描述格式。
- PRD 使用聊天最后一次完整展示的正文，并统一首版优先级、录音边界与备份导入范围。
- DESIGN、开发计划和 CODEX_TASKS 依据可读聊天中的配色、目录与 T01～T10 正文整理，另补充可执行的阶段边界。
- DATA_MODEL、TTS_GUIDE、TESTING 和 README 根据已确定方案重建细节，不能视为原下载附件的逐字副本。
- QUESTION_BANK 保留可读的 30 道听一听、24 道说一说和前两组故事梗概；ST003～ST012 及配套提示、难度编排是本轮新增草稿。

原聊天中的 ZIP/独立文件下载附件未能通过当前聊天读取工具取回，可读开发方案在 ST002 处截断，因此对重建内容作了明确标注；没有伪称已恢复附件原文。

## 待后续实施

应用工程初始化、正式题库 JSON 与 Zod Schema、插画/音频制作、音色确认、内容审核、难度规则参数、所有产品功能及完整测试验收尚待对应阶段完成。

本地数据仅存在当前浏览器存储中，浏览器数据清理会造成丢失。后续实现提供家长主动导出与删除；不默认上传儿童资料，不采集录音、个人照片或精确生日。
