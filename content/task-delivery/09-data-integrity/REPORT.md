# 任务 09：数据完整性交付

## 范围与验收

检查保存失败重试、刷新恢复、多标签竞争、重复结算与奖励、清除后的迟到写入、数据库升级。一次作答以仓库首次成功结算为准，其他标签页采用同一作答与星星；失败保留原操作，不增加界面或持久锁。

## 修改

- `src/features/training/engine.ts`：采用仓库返回的规范作答，不再用本地计时覆盖已保存的作答；其他标签页抢先结算时采用规范会话时长。当前标签页自身结算仍保留原有保存期间会话计时行为。
- `tests/unit/delivery09-canonical.test.ts`：两个引擎从同一快照出发，以不同经过时间重复结算，验证后者采用首份作答和时长。修复前该测试实际失败（作答时长 100 而非 10），修复后通过。

已有集成测试已覆盖保存事务回滚后重试、恢复、两实例首次结算、单题唯一奖励、清除后旧写入、v1/v2 升级与冲突回滚；本次复用运行，未重复添加镜像测试。

## 验证

`pnpm exec vitest run tests/unit/delivery09-canonical.test.ts tests/integration/training/settlement.test.ts tests/integration/training/recovery.test.ts tests/integration/db/repository.test.ts tests/unit/training/timing.test.ts`：5 文件、47 测试通过。

已检查本任务代码差异。lint、typecheck、完整测试、production build 和浏览器 E2E 按协调要求未在本会话运行，需主协调集中验收；fake-indexeddb 多实例测试不能替代真实浏览器多标签验证。没有提交或修改共享配置。
