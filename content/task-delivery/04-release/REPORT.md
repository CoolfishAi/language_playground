# 任务 04：小批发布准入交付

> 后续整合：`scripts/build-published-content.ts` 已在非空 published 内容写入前调用本检查器；直接运行 `pnpm build:published` 也不能绕过台账与素材检查。新增真实 CLI 隔离测试证明缺台账、审核后文件变化时退出 1，匹配的批准夹具可构建；夹具不是正式资源或真实人工批准。空发布包仍允许开发构建，不能视作小批课程已验收。

## 当前结论

尚未具备发布条件。候选 L001、S001、ST001 和 66 组逐题检查快照分别见 `pilot-blockers.json`、`all-blockers.json`。检查时现有 published bundle 门禁成功生成 **0/3**、**0/66**；这是空包，不是候选通过。检查器仅在候选非空、实际发布包覆盖全部候选、所有资源与文本检查通过、逐题审核台账的快照及人工批准和证据均匹配时返回 `ready: true`。本次实际候选均未满足条件；脚本不修改题库、台账或资源状态。快照是运行时工作树状态；多人并行修改后必须重跑。

## 可复现检查

在项目根目录运行：

```powershell
node --experimental-strip-types scripts/release/validate-candidate.ts L001 S001 ST001 > content/task-delivery/04-release/pilot-blockers.json
node --experimental-strip-types scripts/release/validate-candidate.ts > content/task-delivery/04-release/all-blockers.json
```

退出码 1 表示未就绪；无参数检查全部题目，参数限定候选 ID，重复或未知 ID 报错。检查复用 `validateBank`、`collectReferences`、`validateAssets`、公共鼓励语检查及现有 `buildPublishedBundle`，列出引用、资源状态、缺失/签名、PNG/JPG 扩展名与对应文件签名、题目中可对应音频文本的一致性以及审核台账快照和人工检查项。即使资源为 draft 也检查其文件。结构不合法时整体报错，不生成逐题结果。

限制：文件签名检查仅识别格式，不证明音频是真实语音、可解码、时长/哈希正确或与文本听感一致；图片文件签名检查不证明完整可解码或 GPT-image2.6 来源；现有台账没有单独的模型来源字段，人工 image 审核 evidence 必须记录并核验来源与内容。人工审核与儿童理解无法自动推断，必须保留证据并人工判定。现有发布门禁允许 SVG，因此需将此候选检查纳入正式发布流程并人工核验来源证据，不能单独依赖原门禁；此处不修改共享门禁。

## 逐步准入与验收

1. 按 L001 → S001 → ST001 顺序制作 GPT-image2.6 PNG/JPG 正式素材和 GPT 生成的真实语音，确认统一音色；核对题目、资源版本、引用、实际格式、内容、音频文本/哈希及播放。不要将历史 SVG 或测试音当成正式素材。
2. 逐题留存审核人、日期、题目与资源版本、图片来源及内容审美、听检结果、可接受答案/顺序、提示和家长引导；监护人陪伴下自愿观察儿童理解，未开展标记未验证。对变更后的受影响项重新审阅。
3. 每模块单独实测播放、重播、交互、提示、失败重试、记录和刷新恢复；开放表达由家长判断，无唯一标准答案。故事排序及复述分别记录，整组只结算一次。小批完整通过并获得批准后，由主协调按现有流程更新状态并重跑实际 published bundle；检查包内三题及资源，而非仅看进程成功。
4. 小批通过后按批扩量至原有 66 组，每题重复资源、人工与包内容核验；新增泛化变体独立 ID、独立计数，不冒充原有课程。任何未完成的题目继续 draft。
5. 主协调统一安排手机、平板、PC 与目标浏览器/真机验证：记录设备、系统、浏览器、构建版本和结果，覆盖音频、图片选择与排序、帮助、奖励、恢复和家长记录；自动化、模拟器和真机结果分开记录。最终运行项目规定的完整 lint、typecheck、unit、integration、E2E 和 production build。

## 执行记录和依赖

- 新增 `scripts/release/validate-candidate.ts`、`tests/unit/delivery04-candidate.test.ts` 和本目录报告与两份快照。
- `pnpm exec vitest run tests/unit/delivery04-candidate.test.ts`：6 项通过。包含隔离文件夹中的签名及哈希成功路径、篡改失败、空候选、台账缺失、过期、证据缺失、审批不匹配与文本/格式失败；夹具不是正式素材或真实批准。
- `pnpm exec eslint scripts/release/validate-candidate.ts tests/unit/delivery04-candidate.test.ts`：通过；`git diff --check` 对分配路径通过。
- 两条候选检查命令按设计退出 1；快照显示 3/66 题及逐题阻塞，现有 bundle 0 题。未运行全仓 lint/typecheck/build/E2E，按协调要求留待统一排程；未进行真实音频听检、人工审批、儿童理解或真机验证。
- 当前没有直接音频生成工具，未制作或伪造正式音频。正式资源、审核及设备验收依赖主协调后续安排；本任务不修改 published，不提交或覆盖其他会话工作。
