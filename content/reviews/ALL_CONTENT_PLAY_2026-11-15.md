# 全部正式题目真实游玩覆盖

本轮当前正式包 73 题已全部通过真实 UI 完成整场课程、结果刷新、历史刷新和 JSON 导出验证，共 31 门课程。桌面 Chromium 全库专项 3/3 通过，0 失败、0 跳过、0 不稳定重试。该结果覆盖实际浏览器操作，不代表儿童本人或实体设备验收。

## 验收方式

全库专用测试在桌面 Chromium 执行三条模块路线，按正式包中的模块、难度、模式、主题拆成真实可达课程。各路线在同一隔离浏览器上下文连续完成该模块全部课程，每次都通过家长防误触入口设置难度、模式、主题；先清理上一门课程的主题，仅选当前主题，保存后返回儿童首页，从模块页点击开始新游戏。

每题检查实际题干、必需图片加载、页面宽度，手动触发正式 MP3 播放、暂停、继续直至自然结束，再通过可见图片选项、排序按钮、对话回合和儿童完成／家长记录控件作答。故事排序与复述分别完成；全库路线只播放题干，不播放示范、不打开提示，因此导出断言为 `independent`。测试脚本代点开放表达的完成记录，不代表真人儿童已经完成口头表达，也不代表能力评估。

每门课程必须完成整场、检查总星星、刷新结果页后仍能读取同一场次、返回首页核对完成次数，进入家长历史检查本课程所有题目并刷新，再实际下载 JSON。以导出的会话、题目版本、位置、完成方式、星星、唯一奖励和保存的计划反查 UI 游玩结果；不注入题库、训练记录或 IndexedDB，不直接调用训练引擎，不使用单题快捷入口。普通新课程不能夹带上一门主题。

## 动态内容与执行分配

- 题目来源：`public/content/published.json`，运行前通过产品 Zod 解析器读取；测试还请求服务上的正式包并断言与测试侧包完全一致，防止旧构建或内容缓存导致错报。
- 不写死 70 或 73。正式包新增或升级题目自动进入所属课程，按 ID、版本和题型逐题核对。新增题目无家长主题映射会明确失败，空模块也明确失败；没有 `skip`。
- 全库文件只分配给桌面 Chromium；既有 `real-use.spec.ts` 负责三内核和手机／平板的九题型、媒体故障、重试、恢复等代表流程，避免每个视口重复数百道题。
- 全库总超时按模块实际题数及 manifest 题干时长预算；每题单独命名为 `ID@v版本 题型` 的测试步骤。音频结束等待为该题登记时长加 15 秒；失败证据保留当前题目，便于定位缺失或损坏资源。

## 输出证据

每个项目／模块写入 `output/playwright/all-content/<project>/<module>/coverage.json`，并附加到 Playwright 测试报告。报告包含正式包 SHA-256、目标题目 ID／版本／题型、场次 ID、每题 attempt ID、课程内位置、完成方式、星星、实际题干播放状态，以及结果、结果刷新、首页、历史、历史刷新、导出和主题隔离的逐项事实。仅在全部断言通过后标记 `passed`；中途失败保留 `failed` 和当前题目。

同目录保存每门课程的结果截图及真实导出的备份 JSON。完整覆盖要求三份模块报告均为 `passed`，包哈希一致，所有目标 ID／版本／题型在已验证题目中恰好出现一次。只出现目标列表而没有完成证据的题目不能计入通过数。

## 实际执行结果（最新音频与播放器构建）

最终稳定快照：`C:/Users/C5/AppData/Local/Temp/language-playground-tasks-1-4-final-20261115`。正式服务为 `http://127.0.0.1:3219`，Build ID：`reJukypqh5KvFpgpZ3XQI`；本轮包含最新音频纠错、S018裁剪音频与辅助音频控件。测试使用快照中的 `qa-corpus.config.ts`，Desktop Chromium 1440×900，单 worker。执行命令：`pnpm exec playwright test --config qa-corpus.config.ts`，设置 NO_PROXY/no_proxy 为回环地址。实际 9.6 分钟完成，未改动或重建运行中的产品。

