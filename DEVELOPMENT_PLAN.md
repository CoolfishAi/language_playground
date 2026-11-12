# DEVELOPMENT_PLAN — MVP 开发计划

> 来源：引用聊天中的目录结构与 T01～T10 路线；依赖、阶段验收和当前状态为落地补充。

## 1. 当前状态与边界

2026-11-12：10 份开发文档已按职责分为 6 次提交并推送至 origin/master。用户已授权按文档拆分聊天并行开发，功能通过相关测试后提交推送。

首批启动 T01 工程初始化、T02 设计系统和 T03 题库系统。T01 基础目录与测试环境稳定后，T02、T03 在限定目录内并行编写源码与测试；各阶段通过实际验收后才提交。以下目录和命令仍须以实际落地与验收结果为准，不把规划或编写完成视为功能已完成。

真实 TTS 调用、音色确认、正式插画和内容审核仍按对应阶段要求处理，Git 推送不等于网站部署。

MVP 范围以 [AGENTS.md](AGENTS.md) 与 [PRD.md](PRD.md) 为准；数据、内容、语音、测试分别遵循 [DATA_MODEL.md](DATA_MODEL.md)、[QUESTION_BANK.md](QUESTION_BANK.md)、[TTS_GUIDE.md](TTS_GUIDE.md)、[TESTING.md](TESTING.md)。

## 2. 工作方式与完成定义

每阶段执行 SDD → 验收条件 → 失败测试 → 最小实现 → 测试通过 → diff 检查 → 文档更新。

开发前核对现有依赖，避免重复封装。每次只实施一个阶段，T06 再按模块拆分。工程初始化后，相关测试、lint、typecheck 为阶段门禁；框架、路由、依赖和发布相关改动还要构建。最终验收执行全套检查。

完成报告必须列出文件、行为、测试结果、资源缺口和未验证项；测试命令没有运行时不得写“通过”。

## 3. 阶段与依赖

| 阶段 | 前置 | 交付 | 可验证验收 |
|---|---|---|---|
| T01 初始化 | 文档就绪 | Next.js、strict TS、pnpm、目录、lint/Vitest/Playwright 配置 | 首页可启动；脚本可执行；基础渲染测试、类型与构建通过 |
| T02 设计系统 | T01 | Token、布局、按钮、图片卡、播放按钮、反馈、进度和空态 | 48px 目标、键盘焦点、减少动态效果与三个屏幕档位验证 |
| T03 题库系统 | T01、DATA_MODEL | Schema、加载器、索引、资源 manifest 与校验脚本 | 无效数据准确定位；草稿不进儿童题池；资源缺失阻止发布 |
| T04 音频系统 | T02、T03 | 统一播放器、audioKey 解析、开发备用、离线生成适配接口 | 播放/暂停/重播；拒播、缺失、迟到事件、切题清理验证 |
| T05 训练引擎 | T03、T04 | 六状态、事件、提示/重试/跳过、结果与奖励命令、恢复协议 | 转移、完成方式、重复事件和恢复单测通过；持久化先用测试 Repository |
| T06 三大模块 | T02、T05 | 各题型 Renderer、首页、模块页、结果页 | 每模块先一组审核内容端到端；家长确认；多顺序和按钮排序 |
| T07 本地存储 | T05、T06 | Dexie Repository、迁移、快照、结算、备份导出/删除 | 刷新可恢复；结算事务无重复奖励；异常可重试且不丢答案 |
| T08 家长后台 | T07 | 家长入口、概览、计划、难度、历史、观察、设置 | 数据来自 Repository；模块独立设置；导出/删除覆盖完整 |
| T09 响应式兼容 | T06～T08 | 手机、iPad 横竖屏、PC 布局与交互修正 | 无遮挡/横向溢出；触摸、键盘、音频、后台与字体放大验证 |
| T10 测试与发布准备 | 全部 | 全套报告、资源审核、部署说明、已知问题 | lint/typecheck/unit/integration/E2E/build/内容与资源校验全部通过 |

T03 内容编写和 T04 音频制作可以独立准备，但必须先固定 Schema 和资源键。用户现已明确授权创建独立开发聊天；按依赖推进，不同时修改共享工程配置。T07 接入真实数据库前，T05/T06 的 Repository 测试替身不计作持久化已完成。

### 跨聊天协作边界

