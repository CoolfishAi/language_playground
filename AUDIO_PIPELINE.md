# 音频流水线规范（交付 → 转码 → 登记 → 课程）

本文是「语言小乐园」音频从生成到进入课程的**唯一规范**。生成侧的提示词与批次记录见 [AUDIO_GENERATION.md](AUDIO_GENERATION.md)；资源总表见 [COURSE_RESOURCES.md](COURSE_RESOURCES.md)。

整理日期：2026-12-01。当前口径：源题库 208 题（保留全部历史交付与转写证据），正式包 167 题、运行时音频键 **337** 个；2026-12-01 去重时移出 41 道重复题，其 85 个音频键仍留在交付归档与语料中，见 [content/demo/retired.json](content/demo/retired.json)。

## 1. 一句话原则

**交付可以给 WAV 或 MP3；进入课程的一律是本地转码后的 MP3；禁止改扩展名冒充格式。**

## 2. 格式矩阵

| 角色 | 格式 | 位置 | 是否进运行时 |
|---|---|---|---|
| 交付原始件 | `.wav`（首选）或 `.mp3` | `public/assets/audio/<module>/<file>` | WAV 不进；MP3 也不直接进（统一收敛到 demo-audio） |
| 运行时资源 | `.mp3` 44.1 kHz 单声道 96 kbps | `public/assets/demo-audio/<audioKey>-<sha256 前12位>-v1.mp3` | 是，唯一播放来源 |
| 课程音频目录 | JSON 登记 | `content/demo/audio.json` | 是（课程取音频只读这里） |
| 正式资源登记 | JSON 登记 | `content/manifest.json` | 否（登记层，用于追溯与清单口径） |
| 发布包 | JSON 汇总 | `public/content/published.json` | 是（运行时只读它） |

为什么 WAV 不进运行时：部署清单 `scripts/release/public-inventory.ts` 把 `.wav` 归为 `original-audio` 排除项——原始交付物体积不可接受（2026-11-17-batch90 的 194 条 WAV 为 153.6 MB，转 96 kbps 单声道 MP3 后 11.67 MB，约 1/13）。页面在手机流量下加载，因此运行时只认 MP3。

## 3. 转码配置（与既有 demo 音频一致）

| 参数 | 值 |
|---|---|
| 采样率 | 44100 Hz |
| 声道 | 1（源为双声道时下混；接受 2 声道，但项目统一 1） |
| 编码 / 码率 | `libmp3lame` / 96 kbps CBR |
| 元数据 | `-map_metadata -1`，写入 `comment=AI-generated speech; source ContentProducer=doubao; candidate, review pending`，ID3v2.3 |
| 命名 | `<audioKey>-<WAV sha256 前12位>-v1.mp3` |
| 时长容差 | 与源偏差 ≤ 150 ms |
| 复核 | 每条 `ffprobe` 检查 `codec_name=mp3`、采样率、声道、时长 |

不重采样、不二次编码 MP3：源若已是 `.mp3`，**原样复制**到 demo-audio（不降质量），并在登记条目里记录实测 `encoding`。

## 4. 自动转码 + 登记（生成后一条命令）

```powershell
pnpm audio:sync-delivery content/audio-deliveries/<批次>/delivery-manifest.json --dry-run   # 只校验，不写文件
pnpm audio:sync-delivery content/audio-deliveries/<批次>/delivery-manifest.json --apply     # 转码 + 写登记
pnpm docs:resources                                                                          # 重建发布包 + 资源总表
```

`scripts/tts/sync-delivery-audio.ts` 的行为：

1. 校验交付行（`audioKey` / `file` / `body` / `bytes` / `duration_s` / `sha256` / `sourceUrl`；多余字段忽略）。
2. 核对正文：`body` 必须与题库或 `content/common-audio.json` 里该 audioKey 的文本逐字一致（NFC 归一化后比较）。
3. 核对文件：`public/assets/<file>` 的字节数与 `sha256` 必须与清单一致。
4. 产出运行时文件：WAV → 按第 3 节参数转码；MP3 → 原样复制；目标已存在且有效则直接复用（不重复生成）。
5. `ffprobe` 复核，时长偏差 > 150 ms 直接失败。
6. 同时 upsert `content/demo/audio.json`（课程音频目录，含 `source` 溯源：原始 file / sha256 / sourceUrl / durationMs）与 `content/manifest.json`（正式资源登记，`status` 保持 `draft` 作为历史制作标记，`provider`/`voiceId` 沿用已知值，不虚构未知参数）。
7. 写入前用 `demoAudioCatalogSchema` 与 `manifestSchema` 双重校验，校验不过不落盘。

