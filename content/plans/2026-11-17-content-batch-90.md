# 新内容批量制作规划：每模块 30 题（2026-11-17）

> **状态：B1–B3 完成（2026-11-17）**；**2026-11-18 全量汇总**：全部 208 题已编入正式包（见文末「正式包全量汇总」）。90 题文案已写入三题库（总数 118→208），35 张新图已生成并登记（manifest 393→428；catalog 265→300），音频缺失清单 194 条已交付。
> 交付：listen L041–L070 / speak S035–S064 / story ST023–ST052；音频清单 `content/audio-deliveries/2026-11-17-batch90/`；新图 `public/assets/coverage-2026-11-17/`。
> 用户 2026-11-17 指令：三个模块各补 30 题（共 90 题），文字与图片由内置能力生成，音频只出清单由用户用豆包制作。
> 遵循 `AGENTS.md` 2026-11-14 规则：单正式版本、无审核门禁、所有题目直接用于正式产品。2026-11-18 用户再次明确「不做正式/草稿区分，所有题目汇总到一起；音频在生成中，等会补，不要影响流程」，因此全部 208 题已编入正式包，音频按待补策略处理（详见文末）。不虚构素材来源/哈希/测试结论。
> 图片策略：复用优先（现有 manifest 393 张），仅新情境生成新图；图文必须语义一致。

## 0. 现状与 ID 段

| 模块 | 现有题量（含 11-16 批） | 本批新增 ID | 新增后 |
|---|---|---|---|
| listen | 48 | L041–L070 | 78 |
| speak | 40 | S035–S064 | 70 |
| story | 30 | ST023–ST052 | 60 |

- 字段模板沿用三种题型现有题（见 `src/lib/content/schema.ts` 的 `exerciseSchema`）。
- 音频键命名 `模块.ID.用途.v1`；图片键 `模块.ID.位置.v1`；新图落 `public/assets/coverage-2026-11-17/`。
- `[复用]`=直接引用现有 imageKey；`[新]`=内置生图生成并登记 manifest（含真实 sha256 + 来源）。

## 1. 听一听 L041–L070（30 题）

选题策略：补齐 attribute/spatial/cause/social 偏少技能，动作与物件题用新组合；教学为主，泛化 5 题；难度 L1–L5 均衡。选项图高度复用现有通用物件/场景图。

