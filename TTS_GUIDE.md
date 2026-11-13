# TTS_GUIDE — 预生成语音交付规范

## 当前方案与边界

2026-11-13 已收到 141 条 WAV，并校验、离线转成 141 条 MP3 接入全部 68 题 `/demo`，无需 API 或密钥。实际 WAV AIGC 来源为豆包，模型/音色 ID/数值语速未知；本批来源按豆包如实登记，不标作 GPT。用户现已明确“采用这套音色”，以已展示的六段样本为统一音色基准；逐条内容仍待听检。接收证据、文件头副本修复、6 段试听和逐条听检表见 [本批接收记录](content/audio-deliveries/2026-11-13/README.md)。正式 manifest 未改，发布题数仍为 0。

统一音色已确认，依据见 [音色确认记录](content/audio-deliveries/2026-11-13/voice-selection.json)。当前先完成 L001 / S001 / ST001 的逐字听检、图文审核和目标设备实测，按 [小批验收步骤](content/audio-deliveries/2026-11-13/SMALL_BATCH_REVIEW.md) 记录结果。后续补录以六段实物样本比对音色，服务商音色 ID 未知仍保持未知。后续原计划使用 GPT 文件的制作流程保留供参考，不得用该计划覆盖本批真实来源。运行时不调用 TTS，不新增服务商 API。

历史记录：2026-11-13 曾计划 Azure F0 和 `zh-CN-Xiaoxiao:DragonHDFlashLatestNeural`，并实现 REST 适配器；该计划已由后续用户决定取消。[原指南存档](content/task-delivery/03-audio/HISTORICAL_AZURE_GUIDE.md)仅供追溯，不得执行。历史适配器保留但当前入口不调用；`pnpm tts:generate`、`--sample`、`--all` 的真实生成均已停用，会在读取私有配置前提示使用文件交付流程。`--dry-run` 继续只导出候选清单，不调用服务商。

## 文案和清单

需要逐条复制制作时，使用 [全量音频生成文档与提示词](AUDIO_GENERATION.md)：汇总当前 141 条带键语音的完整提示词和建议文件名，并另列 204 条无键提示、未入库泛化候选，避免将待决内容直接并入制作批次。这是当前题库快照，题库修改后须同步核对正文与版本。

从项目根目录运行：

```sh
node --experimental-strip-types scripts/tts/export-delivery.ts
```

输出 `content/task-delivery/03-audio/inventory.json`、`inventory.csv` 和首批 `audition.json`、`audition.csv`。清单取校验后的当前题库全部状态和 `content/common-audio.json`，包括题干、带音频键的提示、追问、非儿童对话及故事示范；同一键文本冲突会报错。文案按现有收集器去除首尾空白并作 Unicode NFC 规范化；版本取 audioKey 尾部的 v 数字。每次题库变更后重新导出并审核差异。儿童回合留给孩子，不生成系统代答。

本轮按“试听 → 代表课程 → 小批验收”推进。可直接用于制作的正文见 [FIRST_BATCH.md](content/task-delivery/03-audio/FIRST_BATCH.md)；同次导出的 `first-batch.json/csv` 合并 6 条试听及 L001、S001、ST001 的全部现有音频引用，按键去重，目前共 10 项，保留三题版本。先制作并试听 6 条，再用确认的统一音色制作其余 4 条；该制作计划现已收到全量候选，实际文件与待听检状态以本批接收记录为准。三题无 audioKey 的文字提示不在本包中，不能视作已具备语音提示。任一候选缺失或引用没有对应文案时导出失败，不交付不完整包。

同时导出 `unkeyed-hints-review.json`：逐题列出没有 audioKey 的提示原文、题目版本、状态及提示级别，供产品和内容人员决定实际需要配音的文本。该文件是待决清单，不创建音频键、目标文件或播放能力；不得直接作为导入回执。`matchingAudioKeys` 只提示规范化文本相同的现有引用，不证明文件存在、听检通过或可直接复用；示范提示与故事示范即使文字相同，也须核对播放时机和帮助记录。文案或版本改变后重新导出并复核，不自动沿用旧决定。

`targetFile` 是交付方在待接收目录下使用的相对文件名建议，不是 manifest 的 src，也不表示文件存在。最终文件由 FileBatchStore 按请求哈希和内容哈希命名。不要通过改名覆盖已发布资源。首批试听覆盖 L001、L019、S001、S020 成人回合、ST002 完整故事和公共鼓励；试听通过后才能确定批量制作参数。

## 正式资源导入流程（本批候选尚未执行）

本批通过 `pnpm audio:prepare-demo` 接入独立演示候选；下述正式资源导入器要求已确认的真实来源参数，不能为满足格式伪造 `source: GPT`、音色或速度。

1. 按试听清单以精确文案生成并交付 MP3，逐项保留来源、实际使用的模型/音色标识、参数及生成日期；无法确认的参数记录为未知，不编造。确保文件名与键一一对应，并对照清单检查缺失、额外文件和文案版本。
2. 在隔离的接收目录检查文件完整性、计算 SHA-256；使用 `scripts/tts/quality.ts` 的 `validateMp3` 和本机 ffprobe/ffmpeg 检查 MP3 容器、音轨、时长和完整解码。文件扩展名和 MIME 不足以证明有效。逐项人工听检文字、漏读、停顿、音量、噪声及故事时间顺序，记录听检人、日期和结论。孩子实际理解与设备播放必须分别验证。
3. 使用离线导入器前，准备 UTF-8 JSON 交付回执：顶层字段为 `schemaVersion: 1`、`source: "GPT"`、实际 `provider`、已确认 `voiceId`、实际数值 `speed`、UTC ISO `generatedAt`，以及非空 `items` 数组。每项包含当前题库的 `audioKey`、精确 `text`、相对回执目录的 MP3 `file` 和实际文件的 64 位小写 `sha256`。未知音色或速度不能编造；先完成试听和确认。文件路径不得指向回执目录之外。

   ```sh
   node --experimental-strip-types scripts/tts/import-delivery.ts <回执路径> --dry-run
   node --experimental-strip-types scripts/tts/import-delivery.ts <回执路径> --apply
   ```

   默认也是 dry-run：按当前题库核对键和文案、哈希、MP3 容器与完整解码，全部通过才允许显式 `--apply`。导入写为 draft，并在 `content/audio-import-receipts/` 保存不包含本机路径的来源记录；文件和清单元数据均匹配才复用，待审核或已发布资源不可覆盖。导入器的锁仅协调本导入器，**其他 manifest 写入进程仍须提前停止**；中途写入失败可能已有部分草稿，下次按输出核对并重试，不要删除锁文件来绕过正在运行的导入。
4. 清单与当前题库、文件、manifest 逐项核对；进行实际浏览器和目标设备播放验证。音频和题目只有经人工内容及素材审核后才能按现有发布流程发布；校验通过或生成成功不等于审核通过。文本或音色变更需要重新审核，已发布资源不得静默替换。

## 音质与播放器

采用清晰、温和、自然的普通话，任务和两步指令保留清晰先后关系；不使用责备语气，不以参考表达限定开放题的答案。听检数字、方位、颜色、停顿、自然时长和音量；故事音频与分镜一致，不能暗示跨天事件立即发生。

播放器复用 `src/lib/audio` 与 AudioPlayButton，支持播放、暂停、重播、缺失和失败提示；后台暂停、切题清理，恢复时不突然自动出声。SpeechSynthesis 仅为显式开发备用。测试替身不能证明真实素材音质、儿童理解或真机兼容性。首版不采集或上传儿童录音，不做自动评分。
