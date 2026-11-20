# DATA_MODEL — 数据契约与本地存储

> 来源：引用聊天中的模块、题型、Zod 草案和六张业务表；本文补充明确的数据契约、恢复与事务要求。题库 Schema 与统一训练引擎已实现；本文件同时约束现有运行时与后续数据层接入。

## 1. 基础约定

- 模块：`listen | speak | story`。
- 难度：数字 `1 | 2 | 3 | 4 | 5`，界面显示 L1～L5；不是发育年龄。
- 模式：`teaching | generalization`。
- 内容状态：`draft | review | published`。
- 作答结果：`independent | prompted | modeled | not_completed`。
- 引擎状态：`loading | presenting | answering | hinting | reviewing | completed`。
- 数据 ID 为非空字符串；时间戳为 UTC ISO 8601，时长为非负整数毫秒。界面本地化日期，不用作答速度评价能力。
- 题目 ID 使用 L001～L030、S001～S024、ST001～ST012；增加变体时新建 ID 并通过 `variantOf` 关联原题，不能覆盖旧版本。
- 导入 JSON、题库、manifest、持久化恢复数据均经 Zod 校验；TypeScript 断言不能代替校验。

## 2. 公共题目字段

| 字段 | 类型/要求 | 说明 |
|---|---|---|
| id / title | string，非空 | 稳定 ID 与编辑标题 |
| moduleId | ModuleId | 必须与具体题型一致 |
| skillId | string，非空 | 稳定技能键；主题不等于技能 |
| difficulty | 1～5 | 三模块独立管理 |
| mode | teaching / generalization | 泛化仍须明确观察技能 |
| type | 下表判别字段 | 运行时使用判别联合 |
| objective | string，非空 | 一个明确任务目标 |
| prompt | `{ text, audioKey, imageKey? }` | 正式题目必须有预生成任务音频 |
| hints | Hint[] | 无提示也保留空数组 |
| parentGuide | ParentGuide | 陪伴说明、示范、观察点 |
| rewardStars | 0 / 1 | 每个单题作答实例最多 1 颗星 |
| version | 正整数 | 修改已发布内容需升版本 |
| status | draft / review / published | 新内容默认 draft |
| review | `{ reviewedAt, reviewer, note? }`，发布必填 | 不包含儿童个人信息 |
| tags / variantOf | string[] / string，可选 | 检索与变体关联 |

`Hint`：`level: 1|2|3`，`type: audio|image|text|example`，`text: string`，可选 `audioKey`、`imageKey`。同题提示层级唯一、递增；已发布 audio/image 提示必须具备对应资源。

`ParentGuide`：`instruction: string`、`exampleAnswers: string[]`、`observationPoints: string[]`。示范不等于唯一正确答案；不要求家长记录儿童姓名等敏感信息。

## 3. 题型判别联合

| moduleId / type | 必要扩展字段 | 完成方式 |
|---|---|---|
| listen / picture_select | `options: Option[]`、`acceptedOptionIds: string[]` | 图片选择，可接受多种合理选项 |
| listen / sequence_select | `options: SequenceOption[]`、`acceptedOptionIds` | 每个选项以连续图片表示完整顺序 |
| listen / instruction_parent_confirm | `sceneImageKey`、`steps: string[]` | 实际动作由家长观察确认 |
| speak / picture_description | `sceneImageKey`、`followUpQuestions`、`assessmentMode: parent_review` | 口头表达，家长确认 |
| speak / sentence_expansion | 同上，加 `baseSentence` | 句子扩展，家长确认 |
| speak / question_answer | 同上 | 问题回答，家长确认 |
| speak / dialogue | 同上，加 `dialogueTurns` | 固定对话，家长确认 |
| story / picture_order | `cards`、`orderRule`、`modelStory`、`modelAudioKey`、`recallPrompt`、`assessmentMode: auto_order_parent_recall` | 先排序再复述 |
| story / story_recall | `cards`、`modelStory`、`modelAudioKey`、`assessmentMode: parent_review` | 只练复述，家长确认 |

`Option`：`id`、`label`、`imageKey`。`SequenceOption`：`id`、`label`、`frames: { imageKey, description }[]`。`label` 供辅助技术与内容编辑使用，不能以纯文字替代儿童图片选项。

