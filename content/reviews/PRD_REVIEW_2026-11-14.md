# PRD 整体校对记录（2026-11-14）

本次仅校对 PRD、当前开发计划及相关文档入口，不改业务、题库、媒体或人工批准。依据为实际源码、JSON、正式/演示 manifest、审核台账和已有测试证据。历史阶段记录保留在 TESTING.md、TASK_SESSIONS.md 和具体交付报告中。

## 已修正的口径

| 项目 | 发现 | 校对结果与依据 |
|---|---|---|
| 当前数量 | 部分正文/计划仍写 66 题或等待新题型 | 当前 68 teaching 草稿：31/24/13，LA001 与 STR001 已有独立题和 Renderer；原 66 为历史基线 |
| 制作与发布 | 漫画演示被混同正式图片就绪 | demo 为 167 个 key/159 张漫画；正式清单仍是 295 个 SVG 条目，需登记实际题图并保留来源；发布题数 0 |
| 图像构建 | 正式改 src 会影响现有 demo 来源校验 | demo-bundle 当前要求 generated.sourceSvg 等于正式原 src；P01 必须同时兼容 SVG 制作来源与登记后的漫画路径，先小批后扩量 |
| 正式角色/UI | 首页面、模块、结果页仍有正式/演示素材分支 | ChildHomeView、ModuleView、ResultPage 的部分正式分支仍使用 Rabbit SVG；P01 逐处核对并复用已审核漫画，其他已复用插画不重复开发 |
| 音频来源 | 旧文仍写 GPT 文件待接收/音色未选 | 实际来源豆包、用户已选择六段样本；141 条 MP3 已完整检查并导入正式目录为 draft；参数未知用 null 和 sample-set 项目标识 |
| 文字提示 | 204 条仍被笼统列为待制作语音 | 实际 136 text、68 example 已分类，当前继续文字/家长示范；人工内容审批仍 pending，后续配音逐条决定 |
| 故事流程 | 主流程只写打乱排序，易误解 story_recall | 明确 picture_order 排序+复述，story_recall 固定顺序直接讲；两类示范按需且整题只结算一次 |
| 音频交互 | “系统播放下一句”和禁止自动播放表述含混 | 回合按用户操作切换，任务/追问/示范手动播放；明确完成保存后已审核鼓励是既有规则，恢复不自动发声 |
| 反馈与原始设想 | 减少干扰选项没有实现，却列在普通提示行为中 | 当前不删选项，原设想保留为 D01 待决；本轮不变更产品行为，不假称已完成 |
| 关卡与泛化 | 等级/模式支持易被理解为内容全覆盖 | 当前题库全 teaching，L1～L4，无 L5；generalization 三稿未齐资源/未接入，默认 L1/L1/L2 且家长手动配置 |
| 首页/每日时间 | 今日进度、星星、训练时长偏好易误解 | 首页为今日完成场次和累计星星；dailyMinutes 默认 10，只保存偏好，未实现到时提醒/强制结束；后台统计使用本地完成记录 |
| 奖励单位 | “每个任务一星”可能与多题结果累计混淆 | 每个作答实例 ≤1 星，多题场次可累计；同一故事排序和复述不分别奖励 |
| PWA/数据入口 | 产品形态含 PWA，数据字段看似昵称/头像编辑功能 | 首版为 Web App；PWA 安装/完整离线留后续。本地单档案字段可选，当前无昵称/头像编辑；家长入口为算术防误触保护 |
| 成功指标 | 指标名单可能被当作已实现远程看板 | 标记为家庭试用/本地验收观察目标，不新增追踪、不承诺已建指标看板 |
| 剩余计划 | 仍重复列音频导入、204 提示整理、原件归档/四条测试未纳管 | 将已完成项移出待开发；重新列 P01～P07 并映射 R01～R07，保留后续范围与待决 |

## 代码和数据依据

- `content/question-bank/*.json`：68 题、9 类 Renderer 对应类型，全 draft/teaching，L1～L4。
- `content/manifest.json`：295 项 SVG 图片草稿、141 项 MP3 音频草稿；`public/content/published.json`：0 题。
- `content/demo/illustrations.json`、`public/content/demo.json`：167 图片 key、159 个独立漫画文件。
- `content/reviews/ledger.json`：68 条内容台账、408 项人工检查仍 pending。
- `src/lib/content/demo-bundle.ts`：演示来源、draft 和真实资源校验。
- `src/features/child-app/{home,module,result,exercise}.tsx`：首页统计、关卡、素材分支、手动音频与结算。
- `src/features/parent/{shell,views,model}.tsx/ts`、`src/types/database.ts`：算术确认、计划设置、每日时长偏好和本地记录。
- `src/features/listen/choices.tsx`：按当前选项顺序展示，没有按提示自动删选项。
- `content/task-delivery/05-generalization/`：LG001、SG001、STG001 独立草稿，未并入运行时题库。
- `TESTING.md`：最近 376 项单元/集成、164 项 Chromium E2E、lint/typecheck/build 通过；跨浏览器旧证据不能替代当前真机验收。

## 当前建议顺序

先 P01 正式漫画登记及演示兼容，P02 核对无障碍；家长从现有三题演示进行 P04 听检/试用；完成实际版本和设备证据后做 P05 非空正式小批。P03 泛化资源可独立准备，随后扩量、P06 最终设备复验和 P07 部署交付。详细前置与退出条件见 DEVELOPMENT_PLAN.md 第八节。

D01 为原始交互设想待决，本次未代替产品决定。图像来源/指定模型记录及最低设备支持范围仍需实际核对。音色选择不重复确认，内容批准、真机与孩子体验均不由自动化代填。

## 本轮验证范围

已检查 50 个本地链接/章节锚点、Markdown 围栏和实际源数据计数：68 题、295 个正式 SVG 条目、167 个演示 key/159 张漫画、141 条正式音频草稿、发布 0 题。`pnpm exec vitest run tests/unit/content tests/unit/tts/audio-delivery.test.ts` 共 7 文件 30 项通过；lint、typecheck、内容/资源校验和审核台账一致性检查通过（68 条台账、0 个一致性问题）。运行时、JSON 内容、媒体和审核结论不变，不重复执行生产构建或浏览器 E2E；上述 376/164 属于已有工程证据，不当作本次重新执行结果。
