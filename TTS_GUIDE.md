# TTS_GUIDE — 预生成语音交付规范

> 2026-11-15新增交付：31段豆包WAV已转换、校验并接入唯一正式版本；当前88题、172个音频键。来源、统一音色、复用、未知生成参数及实测见[本批接收记录](content/audio-deliveries/2026-11-15/README.md)。下文首批141段、试听及待审核文字为历史流程，按现行个人产品规则理解；不阻止新音频正式使用，也不要求再次确认音色。

## 当前内容与版本规则（2026-11-14 用户明确决定）

本项目为个人使用产品，只维护一个正式版本。现有及后续生成的题目、图片、故事分镜和音频直接用于正式产品，不设置独立演示版、草稿体验入口、人工审核、逐条听检或审批发布流程；内容由使用者自行把控、修改和替换。开发不得因缺少审核人、审核台账、review 字段或历史 draft/review 标记而留空正式题库、阻止接入或要求再次确认。

继续执行 Zod 结构校验、引用与文件完整性校验、必要的哈希/解码检查，以及功能、音频播放、响应式、无障碍和生产构建测试；缺失或损坏资源属于需修复的工程问题。保留素材真实来源与未知参数，不虚构审核记录或测试结论。题目作答中的家长确认（parent_review）继续用于记录孩子实际完成情况，与内容发布审核无关。

本节取代本文及历史交付材料中“审核后发布”“草稿不能正式使用”“独立演示版”等冲突要求。历史来源、状态和测试结果保留供追溯，不作为当前阻塞条件；历史测试通过也不代表当前修改已经验收。


## 当前方案与边界

2026-11-15 音频对齐修复：当前公共鼓励正文为“太棒了！”。S018使用保留原音色、剪除多余语句的修复文件，构建通过 `content/audio-corrections.json` 应用并校验哈希；L002～L007错绑也在同一文件固定。生成/补录正文以 `content/common-audio.json` 和当前题库JSON为准，历史交付清单保留原值，不直接用作新配音输入。逐条复核结果见 [音频校对记录](content/reviews/AUDIO_TEXT_ALIGNMENT_2026-11-15.md)。

2026-11-13 已收到 141 条 WAV，并校验、离线转成 141 条 MP3 接入全部 68 题 `/demo`，无需 API 或密钥。实际 WAV AIGC 来源为豆包，模型/音色 ID/数值语速未知；本批来源按豆包如实登记，不标作 GPT。用户现已明确“采用这套音色”，以已展示的六段样本为统一音色基准；逐条内容仍待听检。接收证据、文件头副本修复、6 段试听和逐条听检表见 [本批接收记录](content/audio-deliveries/2026-11-13/README.md)。2026-11-14 已将 141 条音频登记到正式资源目录和 manifest，全部为 draft，发布题数仍为 0。

统一音色已确认，依据见 [音色确认记录](content/audio-deliveries/2026-11-13/voice-selection.json)。当前先完成 L001 / S001 / ST001 的逐字听检、图文审核和目标设备实测，按 [小批验收步骤](content/audio-deliveries/2026-11-13/SMALL_BATCH_REVIEW.md) 记录结果。后续补录以六段实物样本比对音色，服务商音色 ID 未知仍保持未知。后续原计划使用 GPT 文件的制作流程保留供参考，不得用该计划覆盖本批真实来源。运行时不调用 TTS，不新增服务商 API。

历史记录：2026-11-13 曾计划 Azure F0 和 `zh-CN-Xiaoxiao:DragonHDFlashLatestNeural`，并实现 REST 适配器；该计划已由后续用户决定取消。[原指南存档](content/task-delivery/03-audio/HISTORICAL_AZURE_GUIDE.md)仅供追溯，不得执行。历史适配器保留但当前入口不调用；`pnpm tts:generate`、`--sample`、`--all` 的真实生成均已停用，会在读取私有配置前提示使用文件交付流程。`--dry-run` 继续只导出候选清单，不调用服务商。

