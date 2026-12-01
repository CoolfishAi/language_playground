# 语言小乐园 · Language Playground

## 当前内容与版本规则（2026-11-14 用户明确决定）

本项目为个人使用产品，只维护一个正式版本。现有及后续生成的题目、图片、故事分镜和音频直接用于正式产品，不设置独立演示版、草稿体验入口、人工审核、逐条听检或审批发布流程；内容由使用者自行把控、修改和替换。开发不得因缺少审核人、审核台账、review 字段或历史 draft/review 标记而留空正式题库、阻止接入或要求再次确认。

继续执行 Zod 结构校验、引用与文件完整性校验、必要的哈希/解码检查，以及功能、音频播放、响应式、无障碍和生产构建测试；缺失或损坏资源属于需修复的工程问题。保留素材真实来源与未知参数，不虚构审核记录或测试结论。题目作答中的家长确认（parent_review）继续用于记录孩子实际完成情况，与内容发布审核无关。

本节取代本文及历史交付材料中“审核后发布”“草稿不能正式使用”“独立演示版”等冲突要求。历史来源、状态和测试结果保留供追溯，不作为当前阻塞条件；历史测试通过也不代表当前修改已经验收。


面向 5～7 岁儿童及家长的家庭语言互动练习 Web App。通过图片、预生成语音、简单互动与星星奖励，练习听懂、表达和讲述。

这是家庭练习辅助工具，不是医学诊断、言语治疗或标准化测评系统。

## 当前状态

2026-11-15 当前正式题库为88题（听一听38、说一说30、讲故事20），使用172个音频键、208个图片键。完整文案与实际媒体对应关系见 [课程资源对照文档](COURSE_RESOURCES.md)。

### 历史进展

2026-11-12：工程、统一引擎、儿童端三模块、播放器、IndexedDB 与家长后台已接入，自动化证据见 TESTING.md。66 组 JSON 与 157 个简化 SVG 均为草稿，正式发布集为 0，音频 manifest 为空；人工内容审核、统一语音与真机验收尚未完成。

2026-11-14 最新：70 道草稿（68 教学 + LG001/SG001 两道泛化）、170 个当前漫画引用及 141 条独立音频已接入，统一音色已确认。P03 新增七张图，STG001 四图齐备但两段音源待补；210 条提示保持文字/家长示范。详情见 [P03 记录](content/task-delivery/05-generalization/P03_PROGRESS_2026-11-14.md)。真实读屏、内容审核、家庭试用和真机验收仍待完成，正式发布 0 题。以下早期记录保留供追溯。

本轮无新配音工程收尾：修复 WebKit 提示禁用焦点、故事复述慢加载占位，补跨平台审阅/导出与浏览器报告；Chromium/Firefox/Linux WebKit 各 183 项通过，Windows WebKit 局部播放失败仍保留，见 [P06 复验](content/reviews/P06_BROWSER_QA_2026-11-14.md)。另新增 [部署素材盘点](DEPLOYMENT.md)，原件和人工审核不变。

2026-11-13：在首批 66 组之外新增 LA001 真实动作和 STR001 单独复述两个独立草稿，题库共 68 道；现有图片仍为草稿，正式音频与人工审核尚未完成。

