# P01 正式漫画草稿登记

2026-11-14：先登记 L001/S001/ST001 的 8 个图片引用，确认演示构建与 68 题审核台账一致后，再登记其余 159 个引用。最终为 167 个 key、159 个独立文件（14 PNG、145 JPEG）。这里只完成工程登记，68 道题和资源仍为 draft，408 项人工检查仍 pending，正式发布仍为 0 题。

## 来源和版本

`content/manifest.json` 中当前使用的 167 项资源版本从 1 升至 2，保留 alt 和 key，加入 artwork 来源：sourceSvg、实际生成提示词、SHA-256、generator 和 model。生成器记录为 built-in-image_gen，工具未返回精确模型，model 继续为 null，不能据此声称已验证 GPT-image2.6。128 项未使用的历史 SVG、源 SVG 文件和所有媒体二进制均保留。

登记复用 `/assets/demo/` 的现有 PNG/JPEG。路径名不代表审核状态；部署正式获批内容时也必须包含被 manifest 引用的这些文件，不能按目录名称删除。正式 bundle 仍只接受获批题目和资源，演示保持 draft-demo 和独立数据库。

已核实 `Rabbit` 早已封装 `AppIllustration(ui-mascot)`；正式首页、模块、结果及空态已使用漫画。前轮按组件名称误判为 SVG 的记录已纠正，本轮不重复替换 UI，不把复用素材视为人工通过。

## 执行方式

```powershell
pnpm images:register --pilot          # 三题预检，只读
pnpm images:register --pilot --apply  # 小批登记
pnpm images:register                  # 全量预检，只读
pnpm images:register --apply          # 全量登记
pnpm build:demo
pnpm build:published
node --experimental-strip-types scripts/content-review/ledger.ts check
```

需要本地已有 ffprobe/ffmpeg，无新增依赖。写入前核对文件存在、真实格式、SHA-256、实际尺寸和完整解码，共享文件只检一次。冲突来源、缺失/损坏素材、过期台账、非草稿或已有人工检查记录会阻止变更。写入暂存后替换清单与台账，失败恢复旧文本；重复登记无变化时不写文件、不升版本，不清除人工检查。

演示构建同时支持原 SVG 来源和登记后的漫画：后者要求路径、尺寸及完整来源字段与生成目录一致，CLI 另核对实际文件哈希；不因 src 改为漫画而失去 sourceSvg 追溯。

## 验证

首批三文件 12 项定向测试、演示/正式构建、台账一致性检查通过。全量 159 个文件已通过 ffprobe 和 ffmpeg 检查。隔离临时目录 CLI 测试验证只读预检、共享文件去重、重复执行、错误尺寸及损坏文件无写入。

最终 66 文件 381 项单元/集成、165 项 Chromium E2E、lint/typecheck/production build 全部通过，BUILD_ID 为 `ZYwvsqT69kW-WbyT3Pk5N`；68 条审核台账一致性问题为 0。浏览器覆盖 68 题真实漫画解码、三题正式登记资源、首页/模块漫画 UI 和草稿发布隔离；原有三模块、音频、恢复及家长记录同时回归。旧 SVG 测试改为检查 retained sourceSvg，保留原结构/内容断言；真实漫画由独立契约与解码检查覆盖。完整失败与修正过程见 [TESTING.md](../../TESTING.md) 本次 P01 记录。

人工图文审核、逐字听检、真实儿童体验和目标设备验证尚未执行；保留指定模型记录核对事项，未生成任何人工批准或发布时间。