`followUpQuestions`：`{ text, audioKey }[]`。`dialogueTurns` 是 `system/parent` 回合（`text`、`audioKey`）与 `child` 回合（`expectedIntent`、`exampleAnswers`）的联合；不包含实时 AI 请求。

`cards`：`{ id, imageKey, description }[]`。`orderRule` 为以下二者之一：

- `{ kind: accepted_sequences, sequences: string[][] }`：每个顺序完整包含全部卡片且不重复。
- `{ kind: parent_review, guidance: string }`：由家长判断合理顺序，不做唯一自动判错。

排序和复述分别记录观察，整组题目只结算一次奖励。顺序正确不能推出孩子已经完成口头复述。`story_recall` 可作为已有故事的练习模式，不增加初始 12 组内容计数。

### Schema 必须检查的关系

1. 所有题目 ID 唯一；选项 ID、卡片 ID 在题内唯一。
2. 接受选项非空且引用本题选项；序列必须是卡片 ID 的完整排列。
3. `assessmentMode` 与题型匹配；开放题不能出现机器标准答案评分字段。
4. 发布内容的所有资源键可解析，文件存在且审核记录完整。
5. draft 可缺少未完成素材，但不能进入儿童默认加载器。发布门禁不能因为开发备用语音存在而通过。
6. 图片、音频和动画只保存资源键，不在训练记录中嵌入文件或 Base64。

## 4. 资源 manifest

目标位置 `content/manifest.json`。顶层包含 `version`、`images`、`audio` 和可选 `animations`，资源键在各类别唯一。

| 资源 | 条目字段 |
|---|---|
| 图片 | `src`、`alt`、`width`、`height`、`version`、`status` |
| 音频 | `src`、`text`、`locale: zh-CN`、`voiceId`、`provider`、`durationMs`、`contentHash`、`version`、`status` |
| 动画 | `src`、`version`、`status`，仅确实使用时加入 |

`src` 指向项目实际文件。音频使用 `audioKey` 间接解析，不把厂商 URL 或 API Key 写入题库。音频生成缓存参数与质量校验见 [TTS_GUIDE.md](TTS_GUIDE.md)。

音频登记口径（2026-11-19 起，详见 [音频流水线规范](AUDIO_PIPELINE.md)）：`src` 为运行时 MP3 `/assets/demo-audio/<audioKey>-<sha256 前12位>-v1.mp3`，与 `content/demo/audio.json` 指向同一文件；`contentHash` 与 `durationMs` 取该 MP3 的 sha256 与实测时长；`status: draft` 是历史制作标记，不阻塞正式发布。WAV 只作为交付原始件留在 `public/assets/audio/`，不作为运行时资源。

本文不提供虚构 src 示例。缺少资源时以 draft 记录缺口；脚本必须报告键、引用题目和预期资源类型。

## 5. 单题示例（未绑定素材的草稿）

以下 JSON 展示字段结构，资源键需要在后续 manifest 中真实登记。当前没有对应素材，不能发布或作为生产测试通过证据。

```json
{
  "id": "L001",
  "title": "找到小猫",
  "moduleId": "listen",
  "skillId": "animal_recognition",
  "difficulty": 1,
  "mode": "teaching",
  "type": "picture_select",
  "objective": "听懂动物名称并选择对应图片",
  "prompt": { "text": "请找到小猫。", "audioKey": "listen.L001.prompt.v1" },
  "options": [
    { "id": "cat", "label": "小猫", "imageKey": "listen.cat.v1" },
    { "id": "dog", "label": "小狗", "imageKey": "listen.dog.v1" },
    { "id": "rabbit", "label": "小兔", "imageKey": "listen.rabbit.v1" }
  ],
  "acceptedOptionIds": ["cat"],
  "hints": [
    { "level": 1, "type": "text", "text": "我们再听一次吧。" },
    { "level": 2, "type": "image", "text": "看看小猫的图片。", "imageKey": "listen.cat.v1" }
  ],
  "parentGuide": {
    "instruction": "先让孩子独立听音选择，需要时再提示。",
    "exampleAnswers": [],
    "observationPoints": ["是否独立理解词语", "是否需要重听或图片提示"]
  },
  "rewardStars": 1,
  "version": 1,
  "status": "draft",
  "tags": ["动物", "词汇理解"]
}
```