## 文案和清单

需要逐条复制制作时，使用 [全量音频生成文档与提示词](AUDIO_GENERATION.md)：汇总当前 141 条带键语音的完整提示词和建议文件名，并另列 210 条无键提示、未入库泛化候选，避免将待决内容直接并入制作批次。这是当前题库快照，题库修改后须同步核对正文与版本。

从项目根目录运行：

```sh
node --experimental-strip-types scripts/tts/export-delivery.ts
```

输出 `content/task-delivery/03-audio/inventory.json`、`inventory.csv` 和首批 `audition.json`、`audition.csv`。清单取校验后的当前题库全部状态和 `content/common-audio.json`，包括题干、带音频键的提示、追问、非儿童对话及故事示范；同一键文本冲突会报错。文案按现有收集器去除首尾空白并作 Unicode NFC 规范化；版本取 audioKey 尾部的 v 数字。每次题库变更后重新导出并审核差异。儿童回合留给孩子，不生成系统代答。

本轮按“试听 → 代表课程 → 小批验收”推进。可直接用于制作的正文见 [FIRST_BATCH.md](content/task-delivery/03-audio/FIRST_BATCH.md)；同次导出的 `first-batch.json/csv` 合并 6 条试听及 L001、S001、ST001 的全部现有音频引用，按键去重，目前共 10 项，保留三题版本。先制作并试听 6 条，再用确认的统一音色制作其余 4 条；该制作计划现已收到全量候选，实际文件与待听检状态以本批接收记录为准。三题无 audioKey 的文字提示不在本包中，不能视作已具备语音提示。任一候选缺失或引用没有对应文案时导出失败，不交付不完整包。

同时导出以下 210 条提示整理文件：

- [UNKEYED_HINTS.md](content/task-delivery/03-audio/UNKEYED_HINTS.md)：按题目和级别列出全部原文、分类和建议。
- [unkeyed-hints-review.csv](content/task-delivery/03-audio/unkeyed-hints-review.csv)：便于筛选模块、题目版本、提示类型与建议；它是可重建的导出，人工结论应另存到版本化审核台账，避免再次导出覆盖填写内容。
- `unkeyed-hints-review.json`：当前源题库的结构化快照，保留逐条人工决策 pending。

实际为 140 条文字线索、70 条家长示范，共 190 种不同文案。当前全部继续以文字和家长陪伴使用，不新增音频键或目标文件。文字线索仅作为以后审核后可选配音项；家长示范含操作指引，保留文字示范及既有帮助记录，不直接批量合成给孩子听的语音。

`matchingAudioKeys` 仅为规范化文字相同的参考；当前 STR001 第三级提示与 `story.ST012.model.v1`、SG001 第二级提示与 `speak.S005.prompt.v1` 同文，均未自动将文字提示改为音频。示范播放时机和帮助统计仍需分别审核。210 条不是现有 141 条带键音频的缺失；文字和 example 类型本身可合法保留，不需要为了通过发布校验伪装成 audio。

完整整理结果见 [提示整理记录](content/task-delivery/03-audio/HINTS_REVIEW_2026-11-14.md)。

`targetFile` 是交付方在待接收目录下使用的相对文件名建议，不是 manifest 的 src，也不表示文件存在。最终文件由 FileBatchStore 按请求哈希和内容哈希命名。不要通过改名覆盖已发布资源。首批试听覆盖 L001、L019、S001、S020 成人回合、ST002 完整故事和公共鼓励；试听通过后才能确定批量制作参数。

## 正式资源导入流程（支持真实来源与未知参数）

2026-11-14 已实际导入本批 141 条 MP3：`public/assets/audio/zh-CN/` 中 141 个独立文件，合计 7,667,366 字节；`content/manifest.json` 全部为 draft。来源回执保存在 `content/audio-import-receipts/`，68 题审核台账只更新资源快照，人工结论仍为 pending。

