# 第二批待生成音频清单（精确 164 条）

生成日期：2026-11-18。来源：题库实际引用 − 已登记音频（manifest 236）。

## 为什么是 164 而不是 194

原清单 `missing-audio.csv` 有 194 条，其中 30 条是早期规划、题目改版后已不再引用的音频，生成也用不上。
本清单 `to-generate-164.csv` = 194 − 30 = 164，与题库缺口完全一致（缺的 164 条全部覆盖，无遗漏、无多余）。

## 构成

| 模块 | 条数 |
|---|---|
| listen | 30 |
| speak | 104 |
| story | 30 |
| **合计** | **164** |

用途分布：题目朗读 90、家长追问 60、对话系统回合 7、家长示范台词 7。

## 生成要求

- 音色：沿用已确认的统一音色基准（`content/audio-deliveries/2026-11-13/voice-selection.json`，温和青年女声）。
- 文本：严格按 CSV 的 text 列朗读，不要改动字词。
- 格式：MP3（豆包直接导出即可）。

## 分块（每块约 41 条，可分批生成，避免单次过多）

### 第 1 块（41 条，L041 … S038）

```
1. [listen.L041.prompt.v1] 请找到小鱼。
2. [listen.L042.prompt.v1] 请找到小鸟。
3. [listen.L043.prompt.v1] 请找到杯子。
4. [listen.L044.prompt.v1] 请找到黄色的球。
5. [listen.L045.prompt.v1] 请找到最小的积木。
6. [listen.L046.prompt.v1] 谁在跑步？请找到跑步的图片。
7. [listen.L047.prompt.v1] 谁在画画？请找到画画的图片。
8. [listen.L048.prompt.v1] 谁在洗脸？请找到洗脸的图片。
9. [listen.L049.prompt.v1] 哪张图片的书在桌子上面？
10. [listen.L050.prompt.v1] 哪张图片的小熊在床上？
11. [listen.L051.prompt.v1] 哪张图片的球在椅子下面？
12. [listen.L052.prompt.v1] 哪个是大苹果？
13. [listen.L053.prompt.v1] 地上洒了水，可以怎么办？请找到合适的图片。
14. [listen.L054.prompt.v1] 朋友摔倒了，你应该怎么做？请找到合适的图片。
15. [listen.L055.prompt.v1] 想玩别人的玩具，应该怎么问？请找到合适的图片。
16. [listen.L056.prompt.v1] 在超市和爸爸妈妈走散了，应该怎么办？请找到安全的图片。
17. [listen.L057.prompt.v1] 请把小熊放到椅子上。
18. [listen.L058.prompt.v1] 请把红色积木放进盒子里。
19. [listen.L059.prompt.v1] 请把球捡起来，放到桌上。
20. [listen.L060.prompt.v1] 哪组图片和我说的一样？先洗手，再擦干手。
21. [listen.L061.prompt.v1] 哪组图片和我说的一样？先穿鞋，再出门。
22. [listen.L062.prompt.v1] 哪组图片和我说的一样？先拿起红积木，再把红积木放进盒子。
23. [listen.L063.prompt.v1] 哪组图片和我说的一样？先把书放到桌上，再拿起球。
24. [listen.L064.prompt.v1] 哪组图片和我说的一样？先给小猫倒水，再把水碗放到地上。
25. [listen.L065.prompt.v1] 请找到香蕉。
26. [listen.L066.prompt.v1] 请找到红色的球。
27. [listen.L067.prompt.v1] 谁在睡觉？请找到睡觉的图片。
28. [listen.L068.prompt.v1] 太阳很大的时候，带什么可以遮阳？请找到合适的图片。
29. [listen.L069.prompt.v1] 在幼儿园想上厕所了，应该怎么做？请找到合适的图片。
30. [listen.L070.prompt.v1] 请把书合上，放放好。
31. [speak.S035.followup1.v1] 小猫在哪里睡觉？
32. [speak.S035.followup2.v1] 它睡得香不香？怎么看出来的？
33. [speak.S035.prompt.v1] 看看这张图片，说说小猫在做什么？
34. [speak.S036.followup1.v1] 她在哪里跳绳？
35. [speak.S036.followup2.v1] 她跳得怎么样？
36. [speak.S036.prompt.v1] 看看这张图片，说说小朋友在做什么？
37. [speak.S037.followup1.v1] 妈妈在厨房做什么？
38. [speak.S037.followup2.v1] 你平时会帮妈妈做什么？
39. [speak.S037.prompt.v1] 看看这张图片，说说妈妈在做什么？
40. [speak.S038.followup1.v1] 他在吃什么水果？
41. [speak.S038.followup2.v1] 苹果是什么味道的？
```

