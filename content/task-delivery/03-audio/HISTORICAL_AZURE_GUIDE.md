> **历史证据：以下 Azure 方案已取消，仅供追溯，不得按其中步骤执行。当前方案见 TTS_GUIDE.md。**

# TTS_GUIDE — AI 预生成语音规范

> 来源：引用聊天确定的“内容制作阶段 AI TTS → MP3 → Web 播放”方案。播放器、制作工具与 Azure REST 适配已实现。2026-11-13 用户决定先用 Azure F0，指定晓晓 Dragon HD Flash 作为试音音色；实际资源可用性、项目试音与正式音质尚待验证，测试音频不作为正式素材。

## 1. 版本边界

首版使用 AI 预生成普通话音频。儿童运行时只读取 manifest 并播放静态文件，不调用 TTS 服务。浏览器 SpeechSynthesis 仅为开发备用，不保证生产质量，不替代缺失的正式音频。

当前使用 Azure、voiceId=`zh-CN-Xiaoxiao:DragonHDFlashLatestNeural` 准备小批试音；这是用户给出的精确标识，不替换为 `zh-CN-XiaoxiaoNeural`。先检查实际 F0 资源可用性并听取项目样本，再确定全库统一参数；不得擅自切换音色或付费档。接入参数和官方依据见第十一节。

## 2. 音色与文案

| 项目 | 初始制作要求 |
|---|---|
| 语言 | zh-CN，标准普通话 |
| 音色方向 | 温柔自然的成年女性音色，最终以确认样本为准 |
| 语速 | 约 0.9 倍作为试音起点，按厂商实际参数转换 |
| 情绪 | 清晰、温和、不过度夸张，不催促、不责备 |
| 内容 | 一段表达一个任务；两步指令保留明确的先后连接词 |
| 停顿 | 标点自然停顿，不拆断词语，不用过长静音拖延任务 |
| 背景 | 不持续叠加背景音乐；提示和示范易辨认 |

制作前核对题干、提示和示范完全对应图片。参考表达不是唯一答案；社会情景文案允许合理讨论。“你怎么还不会”等负向内容禁止进入鼓励语。

建议先抽样 L001、L019、S001、S020、ST002，加一段公共鼓励语，覆盖单词、长指令、开放题、对话与故事。确认朗读和音色后再批量生成。

## 3. 资源键与目录

题目只能通过 audioKey 引用资源，实际 src 在 `content/manifest.json` 中登记。目标目录为 `public/assets/audio/zh-CN/{common,listen,speak,story}`，当前尚未创建资源。

| 用途 | audioKey 约定（逻辑键示意） |
|---|---|
| 任务 | listen.L001.prompt.v1 |
| 一级提示 | listen.L001.hint1.v1 |
| 补充问题 | speak.S001.followup1.v1 |
| 固定对话 | speak.S020.turn1.v1 |
| 故事示范 | story.ST002.model.v1 |
| 公共鼓励 | common.encourage.v1 |

键和值的大小写必须一致。同一文案可复用已审核的公共资源；不同语气、含义或题目版本不能误共用。manifest 的 status=published 只在生成、音质抽查与资源校验通过后设置。

## 4. Provider Adapter

目标目录 `scripts/tts/`，只在开发机或受控构建环境执行，不打包进儿童客户端。

```typescript
type TtsRequest = {
  text: string;
  locale: "zh-CN";
  voiceId: string;
  speed: number;
  format: "mp3";
};

type TtsOutput = {
  bytes: Uint8Array;
  contentType: string;
  providerRequestId?: string;
};

interface TtsProvider {
  readonly id: string;
  synthesize(request: TtsRequest): Promise<TtsOutput>;
}
```

适配器负责把统一语速/格式参数转换成服务商参数，设置超时并规范化错误。返回 bytes 仍要检查真实文件与解码，不能仅信任 contentType。

凭据使用非公开环境变量，例如 `TTS_API_KEY`；只在服务商适配器执行阶段读取。真实值不写入题库、manifest、浏览器 bundle、日志、测试夹具、提交或 NEXT_PUBLIC 变量。`.env.example` 只列变量名与空值，`.env.local` 加入忽略。

## 5. 生成流程