新版回执 `schemaVersion: 2` 不限定 GPT 来源：`source` 记录生成方式，`provider` 记录实际来源，本批分别为 `ai-generated-speech`、`doubao`；`model`、服务商 `voiceId`、数值 `speed` 和精确 `generatedAt` 未知时为 null，本批已知生成日期记录为 `generatedDate: 2026-11-13`，不补造午夜时间或默认语速。

每个新版回执必须引用已确认的 `voiceSelection` 文件及实际 SHA-256，并包含其中全部参考样本的音频项。导入器检查确认状态、来源、样本文字和文件哈希。项目 manifest 的 `voiceId` 使用 `sample-set:<样本集合哈希>`，表示已选实物音色基准；它不是服务商音色 ID。服务商 ID 仍在来源回执中记录为 null。旧版 schemaVersion 1 的 GPT 回执继续兼容，但不得用于冒充本批来源。

在项目根目录执行：

```sh
pnpm audio:prepare-import
node --experimental-strip-types scripts/tts/import-delivery.ts <上一步输出的回执路径> --dry-run
node --experimental-strip-types scripts/tts/import-delivery.ts <上一步输出的回执路径> --apply
```

准备命令从当前演示候选清单及已确认样本创建忽略目录 `output/audio-import/` 下的不可变文件包，不修改原 WAV、演示 MP3 或审核状态。默认导入模式也是 dry-run，无项目写入；显式 `--apply` 前，必须逐项完成键/文字、路径范围、实际 SHA-256、MP3 容器及完整解码预检。真实文件检查与人工逐字听检分别记录。

资源按请求身份与内容哈希命名，完整文件及元数据匹配时复用；review/published 资源不可覆盖。模型或未知参数的实际信息变化会影响导入身份，不会把 null 等同于语速 1。来源回执包含音色确认依据及 `audioReviewStatus: pending`，导入不会批准内容或发布题目。

导入器的锁仅协调本 CLI，其他 manifest 写入进程仍须停止；中途写入失败可能已有部分草稿，可按输出核对后重试。导入后按现有审核工具刷新受影响的待审核资源快照，不覆盖人工批准或把检查自动改成 passed。图片、文案、声音与目标设备仍须按正式发布门禁验收。

实际接收、预检、复用与边界见 [本批正式资源登记记录](content/audio-deliveries/2026-11-13/FORMAL_IMPORT_2026-11-14.md)。

## 音质与播放器

采用清晰、温和、自然的普通话，任务和两步指令保留清晰先后关系；不使用责备语气，不以参考表达限定开放题的答案。听检数字、方位、颜色、停顿、自然时长和音量；故事音频与分镜一致，不能暗示跨天事件立即发生。

播放器复用 `src/lib/audio` 与 AudioPlayButton，支持播放、暂停、重播、缺失和失败提示；后台暂停、切题清理，恢复时不突然自动出声。SpeechSynthesis 仅为显式开发备用。测试替身不能证明真实素材音质、儿童理解或真机兼容性。首版不采集或上传儿童录音，不做自动评分。

## P03 本地 ffmpeg 复用与剩余配音

LG001/SG001 共三个音频引用逐字复用已确认音色，运行时仍引用原文件。运行 `node --experimental-strip-types scripts/tts/verify-generalization-reuse.ts` 可导出三段 MP3 stream copy 并核对 PCM 完全相同；证据见 [复用记录](content/task-delivery/05-generalization/audio-reuse-proof.json)。原 141 条音频不增加、不重制。STG001 两段正文没有完整同文音源，现有录音中没有菜/苗/播，ffmpeg 不能生成这些新朗读；[待补正文与提示词](content/task-delivery/05-generalization/AUDIO_PENDING.md)保留两项待交付。完整原件到位后再转码/核验/登记，音色和人工结论不由转码代替。