文档已补充 12 个家庭陪伴案例、SCN 使用场景、REQ 验收追踪和 R01～R07 后续任务。可从 [题型案例](QUESTION_BANK.md#10-家庭陪伴案例补充) → [PRD 需求](PRD.md#十七可追踪需求与完成规则补充) → [后续计划](DEVELOPMENT_PLAN.md#8-后续开发与内容交付计划) 阅读。实际音频交付采用已确认的豆包来源样本，阿里云/Azure方案已取消，不新增服务商 API；当前来源、登记和听检状态见 [TTS_GUIDE.md](TTS_GUIDE.md)。本轮 1～11 项已分别创建独立执行会话，见 [TASK_SESSIONS.md](TASK_SESSIONS.md)。

## 文档导航

当前正式88题的文案、图片、音频和资源键集中在 [课程资源对照文档](COURSE_RESOURCES.md)，支持按题号查找和点击素材文件。题库或媒体变更后运行 `pnpm docs:resources` 更新。

| 顺序 | 文档 | 用途 |
|---|---|---|
| 01 | [AGENTS.md](AGENTS.md) | 项目开发规范、架构、隐私与交付要求，含 gitmoji 中文提交规范 |
| 02 | [PRD.md](PRD.md) | 产品范围、路由、家庭使用场景、REQ 需求与异常验收 |
| 03 | [DESIGN.md](DESIGN.md) | 颜色 Token、字体、组件、反馈、响应式与无障碍 |
| 04 | [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md) | T01～T10 基线、R01～R07 剩余依赖、内容与发布门禁 |
| 05 | [DATA_MODEL.md](DATA_MODEL.md) | 题库契约、manifest、引擎快照、Repository 与本地数据库 |
| 06 | [QUESTION_BANK.md](QUESTION_BANK.md) | 66 组草稿规格、12 个陪伴案例、泛化设计与审核模板 |
| 07 | [TTS_GUIDE.md](TTS_GUIDE.md) | 预生成语音制作、音色确认、资源管理与播放规则 |
| 08 | [TESTING.md](TESTING.md) | 单元、集成、E2E、设备、内容和发布验收 |
| 09 | [CODEX_TASKS.md](CODEX_TASKS.md) | 可按阶段执行的开发提示词 |
| 10 | [README.md](README.md) | 当前状态、文档入口和使用说明 |

204 条无音频键提示已整理为 [136 条文字线索和 68 条家长示范](content/task-delivery/03-audio/UNKEYED_HINTS.md)，当前保留文字交互和示范帮助记录。

音频专项制作见 [AUDIO_GENERATION.md](AUDIO_GENERATION.md)：包含当前全量语音正文、逐条生成提示词、建议文件名、试听顺序，以及未决定配音的提示和泛化候选。

漫画素材与角色设定目录原先经 `/demo/library` 查看（2026-11-16 演示路由已删除）；素材台账与来源见下文链接。141 条候选语音已接入手动播放，演示记录单独存储；统一音色已确认，逐条内容听检待完成。角色设定见 [CHARACTERS.md](CHARACTERS.md)，制作提示词、来源与哈希见 [漫画台账](content/illustrations/README.md)，运行说明见 [DEMO.md](DEMO.md)。

动物角色素材包含小猫、小狗、小兔和小猫睡觉场景，可通过统一 `CharacterIllustration` 组件复用。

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

依赖版本由 package.json 和 pnpm-lock.yaml 锁定；使用 Node.js 22.12 及以上的 22.x 或 24.x（本次 pnpm 脚本使用 22.23.4）及 pnpm 10.33.0。无需后端、注册账号或实时 AI 服务即可完成 MVP。

## UI 设计交付

[设计稿索引](design/README.md) · [设计规范](DESIGN.md) · [页面与交互交接](UI_HANDOFF.md)。原始PNG与来源清单已归档；当前为草稿，视觉方案代码还原和真机验收仍待进行。

## 开发方式

先读 AGENTS.md → PRD.md → DESIGN.md，再阅读本阶段涉及的数据、内容与测试文档。按 SDD + TDD 小步推进，每阶段定义验收条件、先写测试、实现、检查 diff 并报告结果。

开发顺序：T01 初始化 → T02 设计系统 → T03 题库 → T04 音频 → T05 引擎 → T06 三模块 → T07 本地存储 → T08 家长后台 → T09 适配 → T10 验收。

## 启动与检查

启用 Corepack 并安装项目指定的 pnpm 后，执行：

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

访问 http://localhost:3000。生产模式使用 `pnpm build` 后运行 `pnpm start`。

```sh
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm test:integration
pnpm test
pnpm validate:content
pnpm validate:assets
pnpm build:published
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

跨浏览器检查先执行 `pnpm exec playwright install chromium firefox webkit`，构建后运行 `pnpm test:e2e:compat`。该配置复用生产服务，串行运行三种引擎，并将产物写入 `test-results/compat`；同一时间只运行一个验收进程。

GitHub Actions 配置位于 `.github/workflows/ci.yml`：推送 master、提交到 master 的 PR 和手动运行均会执行 lint、类型与内容/资源检查、单元/集成、生产构建，再由 Chromium/Firefox/WebKit 分别验证同一构建。失败报告、截图和 trace 可在 Actions 的 Artifacts 中下载，保留 3 天。先构建后运行 `pnpm test:e2e:ci --project=chromium` 可复现相应浏览器任务，完整范围与限制见 [TESTING.md](TESTING.md#github-actions-ci2026-11-15)。CI 不调用 TTS 服务，也不自动部署产品。

Linux WebKit 的 Docker 复验入口为 `pnpm test:e2e:webkit:remote`。采用[官方远程浏览器方式](https://playwright.dev/docs/docker#remote-connection)，容器与项目 Playwright 均固定为 1.65.0。先在一个终端启动浏览器服务：

```sh
docker run --rm --init --name language-playground-webkit -p 127.0.0.1:3900:3900 mcr.microsoft.com/playwright:v1.65.0-noble sh -c 'npx -y playwright@1.65.0 run-server --port 3900 --host 0.0.0.0'
```

另一终端从项目根目录执行 `pnpm build` 和 `pnpm test:e2e:webkit:remote`。该入口自动管理 3100 生产服务，通过 `<loopback>` 访问本机应用，默认连接 `ws://127.0.0.1:3900/`；可用 `PLAYWRIGHT_WEBKIT_WS_ENDPOINT` 指定浏览器服务地址。日志/JSON 报告在 `output/qa/linux-webkit`，trace 在 `test-results/webkit-remote`。结束后执行 `docker stop language-playground-webkit`。升级项目 Playwright 时同步更新镜像与容器内服务版本。

E2E 使用独立的 3100 端口启动 production 服务，需先构建。现有测试覆盖三模块九题型、音频、恢复与家长后台，使用隔离测试夹具；完整产品验收进度见 TESTING.md。内容校验覆盖源题库 208 道候选题，正式包为 167 题（由 `content/demo/courses.json` 选题，未编入的 41 道重复题必须登记在 `content/demo/retired.json`，构建做四集合断言）。`pnpm validate:assets` 校验正式包引用的真实资源，`pnpm validate:orphan` 输出未引用图片报告；构建会在题库、courses.json 与退役清单不一致时失败，不会静默丢题。

`pnpm dev` 和 `pnpm build` 会先导出静态 `public/content/published.json`。浏览器只读取经过 Schema、审核状态和真实资源检查的发布 bundle，不直接加载草稿库。当前 bundle 为 167 题正式内容；`pnpm build:published` 重新导出。

最低系统及浏览器版本尚待确认；Next.js 当前基线为 Chrome/Edge 111、Firefox 111、Safari 16.4，不能代替目标设备实测。

已收到 141 条真实 WAV，完成哈希/正文核对、文件头副本修复和 MP3 完整解码，素材哈希与正文核对见交付记录。原始 AIGC 标识来源为豆包，模型与音色 ID 未知；用户已确认采用本批音色，以六段实物样本作为统一基准；逐条内容仍待听检，不标作 GPT 来源。2026-11-14 已登记到正式音频目录和 manifest，全部为 draft，支持真实来源和未知参数的离线导入。详见 [本批接收记录与听检表](content/audio-deliveries/2026-11-13/README.md)，无需 API 或密钥。

旧工具的全库任务清单可用 `pnpm tts:generate --dry-run` 查看，六段候选清单用 `pnpm tts:generate --dry-run --sample` 查看；dry-run 不发服务商请求，也不生成音频。历史 Azure 适配器保留，但其真实生成命令不再是当前使用流程。MP3 制作校验需要 ffmpeg 与 ffprobe 在 PATH 中，浏览器播放无需安装它们。测试音或开发备用朗读不算正式素材，发布以正式包资源校验为准（无人工审核门禁，2026-11-15 项目约定）。

## 文档来源与补充范围

来源为用户引用的[《语言训练与成长建议》聊天](chatgpt-conversation://6af53861-b280-83ea-b4ee-ecde04ad0b14)，以及仓库现有 AGENTS.md。

- AGENTS.md 原有开发要求保留，按用户要求补充 gitmoji 图标、提交类型和中文描述格式。
- PRD 使用聊天最后一次完整展示的正文，并统一首版优先级、录音边界与备份导入范围。
- DESIGN、开发计划和 CODEX_TASKS 依据可读聊天中的配色、目录与 T01～T10 正文整理，另补充可执行的阶段边界。
- DATA_MODEL、TTS_GUIDE、TESTING 和 README 根据已确定方案重建细节，不能视为原下载附件的逐字副本。
- QUESTION_BANK 保留可读的 30 道听一听、24 道说一说和前两组故事梗概；ST003～ST012 及配套提示、难度编排是本轮新增草稿。

原聊天中的 ZIP/独立文件下载附件未能通过当前聊天读取工具取回，可读开发方案在 ST002 处截断，因此对重建内容作了明确标注；没有伪称已恢复附件原文。

## 实施进度与待办

工程、通用组件、内容校验、统一训练引擎、儿童端三模块、播放器、IndexedDB 与家长后台已接入。首页为 `/child`，家长入口为 `/parent/gate`。正式题库仍为空，模块入口会显示准备中的空态。

当前为 68 道教学和 2 道泛化草稿，九类题型已实现。170 个使用中的漫画 key/162 张图、141 条独立音频及 210 条文字提示已接入；另备 STG001 四图，尚缺两段完整音源。302 项图片清单包含 128 项历史 SVG，人工审批仍 pending。L5 和自动升降级留后续。

最新第 1～9 项固定基线、Windows WebKit 真实 HTTP 供音、快速导航、图片恢复和人工验收准备见 [本轮记录](content/reviews/ADVANCE_01_09_RESULTS_2026-11-14.md)；141 条听检、70 题/420 项人工结论、真机和家庭体验仍待完成。[验收包使用说明](content/reviews/ACCEPTANCE_PREPARATION.md) 和 [开发计划](DEVELOPMENT_PLAN.md) 提供接下来的步骤；不将固定基线等同共享工作区并行 UI 的全量验收。

部署前运行 `pnpm release:inventory`，可核对当前应用需要的 325 个 public 文件和另外 574 个原件/制作文件/未引用素材。报告保留实际哈希和来源清单指纹，只写入 output/release，不修改原件或批准内容。完整范围和后续发布步骤见 [部署说明](DEPLOYMENT.md)。

本地数据仅存在当前浏览器存储中，浏览器数据清理会造成丢失。家长设置页提供主动导出和删除；不默认上传儿童资料，不采集录音、个人照片或精确生日。

家庭成员素材包含姐姐、爸爸、外婆、尼尼和外公；幼儿园角色素材先提供两位同伴与一位老师的待补资料草稿。

## 2026-11-14 内容使用方式调整

依用户明确要求，本个人产品不设演示版本或人工审核发布门槛。正式构建使用现有题目及图片、音频，保留题目结构、资源文件和哈希校验；不填写虚构审核记录。演示路由与独立演示数据已删除（2026-11-16），应用只有正式运行时；题目索引构建链一并移除，题目状态以发布构建为准。当前内容仍由使用者自行检查和修改，既有历史审核记录只代表当时状态。
