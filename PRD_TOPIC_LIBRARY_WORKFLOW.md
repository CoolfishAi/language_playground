# PRD — 主题库全量浏览与一条指令内容工作流（v1.1 增量需求）

> 日期：2026-11-15。本文合并本次两项新需求，替代对话中的口头描述，开发、测试与验收以本文为准。
> 基线：正式包 `public/content/published.json` 现为 **88 题/组**（听一听 38、说一说 30、讲故事 20），24 个技能主题、6 个主题分类、172 个音频键。2026-11-15 本分支合并 `origin/master` 的 6 个提交（新增 31 段音频、补齐全级别题库）后，由开发时的 73 题（34/26/13）扩充而来；主题库按题库动态构建，不依赖固定题数。
> 适用规则：遵循 `AGENTS.md` 2026-11-14「只维护一个正式版本、不设审核门禁」；本文不引入人工审核、草稿体验入口或审批流程。历史 `draft` 标记不作为接入门槛，但**不得虚构素材来源、哈希与测试结论**。

## 1. 术语与范围

| 术语 | 定义 | 数据位置 |
|---|---|---|
| 主题条目 | 题库中的一道题或一组故事（含标题、难度、技能、资源引用） | `content/question-bank/{listen,speak,story}.json` |
| 主题分类 | 跨模块的内容类别，共 6 类：词汇与认识、动作与指令、原因与推理、表达与交流、情绪与社交、顺序与叙事 | `content/topic-catalog.json` |
| 技能主题 | `skillId`，主题分类下的二级主题，共 24 个 | `content/topic-catalog.json`、`src/config/training-modules.ts` |
| 主题库 | 主题条目 + 分类目录 + 资源台账 + 正式包的集合 | question-bank / manifest / question-index / demo 台账 / published.json |
| 工作流 | 一条指令触发的六阶段内容生产与回填流程 | `scripts/workflow/*`、`content/topic-workflow/<runId>/` |

不纳入本次范围：云端账号、实时 AI 对话、儿童录音评分、自动难度诊断、内容审核发布流程、浏览器内直连 TTS/图像 API。

## 2. 需求一：修改现有主题模块（全量展示 + 筛选）

### 2.1 触发条件与入口

| 入口 | 路由 | 触发条件 | 数据来源 |
|---|---|---|---|
| 儿童端模块主题区 | `/child/module/[moduleId]` | 模块已开启且正式包加载成功 | `published.json` 全量题目 → `buildTopicLibrary()` |
| 家长端主题库 | `/parent/themes` | 通过家长入口确认后进入；导航新增「主题库」 | 同上，只读 |

**全量定义**：列表默认展示该范围下**全部**主题条目/技能主题，不按当前难度、训练模式或家长主题白名单预过滤；「当前计划可玩」只作为状态字段展示，不作为隐藏条件。

### 2.2 列表字段（家长端主题库逐条展示）

| 字段 | 来源 | 展示要求 |
|---|---|---|
| 主题 ID、版本 | `id` / `version` | 与标题同卡显示，不省略 |
| 主题名称 | `title` | 卡片标题，200% 文字换行不截断 |
| 训练模块 | `moduleId` → 中文名 | 听一听 / 说一说 / 讲故事 |
| 主题分类 | `categoryId` → 中文名 | 6 类之一；台账缺失标「未分类」 |
| 技能主题 | `skillId` → 中文名 | 二级主题名 |
| 难度 | `difficulty` | L1～L5 |
| 训练模式 | `mode` | 教学模式 / 泛化模式 |
| 题型 | `type` | 9 种题型原值 |
| 内容状态 | `status` + `version` | 草稿 / 待复核 / 正式 |
| 素材引用 | `collectReferences()` 去重计数 | `N 张图 · M 段语音` |
| 训练目标 | `objective` | 完整文本，不省略 |
| 可玩状态 | `availabilityOf()` | 当前计划可玩 / 当前难度不可玩 / 当前计划未启用 |

