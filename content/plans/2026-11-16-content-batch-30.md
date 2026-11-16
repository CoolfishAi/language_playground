# 新内容批量制作规划：每模块 10 题（2026-11-16）

> 状态：**B1–B3 已完成并提交（2026-11-16）**；B4 音频待用户选择 TTS 路径后执行。
> 实际交付：listen L031–L040（18 新图）、speak S025–S034（5 新图）、story ST013–ST022（34 新分镜卡）；
> 复用 key 以原题实际引用版本为准（S011.scene.v2、L010.option1.v2 等）。
> 音频：audioKey 全部登记，manifest.audio 未登记（不虚构）；新题 draft、未进 courses.json，B4 音频交付后接入并重建。

## 0. 现状盘点

| 模块 | 现有题量 | 新增 ID 段 | 新增后 |
|---|---|---|---|
| listen | 38 | L031–L040 | 48 |
| speak | 30 | S025–S034 | 40 |
| story | 20 | ST013–ST022 | 30 |

- 新题统一 `version: 1`、`status: "published"`（按 2026-11-14 版本规则，直接正式使用）。
- 图片 key 命名沿用 `模块.ID.位置.v1`；音频沿用 `模块.ID.用途.v1`。
- 复用标记说明：[复用] = 直接引用现有 imageKey，不生成新图；[新增] = 用内置生图按 manifest artwork 模板（sourceSvg 参考 + comic 提示词）生成并登记。

## 1. 听一听（listen，L031–L040）

选题策略：补齐偏少技能（attribute/spatial/social 各仅 2–3 题），难度均衡 L1–L4。

| ID | 技能 | 难度 | 题型 | 题目 | 图片方案 | 音频 |
|---|---|---|---|---|---|---|
| L031 | object_recognition | 1 | picture_select | 找到香蕉 | [复用] L005 香蕉 + L001 小猫 + L011 红球 干扰项 | prompt ×1 |
| L032 | attribute_comprehension | 1 | picture_select | 哪个是大苹果？ | [新增] 大苹果/小苹果 + [复用] 苹果常规图 | prompt ×1 |
| L033 | attribute_comprehension | 2 | picture_select | 哪个是红色的杯子？ | [新增] 红杯子 ×2 + [复用] 常规杯子 | prompt ×1 |
| L034 | spatial_comprehension | 2 | picture_select | 小鸟在哪里？（树上/笼里/地上） | [新增] 3 张位置图 | prompt ×1 |
| L035 | spatial_comprehension | 3 | picture_select | 球在椅子下面的是哪张？ | [复用] L014 椅子下 + [新增] 球在椅上/椅旁 ×2 | prompt ×1 |
| L036 | action_comprehension | 2 | picture_select | 谁在喝水？ | [复用] s011 小猫喝水场景 + [新增] 吃饭/睡觉候选 ×2 | prompt ×1 |
| L037 | single_instruction | 2 | instruction_parent_confirm | 请把书放到桌上 | [新增] 场景图 ×1（书+桌+空位，不画完成动作） | prompt ×1 |
| L038 | cause_effect | 3 | picture_select | 天冷了出门要做什么？ | [新增] 穿外套/穿短袖/吃冰淇淋 ×3 | prompt ×1 |
| L039 | social_comprehension | 3 | picture_select | 想上厕所时要怎么做？ | [新增] 告诉老师/继续玩/躲起来 ×3 | prompt ×1 |
| L040 | two_step_sequence | 3 | sequence_select | 先洗手，再吃苹果 | [复用] l023 擦干手 + [新增] 洗手帧/吃苹果帧 ×2 | prompt ×1 |

小计：新增图约 14 张，新增音频 10 条。

## 2. 说一说（speak，S025–S034）

选题策略：四题型均衡（description/expansion/answer/dialogue），兼顾因果表达与经验叙述。

| ID | 技能 | 难度 | 题型 | 题目 | 图片方案 | 音频 |
|---|---|---|---|---|---|---|
| S025 | picture_description | 2 | picture_description | 看图说说小狗在做什么 | [复用] s005 小狗追球场景 | prompt+followup ×3 |
| S026 | picture_description | 3 | picture_description | 妈妈在厨房做什么？ | [复用] s004 做饭场景 | prompt+followup ×3 |
| S027 | sentence_expansion | 2 | sentence_expansion | 把「小猫在喝水」说长一点 | [复用] s011 场景 | prompt+followup ×3 |
| S028 | sentence_expansion | 3 | sentence_expansion | 把「小朋友搭积木」说长一点 | [复用] s010 场景 | prompt+followup ×3 |
| S029 | active_question | 2 | question_answer | 你最喜欢吃什么水果？为什么？ | [新增] 场景图 ×1 | prompt+followup ×3 |
| S030 | experience_expression | 3 | question_answer | 周末你做了什么？ | [新增] 场景图 ×1 | prompt+followup ×3 |
| S031 | caring_expression | 3 | dialogue | 收到礼物时说什么 | [新增] 场景图 ×1 | prompt+turn ×4+followup ×2 |
| S032 | turn_taking | 3 | dialogue | 想上厕所怎么告诉老师 | [新增] 场景图 ×1 | prompt+turn ×4+followup ×2 |
| S033 | cause_expression | 4 | reason_and_repair | 积木塔倒了，怎么办？ | [新增] 场景图 ×1 | prompt+followup ×3 |
| S034 | experience_expression | 4 | question_answer | 今天最开心的事 | [新增] 场景图 ×1 | prompt+followup ×3 |

