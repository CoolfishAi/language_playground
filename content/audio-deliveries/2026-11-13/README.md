# 2026-11-13 音频接收与音色确认

已接收当前 68 题全部 141 条带键语音：公共鼓励 1、听一听 31、说一说 84、讲故事 25。交付正文与当前 audioKey/版本逐项一致，CSV 与 JSON 一致，全部原始 SHA-256 匹配。原始 PCM 总时长 628.12 秒，约 10 分 28 秒。

## 统一音色已确认

2026-11-13，用户在展示下列六段样本后明确回复“采用这套音色”。本批交付的温和青年女声现作为项目统一音色基准；确认记录及六段样本的实际文件哈希见 [voice-selection.json](voice-selection.json)。后续新增或重做音频须与这些样本比对，不能未经确认更换音色。

实际来源仍按豆包记录，模型、服务商音色 ID 和数值语速未知；音色选择不能用于推断这些参数。`content/demo/audio.json` 中的 `reviewStatus: pending` 与 `unreviewed-audio-candidates` 表示逐条内容仍待听检，原交付描述保留作历史来源。人工听检 CSV、题目/图片审核、真机与儿童试用保持实际状态，不因本次音色确认批量改为通过。

下一步优先验收 L001 / S001 / ST001 三个代表课程，见 [小批验收步骤](SMALL_BATCH_REVIEW.md)。

## 范围与验收条件

本轮仅校验、转码和接入 `/demo` 手动试听，复用现有播放器、训练引擎与独立演示数据库。验收包括完整解码、文本/哈希/路径校验、三模块播放、暂停重听、失败重试、刷新不自动播放、示范帮助记录，以及正式入口拒绝草稿。候选接入不代表人工批准，不改题目正文、版本或正式 manifest。

## 实际交付与修复

- 原始文件：`public/assets/audio/` 下 141 个 WAV，100,535,296 字节；原件在本机保留且未修改，不纳入本次 Git 提交。此处保存收到的 CSV、JSON、交付说明的逐字节副本。
- 来源：141 个 WAV 的内嵌 AIGC 字段 `ContentProducer=doubao`，来源链接为豆包 CDN，因此登记为豆包候选。未得到模型、音色 ID 或数值语速，均保留未知；不能标作已验证的 GPT 音频。
- 原始 WAV 的 `data` 长度均为 `0xffffffff`，会导致部分严格解码失败。仅在忽略目录 `output/audio-conversion/normalized/` 修正副本的 RIFF/data 长度；PCM 数据与 AIGC 元数据不变，再严格完整解码。
- 转出 141 个真实 MP3：44.1 kHz、单声道、96 kbps，合计 7,667,366 字节（约 7.3 MiB）。不裁切、不做响度处理；MP3 comment 保留 AI 生成与豆包来源标识。
- 资源位于 `public/assets/demo-audio/`，源 WAV 哈希参与文件名；候选清单 `content/demo/audio.json` 保留源文件、源/目标哈希及未知参数。`pnpm build:demo` 校验真实文件签名和哈希后才导出。
- 全部候选 `draft`、听检 `pending`，不写正式 `content/manifest.json`。公共鼓励作为候选保留，演示不自动播放它。
- 收到的交付说明提到额外 `manifest.json`、`tasks.json`，目录中实际没有收到这两份；其中“无损坏头”的说法以本次严格复核发现为准。原说明保留便于追溯。

## 重现转换

本机已有 ffmpeg/ffprobe（需在 PATH），不需要服务商账户或密钥。原始 141 WAV 和 `delivery-manifest.json` 齐全后在仓库根目录运行：

```sh
pnpm audio:prepare-demo
pnpm build:demo
```

导入器先核对全量键、正文、路径与原始哈希，再在忽略目录转换和完整解码；全部通过后输出候选。已有不同字节的目标文件会拒绝覆盖。CI 或其他设备只运行演示时无需原始 WAV 或 ffmpeg，已提交的 MP3 足够。

## 先听这 6 段

在运行中的 `/demo` 三模块点击播放，可试听题干、追问、成人对话和故事示范；以下文件也可单独打开：

- [listen.L001.prompt.v1](../../../public/assets/demo-audio/listen.L001.prompt.v1-f9aa855e1fa9-v1.mp3)：请找到小猫
- [listen.L019.prompt.v1](../../../public/assets/demo-audio/listen.L019.prompt.v1-f4daa3712c04-v1.mp3)：哪组图片和我说的一样？先拿苹果，再把苹果放进盘子。
- [speak.S001.prompt.v1](../../../public/assets/demo-audio/speak.S001.prompt.v1-bfc9eb228b8c-v1.mp3)：你看到了什么？
- [speak.S020.turn3.v1](../../../public/assets/demo-audio/speak.S020.turn3.v1-f5945d573605-v1.mp3)：我还想玩一会儿，你愿意等一下吗？
- [story.ST002.model.v1](../../../public/assets/demo-audio/story.ST002.model.v1-357495f54ae2-v1.mp3)：小女孩先准备花盆，放入种子，然后浇水。过了一些日子，小芽长出来了。
- [common.encourage.v1](../../../public/assets/demo-audio/common.encourage.v1-d49f013227f2-v1.mp3)：太棒啦！

逐条记录见 [人工听检.csv](人工听检.csv)。请核对有无增漏字、数字/颜色/方位读音、音色一致、停顿音量及分镜语义，再填写审核人、日期和结论。听检表当前全部待听检，不自动沿用原清单“生成成功”为审核结论。

204 条无键提示、5 条未入库泛化候选及 9 条泛化提示未生成。本轮未新增其键或假文件；儿童回合仍由孩子表达。

机器结果见 [validation-summary.json](validation-summary.json)。统一音色已由用户确认；机器解码和原生 playing 事件不证明逐条朗读内容或儿童理解已通过人工审核。真机与真实儿童试用仍待完成。