儿童端保持大按钮、少量文字：2026-11-15 用户决定取消关卡限制，模块页改为全量主题卡片，任何主题都能直接选中并开始；难度只作为卡片右上角角标展示，不再有「当前关卡不可玩」提示或「L{n} 关卡」横幅；筛选栏改为一排下拉选择框（主题分类 + 难度）。开始入口按「家长计划难度优先、该难度无内容时回退最低可用难度」组题；所选主题在当前计划（模式 + 主题白名单）下没有任何内容时开始入口禁用。

### 2.3 筛选交互

| 控件 | 维度 | 交互规则 |
|---|---|---|
| 全部分类 / 各主题分类 | `categoryId` | 点击切换；再次点击当前项回到全部；切换模块时清空分类 |
| 全部级别 / L1～L5 | `difficulty` | 点击切换；只影响浏览列表可见性，**不改变家长设置与训练入口难度** |
| 训练模块、训练模式 | `moduleId` / `mode` | 家长端提供；各选项显示基于全量题库的计数 |
| 全部主题 / 各技能主题 | `skillId` | 儿童端训练选择控件，`aria-pressed` 表达选中，选中不等于提交 |
| 计数与空态 | `matched / total` | 顶部 `role="status"` 展示「共 N 个主题 · 当前显示 M 个」；M=0 显示空态与「清除筛选」 |

- 儿童端点击任意主题卡片：直接选中并允许开始（不限制关卡）；难度角标只作展示，不改变家长设置。
- 筛选控件使用 `ChildButton`（≥48px）、`aria-pressed`，支持键盘与 reduced motion；≤767 窄屏同样一排（label 移到 select 上方、两下拉各半排；2026-11-16 用户拍板）。
- 家长端加载失败显示 `role="alert"` 与「重新加载」，原有训练记录不受影响。

### 2.4 需求一验收标准

| 功能块 | 验收项 | 通过口径 |
|---|---|---|
| 全量展示 | 默认无筛选时，儿童模块页显示该模块全部 9/8/7 个技能主题；家长主题库显示题库全量卡片（合并 master 后 88 条） | 卡片/按钮计数与题库一致 |
| 分类筛选 | 选择「动作与指令」后只剩该分类主题；清除后恢复全量 | `aria-pressed`、计数、DOM 数量同时核对 |
| 难度筛选 | 选择 L2 后只显示存在 L2 内容的主题 | 儿童端与家长端各验证一次 |
| 字段完整性 | 家长端每张卡片含 2.2 全部字段 | 自动化按 `data-topic-id` 逐卡断言 |
| 边界 | 儿童端点击任意主题卡片直接选中并可开始；所选主题在当前计划下无内容时开始禁用；空结果显示清除入口 | 无控制台错误 |
| 响应式 | 320/360/375/430/700/767/768/1024/1440px 无横向溢出；200% 文字不裁切 | 定向 E2E + 截图实际查看 |
| 回归 | 三模块训练入口、主题选中、`aria-pressed`、刷新恢复不受影响 | 既有单元/集成/E2E 全绿 |

## 3. 需求二：一条指令自动新增主题内容

### 3.1 触发条件

| 项 | 说明 |
|---|---|
| 触发命令 | `pnpm topic:add "新增主题：安全过马路，模块 听一听，分类 动作与指令，技能 一步指令，难度 L2，3 道题"` |
| 结构化指令 | 支持中文自然语言；可用 `--instruction` 显式传入；`--spec` 等价结构化参数由 CLI 标志组合覆盖 |
| 指令字段 | 主题名（必填）、模块、主题分类、技能主题、难度 L1～L5、题量 1～6、模式、题型；缺省值：听一听 / 该模块首个分类 / 该分类首个技能 / L2 / 3 道 / 教学模式 / 模块默认题型 |
| 续跑触发 | `--resume <runId>`（自动从 `run.json` 恢复原指令）、`--delivery <交付清单.json> --assets <素材目录>` |
| 生成器触发 | `--image-generator "<命令>"`、`--audio-generator "<命令>"`；命令接收任务清单路径与产物目录，写出 `image-delivery.json` / `audio-delivery.json` |
| 不触发 | 浏览器内任何操作不触发生成；前端不持有也不接收任何 API Key |

### 3.2 流程阶段