1. 从通过结构校验的 draft/review 题目收集任务、提示、成人对话、示范和公共语句。
2. 解析 audioKey，检查文案非空、键唯一、相同键没有冲突文本。
3. 校验已确认 provider、voiceId 和参数；缺少确认配置时停止真实调用。
4. 计算缓存标识：规范化文本、locale、provider、voiceId、speed、format 与生成器版本。任一改变需要重新生成。
5. 先输出 dry-run 清单，包括新增、可复用、变更和缺失项，不把 dry-run 当作已生成。
6. 小批次生成，限制并发与速率；可重试的超时/限流使用有限退避，不对鉴权或无效参数无限重试。
7. 临时文件生成后检查体积、解码、格式和时长，再原子写入正式位置并更新 manifest；失败不覆盖旧的合格文件。
8. 保留逐项成功/失败报告，支持中断后只补缺失项；日志不含凭据和儿童信息。
9. 人工抽查，审核通过后发布资源；题目发布前再运行完整引用校验。

文本变化需要新版本或更新草稿，已发布资源不可悄悄替换。模型/音色变化也需重新审核，不能只因为文件名相同就复用。

## 6. 音频质量门禁

- 交付 MP3，检查真实格式、非空文件、完整可解码；采样率/声道/码率采用所选服务的合理输出并在目标设备验证，不以扩展名代替检查。
- 逐类听检发音、声调、标点、数字、颜色、左右/上下与先后关系，确认无漏词、重复、截断或背景噪声。
- 统一主观响度，避免奖励声音突然过大；不要削波。去掉无用的长头尾静音，保留自然停顿。
- 故事音频与分镜顺序一致，时间跳跃不能误导为“浇水后马上发芽”。
- 成人对话与儿童回合分段，儿童回合留给真实表达，不播放系统替孩子回答。
- manifest 记录实际时长、文本、音色与文件哈希；生成缓存标识另用于参数匹配，文件哈希用于完整性检查。
- 检查静态资源响应与目标浏览器实际播放；代码单测替身不能证明素材音质或真机播放能力。

## 7. 统一播放器

播放器位于 `src/lib/audio`，UI 复用 AudioPlayButton。音频状态与训练引擎状态分开管理。

| 事件/场景 | 预期行为 |
|---|---|
| 首次点击播放 | 解析键、加载、调用 play；捕获 Promise 拒绝 |
| 暂停 | 保留播放位置，UI 正确显示暂停 |
| 重播 | 从头开始，不叠加第二个实例；记录用户重播事件 |
| 切题/返回 | 停止旧音频并解除所属监听；旧回调不更新新题 |
| 资源键缺失/404 | 给出可理解提示，保留任务和操作，允许可行的重试 |
| 网络/解码失败 | 从加载中退出，显示失败；不能无限等待或显示已播完 |
| 浏览器拒绝播放 | 显示可点击的播放操作，待用户手势后再尝试 |
| 应用后台/页面隐藏 | 按统一策略暂停，回来不突然自动出声 |
| 重复点击与迟到事件 | 用请求/资源标识核对当前播放，防止并发和跨题污染 |

播放结束可让孩子继续作答，不以结束事件作为作答成功。重新进入/刷新恢复训练不自动重播。共享播放器同一时刻只播一段任务语音，不叠加奖励语音。

网络加载和事件缺失应有有限超时，阈值在实现中配置并测试；超时只结束播放等待，不跳过题目或确认已完成。卸载时清理音频、事件与计时器。

## 8. 开发备用与验收

SpeechSynthesis 必须显式启用为开发模式并通过能力检测；生产缺失音频不能静默靠它补齐。测试报告区分预生成音频播放与开发备用。

相关测试至少覆盖正常播放、暂停、重播、键缺失、404、拒播、解码错误、超时、重复点击、切题迟到事件与清理。单测模拟 Audio API；E2E 验证 UI 与事件；人工验证真实素材、iOS/Android 设备及音色，详见 [TESTING.md](TESTING.md)。

`pnpm tts:generate --dry-run` 列出全库缺失、文案变化和已有待核验的任务，不调用服务商。真实生成已接 Azure，默认只生成六段试音；凭据或地域缺失、值为 `undefined`/`null` 时明确失败，不静默生成占位语音。