### 第 2 块（41 条，S038 … S052）

```
42. [speak.S038.prompt.v1] 看看这张图片，说说小朋友在做什么？
43. [speak.S039.followup1.v1] 她在画什么？
44. [speak.S039.followup2.v1] 你喜欢画画吗？
45. [speak.S039.prompt.v1] 看看这张图片，说说小女孩在做什么？
46. [speak.S040.followup1.v1] 小狗在哪里跑？
47. [speak.S040.followup2.v1] 它跑得开心吗？
48. [speak.S040.prompt.v1] 把这句话说长一点：小狗在跑。
49. [speak.S041.followup1.v1] 他和谁一起搭？
50. [speak.S041.followup2.v1] 他们搭成了什么？
51. [speak.S041.prompt.v1] 把这句话说长一点：小朋友在搭积木。
52. [speak.S042.followup1.v1] 他在哪里吃苹果？
53. [speak.S042.followup2.v1] 苹果好吃吗？
54. [speak.S042.prompt.v1] 把这句话说长一点：小朋友在吃苹果。
55. [speak.S043.followup1.v1] 在哪里洗手？
56. [speak.S043.followup2.v1] 洗完手要做什么？
57. [speak.S043.prompt.v1] 把这句话说长一点：小朋友在洗手。
58. [speak.S044.followup1.v1] 他用什么画？
59. [speak.S044.followup2.v1] 画的是什么？
60. [speak.S044.prompt.v1] 把这句话说长一点：小朋友在画画。
61. [speak.S045.followup1.v1] 这个玩具怎么玩？
62. [speak.S045.followup2.v1] 你上次玩它是什么时候？
63. [speak.S045.prompt.v1] 你喜欢什么玩具？为什么？
64. [speak.S046.followup1.v1] 今天早上做了什么？
65. [speak.S046.followup2.v1] 今天最开心的是什么？
66. [speak.S046.prompt.v1] 讲讲你今天做了什么？
67. [speak.S047.followup1.v1] 和谁一起去的？
68. [speak.S047.followup2.v1] 那里好不好玩？
69. [speak.S047.prompt.v1] 周末你去了哪里？做了什么？
70. [speak.S048.followup1.v1] 你们怎么玩？
71. [speak.S048.followup2.v1] 玩的时候开心吗？
72. [speak.S048.prompt.v1] 你喜欢和小伙伴玩什么？为什么？
73. [speak.S049.followup1.v1] 手上有细菌会怎样？
74. [speak.S049.followup2.v1] 什么时候还要洗手？
75. [speak.S049.prompt.v1] 为什么吃饭前要洗手？
76. [speak.S050.followup1.v1] 淋湿了会怎么样？
77. [speak.S050.followup2.v1] 除了打伞还能怎么办？
78. [speak.S050.prompt.v1] 为什么下雨的时候要打伞？
79. [speak.S051.followup1.v1] 你会去哪里找？
80. [speak.S051.followup2.v1] 找不到可以怎么办？
81. [speak.S051.prompt.v1] 你最喜欢的玩具找不到了，可以怎么办？
82. [speak.S052.followup1.v1] 轮流玩怎么安排？
```

### 第 3 块（41 条，S052 … S061）