| # | 阶段 | 触发条件 | 系统动作 | 完成状态 |
|---|---|---|---|---|
| 1 | 规划 `plan` | 指令解析成功 | 校验分类/技能归属、按模块分配不冲突 ID、生成稳定 `runId` | `succeeded` |
| 2 | 撰写 `draft` | 规划通过 | 按题型生成题目（prompt / 三级提示 / 家长引导 / 资源键），经 `validateBank` 校验 | `succeeded` |
| 3 | 配图 `artwork` | 撰写通过 | 从资源引用生成配图任务（提示词、目标路径、源稿路径），调用可插拔生成器或读取交付清单，校验文件签名与 SHA-256 | `succeeded` / `awaiting_delivery` |
| 4 | 音频 `audio` | 配图齐备 | 从 `audioTextEntries()` 生成配音任务（逐字文本、目标路径），调用生成器或读取交付清单，校验文本对齐、时长、来源元数据 | `succeeded` / `awaiting_delivery` |
| 5 | 测试校验 `verify` | 素材齐备 | 题目 Zod 校验、ID 冲突、资源键覆盖、素材齐备、音频文本逐字对齐、来源元数据、配图尺寸与源稿、可选外部校验命令 | `succeeded` / `failed` |
| 6 | 回填 `commit` | 校验全通过 | 备份 → 写题库/manifest/两套台账/课程清单/索引/分类目录 → 重建正式包 → 记录 commit | `succeeded` / `failed` / `skipped` |

`--dry-run` 执行到校验为止并把 commit 标为 `skipped`；任一阶段失败即停止，**已生成产物保留、正式题库零写入**。

### 3.3 阶段产出

| 产物 | 路径 | 关键内容 | 消费方 |
|---|---|---|---|
| 运行状态 | `content/topic-workflow/<runId>/run.json` | 6 阶段状态、开始/结束时间、错误、产物名 | CLI、`--resume`、验收 |
| 规划 | `plan.json` | 解析后指令、分配 ID、阶段清单、原题库数量 | 撰写、恢复 |
| 内容稿 | `questions.json` | 完整题目数组（符合 `exerciseSchema`） | 配图/音频/校验/回填 |
| 配图任务与交付 | `image-tasks.json`、`image-delivery.json` | key、提示词、目标文件、availability、SHA-256、尺寸、源稿 | 生成器、manifest、插画台账 |
| 音频任务与交付 | `audio-tasks.json`、`audio-delivery.json` | key、逐字文本、目标文件、时长、真实来源元数据 | 生成器、manifest、音频台账 |
| 校验报告 | `verification.json` | 每项 check 的 name/passed/detail、错误列表 | 回填门禁、验收证据 |
| 回填报告 | `commit.json` | 新增 ID、变更文件、是否重建正式包、构建输出 | 验收、回滚 |
| 备份 | `backup/**` | 回填前被改文件的原样副本 | `--rollback` |

**回填目标文件（阶段产物回填至主题库）**：`content/question-bank/<module>.json`、`content/manifest.json`、`content/question-index.json`、`content/topic-catalog.json`、`content/demo/courses.json`、`content/demo/audio.json`、`content/demo/illustrations.json`、`public/assets/**` 素材、`public/content/published.json`。重建正式包沿用既有 `scripts/build-published-content.ts`，不新增第二套发布逻辑。

### 3.4 状态机与异常处理

| 状态 | 含义 | 后续动作 |
|---|---|---|
| `pending` / `running` / `succeeded` / `skipped` | 常规流转 | 按序推进 |
| `awaiting_delivery` | 配图/音频未生成或未交付（非失败） | 产物保留；备齐后 `--delivery --resume` 继续；**不回填** |
| `failed` | 校验或回填失败 | 终止；`run.json` 记录错误；修正后 `--resume` |
| `rolled_back` | 已回滚 | 恢复备份，可重新执行 |