| 聊天/职责 | 写入范围 | 启动条件 |
|---|---|---|
| T01 工程初始化与质量门禁 | 工程配置、依赖与锁文件、基础路由、基础测试、README 启动说明 | 立即执行 |
| T02 设计系统与响应式组件 | src/styles、src/components、对应 UI 单测 | 基础目录稳定后并行编写，工具链可用后验证 |
| T03 固定题库与资源校验 | src/types/exercise.ts、src/lib/content、content、内容脚本与单测 | 先准备草稿，基础目录稳定后并行编写和验证 |
| T04 统一音频播放器与语音制作工具 | src/lib/audio、scripts/tts、对应单测与空值环境示例 | 内容契约稳定后实施，不擅自调用真实 TTS |
| T05 统一训练引擎与会话恢复契约 | src/types/training.ts、src/features/training、training store、对应测试 | 基于稳定内容类型和音频/仓储 port 并行实现，接入后再整体验收 |
| T06 儿童首页与三个训练模块 | child 路由、三模块 Renderer、会话控制器、模块配置与测试 | 引擎、数据库和发布 bundle 契约稳定后接入 |
| T07 本地数据库与训练记录 | src/lib/db、数据库类型、迁移与事务测试 | 基于稳定会话快照和结算契约实现 |
| T08 家长后台与本地数据管理 | parent 路由、家长业务、对应测试 | 复用 Repository 和模块配置 |
| T09 兼容性与最终验收审查 | 独立 E2E、测试夹具、忽略目录中的报告与截图 | 独占构建与 3100 服务窗口，产品代码修复交回所属聊天 |
| 当前协调聊天 | 阶段验收、必要整合、开发计划、Git 提交与推送 | 全程 |

各开发聊天不自行暂存、提交、推送或切换分支。共享 package.json、锁文件和配置由协调聊天统一整合；每个功能相关测试通过后，使用 gitmoji 图标与中文描述单独提交并推送。后续阶段按实际依赖再启动，不在基础契约未稳定时并发修改同一业务文件。

### 当前阶段证据

- T01 已验收并提交推送 62c653e：基础 lint、typecheck、单元/集成测试、构建及 production 首页 E2E 通过。
- T03 已验收并提交推送 159d064：66 组 draft、8 项内容单测、内容与发布资源校验、索引生成；未发布正式题目。
- T02 已提交推送 fef6e51：15 项单测和 8 项 Chromium 组件验收，临时验收路由已清理。
- T03 发布 bundle 已提交 4e71fd1；草稿插画与逐题审阅工具已提交 18ff1f8，178 个引用对应 157 个 SVG，可精确重现。当前 66 题及插画均保持 draft，正式发布集为空。
- T05 引擎已提交 1b461d6：59 项定向测试；T07 数据层已提交 04e30aa：21 项 Dexie + fake-indexeddb 集成测试。
- T04 播放器与制作工具已提交 ac50ebc，公共鼓励音频发布契约已提交 2b2a6bd；真实厂商/统一音色尚未确认。
- T06 儿童端已提交 f7ecea0，19 项 Chromium E2E；T08 家长端已提交 55fbf92，9 项定向测试和 2 项 Chromium E2E。正式内容与真机验收未完成，不能据此宣称可正式发布。
- T06 鼓励语音与生命周期清理已提交 d36021c，当前关卡与完成状态已提交 dc2c8d8；协调聊天最终验证单元 120 项、集成 77 项、lint、typecheck、内容与资源门禁通过。
- T09 / T06 完整三引擎矩阵已执行 108 项，106 通过、2 项 Windows WebKit 原生媒体失败；最终 QA 用例已提交 1f39117。真实 Link 与网络平稳后的持久化刷新通过，快速硬导航的 RSC 现象仍有独立诊断记录。正式语音、内容审核与真机验收未完成，T10 完整 MVP 验收未通过，具体证据见 TESTING.md。
- T09 追加官方 Linux WebKit 27.2 远程复验，受版控入口 da19b35 实际 36/36 通过，包含原生媒体事件、canonical 落库、刷新、六表导出和布局。Windows 原失败保留，Linux 引擎结果不替代正式内容审核与 Safari 真机验收。正式音色候选和官方试听入口见 TTS_GUIDE.md。

## 4. 建议目录

以下为目标目录示意。动画 JSON、图片和 MP3 名称不代表文件已存在；Motion 可完成的反馈不强制增加 Lottie 依赖。