| 模块 | 课程 | 逐题完成 | 结果 |
|---|---:|---:|---|
| listen | 12 | 34 | 通过 |
| speak | 11 | 26 | 通过 |
| story | 8 | 13 | 通过 |
| 合计 | 31 | 73 | 3/3 测试通过，0失败/跳过/不稳定重试 |

全部 73 个 ID／版本／题型恰好覆盖一次，31 个真实场次、73 条独立完成记录和对应唯一奖励均经过真实下载反查。73 次题干原音频均经历开始、暂停、继续与自然结束，对应 68 个不同 audioKey；不将其表述成 141 条所有附加音频均逐条播放。每个模块连续切换课程，所有导出计划均仅保留当前主题，没有上一门主题残留。三份模块报告控制台错误均为空。

正式包指纹（经产品 Zod 解析后的 JSON）：`c48501a7fff938b39c76d65bbf176268749f847c867bc1d222ce03d9d875292a`。聚合程序比对三份通过报告的共同包指纹和当前正式包，核对全部 ID／版本／题型、73 个唯一 attempt ID、全部课程检查项及测试报告终态，并确认 31 张截图和 31 份导出备份实际存在，结果一致。

最终快照证据：

- `output/qa/tasks-1-4/corpus.json`：Playwright 原始终态报告。
- `output/qa/tasks-1-4/corpus-summary.json`：73 题 ID、版本、题型、课程、sessionId、attemptId、媒体事实与原始证据路径。
- `output/playwright/all-content/chromium/{listen,speak,story}/coverage.json`：三份模块逐课／逐题证据；同目录有 31 张整场结果截图、31 份真实导出备份。

第一阶段同样 73题/31课程通过，使用 Build `lnISnmLae2hVGevlynj53`、包指纹 `5df07fe7d12a149bbf8c45e1de1b9be54e3a1dd2345e33d42b5c933e98727eca`，已由主会话另存 phase1。上表及下列逐题证据全部来自最新构建的独立复跑，未把第一阶段结果当作最新播放器和音频修改的验收。

已通过新增／修改测试文件的 ESLint、`tsc --noEmit --incremental false`，以及只读检查材料工具迁移的 6/6 单元测试；后者曾先以旧台账门槛和 demo 依赖得到 6 个真实失败，再完成正式内容迁移。全量 lint、单元／集成、跨内核 E2E 和 production build 仍由主会话统一汇总，本专项不外推整体通过。

真实手机、iPad、目标 App 容器、扬声器听感及儿童体验未由本测试验证，也不作为新增内容发布审核流程。

## 按题目 ID／版本／题型的最终通过证据

下表来自最新构建运行终态及真实导出验证；对应完整场次和文件路径保存在最终快照 `corpus-summary.json`。