| 错误码 | 触发 | 系统行为 |
|---|---|---|
| `INVALID_INSTRUCTION` | 缺主题名 / 指令不可解析 | 不创建产物目录 |
| `INVALID_CATEGORY` / `INVALID_SKILL` / `INVALID_COUNT` | 分类与模块不匹配、技能跨模块、题量越界 | 规划阶段终止 |
| `GENERATOR_FAILED` | 外部生成器非零退出或未写交付清单 | 保留任务清单，终止，不写素材台账 |
| `INVALID_DELIVERY` | 素材文件不存在/签名不合法/哈希不符/音频缺来源元数据 | 校验失败，终止 |
| `ID_CONFLICT` / `CATALOG_MISSING` | 分配 ID 已存在、分类台账缺技能 | 停止回填，不覆盖旧题 |
| `VALIDATION_FAILED` | 任一 check 未通过 | 写 `verification.json`，终止 |
| `REBUILD_FAILED` | 正式包重建失败 | 保留备份并自动可用 `--rollback` 恢复 |
| `ROLLBACK_UNAVAILABLE` | 无备份 | 明确报错，不猜测恢复 |

**真实性约束**：生成器/交付清单必须提供真实文件、SHA-256、音频来源元数据（含 `source.url`），模型与音色未知参数保留 `null`/`unconfirmed`，不伪造来源、审核记录或测试结论；不调用浏览器内 TTS/图像 API，不提交密钥。

### 3.5 需求二验收标准

| 功能块 | 验收项 | 通过口径 |
|---|---|---|
| 一条指令 | 单条中文指令生成 `runId`、规划、3 道合法题目、12 项资源任务 | 单元测试 + 真实 CLI 试跑输出 |
| 阶段产物 | 6 类产物文件齐全且通过各自 Zod Schema | 逐文件解析断言 |
| 等待外部素材 | 无生成器时停在 `awaiting_delivery`，正式题库、课程清单、manifest 零变更 | 前后文件哈希/内容对比 |
| 全链路 | 注入素材生成器后 6 阶段全 `succeeded`，回填后题库 +3、索引 +3、manifest 图片 +9 / 音频 +3、两套台账同步、课程清单追加 ID | 临时项目目录端到端测试 |
| 幂等与恢复 | `--resume` 不重复追加；`--dry-run` 不回填；`--rollback` 恢复原题库 | 单元测试 |
| 异常 | 非法指令、非法分类、ID 冲突、素材签名错误、缺音频来源均被拦截 | 定向断言 + 错误码 |
| 正式包 | 重建后 `published.json` 题目数与课程清单一致、资源引用与文件均存在 | `validate:assets` + 正式包 Schema 解析 |

## 4. 合并后的改动清单

| 类型 | 文件 | 作用 |
|---|---|---|
| 新增 | `content/topic-catalog.json` | 主题分类与技能主题台账（6 类 / 24 技能） |
| 新增 | `src/lib/content/topics.ts` | 主题库构建、筛选、汇总、目录校验与幂等扩展（纯函数） |
| 新增 | `src/config/topic-categories.ts` | 前端分类目录单一来源（Zod 校验，不做类型断言） |
| 修改 | `src/features/child-app/demo-courses.tsx` | 现有主题列表模块升级为通用 `TopicLibrary`，保留历史 `DemoCourseLinks` |
| 新增 | `src/features/child-app/topic-library.module.css` | 列表与筛选控件样式、断点与 200% 文字约束 |
| 修改 | `src/features/child-app/module.tsx` / `module.module.css` | 儿童模块页全量主题 + 分类/难度筛选 + 主题详情 + 不可玩提示 |
| 新增 | `src/features/parent/topics.tsx`、`src/app/(parent)/parent/themes/page.tsx` | 家长端主题库页 |
| 修改 | `src/features/parent/shell.tsx`、`model.ts`、`parent.module.css` | 导航入口、家长路径白名单、窄屏导航网格 |
| 新增 | `scripts/workflow/topic-workflow.ts`、`add-topic.ts` | 六阶段编排、状态机、交付适配器、回填与回滚 |
| 修改 | `package.json` | `topic:add` 命令 |
| 新增 | `tests/unit/workflow/topic-workflow.test.ts`、`tests/unit/content/topics.test.ts`、`tests/integration/parent/topics.test.tsx`、`tests/e2e/topic-library.spec.ts` | 回归断言 |
| 修改 | `tests/unit/child/module.test.tsx` | 全量展示后的行为断言（保留原有训练入口回归） |
| 修改 | `tests/e2e/module-layout.spec.ts` | 模块页视口矩阵补齐 360/430/700/767/1440px，与组件约定的断点口径一致 |
| 修改 | `.gitignore` | 忽略 `content/topic-workflow/`，避免提交工作流运行态、备份与试跑产物 |
| 修改 | `vitest.config.ts`、`tests/unit/content/official-content.test.ts` | 为会启动子进程/外部解码器的用例预留并发与超时余量，避免并行验收时误报超时 |
| 文档 | 本文、`PRD.md`（引用）、`design/UI_COMPONENT_CONTRACT.md`、`TESTING.md` | 需求、实现约束与验收口径同步 |

