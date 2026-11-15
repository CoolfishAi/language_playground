# 新增31段音频接入（2026-11-15）

用户提供`public/assets/audio/audio-wav-missing-31.zip`和JSON/CSV交付清单。本批接入唯一正式版本，增加14道已规划题及STG001；正式88题（listen 38、speak 30、story 20）、172个独立音频键，三模块各教学/泛化L1～L5共30个单元均有可玩题。覆盖不等于每个主题均覆盖所有级别。

## 来源与文件

- 原始ZIP的SHA-256：`a1ddc952e6c0eeffda231f232b3cc6b0da53fd09e44f5370f34038d2891c9e38`。31个WAV逐一与清单校验大小、哈希、键名及正文；归档清单保留原始字节和混用的路径分隔符。
- WAV为40kHz、立体声、16-bit PCM，AIGC元数据的ContentProducer均为doubao。实际模型、服务商音色ID、数值语速及生成日期未知，保留null。交付日期不充当生成日期。
- 沿用2026-11-13用户已选择的六段音色参考及文件指纹；这不是重新选择音色，也不表示声学模型自动确认了说话人身份。
- `speak.SG301.turn3.v1`明确复用`speak.S020.turn3.v1`，原始WAV哈希相同，其余30项按本次交付记录。原有141个音频目录项和73题未改变。
- 仅在忽略目录中修复流式WAV副本的RIFF/data长度；原始WAV不改写。完整保留语音与停顿，不裁切、不调速；离线转换为44.1kHz、单声道、96kbps MP3。所有转换文件经过ffprobe及ffmpeg完整解码，时长偏差小于150ms。
- 原始WAV、ZIP及交付元数据不属于部署运行时资源清单；浏览器继续使用现有播放器和预生成MP3，不调用在线TTS。

`batch.json`记录实际来源、原件与MP3指纹、音色参考及导入请求身份；31份来源回执位于`content/audio-import-receipts/`。原始WAV存于`public/assets/audio/{module}/`，播放文件沿用现有资源目录。历史单词错绑、鼓励语和S018裁切修复保持不变。

## 实测

`verification.json`来自对31个最终MP3的本地无预期文本转写（SenseVoice CTC int8），同时记录时长、峰值、RMS、数字削波比例和首尾静音。30项在简繁、标点及他/她/它同音字规范化后匹配；`speak.SG401.prompt.v1`首次识别“哪只话比”，经独立faster-whisper/small无预期文本复验得到“哪支画笔”，匹配题干，未改写音频或题目。逐项结果同时进入`content/audio-transcripts.json`。

最终MP3数字削波比例均为0，峰值为-8.28～-2.80dBFS。首尾静音最大分别为1610/1590ms，保留交付节奏。这些是自动化工程检查，未虚构人工听检或真机结论。

已生成的34张漫画以真实参考图路径、提示词、尺寸和SHA-256登记，未虚构SVG来源；STG001沿用已有四幅漫画。生产输入与当前运行时状态见`content/coverage-production/2026-11-15/production-manifest.json`。

本地90文件475项单元/集成、lint、typecheck、内容/资源校验及production build通过；三引擎浏览器结果在TESTING.md记录。实体手机/iPad与真人辅助技术未验证。
