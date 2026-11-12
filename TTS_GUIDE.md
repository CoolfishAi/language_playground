# TTS_GUIDE — GPT 预生成语音交付规范

## 当前方案与边界

使用 GPT 生成的普通话 MP3 文件作为制作素材，经接收、验证和人工审核后，通过 audioKey 与 manifest 供播放器使用。运行时不调用语音服务；不接入新的 OpenAI API。当前没有可用的直接 GPT 音频生成工具，清单不代表 MP3 已生成。不要使用测试音或浏览器 SpeechSynthesis 冒充正式素材。统一音色、语速及最终样本尚待用户试听确认；不得擅自替换正式音色。不要注册 Azure、索取密钥或把 Azure、阿里云作为本轮前置条件。

历史记录：2026-11-13 曾计划 Azure F0 和 `zh-CN-Xiaoxiao:DragonHDFlashLatestNeural`，并实现 REST 适配器；该计划已由后续用户决定取消。[原指南存档](content/task-delivery/03-audio/HISTORICAL_AZURE_GUIDE.md)仅供追溯，不得执行。历史适配器保留但当前入口不调用；`pnpm tts:generate`、`--sample`、`--all` 的真实生成均已停用，会在读取私有配置前提示使用文件交付流程。`--dry-run` 继续只导出候选清单，不调用服务商。

## 文案和清单

从项目根目录运行：

```sh
node --experimental-strip-types scripts/tts/export-delivery.ts
```

输出 `content/task-delivery/03-audio/inventory.json`、`inventory.csv` 和首批 `audition.json`、`audition.csv`。清单取校验后的当前题库全部状态和 `content/common-audio.json`，包括题干、带音频键的提示、追问、非儿童对话及故事示范；同一键文本冲突会报错。文案按现有收集器去除首尾空白并作 Unicode NFC 规范化；版本取 audioKey 尾部的 v 数字。每次题库变更后重新导出并审核差异。儿童回合留给孩子，不生成系统代答。

`targetFile` 是交付方在待接收目录下使用的相对文件名建议，不是 manifest 的 src，也不表示文件存在。最终文件由 FileBatchStore 按请求哈希和内容哈希命名。不要通过改名覆盖已发布资源。首批试听覆盖 L001、L019、S001、S020 成人回合、ST002 完整故事和公共鼓励；试听通过后才能确定批量制作参数。

## 无 API 接收、校验与导入

1. 按试听清单以精确文案生成并交付 MP3，逐项保留来源、实际使用的模型/音色标识、参数及生成日期；无法确认的参数记录为未知，不编造。确保文件名与键一一对应，并对照清单检查缺失、额外文件和文案版本。
2. 在隔离的接收目录检查文件完整性、计算 SHA-256；使用 `scripts/tts/quality.ts` 的 `validateMp3` 和本机 ffprobe/ffmpeg 检查 MP3 容器、音轨、时长和完整解码。文件扩展名和 MIME 不足以证明有效。逐项人工听检文字、漏读、停顿、音量、噪声及故事时间顺序，记录听检人、日期和结论。孩子实际理解与设备播放必须分别验证。
3. 当前尚无无 API 的批量导入 CLI。协调会话可在核对真实参数与数据后实现或审查导入工具，复用 `validateMp3`、`taskHash` 和 `FileBatchStore.commit`：校验键、文本和完整参数后计算请求哈希，按实际文件计算内容哈希，写入 draft；不得为未知音色或语速伪造参数，不得覆盖 published。导入前重新读取 manifest，避免共享工作树并发覆盖；FileBatchStore 的单文件原子替换不提供跨进程并发锁。
4. 清单与当前题库、文件、manifest 逐项核对；进行实际浏览器和目标设备播放验证。音频和题目只有经人工内容及素材审核后才能按现有发布流程发布；校验通过或生成成功不等于审核通过。文本或音色变更需要重新审核，已发布资源不得静默替换。

## 音质与播放器

采用清晰、温和、自然的普通话，任务和两步指令保留清晰先后关系；不使用责备语气，不以参考表达限定开放题的答案。听检数字、方位、颜色、停顿、自然时长和音量；故事音频与分镜一致，不能暗示跨天事件立即发生。

播放器复用 `src/lib/audio` 与 AudioPlayButton，支持播放、暂停、重播、缺失和失败提示；后台暂停、切题清理，恢复时不突然自动出声。SpeechSynthesis 仅为显式开发备用。测试替身不能证明真实素材音质、儿童理解或真机兼容性。首版不采集或上传儿童录音，不做自动评分。
