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

最终[GitHub CI 43683639158](https://github.com/yhsy/language-playground/actions/runs/43683639158)已单轮全绿：Chromium 353/353、Firefox 350/350、WebKit 350/350，合计1053项E2E，零跳过、零失败、零flaky、零重试。测试源码`58422b4241f8bb2185cce095bb9b4b5307797243`，共享构建BUILD_ID为`9aRmPleXRR3wwWuJ2BTEB`；正式题包SHA-256为`fc5139ccb056c5a0a2db650c24a1194b862225fda2b8bbb4739b4673ae56442c`。期间修正了依赖旧L5空题假设的测试夹具及结果页懒加载图片就绪等待；完整首次失败、取消和最终通过记录见TESTING.md。

首次本地全量回归为81文件通过、9文件失败，含14个失败断言及1个初始化失败的测试文件；主要暴露旧题数、STG001缺媒体断言和“所有图片均有SVG源”的历史夹具假设。随后明确区分历史快照与当前正式资源，保留历史资源与哈希校验，新增真实参考图及31段音频契约，最终90文件475项全通过。类型检查也覆盖了可选SVG来源的夹具分支；未将首次失败改记为通过。

## 主要变更文件

- `content/question-bank/{listen,speak,story}.json`、`content/question-index.json`：15道新题与索引，现有题目对象不变。
- `content/manifest.json`、`content/demo/{audio,illustrations,courses}.json`、`public/content/{demo,published}.json`：音频、漫画及选题登记；历史命名不表示另开一个产品版本。
- `src/lib/content/{artwork,demo-bundle,demo-audio}.ts`、`scripts/illustrations/register-comics.ts`：接受具备真实参考图的漫画来源，保留历史SVG来源和严格路径校验；逐项关联音频交付批次。
- `public/assets/audio/`、`public/assets/demo-audio/`、`content/audio-import-receipts/`：原件、转换文件及可追溯回执；本目录保留原始交付清单、批次信息和转写证据。
- `tests/unit/content/{audio-expansion-delivery,raster-artwork,coverage-expansion}.test.ts`及相关历史资源、部署盘点、SVG夹具测试：检验31段真实文件、参考图路径和30个实际可玩单元；保留旧快照验证范围。
- `.gitattributes`、TTS_GUIDE.md、TESTING.md和覆盖报告：保留交付清单原始字节，更新当前覆盖与验收状态。

复验命令：`pnpm test --maxWorkers=2`、`pnpm lint`、`pnpm typecheck`、`pnpm validate:content`、`pnpm validate:assets`、`pnpm build`、`pnpm release:inventory`。浏览器使用GitHub CI的`pnpm test:e2e:ci --project=<chromium|firefox|webkit>`，共享同一个已测试生产构建，重试次数为0。首轮CI源码提交为`823352915b7c885b092c2ffab4f19a4461337934`，BUILD_ID为`iSvbGiPlmhZj1jbEgV-Xc`；后续测试夹具修正、图片就绪等待及最终完整结果见TESTING.md，不将失败或被取消轮次记为通过。
