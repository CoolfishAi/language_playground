# 任务 08 交付报告

> 后续整合：实际 `build:published` 已对全部 published 题目调用候选检查器，强制检查对应台账、题目/资源快照、人工批准及证据、PNG/JPG 格式和音频文案。缺台账、过期素材或检查失败会在写发布包前退出非零。draft/review 不进入发布候选，空开发包仍允许构建；完整草稿台账覆盖与过期检查继续单独运行 `scripts/content-review/ledger.ts check`。这不自动完成内容审核、模型来源核验或真实音频听检。

## 交付

- `content/reviews/ledger.json`：按当前题库生成 66 条逐题记录；含题目版本与 SHA-256、引用资源的版本、元数据及文件 SHA-256（缺失为 null）、结构检查、六项人工检查、修改理由、结论和符合 DATA_MODEL 的 review 字段。全部结论和人工检查为 pending；不伪造审核信息。
- `content/reviews/README.md`：增量登记、过期处置、人工审核及发布条件说明。
- `scripts/content-review/review.ts`、`ledger.ts`：Zod 校验、建立快照、追加新增题目、检查覆盖、重复、题目及资源变化和已发布题目人工审批。
- `tests/unit/delivery08-review.test.ts`：覆盖未批准、检查未完成、资源缺失、题目/资源版本及文件变化。

当前 66 条都至少有一个引用资源缺失或文件不可用；没有进行图片、音频、儿童理解或人工审批。该台账独立于儿童数据库。增量脚本不覆盖已有审核记录。

## 实际验证

- `pnpm exec vitest run tests/unit/delivery08-review.test.ts`：3 项通过。
- `node --experimental-strip-types scripts/validate-content.ts`：66 题结构通过。
- `node --experimental-strip-types scripts/content-review/ledger.ts check`：66 条覆盖 66 题，0 个快照/发布检查问题；不表示草稿达到发布条件。
- `pnpm exec eslint scripts/content-review tests/unit/delivery08-review.test.ts`：通过。
- 定向 TypeScript：`pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module esnext --moduleResolution bundler --allowImportingTsExtensions --resolveJsonModule --esModuleInterop --types node scripts/content-review/review.ts scripts/content-review/ledger.ts tests/unit/delivery08-review.test.ts`：通过。
- 查看 `git status --short` 和 `git diff --stat`；工作树存在其他会话的修改，未处理或提交。

## 待主协调处理

1. 将 `node --experimental-strip-types scripts/content-review/ledger.ts check` 纳入发布构建前的强制门禁；现有发布脚本尚未调用它。共享发布流程由主协调负责，本任务未改共享文件。台账检测到发布内容过期或缺人工审批时退出非零。
2. 题库或 manifest 后续合并时运行 `add-missing` 和 `check`。已存在题目或素材变更会报告过期，按 README 归档原记录并重建快照，不得沿用旧审批。
3. 正式素材来源、实际听检、人工审批、儿童理解和真机验证仍待真实执行。全仓 lint、typecheck、构建和 E2E 由主协调排程；本任务未宣称全项目验收通过。