| ID | 版本 | 题型 | 真实课程 | 实玩结果 |
|---|---:|---|---|---|
| L001 | 2 | picture_select | listen:1:teaching:animal_recognition | 通过 |
| L002 | 2 | picture_select | listen:1:teaching:animal_recognition | 通过 |
| L003 | 2 | picture_select | listen:1:teaching:animal_recognition | 通过 |
| L004 | 2 | picture_select | listen:1:teaching:object_recognition | 通过 |
| L005 | 2 | picture_select | listen:1:teaching:object_recognition | 通过 |
| L006 | 2 | picture_select | listen:1:teaching:object_recognition | 通过 |
| L007 | 3 | picture_select | listen:2:teaching:action_comprehension | 通过 |
| L008 | 2 | picture_select | listen:2:teaching:action_comprehension | 通过 |
| L009 | 3 | picture_select | listen:2:teaching:action_comprehension | 通过 |
| L010 | 3 | picture_select | listen:2:teaching:action_comprehension | 通过 |
| L011 | 2 | picture_select | listen:2:teaching:attribute_comprehension | 通过 |
| L012 | 4 | picture_select | listen:2:teaching:attribute_comprehension | 通过 |
| L013 | 3 | picture_select | listen:2:teaching:spatial_comprehension | 通过 |
| L014 | 2 | picture_select | listen:2:teaching:spatial_comprehension | 通过 |
| L015 | 3 | picture_select | listen:2:teaching:single_instruction | 通过 |
| L016 | 3 | picture_select | listen:2:teaching:single_instruction | 通过 |
| L017 | 3 | picture_select | listen:2:teaching:single_instruction | 通过 |
| L018 | 1 | picture_select | listen:2:teaching:single_instruction | 通过 |
| LA001 | 1 | instruction_parent_confirm | listen:2:teaching:single_instruction | 通过 |
| L019 | 3 | sequence_select | listen:3:teaching:two_step_sequence | 通过 |
| L020 | 3 | sequence_select | listen:3:teaching:two_step_sequence | 通过 |
| L021 | 3 | sequence_select | listen:3:teaching:two_step_sequence | 通过 |
| L022 | 3 | sequence_select | listen:3:teaching:two_step_sequence | 通过 |
| L023 | 4 | sequence_select | listen:3:teaching:two_step_sequence | 通过 |
| L024 | 3 | sequence_select | listen:3:teaching:two_step_sequence | 通过 |
| L025 | 3 | picture_select | listen:4:teaching:cause_effect | 通过 |
| L026 | 3 | picture_select | listen:4:teaching:cause_effect | 通过 |
| L027 | 3 | picture_select | listen:4:teaching:cause_effect | 通过 |
| L028 | 1 | picture_select | listen:4:teaching:social_comprehension | 通过 |
| L029 | 1 | picture_select | listen:4:teaching:social_comprehension | 通过 |
| L030 | 1 | picture_select | listen:4:teaching:social_comprehension | 通过 |
| LG001 | 2 | picture_select | listen:1:generalization:animal_recognition | 通过 |
| LG002 | 1 | picture_select | listen:2:generalization:action_comprehension | 通过 |
| LG003 | 1 | picture_select | listen:2:generalization:spatial_comprehension | 通过 |
| S001 | 2 | picture_description | speak:1:teaching:picture_description | 通过 |
| S002 | 3 | picture_description | speak:1:teaching:picture_description | 通过 |
| S003 | 3 | picture_description | speak:1:teaching:picture_description | 通过 |
| S004 | 3 | picture_description | speak:2:teaching:picture_description | 通过 |
| S005 | 3 | picture_description | speak:2:teaching:picture_description | 通过 |
| S006 | 3 | picture_description | speak:2:teaching:picture_description | 通过 |
| S007 | 3 | sentence_expansion | speak:2:teaching:sentence_expansion | 通过 |
| S008 | 3 | sentence_expansion | speak:2:teaching:sentence_expansion | 通过 |
| S009 | 3 | sentence_expansion | speak:2:teaching:sentence_expansion | 通过 |
| S010 | 3 | sentence_expansion | speak:2:teaching:sentence_expansion | 通过 |
| S011 | 3 | sentence_expansion | speak:2:teaching:sentence_expansion | 通过 |
| S012 | 2 | sentence_expansion | speak:4:teaching:cause_expression | 通过 |
| S013 | 2 | question_answer | speak:2:teaching:experience_expression | 通过 |
| S014 | 3 | question_answer | speak:2:teaching:experience_expression | 通过 |
| S015 | 3 | question_answer | speak:4:teaching:reason_and_repair | 通过 |
| S016 | 2 | question_answer | speak:4:teaching:reason_and_repair | 通过 |
| S017 | 2 | question_answer | speak:4:teaching:reason_and_repair | 通过 |
| S018 | 2 | question_answer | speak:4:teaching:reason_and_repair | 通过 |
| S019 | 2 | dialogue | speak:3:teaching:turn_taking | 通过 |
| S020 | 2 | dialogue | speak:3:teaching:turn_taking | 通过 |
| S021 | 2 | dialogue | speak:3:teaching:turn_taking | 通过 |
| S022 | 2 | dialogue | speak:3:teaching:turn_taking | 通过 |
| S023 | 2 | dialogue | speak:3:teaching:caring_expression | 通过 |
| S024 | 2 | dialogue | speak:3:teaching:active_question | 通过 |
| SG001 | 2 | picture_description | speak:1:generalization:picture_description | 通过 |
| SG002 | 1 | sentence_expansion | speak:2:generalization:sentence_expansion | 通过 |
| ST001 | 3 | picture_order | story:2:teaching:daily_sequence | 通过 |
| ST003 | 4 | picture_order | story:2:teaching:daily_sequence | 通过 |
| ST002 | 3 | picture_order | story:3:teaching:cause_sequence | 通过 |
| ST006 | 3 | picture_order | story:3:teaching:cause_sequence | 通过 |
| ST004 | 3 | picture_order | story:2:teaching:event_sequence | 通过 |
| ST005 | 3 | picture_order | story:3:teaching:daily_sequence | 通过 |
| ST011 | 3 | picture_order | story:3:teaching:daily_sequence | 通过 |
| ST007 | 3 | picture_order | story:3:teaching:problem_solution | 通过 |
| ST008 | 3 | picture_order | story:3:teaching:cooperative_sequence | 通过 |
| ST009 | 3 | picture_order | story:4:teaching:social_narrative | 通过 |
| ST010 | 3 | picture_order | story:4:teaching:social_narrative | 通过 |
| ST012 | 3 | picture_order | story:4:teaching:experience_narrative | 通过 |
| STR001 | 1 | story_recall | story:4:teaching:experience_narrative | 通过 |