## 6. 训练引擎与结果

基本流转：`loading → presenting → answering → reviewing → completed`。提示由 answering 进入 hinting，再回 answering；未完成重试从 reviewing 返回 answering。题目已预载时，下一题原子切换到 presenting；实际异步载入由共用加载流程展示 loading。completed 表示整个场次结束，不能在每题奖励后误结束场次。

播放、加载错误和保存请求是独立状态，不扩展成三套训练引擎。跳过生成 `not_completed` 记录，不奖励。人工确认不能晚到后修改其他题目。

每场开始生成 `sessionId`；每个题目出现实例生成稳定 `attemptId`。同题重试沿用 attemptId，再玩一次新建场次/实例。快照至少保存：

| 字段 | 用途 |
|---|---|
| version / revision / sessionId / childId | 快照格式、单调操作版本与场次关联 |
| moduleId / difficulty / mode | 训练上下文 |
| refs | 有序 `{ id, version }[]`，对应题目 ID 和内容版本 |
| index / attempt.id / phase | 当前题、稳定作答实例与阶段 |
| attempt.selectedOptionId / optionOrder / cardOrder / dialogueTurn | 可恢复的选择、显示顺序及对话进度 |
| attempt.hintCount / replayCount / modelCount / retryCount | 帮助、示范与重试统计 |
| startedAt / activeDurationMs / updatedAt | 时间与保存时间 |

快照不保存 Audio/DOM/动画实例。恢复时重新校验题目版本和资源；回到可交互阶段，不自动出声或再次发奖。旧题目版本不能静默用新版替换；无法继续时保留历史记录并提供重新开始路径。

新场次的 attempt.id 按 sessionId 与位置稳定派生，恢复保留既有 ID；同场次多标签页进入相同位置不会生成第二个作答实例。revision 在持久语义变化时递增，恢复后延续；saving/saveError 和纯读取不增加操作版本。

引擎通过 `TrainingRepository.finalizeAttempt(TrainingSettlement)` 获取首次规范结算结果，返回的 attempt、stars、checkpoint 是奖励与完成方式的依据。同 ID 的合法首次结果可覆盖当前未提交的不同选择，本地 revision 保持不下降；旧场次或不同题目身份的迟到结果不能更新当前状态。

`createTrainingStore` 提供单一 Zustand 状态订阅与 engine，销毁时解除订阅并停止音频。`showExample()` 记录文字示范，`model()` 处理用户触发的音频示范；二者均保留已使用帮助。`pauseTiming()/resumeTiming()` 用于页面隐藏/恢复，只累计活动时长，UTC 时间戳仍使用真实时钟，不自动播放语音。

结果由家长确认或客观操作产生，提示后为 prompted，示范后为 modeled；后续再次答对不改回 independent。仅重听默认只计重播次数，不等于示范。已发生错误重试的客观题不能记 independent，至少记 prompted。开放式表达以家长确认结合已使用帮助为准，不低报支持程度。

## 7. IndexedDB 业务表

数据库名为 `language-playground`，当前 Dexie Schema 为 v3：v1 建立六张业务表，v2 补齐旧场次题目引用与快照 revision，v3 增加同场次位置唯一约束。升级失败保留原记录，不通过删库重建绕过迁移。

| 表 | 主键与建议索引 | 核心字段 |
|---|---|---|
| children | id | nickname?、内置 avatarKey?、createdAt、updatedAt |
| sessions | id；childId、moduleId、startedAt、status | difficulty、mode、questionRefs、status、activeDurationMs、endedAt?、checkpoint? |（2026-11-16：session 增加 plannedDifficulty/plannedMode 记录计划口径；完成覆盖统计使用 listPlayedRefs（attempt.result !== not_completed），不再信任整场 questionRefs；nickname/avatarKey 死字段已删除）
| attempts | id；sessionId、exerciseId、[sessionId+exerciseId]；唯一 [sessionId+position] | childId、exerciseVersion、position、非空 result、hintCount、replayCount、retryCount、selectedOptionId、optionOrder、cardOrder、orderResult、recallResult、completedAt、首次规范结算 checkpoint |
| observations | id；childId、createdAt | category、note、sessionId? |
| rewards | id；唯一 attemptId、sessionId | childId、stars、createdAt |
| settings | key | value、updatedAt |