| ID | 技能 | 难度 | mode | 题型 | 题目 | 图片方案 |
|---|---|---|---|---|---|---|
| L041 | object_recognition | 1 | teaching | picture_select | 找到小鱼 | 复用 L003.opt2 / L001.opt1 / L004.opt1 |
| L042 | animal_recognition | 1 | teaching | picture_select | 找到小鸟 | 复用 L002.opt3 / L002.opt1 / L003.opt1 |
| L043 | object_recognition | 1 | teaching | picture_select | 找到杯子 | 复用 L006.opt1 / opt2 / opt3 |
| L044 | attribute_comprehension | 1 | teaching | picture_select | 找到黄色的球 | 复用 L011.opt3 / opt1 / opt2 |
| L045 | attribute_comprehension | 2 | teaching | picture_select | 找到最小的积木 | 复用 L012.opt3.v2 / opt1.v2 / opt2.v2 |
| L046 | action_comprehension | 2 | teaching | picture_select | 谁在跑步 | 复用 L008.opt2 / opt1 / L009.opt2.v2 |
| L047 | action_comprehension | 2 | teaching | picture_select | 谁在画画 | 复用 L009.opt3.v2 / opt2.v2 / L007.opt2.v2 |
| L048 | action_comprehension | 2 | generalization | picture_select | 谁在洗脸 | 复用 L010.opt3.v2 / opt1.v2 / opt2.v2 |
| L049 | spatial_comprehension | 2 | teaching | picture_select | 书在桌子上面 | 复用 L013.opt1.v2 / opt2.v2 / L017.opt3.v2 |
| L050 | spatial_comprehension | 3 | teaching | picture_select | 小熊在床上 | 复用 L016.opt3.v2 / opt1.v2 / opt2.v2 |
| L051 | spatial_comprehension | 3 | generalization | picture_select | 球在椅子下面 | 复用 L014.opt1 / L035.opt2 / L035.opt3 |
| L052 | attribute_comprehension | 2 | teaching | picture_select | 哪个是大苹果 | 复用 L032.opt1 / opt2 / L004.opt3 |
| L053 | cause_effect | 3 | teaching | picture_select | 地上洒了水怎么办 | 复用 L027.opt1.v2 / opt2.v2 / opt3.v2 |
| L054 | social_comprehension | 3 | teaching | picture_select | 朋友摔倒了怎么办 | 复用 L029.opt1 / opt2 / opt3 |
| L055 | social_comprehension | 3 | teaching | picture_select | 想玩别人的玩具怎么说 | 复用 L030.opt1 / opt2 / opt3 |
| L056 | social_comprehension | 4 | generalization | picture_select | 和大人走散了怎么办 | 复用 L028.opt1 / opt2 / opt3 |
| L057 | single_instruction | 2 | teaching | instruction_parent_confirm | 把小熊放到椅子上 | 复用 LG501.scene.v1 |
| L058 | single_instruction | 2 | teaching | instruction_parent_confirm | 把红积木放进盒子 | 复用 LX501.scene.v1 |
| L059 | single_instruction | 3 | generalization | instruction_parent_confirm | 把球捡起来放到桌上 | [新] scene ×1 |
| L060 | two_step_sequence | 3 | teaching | sequence_select | 先洗手再擦干手 | 复用 L023.opt1.frame1.v2 + L023.dry-hands.v2 组帧 |
| L061 | two_step_sequence | 3 | teaching | sequence_select | 先穿鞋再出门 | 复用 L022 frames |
| L062 | two_step_sequence | 4 | teaching | sequence_select | 先拿红积木再放蓝积木 | 复用 L020 frames |
| L063 | two_step_sequence | 4 | teaching | sequence_select | 先放书在桌上再拿球 | 复用 L021 frames |
| L064 | two_step_sequence | 5 | generalization | sequence_select | 先给小猫倒水再放碗 | 复用 L024 frames |
| L065 | object_recognition | 1 | generalization | picture_select | 找到香蕉 | 复用 L005.opt1 / opt2 / opt3 |
| L066 | attribute_comprehension | 2 | generalization | picture_select | 找到红色的球 | 复用 L011.opt1 / opt2 / opt3 |
| L067 | action_comprehension | 2 | generalization | picture_select | 谁在睡觉 | 复用 L008.opt1 / opt2 / opt3 |
| L068 | cause_effect | 3 | generalization | picture_select | 太阳大很热要做什么 | 复用 L025.opt2.v2 / opt1.v2 / L038.opt1 |
| L069 | social_comprehension | 4 | generalization | picture_select | 想上厕所了怎么办 | 复用 L039.opt1 / opt2 / opt3 |
| L070 | single_instruction | 1 | teaching | instruction_parent_confirm | 把书合上放好 | 复用 L037.scene.v1 |

小计：新图 1 张；新增音频 30+ 条（prompt + 部分 instruction steps 无音频）。

## 2. 说一说 S035–S064（30 题）

选题策略：四题型均衡，补齐 cause_expression 偏少项；教学为主泛化 5 题；表达题不设唯一答案，scene 图优先复用现有场景。