小计：新增图约 6 张，新增音频约 35 条。

## 3. 讲故事（story，ST013–ST022）

选题策略：延续 3–4 卡 picture_order 为主 + 1 题 story_recall；技能覆盖现有 7 类。

| ID | 技能 | 难度 | 主题 | 图片方案 | 音频 |
|---|---|---|---|---|---|
| ST013 | daily_sequence | 2 | 刷牙（4 卡） | [新增] 4 卡 | prompt+model ×2 |
| ST014 | daily_sequence | 1 | 吃香蕉：剥皮→吃→扔皮（3 卡） | [新增] 3 卡 | prompt+model ×2 |
| ST015 | cause_sequence | 3 | 下雨了收衣服（4 卡） | [新增] 4 卡 | prompt+model ×2 |
| ST016 | cause_sequence | 3 | 浇水→花长大（3 卡） | [新增] 3 卡 | prompt+model ×2 |
| ST017 | problem_solution | 4 | 风筝挂树上怎么办（4 卡） | [新增] 4 卡 | prompt+model ×2 |
| ST018 | problem_solution | 4 | 积木塔倒了重新搭（4 卡） | [新增] 4 卡 | prompt+model ×2 |
| ST019 | social_narrative | 3 | 新朋友想加入游戏（4 卡） | [新增] 4 卡 | prompt+model ×2 |
| ST020 | cooperative_sequence | 4 | 一起抬小桌子（4 卡） | [新增] 4 卡 | prompt+model ×2 |
| ST021 | event_sequence | 2 | 生日聚会流程（4 卡） | [新增] 4 卡 | prompt+model ×2 |
| ST022 | experience_narrative | 5 | story_recall：看图回忆讲一讲 | [复用] s013 玩耍场景 | prompt ×1 |

小计：新增图约 37 张，新增音频 21 条。

## 4. 图片制作规范（对齐现有库）

1. 复用优先：上表 [复用] 项直接写现有 imageKey，不动原文件。
2. 新增图：按 manifest 现有 `artwork` 模板生成——暖色水粉绘本风、4:3、无明显文字/编号/答案标记、同组卡人物道具一致（参照 STX501 组图提示词写法）。
3. 生成后登记 `content/manifest.json`（src 落 `public/assets/` 对应目录，含 alt/width/height/version/artwork.sha256）。
4. 分镜组先出 1 张定风格，确认后批量出同组其余帧。

## 5. 音频制作规范

1. 每题先定义 audioKey 与文本，登记 manifest（与题库同步校验引用完整性）。
2. 正式生成走 `scripts/tts` 管线（统一音色，语速 1，禁止浏览器 TTS/前端 key）。
3. **当前阻塞**：项目无 `.env.local`（Azure `TTS_API_KEY`/`AZURE_SPEECH_REGION` 缺失）。两条路径任选：
   - A. 你在 `.env.local` 填 Azure 语音密钥（推荐，可全自动批量生成）；
   - B. 沿用上次豆包 delivery 导入流程（我准备 generation plan + 导入包，你拿到音频文件后 import）。
4. 未生成前音频引用不指向虚构文件；校验脚本会按现状放行「已登记待生成」状态。

## 6. 执行批次与验收

| 批次 | 内容 | 验收 |
|---|---|---|
| B1 | listen 10 题（含新图 14 张） | validate-content + validate-assets + vitest + lint + typecheck |
| B2 | speak 10 题（含新图 6 张） | 同上 |
| B3 | story 10 题（含新图 37 张） | 同上 |
| B4 | 音频批量生成 + manifest 登记 | 音频播放 E2E + 资源完整性 |
| B5 | 整体回归 | 全量 vitest + Playwright E2E（首页/三模块/播放/记录/家长后台/多视口）+ production build |

每批完成后跑 gitmoji 规范提交（✨ feat: 新增听一听 L031–L040 等）。

## 7. 待确认

1. 三张清单的题目内容/难度分布是否 OK（可点名单条改）。
2. 音频路径选 A（Azure key）还是 B（豆包 delivery）。
3. 确认后从 B1 开始执行。
