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

发布前除了运行本检查，还须运行项目既有的资源与构建发布检查，人工确认正式插画按 DESIGN 第13节生成并审核、音频为真实 GPT 生成且听检通过；文件存在和哈希本身不能证明来源或品质。此工具目前独立运行，尚未接入现有发布构建，须由主协调整合为强制门禁。