| ID | 技能 | 难度 | mode | 题型 | 题目 | 图片方案 |
|---|---|---|---|---|---|---|
| S035 | picture_description | 2 | teaching | picture_description | 说说小猫在做什么 | 复用 S001.scene.v1 |
| S036 | picture_description | 2 | teaching | picture_description | 说说小朋友在跳绳 | 复用 S002.scene.v2 |
| S037 | picture_description | 3 | teaching | picture_description | 说说妈妈在做什么 | 复用 S004.scene.v2 |
| S038 | picture_description | 1 | teaching | picture_description | 说说小朋友在吃什么 | 复用 S007.scene.v2 |
| S039 | picture_description | 2 | generalization | picture_description | 说说小朋友在画什么 | 复用 S009.scene.v2 |
| S040 | sentence_expansion | 2 | teaching | sentence_expansion | 把「小狗在跑」说长 | 复用 S008.scene.v2 |
| S041 | sentence_expansion | 2 | teaching | sentence_expansion | 把「小朋友在搭积木」说长 | 复用 S010.scene.v2 |
| S042 | sentence_expansion | 3 | teaching | sentence_expansion | 把「小朋友在吃苹果」说长 | 复用 S007.scene.v2 |
| S043 | sentence_expansion | 3 | generalization | sentence_expansion | 把「小朋友在洗手」说长 | 复用 S003.scene.v2 |
| S044 | sentence_expansion | 2 | generalization | sentence_expansion | 把「小朋友在画画」说长 | 复用 S009.scene.v2 |
| S045 | active_question | 2 | teaching | question_answer | 你喜欢什么玩具？为什么 | 复用 S015.scene.v2 |
| S046 | experience_expression | 3 | teaching | question_answer | 讲讲你今天做了什么 | 复用 S013.scene.v1 |
| S047 | experience_expression | 3 | teaching | question_answer | 周末你去了哪里 | 复用 S030.scene.v1 |
| S048 | active_question | 2 | generalization | question_answer | 你喜欢和小伙伴玩什么 | 复用 S014.scene.v2 |
| S049 | cause_expression | 3 | teaching | question_answer | 为什么饭前要洗手 | 复用 S003.scene.v2 |
| S050 | cause_expression | 4 | teaching | question_answer | 为什么下雨要打伞 | [新] scene ×1 |
| S051 | reason_and_repair | 3 | teaching | question_answer | 玩具找不到了怎么办 | 复用 S012.scene.v2 |
| S052 | reason_and_repair | 4 | teaching | question_answer | 和朋友抢玩具怎么办 | 复用 S022.scene.v1 |
| S053 | turn_taking | 3 | teaching | dialogue | 想借玩具怎么开口 | 复用 S020.scene.v1 |
| S054 | turn_taking | 3 | teaching | dialogue | 怎么加入别人的游戏 | 复用 S019.scene.v1 |
| S055 | caring_expression | 3 | teaching | dialogue | 朋友难过了怎么安慰 | 复用 S017.scene.v2 |
| S056 | caring_expression | 4 | teaching | dialogue | 朋友摔倒了怎么办 | 复用 S023.scene.v1 |
| S057 | turn_taking | 4 | generalization | dialogue | 排队等待怎么说 | 复用 S021.scene.v1 |
| S058 | caring_expression | 4 | generalization | dialogue | 没听懂别人说什么怎么办 | 复用 S018.scene.v1 |
| S059 | experience_expression | 4 | generalization | question_answer | 讲讲一次开心的经历 | 复用 S034.scene.v1 |
| S060 | picture_description | 3 | generalization | picture_description | 说说图里小朋友怎么合作 | 复用 S006.scene.v2 |
| S061 | cause_expression | 4 | generalization | question_answer | 为什么过马路要牵手 | [新] scene ×1 |
| S062 | reason_and_repair | 4 | generalization | question_answer | 做错事了怎么说 | [新] scene ×1 |
| S063 | turn_taking | 5 | generalization | dialogue | 被误会了怎么解释 | [新] scene ×1 |
| S064 | picture_description | 3 | teaching | picture_description | 综合看图说话 | 复用 S024.scene.v1 |

小计：新图 4 张。

## 3. 讲故事 ST023–ST052（30 题）

选题策略：story_recall（看图回忆，复用单图）12 题；picture_order 复用现有分镜组换讲述角度 8 题；全新分镜组 10 题（每组 3 卡）。教学为主，泛化 6 题。