厂商适配接入后，使用 `generateBatch`、`FileBatchStore` 与 `validateMp3` 完成生成、参数/文件哈希复用、原子写入和恢复。重试次数为 0～10 的安全整数，默认 2；超时为 1～2³¹−1 毫秒，默认 30000。非法配置在外部调用前拒绝。完整元数据校验通过才写 manifest，新资源仍为 draft，人工审核后才能发布。

媒体质量检查与相关测试需要 PATH 中有 ffmpeg 和 ffprobe，同时验证 MP3 容器、MP3 音轨、时长与完整解码；只有扩展名、MIME 或 ID3 头不能通过。原生 Node type stripping 导入与 CLI 已做冒烟测试。应用浏览器播放不需要安装这两个制作工具。

## 9. 公共鼓励语音契约

公共语音文案登记在 `content/common-audio.json`；当前鼓励语的键为 `common.encourage.v1`，文本为“太棒啦！”。它属于内容制作需求，不表示音频已经生成或审核。`tts:generate --dry-run` 会和题目语音一起列出该任务。

发布包有已发布题目时，构建要求 manifest 中同键音频为 `published`、文案与目录一致且资源文件通过现有文件校验；否则构建失败。没有已发布题目时，空包不需要鼓励语音。自动文件检查不代替完整解码、人工听检和内容审核；真实厂商与统一音色确认前不生成或发布素材。

## 10. 原试听候选与当前选择

以下为 2026-11-12 查询官方目录所得的初选入口，作为历史比较保留。2026-11-13 用户选择先用 Azure F0，并提供第十一节的 Dragon HD Flash 音色代码；表中的普通晓晓与阿里云候选不自动启用：