```
83. [speak.S052.followup2.v1] 抢玩具会发生什么？
84. [speak.S052.prompt.v1] 你和好朋友都想玩同一个玩具，可以怎么办？
85. [speak.S053.followup1.v1] 借之前要先说什么？
86. [speak.S053.followup2.v1] 玩完要怎么做？
87. [speak.S053.prompt.v1] 我们来聊一聊：想借别人的玩具时怎么说。
88. [speak.S053.turn1.v1] 你想玩同伴手里的小汽车。
89. [speak.S053.turn3.v1] 同伴说：好呀，不过要小心一点哦。
90. [speak.S054.followup1.v1] 加入前要怎么说？
91. [speak.S054.followup2.v1] 一起玩时要注意什么？
92. [speak.S054.prompt.v1] 我们来聊一聊：想加入别人的游戏时怎么说。
93. [speak.S054.turn1.v1] 两个小朋友正在一起搭积木，你也想玩。
94. [speak.S054.turn3.v1] 小朋友说：好呀，你来搭这一边吧。
95. [speak.S055.followup1.v1] 你可以先问什么？
96. [speak.S055.followup2.v1] 朋友不想说怎么办？
97. [speak.S055.prompt.v1] 我们来聊一聊：朋友难过时说什么。
98. [speak.S055.turn1.v1] 你的朋友低着头，看起来很难过。
99. [speak.S055.turn3.v1] 朋友说：我的画纸破了，有点难过。
100. [speak.S056.followup1.v1] 你先问什么？
101. [speak.S056.followup2.v1] 为什么要叫老师？
102. [speak.S056.prompt.v1] 我们来聊一聊：朋友摔倒了怎么说、怎么做。
103. [speak.S056.turn1.v1] 你的朋友跑着跑着摔倒了。
104. [speak.S056.turn3.v1] 朋友说：我的膝盖有点疼。
105. [speak.S057.followup1.v1] 等待的时候可以做什么？
106. [speak.S057.followup2.v1] 插队好不好？
107. [speak.S057.prompt.v1] 我们来聊一聊：大家都要玩，排队等待时怎么说。
108. [speak.S057.turn1.v1] 滑梯前排了好长的队，你也想玩。
109. [speak.S057.turn3.v1] 前面的人说：快轮到你啦。
110. [speak.S058.followup1.v1] 怎么说比较有礼貌？
111. [speak.S058.followup2.v1] 听懂了可以怎么回应？
112. [speak.S058.prompt.v1] 我们来聊一聊：没听懂别人的话时怎么说。
113. [speak.S058.turn1.v1] 老师刚说了一件事，你没太听清楚。
114. [speak.S058.turn3.v1] 老师又慢慢说了一遍。
115. [speak.S059.followup1.v1] 这件事发生在哪里？
116. [speak.S059.followup2.v1] 为什么那么开心？
117. [speak.S059.prompt.v1] 讲讲一次让你很开心的事情，好吗？
118. [speak.S060.followup1.v1] 他们在搭什么？
119. [speak.S060.followup2.v1] 合作的时候要怎么样？
120. [speak.S060.prompt.v1] 看看这张图片，说说小朋友们在做什么？
121. [speak.S061.followup1.v1] 马路上有什么危险？
122. [speak.S061.followup2.v1] 过马路还要看什么？
123. [speak.S061.prompt.v1] 为什么过马路要牵着大人的手？
```

### 第 4 块（41 条，S062 … ST052）