## 修改文件

- `tests/e2e/content-playthrough.spec.ts`：动态全库三模块整场、媒体与持久化游玩。
- `tests/fixtures/content-coverage.ts`：课程分组、包指纹和题目覆盖引用。
- `tests/fixtures/real-use-course.ts`：共享真实家长配置、开课、题型完成及 JSON 下载操作。
- `tests/e2e/real-use.spec.ts`：复用上述操作，消除重复业务流程并清理跨课程旧主题。
- `tests/fixtures/real-use-http.ts`：保留真实音频持续故障代理，增加单次真实 HTTP 503，供迁移测试验证原音频重试。

补充迁移：`scripts/qa/prepare-review-kit.ts` 与 `tests/unit/qa/review-kit.test.ts` 改为正式包的只读检查材料。源题／正式包内容与版本、资源路径和哈希、链接越界及不覆盖已填输出仍严格；新题无需历史台账项，不生成审批记录。

## 远程浏览器导出读取兼容复验

Linux 远程 WebKit 的真实下载已成功产生，但旧测试 helper 使用 `Download.path()` 读取本机文件，远程连接不提供该路径。现改为 `Download.createReadStream()` 读取真实 UTF-8 下载流再 JSON.parse，返回 unknown 继续交由现有 Zod 校验；不写临时文件、不注入记录、不跳过断言，产品 Build ID 保持不变。

根目录和最终快照的 helper 字节一致，ESLint、完整 typecheck 通过。新进程单 worker 专项 5/5 通过、0失败/跳过/不稳定重试：Chromium、Firefox、Linux远程WebKit各一条整场/结果刷新/历史/真实导出，另加Linux远程WebKit375px及768px的完整泛化课程原故障路线。新原始报告为最终快照 `output/qa/tasks-1-4/export-stream.json`，配置为 `qa-export-stream.config.ts`。旧进程缓存旧 helper 的下载路径失败由主会话另存，后续完整跨核复验单独汇总；本次没有重复运行全库或更改生产服务。