| 服务 | 普通话女声候选 | 官方资料与试听入口 |
|---|---|---|
| Azure Speech | `zh-CN-XiaoxiaoNeural`，可在试音时比较默认与 gentle 风格 | [语言与音色目录](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=tts)、[Voice Gallery](https://speech.microsoft.com/portal?projecttype=voicegallery) |
| 阿里云百炼 CosyVoice | `longyingtao_v3`（龙应桃），官方描述方向为温柔淡定的女声 | [系统音色目录与试听](https://www.alibabacloud.com/help/zh/model-studio/cosyvoice-voice-list) |

阿里云候选如后续重新选择，须核对模型与地域支持；当前不实现或调用该候选。Azure 按实际资源地域核对可用性，官方目录有该音色不表示每个账号、SKU 与地域均已通过验证。

正式批量制作前先生成第 2 节的六段项目试音，核对普通话、停顿和长故事的清晰度后再确认统一参数。接入完成时仍未使用真实凭据或调用真实 TTS 生成；是否已生成以实际资源与生成报告为准。

## 11. Azure F0 接入与试音操作

### 11.1 已确定的接入方式

- 服务：Azure Speech，使用用户自行创建的 **Free F0** 资源；指定音色 `zh-CN-Xiaoxiao:DragonHDFlashLatestNeural`。
- 制作端使用 Node 原生 fetch 调用官方 REST 合成接口，复用现有批处理、哈希缓存、MP3 完整解码与草稿 manifest 写入；不增加 Python SDK 或浏览器依赖。
- 用户示例默认向扬声器播放；本项目明确请求 `audio-24khz-96kbitrate-mono-mp3` 并保存文件，网页通过 audioKey 播放。
- 此次 Dragon 接入 speed=1，不发送未确认支持的 prosody 语速参数，不声称已应用原先建议的 0.9 倍。需要改变语速时先核对该音色支持与试听效果；不能静默换普通晓晓。

官方依据：[REST 合成与 MP3 输出](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/rest-text-to-speech)、[HD Flash 音色与地域](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/high-definition-voices#dragon-hd-flash-voices)、[F0 配额](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/speech-services-quotas-and-limits#real-time-text-to-speech)、[计费页](https://azure.microsoft.com/en-us/pricing/details/speech/)。查阅日期为 2026-11-13。

计费页把 Neural / Neural HD Flash 列在同一按量计费项，F0 表写 Neural 每月 50 万字符，未单独写该精确 voiceId 的 F0 支持。只有用实际 F0 资源成功合成，才能记录本账号/地域可用；不能将免费额度直接当作对所有 HD 音色的保证。资源 SKU 必须在 Azure 门户确认为 F0，API Key 本身不能让此工具验证或切换计费档，工具不会创建或升级资源。额度用尽时停止，不自动改用 S0。

### 11.2 本机私有配置

在项目根目录新建 `.env.local`；已存在则只编辑需要的项，不覆盖已有密钥。以下真实密钥和地域在本机填写，不发送到聊天：

```dotenv
TTS_PROVIDER=azure
TTS_VOICE_ID=zh-CN-Xiaoxiao:DragonHDFlashLatestNeural
TTS_API_KEY=
AZURE_SPEECH_REGION=
TTS_SPEED=1
```

`TTS_API_KEY` 为 Speech 资源密钥，`AZURE_SPEECH_REGION` 为该资源的实际地域标识（例如只有资源确实位于 East US 时才填 `eastus`）。HD Flash 文档列有 eastus、westeurope、southeastasia 与 chinanorth3；仍需核对实际账号可用性，不把更改地域字符串当作迁移资源。

工具真实生成时读取 `.env.local`，已有进程环境变量优先；dry-run 不加载私有配置、不发网络请求。普通 Azure 走 `tts.speech.microsoft.com`，中国地域 chinaeast2/chinanorth2/chinanorth3 走 `tts.speech.azure.cn`，依据[官方主权云说明](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/sovereign-clouds)。不同云的账号、SKU 和免费政策需在所属门户核对，不能混用凭据。

### 11.3 从试音到批量

先确认 Node、pnpm、ffmpeg 与 ffprobe 可用，从项目根目录执行：

```sh
pnpm tts:generate --dry-run --sample
pnpm tts:generate --sample
```

六段精确选取以下键，文本来自题库与公共语句，不另写临时示范文本：

| 用途 | audioKey |
|---|---|
| 熟悉词汇 | listen.L001.prompt.v1 |
| 两步长指令 | listen.L019.prompt.v1 |
| 看图表达 | speak.S001.prompt.v1 |
| 对话成人回应 | speak.S020.turn3.v1 |
| 完整故事 | story.ST002.model.v1 |
| 公共鼓励 | common.encourage.v1 |

不带参数的 `pnpm tts:generate` 同样只生成六段试音。输出参数摘要与逐键 generated / reused / failed 结果，不输出密钥。生成的真实路径以 `content/manifest.json` 的 src 为准，内容哈希命名文件保存至 `public/assets/audio/zh-CN`，资源仍为 draft，不自动发布题目。

实际听检与统一参数确认后，才执行显式全库命令：

```sh
pnpm tts:generate --dry-run
pnpm tts:generate --all
```

当前全库 dry-run 基线为 139 项（138 题目语音 + 1 公共鼓励），随文案变动重算。完整参数与文件哈希一致的成功项可复用，失败后重跑相同命令仅补缺失/变更项；不能用修改文件名绕过审核。

### 11.4 失败处理与验收边界

请求串行、发起间隔至少 3100ms，覆盖 F0 每 60 秒最多 20 次的频率限制；其他应用同时调用同一资源仍可能限流。单次请求 20 秒后中止，429/服务端/网络错误按既有有限重试策略处理，鉴权或参数错误不重试。任何任务最终失败即停止本轮，避免对全库反复尝试；已成功草稿保留。缺少 ffmpeg/ffprobe 在外部调用前发现，不先消耗额度。

HTTP 错误正文、响应头、原始网络异常和密钥不写日志；重定向被拒绝，防止带密钥转向其他地址。MIME、非空检查、ffprobe 与完整解码都通过后才原子写入；生成成功不等于人工听检通过，更不等于正式内容已发布。

2026-11-13 实际检查：本机尚无有效密钥与地域，CLI 已正确拒绝生成；Speech Studio 当前登录页面提示尚未注册 Azure，暂没有 F0 Speech 资源可读取。先完成注册或切换已有订阅，再获取资源配置；不能把 Voice Gallery 登录或官网可试听当作已有 API 资源。代码验证结果见 [TESTING.md](TESTING.md)。