```
124. [speak.S062.followup1.v1] 道歉要说清楚什么？
125. [speak.S062.followup2.v1] 还能怎么补救？
126. [speak.S062.prompt.v1] 如果你不小心做错了事，比如打翻了别人的东西，可以怎么办？
127. [speak.S063.followup1.v1] 解释时语气要怎么样？
128. [speak.S063.followup2.v1] 说清楚后可以怎么做？
129. [speak.S063.prompt.v1] 我们来聊一聊：被别人误会了怎么说。
130. [speak.S063.turn1.v1] 同伴以为是你弄乱了积木，其实不是你。
131. [speak.S063.turn3.v1] 同伴说：那到底是谁呀？
132. [speak.S064.followup1.v1] 他们可能在说什么？
133. [speak.S064.followup2.v1] 和朋友聊天要注意什么？
134. [speak.S064.prompt.v1] 看看这张图片，说说小朋友们在做什么？
135. [story.ST023.prompt.v1] 看看这张图片。请讲一讲：你在幼儿园的一天做了什么？
136. [story.ST024.prompt.v1] 看看这张图片。请讲一讲：周末你和家人去了哪里，做了什么？
137. [story.ST025.prompt.v1] 看看这张图片。请讲一讲：你有没有帮助过别人？发生了什么？
138. [story.ST026.prompt.v1] 看看这张图片。请讲一讲：和朋友一起玩时，你们是怎么商量、怎么轮流的？
139. [story.ST027.prompt.v1] 看看这张图片。请讲一讲：你有过难过的时候吗？为什么难过？后来怎么样了？
140. [story.ST028.prompt.v1] 看看这张图片。请讲一讲：你有没有找不到东西的时候？后来是怎么找到的？
141. [story.ST029.prompt.v1] 看看这张图片。请讲一讲：你和别人一起完成过什么？你们是怎么合作的？
142. [story.ST030.prompt.v1] 看看这张图片。请讲一讲：洗手的时候要先做什么，再做什么？
143. [story.ST031.prompt.v1] 看看这张图片。请讲一讲：种子是怎么长成小苗的？
144. [story.ST032.prompt.v1] 看看这张图片。请讲一讲：生日聚会上都做了什么？
145. [story.ST033.prompt.v1] 看看这张图片。请讲一讲：大家都想玩的时候，是怎么轮流的？
146. [story.ST034.prompt.v1] 看看这张图片。请用自己的话讲一讲：你最开心的一次游玩是什么样的？
147. [story.ST035.prompt.v1] 请把图片排好，再讲一讲：为什么吃饭前要洗手？
148. [story.ST036.prompt.v1] 请把图片排好，再讲一讲穿鞋出门。
149. [story.ST037.prompt.v1] 请把图片排好，再讲一讲整理书包。
150. [story.ST038.prompt.v1] 请把图片排好，再讲一讲下雨了怎么办。
151. [story.ST039.prompt.v1] 请把图片排好，再讲一讲积木塔倒了怎么办。
152. [story.ST040.prompt.v1] 请把图片排好，再讲一讲小朋友怎么一起搭城堡。
153. [story.ST041.prompt.v1] 请把图片排好，再讲一讲大家怎么轮流玩。
154. [story.ST042.prompt.v1] 请把图片排好，再讲一讲野餐时遇到小雨怎么办。
155. [story.ST043.prompt.v1] 请把图片排好，再讲一讲早上怎么整理床铺。
156. [story.ST044.prompt.v1] 请把图片排好，再讲一讲怎么自己穿衣服。
157. [story.ST045.prompt.v1] 请把图片排好，再讲一讲花盆打翻了怎么办。
158. [story.ST046.prompt.v1] 请把图片排好，再讲一讲牛奶洒了怎么办。
159. [story.ST047.prompt.v1] 请把图片排好，再讲一讲玩具够不到怎么办。
160. [story.ST048.prompt.v1] 请把图片排好，再讲一讲在商场和爸爸妈妈走散了怎么办。
161. [story.ST049.prompt.v1] 请把图片排好，再讲一讲小朋友怎么一起做手工。
162. [story.ST050.prompt.v1] 请把图片排好，再讲一讲小朋友怎么和朋友分享零食。
163. [story.ST051.prompt.v1] 请把图片排好，再讲一讲第一次骑自行车。
164. [story.ST052.prompt.v1] 请把图片排好，再讲一讲大家怎么准备生日惊喜。
```

## 文件落地位置（生成后）

把 MP3 按 audioKey 命名，放到项目 `public/assets/audio/<模块>/<audioKey>.mp3`，例如：

- `listen.L041.prompt.v1` → `public/assets/audio/listen/listen.L041.prompt.v1.mp3`
- `speak.S041.prompt.v1` → `public/assets/audio/speak/speak.S041.prompt.v1.mp3`

文件到位后告诉我，我走标准导入流程：校验文本/key/音色/哈希/时长 → 登记 manifest + catalog → 重建正式包 → 全量校验。
