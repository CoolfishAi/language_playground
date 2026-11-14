# 正式音频导入适配与登记（2026-11-14）

## 实际结果

141 条真实 MP3 已完整预检并以 draft 登记到正式资源目录，141 个独立文件合计 7,667,366 字节。正文、audioKey、实际文件哈希与当前题库一致，重复 `--apply` 的 141 项输出全部为 reused。原始 WAV、演示 MP3 和 68 题正文/版本未修改；题目仍为 draft，正式发布包仍为 0 题。

## 回执与音色

新增 schemaVersion 2：来源方式 ai-generated-speech，实际 provider 为 doubao，精确模型、服务商音色 ID、数值语速和生成时刻均保留 null；已知生成日期为 2026-11-13。使用 2026-11-13 用户确认的六段真实音频作为音色基准。输入确认文件校验实际 SHA-256，样本引用校验键、正文和音频哈希；来源不一致、样本变化、越界路径或无效媒体会拒绝预检。

项目资源中的 `sample-set:<hash>` 标识该实物样本集合，不冒充服务商 voiceId。每条来源回执保留服务商参数的 null、确认记录和 audioReviewStatus=pending。旧版 GPT 回执仍兼容。TTS 生成请求仍要求真实的语速和服务商音色参数，未放宽为可以使用未知参数调用 API。

## 资源与审核

继续使用 FileBatchStore 的哈希命名和原子 manifest 写入。导入 CLI 默认只读 dry-run，仅显式 --apply 写 draft；禁止替换 review/published。所有输入通过完整预检后才写项目。检查到 68 项审核台账及其 408 项人工检查均为 pending，本轮仅刷新资源快照和变更原因，未批准任何检查。

## 重现

```sh
pnpm audio:prepare-import
node --experimental-strip-types scripts/tts/import-delivery.ts output/audio-import/2026-11-13-ffc63115c60f19f4/receipt.json --dry-run
node --experimental-strip-types scripts/tts/import-delivery.ts output/audio-import/2026-11-13-ffc63115c60f19f4/receipt.json --apply
node --experimental-strip-types scripts/content-review/ledger.ts check
```

第一条命令会输出本机的实际文件包路径；清单或确认记录变化后包名会变化，应使用新输出。正式导入回执位于 content/audio-import-receipts/，输入包在忽略目录 output/ 下。发布仍须图文审核、逐字听检、真机与儿童体验，不在本轮自动执行。

## 验证

导入相关的回执、真实 CLI、文件存储与实际 141 条资源契约共 14 项定向测试通过。全量 dry-run 检查通过，显式导入成功，重复导入全部 reused；规范化确认 JSON 后准备同一文件包连续两次成功。新增正式目录浏览器探针检查四段真实 MP3 的 MIME/解码/时长，并验证正式训练入口继续拒绝草稿。整合后的全量结果见 TESTING.md 本轮记录。

先写测试确认旧版拒绝 null/非 GPT 来源，再实现新版；另发现 Windows Git CRLF 换行会阻断来源回执复用，补充失败用例后按 LF 规范化比较修复。新准备包采用规范化 JSON 及对应指纹，未覆盖旧忽略缓存。浏览器新用例最初因 Node JSON 模块加载方式失败，改用文件读取和 Schema 校验后完整回归通过。
