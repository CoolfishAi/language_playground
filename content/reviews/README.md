# 逐题审核台账

`ledger.json` 是内容生产记录，不进入儿童本地数据库。每条记录对应一个独立题目 ID（含未来变体），保存题目版本和 SHA-256、每个引用资源的 manifest 元数据与实际文件 SHA-256。状态和题目内 `review` 排除在哈希之外，允许审核完成后切换发布状态；其他变化均触发过期。`machineStructure: passed` 仅表示生成时题库通过现有 Zod 结构检查，不表示图片已看、音频已听或人工批准。

## 使用

在项目根目录运行：

```shell
node --experimental-strip-types scripts/content-review/ledger.ts add-missing
node --experimental-strip-types scripts/content-review/ledger.ts check
```

`add-missing` 只追加新 ID，不覆盖已有记录；两条命令都会检查题库覆盖、重复 ID、题目和资源变化，以及已发布题目的人工审批。缺失资源在台账中以 null 标记；草稿允许缺失，但不能因此认为资源已完成。`check` 的零问题不代表草稿可以发布。

检查项 `objective`、`image`、`hints`、`audio`、`parent`、`childUnderstanding` 默认均为 pending，`evidence` 留空。人工实际查看图片、听音、核对帮助和家长陪伴等内容后，记录具体证据和 passed / needs_changes；儿童理解须在监护人陪伴、自愿尝试后如实记录，未尝试保持 pending，不收集儿童隐私。`changeReason` 记录修改原因；最终结论 pending / needs_changes / approved 与题库 `review` 分开。批准时填写真实 reviewer、UTC ISO 8601 reviewedAt、可选 note，并与题目内 review 一致。不得虚构审核者、时间或证据。

题目或资源变化后，检查会报告过期。保留原记录到项目内容审核归档，再删除该 ID 的当前记录并运行 `add-missing` 建立新快照，填写修改原因并重新核对受影响的检查项；不要把旧批准复制为新批准。需要实际审核才可填写 passed。审核原始记录与原因须由内容团队保存；脚本不自动推断检查结论。

发布前除了运行本检查，还须运行资源与构建发布检查。现有 build-published-content 已对非空发布集强制调用 inspectCandidate，检查题目/资源版本、全部人工证据、review 一致性及实际文件；空包通过不能替代非空小批验收。

插画须按 DESIGN 第13节核对实际来源并审核，未返回的精确模型版本如实保留 null，不能因工程校验通过推断已满足指定模型要求。音频按实际豆包来源和用户已确认的六段样本音色核对，141 条逐字听检仍 pending；不因旧计划写过 GPT 就改写真实来源。文件存在和哈希本身不能证明来源、品质或儿童理解已通过。当前 70 题/420 项人工检查待完成，正式发布为 0 题。

部署前可运行 `pnpm release:inventory` 盘点当前应用引用的实际文件与制作归档，见 [部署说明](../../DEPLOYMENT.md)。它只输出报告，不替代本台账或发布门禁。

第 1～9 项最新工程与人工/真机准备见 [推进记录](ADVANCE_01_09_RESULTS_2026-11-14.md)、[机器快照](ADVANCE_01_09_RESULTS_2026-11-14.json) 和 [验收包说明](ACCEPTANCE_PREPARATION.md)。模板及静态抽查不自动批准内容。