```text
language-playground/
│
├── AGENTS.md
├── README.md
├── DESIGN.md
├── PRD.md
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
├── next.config.ts
├── .env.example
├── .gitignore
│
├── public/
│   └── assets/
│       ├── images/
│       │   ├── common/
│       │   ├── listen/
│       │   ├── speak/
│       │   └── story/
│       │
│       ├── audio/
│       │   └── zh-CN/
│       │       ├── common/
│       │       ├── listen/
│       │       ├── speak/
│       │       └── story/
│       │
│       ├── animations/
│       │   ├── success.json
│       │   ├── star.json
│       │   └── mascot.json
│       │
│       └── icons/
│
├── content/
│   ├── manifest.json
│   │
│   └── question-bank/
│       ├── listen/
│       │   ├── animals.json
│       │   ├── objects.json
│       │   ├── actions.json
│       │   ├── instructions.json
│       │   └── comprehension.json
│       │
│       ├── speak/
│       │   ├── picture-description.json
│       │   ├── sentence-expansion.json
│       │   ├── question-answer.json
│       │   └── dialogue.json
│       │
│       └── story/
│           ├── daily-life.json
│           ├── sequence.json
│           └── social-story.json
│
├── scripts/
│   ├── validate-content.ts
│   ├── validate-assets.ts
│   ├── tts/
│   │   ├── generate.ts
│   │   ├── provider.ts
│   │   └── manifest.ts
│   └── build-question-index.ts
│
├── src/
│   │
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   │
│   │   ├── (child)/
│   │   │   └── child/
│   │   │       ├── page.tsx
│   │   │       ├── module/
│   │   │       │   └── [moduleId]/
│   │   │       │       └── page.tsx
│   │   │       ├── exercise/
│   │   │       │   └── [exerciseId]/
│   │   │       │       └── page.tsx
│   │   │       └── result/
│   │   │           └── page.tsx
│   │   │
│   │   └── (parent)/
│   │       └── parent/
│   │           ├── gate/
│   │           │   └── page.tsx
│   │           ├── page.tsx
│   │           ├── plan/
│   │           │   └── page.tsx
│   │           ├── history/
│   │           │   └── page.tsx
│   │           ├── observation/
│   │           │   └── page.tsx
│   │           └── settings/
│   │               └── page.tsx
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── child/
│   │   ├── parent/
│   │   ├── exercise/
│   │   └── feedback/
│   │
│   ├── features/
│   │   ├── training/
│   │   │   ├── engine/
│   │   │   ├── rules/
│   │   │   ├── evaluators/
│   │   │   └── hooks/
│   │   │
│   │   ├── listen/
│   │   ├── speak/
│   │   ├── story/
│   │   ├── rewards/
│   │   └── parent/
│   │
│   ├── lib/
│   │   ├── db/
│   │   │   ├── dexie.ts
│   │   │   ├── repositories/
│   │   │   └── migrations/
│   │   │
│   │   ├── audio/
│   │   │   ├── audio-player.ts
│   │   │   └── tts-fallback.ts
│   │   │
│   │   ├── content/
│   │   │   ├── loader.ts
│   │   │   └── validator.ts
│   │   │
│   │   └── utils/
│   │
│   ├── stores/
│   │   ├── training-store.ts
│   │   └── settings-store.ts
│   │
│   ├── types/
│   │   ├── exercise.ts
│   │   ├── training.ts
│   │   └── database.ts
│   │
│   └── styles/
│       └── tokens.css
│
└── tests/
    ├── unit/
    │   ├── training-engine.test.ts
    │   ├── evaluator.test.ts
    │   └── content-validator.test.ts
    │
    ├── integration/
    │   ├── repository.test.ts
    │   └── session.test.ts
    │
    └── e2e/
        ├── child-home.spec.ts
        ├── listen.spec.ts
        ├── speak.spec.ts
        ├── story.spec.ts
        └── parent.spec.ts
```

同时保留根目录其余开发文档：DEVELOPMENT_PLAN.md、DATA_MODEL.md、QUESTION_BANK.md、TTS_GUIDE.md、TESTING.md、CODEX_TASKS.md。public 静态资源由 content/manifest.json 登记。

## 5. 三个关键实施顺序

1. **内容先固定契约，再扩量。** 先建立 Schema、manifest 和资源校验；66 组内容表转为 JSON 时仍是 draft，审核完成才发布。
2. **先跑通单题，再扩模块。** 听一听先图片选择；说一说先描述与家长确认；讲故事先排序和复述，再扩展完整题型。
3. **先验证记录一致，再做统计。** 每题结算事务与刷新恢复验证后，家长历史和星星统计才接真实数据。

## 6. 内容制作与发布门禁

- 题库目标为 listen 30、speak 24、story 12，共 66 组。
- 内容制作包括图片、提示、家长引导、统一音色音频和审核证据，不能只满足题目计数。
- 未确认的 TTS 厂商/音色、正式吉祥物、补充故事草稿与难度阈值在对应阶段决策，当前不冒充既定产品要求。
- 正式发布需要所有 published 引用可解析，音频抽查与目标设备运行检查通过；仍有草稿或资源缺口必须说明。
- 不在初始化阶段创建后端、账号、云同步、录音采集、自动评分或实时 AI 对话。

## 7. 本次文档验收

本轮验证 10 文件非空、Markdown 本地链接、代码围栏、66 组 ID/分组/数量、来源标注和关键规则一致性。应用质量门禁待 T01 工程建立后执行。