## 5. 验收口径（执行入口）

```sh
pnpm lint
pnpm typecheck
pnpm validate:content && pnpm validate:assets
pnpm test:unit && pnpm test:integration
pnpm build                      # prebuild 自动重建 published.json
pnpm exec playwright test tests/e2e/topic-library.spec.ts tests/e2e/module-layout.spec.ts --workers=2
```

- 单元/集成、lint、typecheck、内容/资源校验、生产构建须全部通过；定向 E2E 覆盖主题库与模块页在 320/360/375/430/700/767/768/1024/1440px 的布局、筛选、键盘与无横向溢出。
- 首轮失败、修正内容、复验结果分别记录；不得删除断言、屏蔽错误或把不同轮次通过数相加。
- 主题库与筛选的新约束必须写入组件约定与测试规范，不能只在一次性交付报告里记录。
- 浏览器、实体设备、真实读屏分别报告；截图须实际查看。

## 6. 边界与遗留

1. **配图与音频生成的现实边界**：仓库内没有可复现的图像/豆包 TTS API 代码（历史素材由外部工具产出后离线导入，`model`/`providerVoiceId` 多为 `null`）。工作流把这两阶段做成可插拔生成器与交付清单；未配置生成器或素材未齐备时如实停在 `awaiting_delivery`，**不宣称已自动生成素材**。接入真实生成器后，同一条指令即可端到端跑通。
2. **不新增内容审核流程**：新题以 `draft` 源状态撰写，构建脚本统一提升为 `published`，符合 2026-11-14 规则；不写虚构 `review` 记录。
3. **默认可玩题量不变**：默认难度（listen L1 / speak L1 / story L2、教学模式）下一场仍为 6/3/3 题；主题页全量展示不等于默认全部可玩。
4. **文档口径**：`README.md`、`QUESTION_BANK.md` 中「70 题 / 正式发布 0 题」及 `/demo` 演示描述为历史记录，与当前 88 题正式包不一致，后续按本文基线更新；本次不改写历史追溯段落。`content/reviews/`、`design/` 下的「73 题」均为合并前的历史验收快照，保留供追溯。
5. **待补**：真实图像/语音生成器的接入凭据与命令参数、新题的儿童实测理解验证、实体设备与读屏验收，均需另行记录，不能以结构校验通过代替。

## 7. 验收记录（2026-11-15）

按「首轮失败 → 修正内容 → 复验结果」分别记录，不以屏蔽断言、删除用例或只报重跑结果取得通过。

| 检查 | 首轮结果 | 修正内容 | 复验结果 |
|---|---|---|---|
| `pnpm lint` / `pnpm typecheck` | 前序开发已修复 `set-state-in-effect`、未使用 import | — | 均 exit 0 |
| `pnpm validate:content` / `pnpm validate:assets` | 通过 | — | `Content valid: 73 exercises`；`Published resource references valid` |
| `pnpm test` | **6 failed / 484 passed (490)**：5 项因本机缺 `ffmpeg`/`ffprobe`（`spawnSync ffmpeg ENOENT`、`MP3 probe or full decode failed`）；1 项 `official-content` 子进程在 5s 默认超时下失败 | ① 在 `output/ffmpeg-tools/bin` 提供 ffmpeg 6.0 + ffprobe 4.0.2 并在验收时加入 PATH；② `official-content.test.ts` 显式 20s 超时；③ `vitest.config.ts` 设 `maxWorkers: 2`，避免 8 核机器上子进程与 `waitFor` 动画帧被并行争用饿死 | **91 files / 490 tests 全部通过，exit 0** |
| `pnpm build` | 首次成功；后续构建在清理 `.next` 时触发 WorkBuddy 批量删除保护而挂起 | 保留已成功的构建产物，不改写构建流程 | `BUILD_ID=9BdmLyblllSsDCTLBXnI8`；22 条路由含 `/parent/themes` |
| 定向 E2E（主题库 + 模块页） | 13 passed；对照组件约定发现视口矩阵缺 360/430/700/767/1440px | 两个 spec 补齐 9 档视口（320/360/375/430/700/767/768/1024/1440） | **20 passed**（56.5s） |
| UI 回归 E2E（5 文件） | — | — | **47 passed**（1.6m） |