首版只管理一个本地档案，保留 childId 便于数据关联，不因此实现多儿童切换。昵称可选，头像只选内置素材；不采集真实姓名、生日、照片或录音。

sessions.status：`in_progress | completed | abandoned`。关闭页面不直接标记已完成；主动结束才 abandoned。checkpoint 只保存在进行中场次。

家长设置保存在 settings，按键对应 Zod Schema：音量 0～1、动画偏好、各模块 difficulty、各模块 enabled、模式、主题和每日建议时间。训练时间只是偏好，不强制锁定或定时结束孩子操作。

新用户默认 listen L1、speak L1、story L2，与首批题库的起始难度匹配。已保存设置及家长手动调整不会被默认值覆盖，不将初始化选择解释为能力判断或自动升级。

settings 内部另有 `__generation`，用于拒绝清除前已发起的迟到写入；它不是家长偏好，不进入用户备份。旧实例遇到清除只拒绝旧操作，后续新操作可重新读取代次，不形成持续禁用。

## 8. Repository 与一致性

页面 → 业务服务 → Repository 接口 → Dexie 实现。页面不得直接访问表。Repository 使用异步接口，为以后云实现预留替换点，本版不实现云逻辑。

建议最小接口：`getOrCreateProfile`、`startSession`、`saveCheckpoint`、`findResumableSession`、`finalizeAttempt`、`completeSession`、`listHistory`、`saveObservation`、`readSettings`、`updateSettings`、`exportBackup`、`clearLocalData`。每个接口在实现时定义明确输入/输出类型，不用通用 any CRUD 绕过业务约束。

- `finalizeAttempt` 在一次事务中写 attempts、唯一 rewards 和场次 checkpoint；同 attemptId 重试返回原结果，不重复奖励。
- 奖励 ID 可由 attemptId 确定，且 attemptId 唯一索引；每次 0 或 1 星。总星星从有效奖励聚合，避免另存计数漂移。
- 排序与复述完成后整组题目只 finalize 一次；跳过复述应明确记录 not_completed，不把排序正确当作全组独立完成。
- 落库成功后再确认奖励结算。事务失败保留答案，允许原操作重试；奖励动画完成不是提交成功证据。
- 多标签页重复提交依靠唯一键和事务保持一致；不能只依赖按钮禁用。
- 删除数据前退出当前训练并清理缓存状态，避免迟到写入重新生成已删除记录。

## 9. 导出、删除与迁移

导出备份包含 `formatVersion`、`exportedAt`、`appVersion`、全部六表数据；题库和媒体不打包，只保留题目版本引用。家长观察可能含个人备注，只在明确导出操作时生成本地文件，不上传。

这里的六表数据指六张业务表中的用户数据，排除可重新生成的内部代次元数据。存储入口 `getBrowserRepository()` 惰性创建，界面仅通过其异步接口查询和修改数据，SSR 模块加载不打开 IndexedDB。

清除前显示范围说明并确认，清除所有业务表和应用相关持久化状态；完成后可以重新建立默认设置和匿名本地档案，不保留旧训练记录。不得清理其他应用的数据。

备份导入属于后续增强，不在 MVP 实现；届时需先校验格式、版本、ID 冲突和事务回滚。数据库升级必须给出迁移测试，不能用删除重建作为默认升级方案。

IndexedDB 不可用、配额不足、写入拒绝时诚实提示未保存；不能把内存成功伪装成持久化成功。外部清理浏览器数据会丢失记录，家长设置页说明本地数据边界并提供导出入口。

## 10. 难度规则边界

三模块独立记录。家长手动调整优先；不得因一次错误、答题速度或提示时长自动推断能力。规则只使用完成方式与同技能的稳定练习记录，不把未作答计为错误。

原聊天未确定样本窗口、升级阈值、连续次数与自动升降行为。T05 必须先定义这些参数的测试与验收条件；参数未确认前保持当前难度，手动调整可用，不能编造诊断分数或静默升级。