| ID | 技能 | 难度 | mode | 题型 | 主题 | 图片方案 |
|---|---|---|---|---|---|---|
| ST023 | experience_narrative | 4 | teaching | story_recall | 看图讲幼儿园的一天 | 复用 S013.scene.v1 |
| ST024 | experience_narrative | 4 | teaching | story_recall | 看图讲周末出游 | 复用 S030.scene.v1 |
| ST025 | experience_narrative | 5 | generalization | story_recall | 看图讲一次帮助别人 | 复用 S023.scene.v1 |
| ST026 | social_narrative | 4 | teaching | story_recall | 看图讲friends游戏的约定 | 复用 S022.scene.v1 |
| ST027 | cause_sequence | 4 | teaching | story_recall | 看图讲为什么难过 | 复用 S017.scene.v2 |
| ST028 | problem_solution | 4 | teaching | story_recall | 看图讲找不到球怎么办 | 复用 S012.scene.v2 |
| ST029 | cooperative_sequence | 4 | generalization | story_recall | 看图讲一起搭积木 | 复用 S006.scene.v2 |
| ST030 | daily_sequence | 3 | teaching | story_recall | 看图讲洗手步骤 | 复用 ST001.card1.v2 单图组 |
| ST031 | cause_sequence | 3 | generalization | story_recall | 看图讲种子长大 | 复用 ST002.card4.v2 单图 |
| ST032 | event_sequence | 3 | teaching | story_recall | 看图讲生日会 | 复用 ST021.card2.v1 |
| ST033 | social_narrative | 3 | teaching | story_recall | 看图讲轮流玩 | 复用 ST009.card2.v2 |
| ST034 | experience_narrative | 5 | generalization | story_recall | 看图讲开心的事 | 复用 S034.scene.v1 |
| ST035 | daily_sequence | 2 | teaching | picture_order | 洗手（换角度：为什么饭前洗手） | 复用 ST001.card1-4.v2 |
| ST036 | daily_sequence | 1 | teaching | picture_order | 穿鞋出门 | 复用 ST003.card1-3.v2 |
| ST037 | daily_sequence | 2 | teaching | picture_order | 整理书包 | 复用 ST011.card1-4.v2 |
| ST038 | cause_sequence | 3 | teaching | picture_order | 下雨撑伞 | 复用 ST006.card1-4.v2 |
| ST039 | problem_solution | 4 | teaching | picture_order | 积木塔倒了重新搭 | 复用 ST018.card1-4.v1 |
| ST040 | cooperative_sequence | 4 | teaching | picture_order | 一起搭城堡 | 复用 ST008.card1-4.v2 |
| ST041 | social_narrative | 3 | teaching | picture_order | 轮流玩玩具 | 复用 ST009.card1-4.v2 |
| ST042 | problem_solution | 4 | generalization | picture_order | 野餐遇雨去凉亭 | 复用 STX501.card1-5.v1 |
| ST043 | daily_sequence | 2 | teaching | picture_order | 整理床铺（3卡） | [新] card1-3 |
| ST044 | daily_sequence | 1 | teaching | picture_order | 自己穿衣服（3卡） | [新] card1-3 |
| ST045 | cause_sequence | 3 | teaching | picture_order | 花盆打翻了扶正（3卡） | [新] card1-3 |
| ST046 | cause_sequence | 3 | teaching | picture_order | 牛奶洒了擦干净（3卡） | [新] card1-3 |
| ST047 | problem_solution | 4 | teaching | picture_order | 玩具够不到请人帮忙（3卡） | [新] card1-3 |
| ST048 | problem_solution | 4 | generalization | picture_order | 在商场走散了找工作人员（3卡） | [新] card1-3 |
| ST049 | cooperative_sequence | 3 | teaching | picture_order | 一起做手工（3卡） | [新] card1-3 |
| ST050 | social_narrative | 3 | teaching | picture_order | 分享零食给朋友（3卡） | [新] card1-3 |
| ST051 | event_sequence | 2 | teaching | picture_order | 第一次骑自行车（3卡） | [新] card1-3 |
| ST052 | event_sequence | 4 | generalization | picture_order | 准备生日惊喜（3卡） | [新] card1-3 |