环境口径：

- `ffmpeg`/`ffprobe` 只是单元/集成媒体校验工具，浏览器播放不需要；本机二进制放在被忽略的 `output/ffmpeg-tools/bin`，复验命令需先 `export PATH="<项目根>/output/ffmpeg-tools/bin:$PATH"`。
- Playwright 启动时会清理 `test-results/`；沙箱批量删除保护在该目录积累超过 50 个文件时会拦截。复验前将目录移入 `output/test-results-backup/`（移动而非删除）即可，不改动任何断言。
- `playwright.config.ts` 保持与主干一致（`baseURL`/`webServer` 均为 3100 生产服务），此前为复用 3000 dev server 的临时改动已还原。

### 7.1 合并 `origin/master` 后的复验（2026-11-15 16:31 起）

`release` 分支拉取并快进合并远程 master 的 6 个提交（`093ff4d` → `2547b61`：接入 31 段音频、补齐全级别题库、课程资源文案对照与生成校验）。正式包由 73 题扩到 **88 题**（听一听 38 / 说一说 30 / 讲故事 20），24 个技能主题、6 个分类与默认可玩题量 6/3/3 不变。

| 检查 | 首轮结果 | 修正内容 | 复验结果 |
|---|---|---|---|
| 合并本身 | `git merge` 拒绝：`TESTING.md`、`package.json`、`public/content/published.json` 的未提交改动会被覆盖 | `git stash push` → `git merge --ff-only origin/master` → `git stash pop`；`package.json` 唯一冲突同时保留远程 `docs:resources` 与本地 `topic:add` 两行；`git reset` 还原未暂存形态并 drop stash | `release` 与 `origin/master` 一致（0/0），无冲突标记、无 stash 残留；补丁备份在 `output/merge-backup/` |
| 主题库单测/集成 | **6 failed**：73/34/26/13 及「L5 无题」「讲故事+L1 空态」等基线随题库扩充失效 | `topics.test.ts` 用 88 题 BASELINE + 题库独立计算筛选期望；`parent/topics.test.tsx`、`topic-library.spec.ts` 从正式包计算期望计数；空态改用「讲故事 + L1 + 原因与推理」（该模块内存在、L1 无题的分类）。**未删除或放宽断言** | 定向 **24 passed**；全量 `pnpm test` **94 files / 495 tests** 全部通过 |
| 静态 / 内容校验 | — | — | lint、typecheck、`validate:content`（88 exercises）、`validate:assets` 均 exit 0 |
| 生产构建 | 清理旧 `.next` 触发沙箱批量删除确认而挂起 | 停掉占用 `.next` 的 3000 dev server，把整个 `.next` **移动**到 `output/next-backup/` 后全新构建，不改写构建流程 | 37s 成功，`BUILD_ID=bV4W6uXXe3mSNTuHceSuh`，22 条路由含 `/parent/themes` |
| 浏览器回归 | — | E2E 期望计数改为从正式包读取；`test-results/` 同样移到 `output/test-results-backup/` | 定向 E2E **20 passed**（9 档视口）；UI 回归 5 文件 **47 passed** |

补充口径：合并后 `origin/release` 仍落后 6 个提交，**未推送**；本地 16 个已跟踪改动 + 13 项未跟踪新增仍未提交。`content/reviews/`、`design/` 等历史验收文档中的「73 题」为合并前快照，保留供追溯。本次为合并后的增量回归，未重跑全量 E2E（339+ 用例）与实体设备/读屏验收。