## 5. 生成产物导入（双格式）

`pnpm tts:generate` / 手动下载的产物通过 `scripts/tts` 导入时：

| 格式 | 校验方式 |
|---|---|
| `.mp3` | `ffprobe` 全解码（`validateMp3`） |
| `.wav` | 纯 JS 结构校验（`validateWavStruct`）：RIFF/WAVE、PCM、帧对齐、采样率 8k–96k、1–2 声道、8/16/24/32 位、`byteRate`/`blockAlign` 自洽，允许流式占位 `data` 长度 `0xFFFFFFFF` 并按实际字节修正 |

落盘名 `${taskHash}-${contentHash}.${mp3|wav}`，复用判断兼容两种扩展名；交付清单扩展名白名单同时接受 `.wav`、`.mp3`。

## 6. ffmpeg 依赖

- 安装位置：`C:\Users\Administrator\AppData\Local\Programs\ffmpeg\bin`（`ffmpeg.exe` / `ffprobe.exe` / `ffplay.exe`），已写入**用户级** PATH，不改系统级 PATH。
- 已运行的终端/编辑器需重开才能继承新 PATH；未重开时脚本可用环境变量覆盖：

```powershell
$env:FFMPEG_BIN = 'C:\Users\Administrator\AppData\Local\Programs\ffmpeg\bin\ffmpeg.exe'
$env:FFPROBE_BIN = 'C:\Users\Administrator\AppData\Local\Programs\ffmpeg\bin\ffprobe.exe'
```

- 缺 ffmpeg 时：WAV 转码、`validateMp3`、依赖音频生成的单元测试会失败（`spawnSync ffmpeg ENOENT`），属环境问题，不是内容问题。

## 7. 登记字段口径

`content/manifest.json` 的 `audio[audioKey]`：

| 字段 | 口径 |
|---|---|
| `src` | 运行时 MP3 路径 `/assets/demo-audio/<name>.mp3`（与 `content/demo/audio.json` 指向同一文件） |
| `version` | 既有条目保留原值，新条目从 1 起 |
| `status` | 统一 `draft`：历史制作标记，不影响课程发布 |
| `text` | 与题库文本一致（NFC 归一化） |
| `locale` / `provider` | `zh-CN` / `doubao` |
| `voiceId` | 沿用当前统一音色 `sample-set:...`；未知音色不得编造 |
| `durationMs` / `contentHash` | 取运行时 MP3 的实测时长与 sha256 |

`content/demo/audio.json` 的 `items[]` 额外保留 `source`（交付原始件溯源）与 `encoding`（实测采样率 / 声道 / 码率）。

## 8. 验收清单

每次音频批次入库后必须全部通过：

| 命令 | 期望 |
|---|---|
| `pnpm audio:sync-delivery <manifest> --dry-run` | 校验通过、需转码条数符合预期 |
| `pnpm validate:content` | `Content valid: 208 exercises` |
| `pnpm validate:assets` | `Published resource references valid: 208 exercises` |
| `pnpm docs:resources` | `audio keys registered: 430` |
| `pnpm typecheck` | 0 错误 |
| `eslint src scripts tests content` | 0 error（既有 warning 除外） |
| `pnpm test:unit` | 通过；`tests/unit/tts/audio-format.test.ts` 覆盖双格式 |

## 9. 新批次标准步骤

1. 生成音频（见 AUDIO_GENERATION.md 的提示词与批次约定），产物落 `public/assets/audio/<module>/`。
2. 写交付清单（15 字段：`audioKey,file,body,format,reuse,reuseFrom,bytes,duration_s,sampleRate,channels,bits,peak,maxSilentGap_s,sha256,sourceUrl`），放到 `content/audio-deliveries/<日期>[-批次]/delivery-manifest.json` 与 `.csv`。
3. 先 `pnpm audio:sync-delivery <manifest> --dry-run` 校验行、正文与校验和。
4. `--apply` 转码并登记 catalog + manifest。
5. `pnpm docs:resources` 重建发布包与资源总表，确认音频键计数增加符合预期。
6. 跑第 8 节验收清单，并确认页面能播放新题音频。

不重复生成已存在的音频：目标 MP3 已存在且校验通过时脚本直接复用；同一 `audioKey` 已有条目则覆盖更新而非新增。