小计：新图 10 组 × 3 卡 = 30 张；story_recall 与复用分镜组 0 新图。

## 4. 图片制作规范（对齐现有库）

1. 复用项直接写现有 imageKey，不动原文件；图文语义必须一致。
2. 新增图按 manifest 现有 artwork 模板：暖色水粉绘本漫画风、4:3（1536×1024）、无文字/编号/答案标记；同一组卡以第 1 卡为参考生成，保证人物道具一致。
3. 生成后本地去除右下角固定「AI生成」水印（脚本 `lp-remove-wm.py`），再登记 manifest（含 alt/width/height/artwork.sha256/referenceImages/prompt）。
4. 每组先出第 1 卡定风格，确认后批量出同组其余帧。

## 5. 音频制作规范

1. 每题定义 audioKey 与逐字文本；不登记 manifest.audio（音频文件未生成，不指向虚构路径）。
2. 出豆包交付清单 md + csv（key/module/exerciseId/text/use），中文逐字一致、zh-CN、语速 1。
3. 回填音频、登记 manifest、接入 courses.json、重建正式包留待音频到位后执行。

## 6. 执行批次与验收

| 批次 | 内容 | 验收 |
|---|---|---|
| B1 | 90 题文案写入三题库 + 音频键占位 | validate-content（208 题）、typecheck |
| B2 | 新增 35 张图生成 + 去水印 + manifest 登记 | validate-assets、generated-artwork 单测 |
| B3 | 音频缺失清单 + 数量类测试更新 + 全量校验 | lint/typecheck/unit 全绿 |
| B4 | 整体回归 | 全量 vitest + 定向 E2E + production build |

每批按 gitmoji 规范提交。

## 7. 图片规模与积分（待用户确认后执行 B2）

| 模块 | 新图张数 |
|---|---|
| listen | 1 |
| speak | 4 |
| story | 30（10 组 × 3 卡） |
| **合计** | **35** |

> 内置生图约 5–10 积分/张，35 张约 175–350 积分。用户确认后执行 B2；如需压缩，可把 story 新分镜组从 10 组减到 5 组（约减 15 张）。

## 8. 正式包全量汇总（2026-11-18）

用户 2026-11-18 明确：「我说过不做正式区分，所有题目汇总到一起」「音频在生成中了，等会再补，不要影响流程」。据此取消 `courses.json` 的 88 题选择闸门，全部 208 题编入正式包。

| 改动 | 说明 |
|---|---|
| `content/demo/courses.json` | exerciseIds 88 → 208（追加全部新题）；无失效 ID |
| 图片 catalog 缺口 | 35 张新 PNG 补登 `illustrations.json`；L045/L060/L061/L067/S048 共 10 个未生成 PNG 的老 SVG 引用改为 catalog 内语义匹配的已登记 PNG |
| `buildDemoBundle` | 新增 `audioPolicy: 'tolerate-missing'`，缺音频的题照常进包、不登记音频 key；默认仍严格 |
| `parsePublishedBundle` | 默认按"音频待补"策略校验：图片/动画/鼓励音/结构严格，仅音频 key 缺失容忍；`requireFullAudio` 可显式要求齐全 |
| `validate-assets.ts` | 正式包校验对齐待补策略 |
| `build-course-resources.ts` | 资源对照文档对缺音频行标注「待生成」，不再崩溃 |
| E2E fixtures | `hasAudio()` 门控音频交互；无音频题走"音频暂缺"降级仍可作答 |

结果：`public/content/published.json` = 208 题 / 300 图片键 / 172 音频键（171 题音频 + 1 鼓励音）。两批音频清单共 64 + 194 = 258 条，用户用豆包生成后按 key+文本回填 `content/demo/audio.json` 与 `manifest.audio`，重建即自动带上。
