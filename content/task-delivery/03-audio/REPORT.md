# 03 音频交付报告

> 整合更新：新增 LA001、STR001 后重新导出，当前清单为 141 项、试听清单为 6 项；下文 139 项为原交付快照。均不代表音频文件已生成。

## 已完成

- `scripts/tts/export-delivery.ts` 复用现有题库结构校验和收集器，包含所有题目状态及公共语句，拒绝冲突键，导出固定文案、audioKey、键版本、待接收相对目标文件名和 pending 状态。
- 本次工作树快照导出 `inventory.json` / `inventory.csv`：139 项；`audition.json` / `audition.csv`：6 项。目标文件名不证明文件已存在，也不是 manifest 路径。共享题库仍可能变化，整合时重新导出并检查差异。
- `TTS_GUIDE.md` 更新为 GPT 生成 MP3、人工试听、无 API 接收和验证方案；原 Azure 指南作为已取消的 `HISTORICAL_AZURE_GUIDE.md` 保留。
- `tests/unit/tts/audio-delivery.test.ts` 检查文案和版本、CSV 转义以及非法或重复键。

## 执行与结果

- `pnpm exec vitest run tests/unit/tts/audio-delivery.test.ts`：先按 TDD 执行，因导出模块尚未实现而失败；实现后曾发现测试误将中文引号当 CSV ASCII 引号，修正测试输入。
- `node --experimental-strip-types scripts/tts/export-delivery.ts`：成功，139 项和 6 项试听。
- `pnpm exec vitest run tests/unit/tts/audio-delivery.test.ts tests/unit/tts/core.test.ts`：2 个文件、4 个测试通过。
- 检查了本任务 diff 和工作树状态；存在其他会话的并行改动，未修改或回退。按协调要求未执行全仓 lint、typecheck、构建或 E2E，由主协调集中执行。

## 尚待处理

- 当前没有直接 GPT 音频生成工具，未生成 MP3；音色、试听、人工内容审核、儿童理解和真机结果均未确认。尚无无 API 的批量导入 CLI，实际接收后需按指南验证并安全导入。不得将测试音视为正式素材。
- 协调会话补丁建议：`scripts/tts/generate.ts` 目前无 `--dry-run` 时仍直接读取 Azure 配置并调用适配器。应在非 dry-run 分支开始处直接拒绝执行并提示使用 GPT 音频交付流程，保留 dry-run 和历史适配器；补充 CLI 测试确保无参数、`--sample`、`--all` 均不访问配置或网络。此任务按权限未修改该文件。
- 既有 `FileBatchStore` 没有跨进程锁；导入须由协调会话独占 manifest 写入，防止并发覆盖。真实来源、音色和速率未知时不得伪造哈希参数。

## 主协调整合

已按补丁建议停用 `scripts/tts/generate.ts` 的真实 Azure 路径，保留 dry-run 与历史适配器。无参数、`--sample`、`--all` 均在读取私有配置前退出并提示 GPT 音频文件交付，未新增 OpenAI API 接入。新增 CLI 定向回归验证这些入口，实际音频文件仍未生成。

## 2026-11-13 实际音频接收更新

当前 141 条带键 WAV 已全部收到，转为真实 MP3 并接入草稿演示。实际内嵌 AIGC 来源为豆包，按未确认音色候选登记；并未作为 GPT 正式音频导入。交付修复、来源、校验与听检缺口见 [本批接收记录](../../audio-deliveries/2026-11-13/README.md)。历史“尚未生成/接收”记录不再代表当前文件状态。
