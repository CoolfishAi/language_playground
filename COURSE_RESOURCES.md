# 课程文案与图片音频资源对照

当前正式题库共 88 道课程题目、208 个图片键、172 个音频键。共享资源按键去重统计，同一文件可供多题使用。

供家长与内容维护者按题号查找完整文案和实际使用的素材。图片文件可点击查看，MP3可点击打开或下载；课程中的排序规则与参考表达仅供维护核对，开放表达不要求唯一答案。

数据来自 [正式题包](./public/content/published.json)，音频链接使用当前生效的纠错绑定。没有 audioKey 的文字不标记为已有配音；儿童回合由孩子表达，不配系统代答音频。

维护源文件：`content/question-bank/*.json`、`content/manifest.json`、`content/demo/`资源目录与`content/audio-corrections.json`。修改后运行 `pnpm docs:resources` 重新生成本表；不要直接修改生成内容。

## 课程索引

| 题号 | 课程名称 | 模块 | 模式 | 难度 | 主题 |
|---|---|---|---|---|---|
| [L001](#course-1) | 请找到小猫 | 听一听 | 教学 | L1 | 认识动物 |
| [L002](#course-2) | 请找到小狗 | 听一听 | 教学 | L1 | 认识动物 |
| [L003](#course-3) | 请找到小兔 | 听一听 | 教学 | L1 | 认识动物 |
| [L004](#course-4) | 请找到苹果 | 听一听 | 教学 | L1 | 认识物品 |
| [L005](#course-5) | 请找到香蕉 | 听一听 | 教学 | L1 | 认识物品 |
| [L006](#course-6) | 请找到杯子 | 听一听 | 教学 | L1 | 认识物品 |
| [L007](#course-7) | 找出正在刷牙的小朋友 | 听一听 | 教学 | L2 | 理解动作 |
| [L008](#course-8) | 找出正在睡觉的小猫 | 听一听 | 教学 | L2 | 理解动作 |
| [L009](#course-9) | 找出正在跳绳的小女孩 | 听一听 | 教学 | L2 | 理解动作 |
| [L010](#course-10) | 找出正在洗手的小朋友 | 听一听 | 教学 | L2 | 理解动作 |
| [L011](#course-11) | 请找到红色的球 | 听一听 | 教学 | L2 | 颜色和大小 |
| [L012](#course-12) | 请找到最大的积木 | 听一听 | 教学 | L2 | 颜色和大小 |
| [L013](#course-13) | 找出书在桌子上的图片 | 听一听 | 教学 | L2 | 认识位置 |
| [L014](#course-14) | 找出球在椅子下面的图片 | 听一听 | 教学 | L2 | 认识位置 |
| [L015](#course-15) | 把红色的球放进盒子里 | 听一听 | 教学 | L2 | 一步指令 |
| [L016](#course-16) | 把小熊放在椅子上 | 听一听 | 教学 | L2 | 一步指令 |
| [L017](#course-17) | 把书放在桌子上 | 听一听 | 教学 | L2 | 一步指令 |
| [L018](#course-18) | 请把杯子给妈妈 | 听一听 | 教学 | L2 | 一步指令 |
| [L019](#course-19) | 先拿苹果，再把苹果放进盘子 | 听一听 | 教学 | L3 | 连续指令 |
| [L020](#course-20) | 先拿蓝色积木，再把红色积木放进盒子 | 听一听 | 教学 | L3 | 连续指令 |
| [L021](#course-21) | 先把书放在桌上，再拿起球 | 听一听 | 教学 | L3 | 连续指令 |
| [L022](#course-22) | 小朋友先穿鞋，再出门 | 听一听 | 教学 | L3 | 连续指令 |
| [L023](#course-23) | 小朋友先洗手，再吃点心 | 听一听 | 教学 | L3 | 连续指令 |
| [L024](#course-24) | 先给小猫倒水，再把水碗放在地上 | 听一听 | 教学 | L3 | 连续指令 |
| [L025](#course-25) | 外面下雨了，小朋友为什么拿伞？ | 听一听 | 教学 | L4 | 原因和结果 |
| [L026](#course-26) | 小猫饿了，它可能会做什么？ | 听一听 | 教学 | L4 | 原因和结果 |
| [L027](#course-27) | 杯子里的水洒出来了，先做什么？ | 听一听 | 教学 | L4 | 原因和结果 |
| [L028](#course-28) | 找不到妈妈时，可以怎么做？ | 听一听 | 教学 | L4 | 生活与交流 |
| [L029](#course-29) | 朋友摔倒了，可以先说什么？ | 听一听 | 教学 | L4 | 生活与交流 |
| [L030](#course-30) | 别人正在玩玩具，你也想玩，可以怎么说？ | 听一听 | 教学 | L4 | 生活与交流 |
| [LA001](#course-31) | 把红球放进盒子 | 听一听 | 教学 | L2 | 一步指令 |
| [LG001](#course-32) | 请找到小猫 | 听一听 | 泛化 | L1 | 认识动物 |
| [LG002](#course-33) | 换个场景找洗手 | 听一听 | 泛化 | L2 | 理解动作 |
| [LG003](#course-34) | 换张图片找桌上的书 | 听一听 | 泛化 | L2 | 认识位置 |
| [S001](#course-35) | 小猫在沙发上睡觉 | 说一说 | 教学 | L1 | 看图说话 |
| [S002](#course-36) | 小女孩在公园跳绳 | 说一说 | 教学 | L1 | 看图说话 |
| [S003](#course-37) | 小朋友在洗手 | 说一说 | 教学 | L1 | 看图说话 |
| [S004](#course-38) | 妈妈在厨房做饭 | 说一说 | 教学 | L2 | 看图说话 |
| [S005](#course-39) | 小狗在草地上追球 | 说一说 | 教学 | L2 | 看图说话 |
| [S006](#course-40) | 两个小朋友搭积木 | 说一说 | 教学 | L2 | 看图说话 |
| [S007](#course-41) | 小朋友吃苹果 | 说一说 | 教学 | L2 | 说完整句子 |
| [S008](#course-42) | 小狗跑 | 说一说 | 教学 | L2 | 说完整句子 |
| [S009](#course-43) | 小女孩画画 | 说一说 | 教学 | L2 | 说完整句子 |
| [S010](#course-44) | 小朋友搭积木 | 说一说 | 教学 | L2 | 说完整句子 |
| [S011](#course-45) | 小猫喝水 | 说一说 | 教学 | L2 | 说完整句子 |
| [S012](#course-46) | 男孩找球 | 说一说 | 教学 | L4 | 表达原因 |
| [S013](#course-47) | 你今天在幼儿园玩了什么？ | 说一说 | 教学 | L2 | 分享经历 |
| [S014](#course-48) | 你和谁一起玩？ | 说一说 | 教学 | L2 | 分享经历 |
| [S015](#course-49) | 你最喜欢哪个游戏？为什么？ | 说一说 | 教学 | L4 | 想法与解决办法 |
| [S016](#course-50) | 如果下雨不能出去玩，你还可以玩什么？ | 说一说 | 教学 | L4 | 想法与解决办法 |
| [S017](#course-51) | 朋友不开心，你可以说什么？ | 说一说 | 教学 | L4 | 想法与解决办法 |
| [S018](#course-52) | 如果没听懂别人说的话，你可以怎么说？ | 说一说 | 教学 | L4 | 想法与解决办法 |
| [S019](#course-53) | 加入小朋友的游戏 | 说一说 | 教学 | L3 | 轮流交流 |
| [S020](#course-54) | 想借别人的玩具 | 说一说 | 教学 | L3 | 轮流交流 |
| [S021](#course-55) | 等待玩具 | 说一说 | 教学 | L3 | 轮流交流 |
| [S022](#course-56) | 两人都想玩 | 说一说 | 教学 | L3 | 轮流交流 |
| [S023](#course-57) | 朋友摔倒 | 说一说 | 教学 | L3 | 关心别人 |
| [S024](#course-58) | 和朋友聊天 | 说一说 | 教学 | L3 | 主动提问 |
| [SG001](#course-59) | 小狗追球 | 说一说 | 泛化 | L1 | 看图说话 |
| [SG002](#course-60) | 换个场景说小狗在哪里跑 | 说一说 | 泛化 | L2 | 说完整句子 |
| [ST001](#course-61) | 洗手 | 讲故事 | 教学 | L2 | 日常顺序 |
| [ST002](#course-62) | 种花 | 讲故事 | 教学 | L3 | 原因和结果 |
| [ST003](#course-63) | 穿鞋出门 | 讲故事 | 教学 | L2 | 日常顺序 |
| [ST004](#course-64) | 画画 | 讲故事 | 教学 | L2 | 事情经过 |
| [ST005](#course-65) | 准备点心 | 讲故事 | 教学 | L3 | 日常顺序 |
| [ST006](#course-66) | 下雨带伞 | 讲故事 | 教学 | L3 | 原因和结果 |
| [ST007](#course-67) | 寻找小球 | 讲故事 | 教学 | L3 | 解决问题 |
| [ST008](#course-68) | 搭积木 | 讲故事 | 教学 | L3 | 一起合作 |
| [ST009](#course-69) | 玩具轮流玩 | 讲故事 | 教学 | L4 | 朋友之间 |
| [ST010](#course-70) | 朋友不开心 | 讲故事 | 教学 | L4 | 朋友之间 |
| [ST011](#course-71) | 整理书包 | 讲故事 | 教学 | L3 | 日常顺序 |
| [ST012](#course-72) | 分享一天 | 讲故事 | 教学 | L4 | 讲述经历 |
| [STR001](#course-73) | 讲讲小朋友的一天 | 讲故事 | 教学 | L4 | 讲述经历 |
| [LX501](#course-74) | 整理积木再交给妈妈 | 听一听 | 教学 | L5 | 连续指令 |
| [LG501](#course-75) | 整理小熊再交给爸爸 | 听一听 | 泛化 | L5 | 连续指令 |
| [SX501](#course-76) | 商量一起画画 | 说一说 | 教学 | L5 | 轮流交流 |
| [SG501](#course-77) | 商量一起玩橡皮泥 | 说一说 | 泛化 | L5 | 轮流交流 |
| [STX501](#course-78) | 野餐遇到小雨 | 讲故事 | 教学 | L5 | 解决问题 |
| [STG501](#course-79) | 出门发现忘带水杯 | 讲故事 | 泛化 | L5 | 解决问题 |
| [STX101](#course-80) | 拿杯子喝水 | 讲故事 | 教学 | L1 | 日常顺序 |
| [STG101](#course-81) | 拿毛巾擦手 | 讲故事 | 泛化 | L1 | 日常顺序 |
| [STG201](#course-82) | 整理玩具 | 讲故事 | 泛化 | L2 | 日常顺序 |
| [STG401](#course-83) | 画纸破了以后 | 讲故事 | 泛化 | L4 | 朋友之间 |
| [LG301](#course-84) | 先拿小熊再放到椅上 | 听一听 | 泛化 | L3 | 连续指令 |
| [LG401](#course-85) | 小狗口渴了 | 听一听 | 泛化 | L4 | 原因和结果 |
| [SG301](#course-86) | 借用朋友的积木 | 说一说 | 泛化 | L3 | 轮流交流 |
| [SG401](#course-87) | 没听清要拿哪支画笔 | 说一说 | 泛化 | L4 | 想法与解决办法 |
| [STG001](#course-88) | 种菜苗 | 讲故事 | 泛化 | L3 | 原因和结果 |

## 通用鼓励语

太棒了！ · common.encourage.v1 · [试听MP3](./public/assets/demo-audio/common.encourage.v1-d49f013227f2-v1.mp3)

<a id="course-1"></a>

### L001

**请找到小猫** · 听一听 · 教学 · L1 · 题型 picture\_select · 题目版本 v2

训练目标：听懂“小猫”并选择小猫图片

题干：请找到小猫

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 小猫 | listen.L001.option1.v1 | [查看图片](./public/assets/demo/l001-cat-gpt-v1.png) |
| 选项 option2 | 小狗 | listen.L001.option2.v1 | [查看图片](./public/assets/demo/l001-dog-gpt-v1.png) |
| 选项 option3 | 小兔 | listen.L001.option3.v1 | [查看图片](./public/assets/demo/l001-rabbit-gpt-v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请找到小猫 | listen.L001.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L001.prompt.v1-f9aa855e1fa9-v1.mp3) | 2.00秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看这三只小动物。 |
| 提示2（文字） | 找一找有尖耳朵和胡须的小动物。 |
| 提示3（家长示范） | 家长指着小猫说：这是小猫，我选这张。然后邀请孩子自己试一试。 |
| 选项 option1 文案 | 小猫 |
| 选项 option2 文案 | 小狗 |
| 选项 option3 文案 | 小兔 |
| 接受的选项ID | option1 |

#### 家长指导

先让孩子听音选择；需要时逐步提示。

观察要点：

- 是否理解任务中的词语或动作
- 是否需要重听或提示

<a id="course-2"></a>

### L002

**请找到小狗** · 听一听 · 教学 · L1 · 题型 picture\_select · 题目版本 v2

训练目标：听懂“请找到小狗”并选择对应图片。

题干：请找到小狗

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 小狗 | listen.L002.option1.v1 | [查看图片](./public/assets/demo/l001-dog-gpt-v1.png) |
| 选项 option2 | 小猫 | listen.L002.option2.v1 | [查看图片](./public/assets/demo/l001-cat-gpt-v1.png) |
| 选项 option3 | 小鸟 | listen.L002.option3.v1 | [查看图片](./public/assets/demo/bird-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请找到小狗 | listen.L002.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L007.prompt.v1-17ba7d5cf18f-v1.mp3) | 2.00秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 听一听，要找哪一种小动物？ |
| 提示2（文字） | 看看哪只小动物有长长的垂耳朵。 |
| 提示3（家长示范） | 家长按需指认并示范：“这是小狗。”再邀请孩子自己选择。 |
| 选项 option1 文案 | 小狗 |
| 选项 option2 文案 | 小猫 |
| 选项 option3 文案 | 小鸟 |
| 接受的选项ID | option1 |

#### 家长指导

先听任务并自己选图；单纯重听不自动算提示。需要时给线索，直接指认记示范；允许重试或结束，不按速度判断。

观察要点：

- 是否将听到的“小狗”与图像对应
- 记录重听、额外线索与示范；观察图片特征是否清楚

<a id="course-3"></a>

### L003

**请找到小兔** · 听一听 · 教学 · L1 · 题型 picture\_select · 题目版本 v2

训练目标：听懂“请找到小兔”并选择对应图片。

题干：请找到小兔

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 小兔 | listen.L003.option1.v1 | [查看图片](./public/assets/demo/l001-rabbit-gpt-v1.png) |
| 选项 option2 | 小鱼 | listen.L003.option2.v1 | [查看图片](./public/assets/demo/fish-comic-v1.jpg) |
| 选项 option3 | 小猫 | listen.L003.option3.v1 | [查看图片](./public/assets/demo/l001-cat-gpt-v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请找到小兔 | listen.L003.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L002.prompt.v1-7e3ab628abea-v1.mp3) | 2.20秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 听一听，要找哪一种小动物？ |
| 提示2（文字） | 看看哪只小动物有长长的耳朵。 |
| 提示3（家长示范） | 家长按需指认并示范：“这是小兔。”再邀请孩子自己选择。 |
| 选项 option1 文案 | 小兔 |
| 选项 option2 文案 | 小鱼 |
| 选项 option3 文案 | 小猫 |
| 接受的选项ID | option1 |

#### 家长指导

先听任务并自己选图；单纯重听不自动算提示。需要时给线索，直接指认记示范；允许重试或结束，不按速度判断。

观察要点：

- 是否将听到的“小兔”与图像对应
- 记录重听、额外线索与示范；观察图片特征是否清楚

<a id="course-4"></a>

### L004

**请找到苹果** · 听一听 · 教学 · L1 · 题型 picture\_select · 题目版本 v2

训练目标：听懂“请找到苹果”并选择对应图片。

题干：请找到苹果

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 苹果 | listen.L004.option1.v1 | [查看图片](./public/assets/demo/apple-comic-v1.jpg) |
| 选项 option2 | 香蕉 | listen.L004.option2.v1 | [查看图片](./public/assets/demo/banana-comic-v1.jpg) |
| 选项 option3 | 橘子 | listen.L004.option3.v1 | [查看图片](./public/assets/demo/orange-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请找到苹果 | listen.L004.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L003.prompt.v1-46acdb910432-v1.mp3) | 2.08秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 再听一听，要找什么？ |
| 提示2（文字） | 看看每张图，哪一张是苹果？ |
| 提示3（家长示范） | 家长按需指认并示范：“这是苹果。”再邀请孩子自己选择。 |
| 选项 option1 文案 | 苹果 |
| 选项 option2 文案 | 香蕉 |
| 选项 option3 文案 | 橘子 |
| 接受的选项ID | option1 |

#### 家长指导

先听任务并自己选图；单纯重听不自动算提示。需要时给线索，直接指认记示范；允许重试或结束，不按速度判断。

观察要点：

- 是否将听到的“苹果”与图像对应
- 记录重听、额外线索与示范；观察图片特征是否清楚

<a id="course-5"></a>

### L005

**请找到香蕉** · 听一听 · 教学 · L1 · 题型 picture\_select · 题目版本 v2

训练目标：听懂“请找到香蕉”并选择对应图片。

题干：请找到香蕉

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 香蕉 | listen.L005.option1.v1 | [查看图片](./public/assets/demo/banana-comic-v1.jpg) |
| 选项 option2 | 梨子 | listen.L005.option2.v1 | [查看图片](./public/assets/demo/pear-comic-v1.jpg) |
| 选项 option3 | 葡萄 | listen.L005.option3.v1 | [查看图片](./public/assets/demo/grapes-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请找到香蕉 | listen.L005.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L004.prompt.v1-b694bdc136ce-v1.mp3) | 2.28秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 再听一听，要找什么？ |
| 提示2（文字） | 找一找弯弯的水果。 |
| 提示3（家长示范） | 家长按需指认并示范：“这是香蕉。”再邀请孩子自己选择。 |
| 选项 option1 文案 | 香蕉 |
| 选项 option2 文案 | 梨子 |
| 选项 option3 文案 | 葡萄 |
| 接受的选项ID | option1 |

#### 家长指导

先听任务并自己选图；单纯重听不自动算提示。需要时给线索，直接指认记示范；允许重试或结束，不按速度判断。

观察要点：

- 是否将听到的“香蕉”与图像对应
- 记录重听、额外线索与示范；观察图片特征是否清楚

<a id="course-6"></a>

### L006

**请找到杯子** · 听一听 · 教学 · L1 · 题型 picture\_select · 题目版本 v2

训练目标：听懂“请找到杯子”并选择对应图片。

题干：请找到杯子

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 杯子 | listen.L006.option1.v1 | [查看图片](./public/assets/demo/cup-comic-v1.jpg) |
| 选项 option2 | 碗 | listen.L006.option2.v1 | [查看图片](./public/assets/demo/bowl-comic-v1.jpg) |
| 选项 option3 | 盘子 | listen.L006.option3.v1 | [查看图片](./public/assets/demo/plate-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请找到杯子 | listen.L006.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L005.prompt.v1-8337223208ad-v1.mp3) | 3.00秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 再听一听，要找什么？ |
| 提示2（文字） | 找一找哪个有杯子的把手。 |
| 提示3（家长示范） | 家长按需指认并示范：“这是杯子。”再邀请孩子自己选择。 |
| 选项 option1 文案 | 杯子 |
| 选项 option2 文案 | 碗 |
| 选项 option3 文案 | 盘子 |
| 接受的选项ID | option1 |

#### 家长指导

先听任务并自己选图；单纯重听不自动算提示。需要时给线索，直接指认记示范；允许重试或结束，不按速度判断。

观察要点：

- 是否将听到的“杯子”与图像对应
- 记录重听、额外线索与示范；观察图片特征是否清楚

<a id="course-7"></a>

### L007

**找出正在刷牙的小朋友** · 听一听 · 教学 · L2 · 题型 picture\_select · 题目版本 v3

训练目标：听懂“找出正在刷牙的小朋友”并选择对应图片

题干：找出正在刷牙的小朋友

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 刷牙 | listen.L007.option1.v2 | [查看图片](./public/assets/demo/l007-action-v2-1-comic-v1.jpg) |
| 选项 option2 | 洗手 | listen.L007.option2.v2 | [查看图片](./public/assets/demo/l007-action-v2-2-comic-v1.jpg) |
| 选项 option3 | 吃饭 | listen.L007.option3.v2 | [查看图片](./public/assets/demo/l007-action-v2-3-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 找出正在刷牙的小朋友 | listen.L007.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L006.prompt.v1-29dc6f7459c4-v1.mp3) | 3.00秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 注意小朋友在做什么 |
| 提示2（文字） | 看看哪张图里有牙刷 |
| 提示3（家长示范） | 家长指着“刷牙”的图片说：我选这张。然后邀请孩子自己试一试。 |
| 选项 option1 文案 | 刷牙 |
| 选项 option2 文案 | 洗手 |
| 选项 option3 文案 | 吃饭 |
| 接受的选项ID | option1 |

#### 家长指导

先听任务并独立选图；重听本身不算提示。按需给额外线索，再需要时才示范；选错重试或额外线索记提示，直接指认记示范。

观察要点：

- 是否理解“找出正在刷牙的小朋友”的关键对象、动作或关系
- 记录重听、额外提示和直接示范；不要把重听自动计为提示

<a id="course-8"></a>

### L008

**找出正在睡觉的小猫** · 听一听 · 教学 · L2 · 题型 picture\_select · 题目版本 v2

训练目标：听懂睡觉动作并选择对应的小猫图片。

题干：找出正在睡觉的小猫

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 睡觉 | listen.L008.option1.v1 | [查看图片](./public/assets/demo/l008-1-comic-v1.jpg) |
| 选项 option2 | 跑步 | listen.L008.option2.v1 | [查看图片](./public/assets/demo/l008-2-comic-v1.jpg) |
| 选项 option3 | 吃饭 | listen.L008.eating.v2 | [查看图片](./public/assets/demo/l008-eating-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 找出正在睡觉的小猫 | listen.L008.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L008.prompt.v1-eabf9337ed5d-v1.mp3) | 3.70秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 听一听，要找小猫在做什么？ |
| 提示2（文字） | 看看小猫的眼睛和身体，它是在躺着休息、跑，还是吃东西？ |
| 提示3（家长示范） | 家长按需指认并示范：“这只小猫躺着闭着眼睛，在睡觉。”再邀请孩子自己选择。 |
| 选项 option1 文案 | 睡觉 |
| 选项 option2 文案 | 跑步 |
| 选项 option3 文案 | 吃饭 |
| 接受的选项ID | option1 |

#### 家长指导

先听任务并自己选图；单纯重听不自动算提示。需要时给线索，直接指认记示范；允许重试或结束，不按速度判断。

观察要点：

- 听懂睡觉动作并选择对应的小猫图片。
- 记录重听、额外线索和示范；观察画面是否易于辨认

<a id="course-9"></a>

### L009

**找出正在跳绳的小女孩** · 听一听 · 教学 · L2 · 题型 picture\_select · 题目版本 v3

训练目标：听懂“找出正在跳绳的小女孩”并选择对应图片

题干：找出正在跳绳的小女孩

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 跳绳 | listen.L009.option1.v2 | [查看图片](./public/assets/demo/l009-girl-jump-gpt-v1.png) |
| 选项 option2 | 看书 | listen.L009.option2.v2 | [查看图片](./public/assets/demo/l009-girl-read-gpt-v1.png) |
| 选项 option3 | 画画 | listen.L009.option3.v2 | [查看图片](./public/assets/demo/l009-girl-draw-gpt-v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 找出正在跳绳的小女孩 | listen.L009.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L009.prompt.v1-80b040b95778-v1.mp3) | 2.50秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 注意小女孩在做什么 |
| 提示2（文字） | 看看哪张图里有绳子 |
| 提示3（家长示范） | 家长指着“跳绳”的图片说：我选这张。然后邀请孩子自己试一试。 |
| 选项 option1 文案 | 跳绳 |
| 选项 option2 文案 | 看书 |
| 选项 option3 文案 | 画画 |
| 接受的选项ID | option1 |

#### 家长指导

先听任务并独立选图；重听本身不算提示。按需给额外线索，再需要时才示范；选错重试或额外线索记提示，直接指认记示范。

观察要点：

- 是否理解“找出正在跳绳的小女孩”的关键对象、动作或关系
- 记录重听、额外提示和直接示范；不要把重听自动计为提示

<a id="course-10"></a>

### L010

**找出正在洗手的小朋友** · 听一听 · 教学 · L2 · 题型 picture\_select · 题目版本 v3

训练目标：听懂“找出正在洗手的小朋友”并选择对应图片

题干：找出正在洗手的小朋友

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 洗手 | listen.L010.option1.v2 | [查看图片](./public/assets/demo/l010-action-v2-1-comic-v1.jpg) |
| 选项 option2 | 刷牙 | listen.L010.option2.v2 | [查看图片](./public/assets/demo/l010-action-v2-2-comic-v1.jpg) |
| 选项 option3 | 洗脸 | listen.L010.option3.v2 | [查看图片](./public/assets/demo/l010-action-v2-3-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 找出正在洗手的小朋友 | listen.L010.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L010.prompt.v1-73fa1de778d6-v1.mp3) | 3.50秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 注意小朋友在做什么 |
| 提示2（文字） | 看看哪张图里双手在水边 |
| 提示3（家长示范） | 家长指着“洗手”的图片说：我选这张。然后邀请孩子自己试一试。 |
| 选项 option1 文案 | 洗手 |
| 选项 option2 文案 | 刷牙 |
| 选项 option3 文案 | 洗脸 |
| 接受的选项ID | option1 |

#### 家长指导

先听任务并独立选图；重听本身不算提示。按需给额外线索，再需要时才示范；选错重试或额外线索记提示，直接指认记示范。

观察要点：

- 是否理解“找出正在洗手的小朋友”的关键对象、动作或关系
- 记录重听、额外提示和直接示范；不要把重听自动计为提示

<a id="course-11"></a>

### L011

**请找到红色的球** · 听一听 · 教学 · L2 · 题型 picture\_select · 题目版本 v2

训练目标：听懂红色并选择对应的球。

题干：请找到红色的球

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 红球 | listen.L011.option1.v1 | [查看图片](./public/assets/demo/l011-1-comic-v1.jpg) |
| 选项 option2 | 蓝球 | listen.L011.option2.v1 | [查看图片](./public/assets/demo/l011-2-comic-v1.jpg) |
| 选项 option3 | 黄球 | listen.L011.option3.v1 | [查看图片](./public/assets/demo/l011-3-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请找到红色的球 | listen.L011.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L011.prompt.v1-7b4af39b09fd-v1.mp3) | 2.70秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 听一听，要找什么颜色的球？ |
| 提示2（文字） | 看看每个球是什么颜色，再找一找红色。 |
| 提示3（家长示范） | 家长按需指认并示范：“这是红色的球。”再邀请孩子自己选择。 |
| 选项 option1 文案 | 红球 |
| 选项 option2 文案 | 蓝球 |
| 选项 option3 文案 | 黄球 |
| 接受的选项ID | option1 |

#### 家长指导

先听任务并自己选图；单纯重听不自动算提示。需要时给线索，直接指认记示范；允许重试或结束，不按速度判断。

观察要点：

- 听懂红色并选择对应的球。
- 记录重听、额外线索和示范；观察画面是否易于辨认

<a id="course-12"></a>

### L012

**请找到最大的积木** · 听一听 · 教学 · L2 · 题型 picture\_select · 题目版本 v4

训练目标：听懂最大并比较三块积木，选择最大的一块。

题干：请找到最大的积木

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 大积木 | listen.L012.option1.v3 | [查看图片](./public/assets/demo/l012-draft-v3-1-comic-v1.jpg) |
| 选项 option2 | 中积木 | listen.L012.option2.v3 | [查看图片](./public/assets/demo/l012-draft-v3-2-comic-v1.jpg) |
| 选项 option3 | 小积木 | listen.L012.option3.v3 | [查看图片](./public/assets/demo/l012-draft-v3-3-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请找到最大的积木 | listen.L012.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L012.prompt.v1-8893e352f6d7-v1.mp3) | 2.28秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 再听一听，要找什么样的积木？ |
| 提示2（文字） | 看看这些积木，比较一下它们的大小。 |
| 提示3（家长示范） | 家长按需指着三张图示范：“这块比另外两块大，我们选它。”再邀请孩子自己选择。 |
| 选项 option1 文案 | 大积木 |
| 选项 option2 文案 | 中积木 |
| 选项 option3 文案 | 小积木 |
| 接受的选项ID | option1 |

#### 家长指导

先让孩子自己比较和选择；单纯重听不自动算提示。额外线索记提示，指认并示范记示范；允许重试或结束，不按速度判断。

观察要点：

- 是否比较三块积木的大小，不要求背出固定词语
- 记录实际帮助；积木在小屏上是否易辨仍需人工与儿童验证

<a id="course-13"></a>

### L013

**找出书在桌子上的图片** · 听一听 · 教学 · L2 · 题型 picture\_select · 题目版本 v3

训练目标：听懂“找出书在桌子上的图片”并选择对应图片

题干：找出书在桌子上的图片

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 桌上 | listen.L013.option1.v2 | [查看图片](./public/assets/demo/l013-draft-v2-1-comic-v1.jpg) |
| 选项 option2 | 桌下 | listen.L013.option2.v2 | [查看图片](./public/assets/demo/l013-draft-v2-2-comic-v1.jpg) |
| 选项 option3 | 书包里 | listen.L013.option3.v2 | [查看图片](./public/assets/demo/l013-draft-v2-3-comic-v2.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 找出书在桌子上的图片 | listen.L013.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L013.prompt.v1-e6e309ce3c17-v1.mp3) | 3.08秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 注意书和桌子的位置 |
| 提示2（文字） | 看看书与桌面的关系 |
| 提示3（家长示范） | 家长指着“书在桌子上”的图片说：我选这张。然后邀请孩子自己试一试。 |
| 选项 option1 文案 | 桌上 |
| 选项 option2 文案 | 桌下 |
| 选项 option3 文案 | 书包里 |
| 接受的选项ID | option1 |

#### 家长指导

先听任务并独立选图；重听本身不算提示。按需给额外线索，再需要时才示范；选错重试或额外线索记提示，直接指认记示范。

观察要点：

- 是否理解“找出书在桌子上的图片”的关键对象、动作或关系
- 记录重听、额外提示和直接示范；不要把重听自动计为提示

<a id="course-14"></a>

### L014

**找出球在椅子下面的图片** · 听一听 · 教学 · L2 · 题型 picture\_select · 题目版本 v2

训练目标：听懂球在椅子下面并选择对应图片。

题干：找出球在椅子下面的图片

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 椅子下 | listen.L014.option1.v1 | [查看图片](./public/assets/demo/l014-1-comic-v1.jpg) |
| 选项 option2 | 桌子上 | listen.L014.option2.v1 | [查看图片](./public/assets/demo/l014-2-comic-v1.jpg) |
| 选项 option3 | 盒子里 | listen.L014.option3.v1 | [查看图片](./public/assets/demo/l014-3-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 找出球在椅子下面的图片 | listen.L014.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L014.prompt.v1-4c1506271a5d-v1.mp3) | 3.28秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 听一听，球在哪里？ |
| 提示2（文字） | 看看每张图里的球和旁边的东西，球在哪里？ |
| 提示3（家长示范） | 家长按需指认并示范：“球在椅子下面。”再邀请孩子自己选择。 |
| 选项 option1 文案 | 椅子下 |
| 选项 option2 文案 | 桌子上 |
| 选项 option3 文案 | 盒子里 |
| 接受的选项ID | option1 |

#### 家长指导

先听任务并自己选图；单纯重听不自动算提示。需要时给线索，直接指认记示范；允许重试或结束，不按速度判断。

观察要点：

- 听懂球在椅子下面并选择对应图片。
- 记录重听、额外线索和示范；观察画面是否易于辨认

<a id="course-15"></a>

### L015

**把红色的球放进盒子里** · 听一听 · 教学 · L2 · 题型 picture\_select · 题目版本 v3

训练目标：听懂“把红色的球放进盒子里”并选择对应图片

题干：请找出把红色的球放进盒子里的图片。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 红球入盒 | listen.L015.option1.v2 | [查看图片](./public/assets/demo/l015-draft-v2-1-comic-v1.jpg) |
| 选项 option2 | 蓝球入盒 | listen.L015.option2.v2 | [查看图片](./public/assets/demo/l015-draft-v2-2-comic-v1.jpg) |
| 选项 option3 | 红球在盒上 | listen.L015.option3.v2 | [查看图片](./public/assets/demo/l015-draft-v2-3-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请找出把红色的球放进盒子里的图片。 | listen.L015.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L015.prompt.v1-369d7a9826c7-v1.mp3) | 5.58秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 注意球的颜色和位置 |
| 提示2（文字） | 比较球与盒子的关系 |
| 提示3（家长示范） | 家长指着“红球在盒子里”的图片说：我选这张。然后邀请孩子自己试一试。 |
| 选项 option1 文案 | 红球入盒 |
| 选项 option2 文案 | 蓝球入盒 |
| 选项 option3 文案 | 红球在盒上 |
| 接受的选项ID | option1 |

#### 家长指导

先听任务并独立选图；重听本身不算提示。按需给额外线索，再需要时才示范；选错重试或额外线索记提示，直接指认记示范。

观察要点：

- 是否理解“把红色的球放进盒子里”的关键对象、动作或关系
- 记录重听、额外提示和直接示范；不要把重听自动计为提示

<a id="course-16"></a>

### L016

**把小熊放在椅子上** · 听一听 · 教学 · L2 · 题型 picture\_select · 题目版本 v3

训练目标：听懂“把小熊放在椅子上”并选择对应图片

题干：请找出把小熊放在椅子上的图片。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 熊在椅上 | listen.L016.option1.v2 | [查看图片](./public/assets/demo/l016-draft-v2-1-comic-v1.jpg) |
| 选项 option2 | 熊在椅下 | listen.L016.option2.v2 | [查看图片](./public/assets/demo/l016-draft-v2-2-comic-v1.jpg) |
| 选项 option3 | 熊在床上 | listen.L016.option3.v2 | [查看图片](./public/assets/demo/l016-draft-v2-3-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请找出把小熊放在椅子上的图片。 | listen.L016.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L016.prompt.v1-8a913490ba17-v1.mp3) | 4.50秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 注意小熊和椅子的位置 |
| 提示2（文字） | 比较小熊与椅子的关系 |
| 提示3（家长示范） | 家长指着“小熊在椅子上”的图片说：我选这张。然后邀请孩子自己试一试。 |
| 选项 option1 文案 | 熊在椅上 |
| 选项 option2 文案 | 熊在椅下 |
| 选项 option3 文案 | 熊在床上 |
| 接受的选项ID | option1 |

#### 家长指导

先听任务并独立选图；重听本身不算提示。按需给额外线索，再需要时才示范；选错重试或额外线索记提示，直接指认记示范。

观察要点：

- 是否理解“把小熊放在椅子上”的关键对象、动作或关系
- 记录重听、额外提示和直接示范；不要把重听自动计为提示

<a id="course-17"></a>

### L017

**把书放在桌子上** · 听一听 · 教学 · L2 · 题型 picture\_select · 题目版本 v3

训练目标：听懂“把书放在桌子上”并选择对应图片

题干：请找出把书放在桌子上的图片。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 书在桌上 | listen.L017.option1.v2 | [查看图片](./public/assets/demo/l017-draft-v2-1-comic-v1.jpg) |
| 选项 option2 | 书在地上 | listen.L017.option2.v2 | [查看图片](./public/assets/demo/l017-draft-v2-2-comic-v1.jpg) |
| 选项 option3 | 书在包里 | listen.L017.option3.v2 | [查看图片](./public/assets/demo/l017-draft-v2-3-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请找出把书放在桌子上的图片。 | listen.L017.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L017.prompt.v1-eb1cdc960179-v1.mp3) | 4.08秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 注意书和桌子的位置 |
| 提示2（文字） | 比较书与桌面的关系 |
| 提示3（家长示范） | 家长指着“书在桌子上”的图片说：我选这张。然后邀请孩子自己试一试。 |
| 选项 option1 文案 | 书在桌上 |
| 选项 option2 文案 | 书在地上 |
| 选项 option3 文案 | 书在包里 |
| 接受的选项ID | option1 |

#### 家长指导

先听任务并独立选图；重听本身不算提示。按需给额外线索，再需要时才示范；选错重试或额外线索记提示，直接指认记示范。

观察要点：

- 是否理解“把书放在桌子上”的关键对象、动作或关系
- 记录重听、额外提示和直接示范；不要把重听自动计为提示

<a id="course-18"></a>

### L018

**请把杯子给妈妈** · 听一听 · 教学 · L2 · 题型 picture\_select · 题目版本 v1

训练目标：听懂任务并选择符合情境的图片

题干：请找出把杯子给妈妈的图片。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 给妈妈杯子 | listen.L018.option1.v1 | [查看图片](./public/assets/demo/l018-1-comic-v1.jpg) |
| 选项 option2 | 给爸爸杯子 | listen.L018.option2.v1 | [查看图片](./public/assets/demo/l018-2-comic-v1.jpg) |
| 选项 option3 | 给妈妈球 | listen.L018.option3.v1 | [查看图片](./public/assets/demo/l018-3-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请找出把杯子给妈妈的图片。 | listen.L018.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L018.prompt.v1-08712657fedd-v1.mp3) | 4.80秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 再听一听任务，注意关键词。 |
| 提示2（文字） | 看看图片里的物品和动作。 |
| 提示3（家长示范） | 家长示范选择，再邀请孩子试一试。 |
| 选项 option1 文案 | 给妈妈杯子 |
| 选项 option2 文案 | 给爸爸杯子 |
| 选项 option3 文案 | 给妈妈球 |
| 接受的选项ID | option1 |

#### 家长指导

先让孩子听音选择；需要时逐步提示。

观察要点：

- 是否理解任务中的词语或动作
- 是否需要重听或提示

<a id="course-19"></a>

### L019

**先拿苹果，再把苹果放进盘子** · 听一听 · 教学 · L3 · 题型 sequence\_select · 题目版本 v3

训练目标：听懂先拿苹果再放进盘子的顺序并选择对应图片组。

题干：哪组图片和我说的一样？先拿苹果，再把苹果放进盘子。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 第1幅 | 拿苹果 | listen.L019.take-table.v2 | [查看图片](./public/assets/demo/l019-take-table-draft-v2-comic-v1.jpg) |
| 选项 option1 第2幅 | 把苹果放进盘子 | listen.L019.place-plate.v2 | [查看图片](./public/assets/demo/l019-place-plate-draft-v2-comic-v1.jpg) |
| 选项 option2 第1幅 | 把苹果放进盘子 | listen.L019.place-plate.v2 | [查看图片](./public/assets/demo/l019-place-plate-draft-v2-comic-v1.jpg) |
| 选项 option2 第2幅 | 拿苹果 | listen.L019.take-plate.v2 | [查看图片](./public/assets/demo/l019-take-plate-draft-v2-comic-v1.jpg) |
| 选项 option3 第1幅 | 拿苹果 | listen.L019.take-table.v2 | [查看图片](./public/assets/demo/l019-take-table-draft-v2-comic-v1.jpg) |
| 选项 option3 第2幅 | 拿着苹果 | listen.L019.hold.v2 | [查看图片](./public/assets/demo/l019-hold-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 哪组图片和我说的一样？先拿苹果，再把苹果放进盘子。 | listen.L019.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L019.prompt.v1-f4daa3712c04-v1.mp3) | 8.80秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 听一听，先做什么，再做什么？ |
| 提示2（文字） | 看看每组第一张和第二张，苹果和盘子发生了什么？ |
| 提示3（家长示范） | 家长按需指着两张图示范：“先拿苹果，再把苹果放进盘子。”再邀请孩子自己选择。 |
| 选项 option1 文案 | 正确顺序 |
| 选项 option2 文案 | 先放盘子再拿苹果 |
| 选项 option3 文案 | 只拿苹果 |
| 接受的选项ID | option1 |

#### 家长指导

先听题并自己比较每组两张图；单纯重听不自动算提示。额外线索记提示，指认并示范记示范；允许重试或结束，不按速度判断。

观察要点：

- 听懂先拿苹果再放进盘子的顺序并选择对应图片组。
- 观察是否注意两格顺序及动作；记录实际线索和示范，不推断真实动作完成

<a id="course-20"></a>

### L020

**先拿蓝色积木，再把红色积木放进盒子** · 听一听 · 教学 · L3 · 题型 sequence\_select · 题目版本 v3

训练目标：听懂先拿蓝色积木再把红色积木放进盒子的顺序并选择对应图片组。

题干：哪组图片和我说的一样？先拿蓝色积木，再把红色积木放进盒子。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 第1幅 | 拿蓝色积木 | listen.L020.blue-pick.v2 | [查看图片](./public/assets/demo/l020-blue-pick-draft-v2-comic-v1.jpg) |
| 选项 option1 第2幅 | 把红色积木放进盒子 | listen.L020.red-in-box.v2 | [查看图片](./public/assets/demo/l020-red-in-box-draft-v2-comic-v2.jpg) |
| 选项 option2 第1幅 | 把红色积木放进盒子 | listen.L020.red-in-box.v2 | [查看图片](./public/assets/demo/l020-red-in-box-draft-v2-comic-v2.jpg) |
| 选项 option2 第2幅 | 拿蓝色积木 | listen.L020.blue-after-red.v2 | [查看图片](./public/assets/demo/l020-blue-after-red-draft-v2-comic-v1.jpg) |
| 选项 option3 第1幅 | 拿红色积木 | listen.L020.red-pick.v2 | [查看图片](./public/assets/demo/l020-red-pick-draft-v2-comic-v1.jpg) |
| 选项 option3 第2幅 | 拿着红色积木 | listen.L020.red-hold.v2 | [查看图片](./public/assets/demo/l020-red-hold-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 哪组图片和我说的一样？先拿蓝色积木，再把红色积木放进盒子。 | listen.L020.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L020.prompt.v1-9e627de27426-v1.mp3) | 9.50秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 听一听，先做什么，再做什么？ |
| 提示2（文字） | 看看每组第一张和第二张，积木是什么颜色？发生了什么？ |
| 提示3（家长示范） | 家长按需指着两张图示范：“先拿蓝色积木，再把红色积木放进盒子。”再邀请孩子自己选择。 |
| 选项 option1 文案 | 蓝积木后红积木入盒 |
| 选项 option2 文案 | 反向 |
| 选项 option3 文案 | 只拿红积木 |
| 接受的选项ID | option1 |

#### 家长指导

先听题并自己比较每组两张图；单纯重听不自动算提示。额外线索记提示，指认并示范记示范；允许重试或结束，不按速度判断。

观察要点：

- 听懂先拿蓝色积木再把红色积木放进盒子的顺序并选择对应图片组。
- 观察是否注意两格顺序及动作；记录实际线索和示范，不推断真实动作完成

<a id="course-21"></a>

### L021

**先把书放在桌上，再拿起球** · 听一听 · 教学 · L3 · 题型 sequence\_select · 题目版本 v3

训练目标：听懂先把书放在桌上再拿起球的顺序并选择对应图片组。

题干：哪组图片和我说的一样？先把书放在桌上，再拿起球。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 第1幅 | 把书放在桌上 | listen.L021.place-book.v2 | [查看图片](./public/assets/demo/l021-place-book-draft-v2-comic-v1.jpg) |
| 选项 option1 第2幅 | 拿起球 | listen.L021.pick-ball-after-book.v2 | [查看图片](./public/assets/demo/l021-pick-ball-after-book-draft-v2-comic-v1.jpg) |
| 选项 option2 第1幅 | 拿起球 | listen.L021.pick-ball-first.v2 | [查看图片](./public/assets/demo/l021-pick-ball-first-draft-v2-comic-v1.jpg) |
| 选项 option2 第2幅 | 把书放在桌上 | listen.L021.place-book-after-ball.v2 | [查看图片](./public/assets/demo/l021-place-book-after-ball-draft-v2-comic-v1.jpg) |
| 选项 option3 第1幅 | 把书放在桌上 | listen.L021.place-book.v2 | [查看图片](./public/assets/demo/l021-place-book-draft-v2-comic-v1.jpg) |
| 选项 option3 第2幅 | 书留在桌上 | listen.L021.book-stays.v2 | [查看图片](./public/assets/demo/l021-book-stays-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 哪组图片和我说的一样？先把书放在桌上，再拿起球。 | listen.L021.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L021.prompt.v1-e3250f47b33b-v1.mp3) | 8.60秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 听一听，先做什么，再做什么？ |
| 提示2（文字） | 看看每组左边和右边，书和球分别发生了什么？ |
| 提示3（家长示范） | 家长按需指着两张图示范：“先把书放在桌上，再拿起球。”再邀请孩子自己选择。 |
| 选项 option1 文案 | 放书后拿球 |
| 选项 option2 文案 | 先拿球 |
| 选项 option3 文案 | 只放书 |
| 接受的选项ID | option1 |

#### 家长指导

先听题并自己比较每组两张图；单纯重听不自动算提示。额外线索记提示，指认并示范记示范；允许重试或结束，不按速度判断。

观察要点：

- 听懂先把书放在桌上再拿起球的顺序并选择对应图片组。
- 观察是否注意两格顺序及动作；记录实际线索和示范，不推断真实动作完成

<a id="course-22"></a>

### L022

**小朋友先穿鞋，再出门** · 听一听 · 教学 · L3 · 题型 sequence\_select · 题目版本 v3

训练目标：听懂先穿鞋再出门的顺序并选择对应图片组。

题干：哪组图片和我说的一样？小朋友先穿鞋，再出门。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 第1幅 | 穿鞋 | listen.L022.shoe.v2 | [查看图片](./public/assets/demo/l022-shoe-draft-v2-comic-v1.jpg) |
| 选项 option1 第2幅 | 出门 | listen.L022.door.v2 | [查看图片](./public/assets/demo/l022-door-draft-v2-comic-v1.jpg) |
| 选项 option2 第1幅 | 出门 | listen.L022.door.v2 | [查看图片](./public/assets/demo/l022-door-draft-v2-comic-v1.jpg) |
| 选项 option2 第2幅 | 穿鞋 | listen.L022.shoe.v2 | [查看图片](./public/assets/demo/l022-shoe-draft-v2-comic-v1.jpg) |
| 选项 option3 第1幅 | 睡觉 | listen.L022.option3.frame1.v1 | [查看图片](./public/assets/demo/seq-13-comic-v1.jpg) |
| 选项 option3 第2幅 | 继续睡觉 | listen.L022.option3.frame2.v1 | [查看图片](./public/assets/demo/seq-14-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 哪组图片和我说的一样？小朋友先穿鞋，再出门。 | listen.L022.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L022.prompt.v1-a9959ee8e0df-v1.mp3) | 6.08秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 听一听，先做什么，再做什么？ |
| 提示2（文字） | 看看每组左边和右边，小朋友在做什么？ |
| 提示3（家长示范） | 家长按需指着两张图示范：“先穿鞋，再出门。”再邀请孩子自己选择。 |
| 选项 option1 文案 | 穿鞋后出门 |
| 选项 option2 文案 | 先出门 |
| 选项 option3 文案 | 先睡觉 |
| 接受的选项ID | option1 |

#### 家长指导

先听题并自己比较每组两张图；单纯重听不自动算提示。额外线索记提示，指认并示范记示范；允许重试或结束，不按速度判断。

观察要点：

- 听懂先穿鞋再出门的顺序并选择对应图片组。
- 观察是否注意两格顺序及动作；记录实际线索和示范，不推断真实动作完成

<a id="course-23"></a>

### L023

**小朋友先洗手，再吃点心** · 听一听 · 教学 · L3 · 题型 sequence\_select · 题目版本 v4

训练目标：听懂先洗手再吃点心的顺序并选择对应图片组。

题干：哪组图片和我说的一样？小朋友先洗手，再吃点心。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 第1幅 | 洗手 | listen.L023.option1.frame1.v1 | [查看图片](./public/assets/demo/seq-15-comic-v1.jpg) |
| 选项 option1 第2幅 | 吃点心 | story.ST005.card3.v2 | [查看图片](./public/assets/demo/st005-draft-v2-3-comic-v1.jpg) |
| 选项 option2 第1幅 | 吃点心 | story.ST005.card3.v2 | [查看图片](./public/assets/demo/st005-draft-v2-3-comic-v1.jpg) |
| 选项 option2 第2幅 | 洗手 | listen.L023.option2.frame2.v1 | [查看图片](./public/assets/demo/seq-15-comic-v1.jpg) |
| 选项 option3 第1幅 | 洗手 | listen.L023.option3.frame1.v1 | [查看图片](./public/assets/demo/seq-15-comic-v1.jpg) |
| 选项 option3 第2幅 | 擦干双手 | listen.L023.dry-hands.v2 | [查看图片](./public/assets/demo/l023-dry-hands-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 哪组图片和我说的一样？小朋友先洗手，再吃点心。 | listen.L023.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L023.prompt.v1-5aec255526a2-v1.mp3) | 7.00秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 听一听，先做什么，再做什么？ |
| 提示2（文字） | 看看每组的第一张和第二张，小朋友分别在做什么？ |
| 提示3（家长示范） | 家长按需指着两张图示范：“先洗手，再吃点心。”再邀请孩子自己选择。 |
| 选项 option1 文案 | 洗手后吃点心 |
| 选项 option2 文案 | 先吃点心 |
| 选项 option3 文案 | 只洗手 |
| 接受的选项ID | option1 |

#### 家长指导

先听题并自己比较每组两张图；单纯重听不自动算提示。额外线索记提示，指认并示范记示范；允许重试或结束，不按速度判断。

观察要点：

- 听懂先洗手再吃点心的顺序并选择对应图片组。
- 观察是否注意两格顺序及动作；记录实际线索和示范，不推断真实动作完成

<a id="course-24"></a>

### L024

**先给小猫倒水，再把水碗放在地上** · 听一听 · 教学 · L3 · 题型 sequence\_select · 题目版本 v3

训练目标：听懂先给小猫倒水再把水碗放在地上的顺序并选择对应图片组。

题干：哪组图片和我说的一样？先给小猫倒水，再把水碗放在地上。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 第1幅 | 给小猫倒水 | listen.L024.pour.v2 | [查看图片](./public/assets/demo/l024-pour-draft-v2-comic-v1.jpg) |
| 选项 option1 第2幅 | 把水碗放在地上 | listen.L024.ground.v2 | [查看图片](./public/assets/demo/l024-ground-draft-v2-comic-v1.jpg) |
| 选项 option2 第1幅 | 把水碗放在地上 | listen.L024.ground.v2 | [查看图片](./public/assets/demo/l024-ground-draft-v2-comic-v1.jpg) |
| 选项 option2 第2幅 | 给小猫倒水 | listen.L024.pour.v2 | [查看图片](./public/assets/demo/l024-pour-draft-v2-comic-v1.jpg) |
| 选项 option3 第1幅 | 给小猫倒水 | listen.L024.pour.v2 | [查看图片](./public/assets/demo/l024-pour-draft-v2-comic-v1.jpg) |
| 选项 option3 第2幅 | 拿着水碗 | listen.L024.hold.v2 | [查看图片](./public/assets/demo/l024-hold-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 哪组图片和我说的一样？先给小猫倒水，再把水碗放在地上。 | listen.L024.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L024.prompt.v1-440b9396d443-v1.mp3) | 10.30秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 听一听，先做什么，再做什么？ |
| 提示2（文字） | 看看每组第一张和第二张，分别在做什么？ |
| 提示3（家长示范） | 家长按需指着两张图示范：“先倒水，再把水碗放在地上。”再邀请孩子自己选择。 |
| 选项 option1 文案 | 倒水后放碗 |
| 选项 option2 文案 | 先放碗 |
| 选项 option3 文案 | 只倒水 |
| 接受的选项ID | option1 |

#### 家长指导

先听题并自己比较每组两张图；单纯重听不自动算提示。额外线索记提示，指认并示范记示范；允许重试或结束，不按速度判断。

观察要点：

- 听懂先给小猫倒水再把水碗放在地上的顺序并选择对应图片组。
- 观察是否注意两格顺序及动作；记录实际线索和示范，不推断真实动作完成

<a id="course-25"></a>

### L025

**外面下雨了，小朋友为什么拿伞？** · 听一听 · 教学 · L4 · 题型 picture\_select · 题目版本 v3

训练目标：联系下雨和挡雨，在给定图片中选择相关画面。

题干：外面下雨了，小朋友为什么拿伞？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 防止淋湿 | listen.L025.option1.v2 | [查看图片](./public/assets/demo/l025-1-draft-v2-comic-v1.jpg) |
| 选项 option2 | 因为很热 | listen.L025.option2.v2 | [查看图片](./public/assets/demo/l025-2-draft-v2-comic-v1.jpg) |
| 选项 option3 | 因为太阳大 | listen.L025.option3.v2 | [查看图片](./public/assets/demo/l025-3-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 外面下雨了，小朋友为什么拿伞？ | listen.L025.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L025.prompt.v1-425ab125915f-v1.mp3) | 6.50秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 再听一听，外面是什么天气？ |
| 提示2（文字） | 看看哪张图里，小朋友用伞挡住了雨？ |
| 提示3（家长示范） | 家长按需指图示范：“下雨了，伞挡雨，衣服就不容易淋湿。”再邀请孩子自己选择。 |
| 选项 option1 文案 | 防止淋湿 |
| 选项 option2 文案 | 因为很热 |
| 选项 option3 文案 | 因为太阳大 |
| 接受的选项ID | option1 |

#### 家长指导

先听题并自己选图；重听不自动算提示，额外线索记提示，指认示范记示范。现实中伞也可遮阳，下雨时也可能有太阳或很热；接纳其他合理解释，画面和答案仍需审核。

观察要点：

- 观察孩子如何理解情境和图片，不要求复述或真实操作
- 记录实际帮助，不按速度判断；多解及图意需人工复核

<a id="course-26"></a>

### L026

**小猫饿了，它可能会做什么？** · 听一听 · 教学 · L4 · 题型 picture\_select · 题目版本 v3

训练目标：联系小猫饥饿与吃东西，在给定图片中选择相关画面。

题干：小猫饿了，它可能会做什么？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 吃猫粮 | listen.L026.option1.v1 | [查看图片](./public/assets/demo/l026-1-comic-v1.jpg) |
| 选项 option2 | 睡觉 | listen.L026.option2.v1 | [查看图片](./public/assets/demo/l026-2-comic-v1.jpg) |
| 选项 option3 | 游泳 | listen.L026.swimming.v2 | [查看图片](./public/assets/demo/l026-swimming-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 小猫饿了，它可能会做什么？ | listen.L026.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L026.prompt.v1-d1724c616394-v1.mp3) | 5.50秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 听一听，小猫怎么了？ |
| 提示2（文字） | 看看每张图，小猫在做什么？哪一张和肚子饿有关系？ |
| 提示3（家长示范） | 家长按需指图示范：“小猫饿了，可以吃猫粮。”再邀请孩子自己选择。 |
| 选项 option1 文案 | 吃猫粮 |
| 选项 option2 文案 | 睡觉 |
| 选项 option3 文案 | 游泳 |
| 接受的选项ID | option1 |

#### 家长指导

先听题并自己选图；重听不自动算提示，额外线索记提示，指认示范记示范。现实中猫饿时也可能做其他事；接纳合理解释，图片和答案仍需审核。

观察要点：

- 观察孩子如何理解情境和图片，不要求复述或真实操作
- 记录实际帮助，不按速度判断；多解及图意需人工复核

<a id="course-27"></a>

### L027

**杯子里的水洒出来了，先做什么？** · 听一听 · 教学 · L4 · 题型 picture\_select · 题目版本 v3

训练目标：在少量水洒在桌面的预设情境中选择处理水迹的动作。

题干：杯子里的水洒出来了，先做什么？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 拿抹布擦水 | listen.L027.option1.v2 | [查看图片](./public/assets/demo/l027-1-draft-v2-comic-v1.jpg) |
| 选项 option2 | 继续倒水 | listen.L027.option2.v2 | [查看图片](./public/assets/demo/l027-2-draft-v2-comic-v1.jpg) |
| 选项 option3 | 跑开 | listen.L027.option3.v2 | [查看图片](./public/assets/demo/l027-3-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 杯子里的水洒出来了，先做什么？ | listen.L027.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L027.prompt.v1-24b35d2f8c17-v1.mp3) | 5.30秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看桌上发生了什么。 |
| 提示2（文字） | 哪张图里，小朋友正在处理桌上的水？ |
| 提示3（家长示范） | 家长按需指图示范：“这张图里，小朋友拿抹布擦水。”再邀请孩子自己选择。 |
| 选项 option1 文案 | 拿抹布擦水 |
| 选项 option2 文案 | 继续倒水 |
| 选项 option3 文案 | 跑开 |
| 接受的选项ID | option1 |

#### 家长指导

先听题并自己选图；重听不自动算提示，额外线索记提示，指认示范记示范。现实中告诉大人或先扶稳杯子也可能合理；热水、电器、碎玻璃或地面湿滑时由大人处理。

观察要点：

- 观察孩子如何理解情境和图片，不要求复述或真实操作
- 记录实际帮助，不按速度判断；多解及图意需人工复核

<a id="course-28"></a>

### L028

**找不到妈妈时，可以怎么做？** · 听一听 · 教学 · L4 · 题型 picture\_select · 题目版本 v1

训练目标：听懂任务并选择符合情境的图片

题干：找不到妈妈时，可以怎么做？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 留在安全的地方并找老师帮忙 | listen.L028.option1.v1 | [查看图片](./public/assets/demo/l028-1-comic-v1.jpg) |
| 选项 option2 | 跟陌生人走 | listen.L028.option2.v1 | [查看图片](./public/assets/demo/l028-2-comic-v1.jpg) |
| 选项 option3 | 自己乱跑 | listen.L028.option3.v1 | [查看图片](./public/assets/demo/l028-3-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 找不到妈妈时，可以怎么做？ | listen.L028.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L028.prompt.v1-851494d53e6b-v1.mp3) | 3.90秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 再听一听任务，注意关键词。 |
| 提示2（文字） | 看看图片里的物品和动作。 |
| 提示3（家长示范） | 家长示范选择，再邀请孩子试一试。 |
| 选项 option1 文案 | 留在安全的地方并找老师帮忙 |
| 选项 option2 文案 | 跟陌生人走 |
| 选项 option3 文案 | 自己乱跑 |
| 接受的选项ID | option1 |

#### 家长指导

先让孩子听音选择；需要时逐步提示。可以讨论其他安全、合理的做法。

观察要点：

- 是否理解任务中的词语或动作
- 是否需要重听或提示

<a id="course-29"></a>

### L029

**朋友摔倒了，可以先说什么？** · 听一听 · 教学 · L4 · 题型 picture\_select · 题目版本 v1

训练目标：听懂任务并选择符合情境的图片

题干：朋友摔倒了，可以先说什么？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 你还好吗？我去叫老师 | listen.L029.option1.v1 | [查看图片](./public/assets/demo/l029-1-comic-v1.jpg) |
| 选项 option2 | 哈哈 | listen.L029.option2.v1 | [查看图片](./public/assets/demo/l029-2-comic-v2.jpg) |
| 选项 option3 | 不理他 | listen.L029.option3.v1 | [查看图片](./public/assets/demo/l029-3-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 朋友摔倒了，可以先说什么？ | listen.L029.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L029.prompt.v1-e43a4efb878b-v1.mp3) | 4.50秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 再听一听任务，注意关键词。 |
| 提示2（文字） | 看看图片里的物品和动作。 |
| 提示3（家长示范） | 家长示范选择，再邀请孩子试一试。 |
| 选项 option1 文案 | 你还好吗？我去叫老师 |
| 选项 option2 文案 | 哈哈 |
| 选项 option3 文案 | 不理他 |
| 接受的选项ID | option1 |

#### 家长指导

先让孩子听音选择；需要时逐步提示。可以讨论其他安全、合理的做法。

观察要点：

- 是否理解任务中的词语或动作
- 是否需要重听或提示

<a id="course-30"></a>

### L030

**别人正在玩玩具，你也想玩，可以怎么说？** · 听一听 · 教学 · L4 · 题型 picture\_select · 题目版本 v1

训练目标：听懂任务并选择符合情境的图片

题干：别人正在玩玩具，你也想玩，可以怎么说？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 我可以等你玩好再玩吗？ | listen.L030.option1.v1 | [查看图片](./public/assets/demo/l030-1-comic-v1.jpg) |
| 选项 option2 | 抢过来 | listen.L030.option2.v1 | [查看图片](./public/assets/demo/l030-2-comic-v1.jpg) |
| 选项 option3 | 大声喊 | listen.L030.option3.v1 | [查看图片](./public/assets/demo/l030-3-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 别人正在玩玩具，你也想玩，可以怎么说？ | listen.L030.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L030.prompt.v1-82d353bb6cf1-v1.mp3) | 6.08秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 再听一听任务，注意关键词。 |
| 提示2（文字） | 看看图片里的物品和动作。 |
| 提示3（家长示范） | 家长示范选择，再邀请孩子试一试。 |
| 选项 option1 文案 | 我可以等你玩好再玩吗？ |
| 选项 option2 文案 | 抢过来 |
| 选项 option3 文案 | 大声喊 |
| 接受的选项ID | option1 |

#### 家长指导

先让孩子听音选择；需要时逐步提示。可以讨论其他安全、合理的做法。

观察要点：

- 是否理解任务中的词语或动作
- 是否需要重听或提示

<a id="course-31"></a>

### LA001

**把红球放进盒子** · 听一听 · 教学 · L2 · 题型 instruction\_parent\_confirm · 题目版本 v1

训练目标：听懂指令并将红球实际放进盒子，由家长观察完成方式。

题干：把红色的球放进盒子里。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 把红球放进盒子 | listen.L015.option1.v2 | [查看图片](./public/assets/demo/l015-draft-v2-1-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 把红色的球放进盒子里。 | listen.LA001.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.LA001.prompt.v1-354eaf05abe8-v1.mp3) | 3.08秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 听一听，要拿什么颜色的球？ |
| 提示2（文字） | 看看盒子在哪里。 |
| 提示3（家长示范） | 家长拿起红球放进盒子示范，再邀请孩子自己试一试。 |
| 泛化基础题 | L015 |
| 动作1 | 把红色的球放进盒子里。 |

#### 家长指导

准备大小适宜的红球、蓝球和盒子，在旁看护。图片只作辅助；观察孩子实际操作后按帮助程度确认。家长代放、孩子点图或只说好了不算孩子独立完成；可以重试或暂未完成。

观察要点：

- 孩子是否把红球放在盒子里面
- 是否需要颜色或位置提示，或完整动作示范
- 使用哪只手、先观察或调整位置不影响完成

<a id="course-32"></a>

### LG001

**请找到小猫** · 听一听 · 泛化 · L1 · 题型 picture\_select · 题目版本 v2

训练目标：听到小猫并从动物图片中辨认出来

题干：请找到小猫

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 小猫 | listen.LG001.option1.v1 | [查看图片](./public/assets/demo/lg001-cat-comic-v1.jpg) |
| 选项 option2 | 小狗 | listen.LG001.option2.v1 | [查看图片](./public/assets/demo/lg001-dog-comic-v1.jpg) |
| 选项 option3 | 小兔 | listen.LG001.option3.v1 | [查看图片](./public/assets/demo/lg001-rabbit-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请找到小猫 | listen.L001.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L001.prompt.v1-f9aa855e1fa9-v1.mp3) | 2.00秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 再听一听要找哪种小动物。 |
| 提示2（文字） | 看看哪只动物有猫耳朵和胡须。 |
| 提示3（家长示范） | 家长指认小猫，再邀请孩子试一试。 |
| 选项 option1 文案 | 小猫 |
| 选项 option2 文案 | 小狗 |
| 选项 option3 文案 | 小兔 |
| 泛化基础题 | L001 |
| 接受的选项ID | option1 |

#### 家长指导

先让孩子听音选择；重听不等于提示，需要时再逐步帮助。

观察要点：

- 是否辨认出小猫
- 记录重听、提示和示范

<a id="course-33"></a>

### LG002

**换个场景找洗手** · 听一听 · 泛化 · L2 · 题型 picture\_select · 题目版本 v1

训练目标：在另一幅生活场景中听懂洗手动作并选择对应图片

题干：找出正在洗手的小朋友

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 洗手 | speak.S003.scene.v2 | [查看图片](./public/assets/demo/s003-scene-draft-v2-comic-v1.jpg) |
| 选项 option2 | 刷牙 | listen.L010.option2.v2 | [查看图片](./public/assets/demo/l010-action-v2-2-comic-v1.jpg) |
| 选项 option3 | 吃饭 | listen.L007.option3.v2 | [查看图片](./public/assets/demo/l007-action-v2-3-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 找出正在洗手的小朋友 | listen.L010.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L010.prompt.v1-73fa1de778d6-v1.mp3) | 3.50秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 先听一听要找什么动作。 |
| 提示2（文字） | 看看哪张图里小朋友正把双手放在水龙头下清洗。 |
| 提示3（家长示范） | 家长指着洗手图说：小朋友在洗手，我选这张。再邀请孩子自己试一试。 |
| 选项 option1 文案 | 洗手 |
| 选项 option2 文案 | 刷牙 |
| 选项 option3 文案 | 吃饭 |
| 泛化基础题 | L010 |
| 接受的选项ID | option1 |

#### 家长指导

与L010保持相同动作理解目标，只换图片场景。先听音再选图；重听本身不计提示，额外线索和直接示范分别记录。

观察要点：

- 是否在新画面中辨认洗手动作
- 记录重听、额外提示和直接示范

<a id="course-34"></a>

### LG003

**换张图片找桌上的书** · 听一听 · 泛化 · L2 · 题型 picture\_select · 题目版本 v1

训练目标：在不同桌椅和书本的图片中辨认书在桌面上的位置关系

题干：找出书在桌子上的图片

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 书在桌上 | listen.L017.option1.v2 | [查看图片](./public/assets/demo/l017-draft-v2-1-comic-v1.jpg) |
| 选项 option2 | 书在地上 | listen.L017.option2.v2 | [查看图片](./public/assets/demo/l017-draft-v2-2-comic-v1.jpg) |
| 选项 option3 | 书在包里 | listen.L017.option3.v2 | [查看图片](./public/assets/demo/l017-draft-v2-3-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 找出书在桌子上的图片 | listen.L013.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.L013.prompt.v1-e6e309ce3c17-v1.mp3) | 3.08秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 注意书和桌子的位置 |
| 提示2（文字） | 看看书与桌面的关系 |
| 提示3（家长示范） | 家长指着“书在桌子上”的图片说：我选这张。然后邀请孩子自己试一试。 |
| 选项 option1 文案 | 书在桌上 |
| 选项 option2 文案 | 书在地上 |
| 选项 option3 文案 | 书在包里 |
| 泛化基础题 | L013 |
| 接受的选项ID | option1 |

#### 家长指导

仍观察书与桌面的上下位置，不要求真实搬动书本；整组改用另一套场景。先让孩子独立选图，额外指向或完整指认按实际帮助记录。

观察要点：

- 是否在新场景中辨认书在桌上
- 不因图中书本外观或桌椅不同而增加任务条件

<a id="course-35"></a>

### S001

**小猫在沙发上睡觉** · 说一说 · 教学 · L1 · 题型 picture\_description · 题目版本 v2

训练目标：看图表达小猫和它的动作

题干：你看到了什么？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 小猫在沙发上睡觉 | speak.S001.scene.v1 | [查看图片](./public/assets/demo/s001-sleeping-cat-gpt-v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 你看到了什么？ | speak.S001.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S001.prompt.v1-bfc9eb228b8c-v1.mp3) | 2.00秒 |
| 追问1 | 小猫在哪里睡觉？ | speak.S001.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S001.followup1.v1-2f668cb81818-v1.mp3) | 3.00秒 |
| 追问2 | 小猫为什么可能想休息？ | speak.S001.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S001.followup2.v1-69c16b7949c6-v1.mp3) | 3.28秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看图里有谁？ |
| 提示2（文字） | 它在做什么？ |
| 提示3（家长示范） | 家长可以示范：小猫在沙发上睡觉。 |

#### 家长指导

先听孩子自己的表达，必要时逐步引导；示例只是参考，不要求逐字相同。

参考表达（不是唯一答案）：

- 小猫在沙发上睡觉

观察要点：

- 是否围绕“描述图片中的人物、动作或细节”表达自己的想法
- 是否在追问时补充细节或回应对方
- 记录实际使用的提示与示范

<a id="course-36"></a>

### S002

**小女孩在公园跳绳** · 说一说 · 教学 · L1 · 题型 picture\_description · 题目版本 v3

训练目标：看图表达小女孩跳绳的动作。

题干：小女孩在做什么？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 小女孩在公园跳绳 | speak.S002.scene.v2 | [查看图片](./public/assets/demo/l009-girl-jump-gpt-v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 小女孩在做什么？ | speak.S002.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S002.prompt.v1-5ab6b4a97ba8-v1.mp3) | 2.58秒 |
| 追问1 | 小女孩在哪里跳绳？ | speak.S002.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S002.followup1.v1-eb9d561d2c13-v1.mp3) | 4.00秒 |
| 追问2 | 她可能和谁一起玩？ | speak.S002.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S002.followup2.v1-279010bb3dd5-v1.mp3) | 3.00秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看她手里拿着什么。 |
| 提示2（文字） | 她拿着绳子，正在做什么？ |
| 提示3（家长示范） | 家长按需示范：“小女孩在跳绳。”再邀请孩子用自己的话说。 |

#### 家长指导

先听孩子自己的表达，不要求逐字复述。地点与想象中的伙伴可选，不要求说出公园或固定伙伴。重听不自动算提示，记录实际线索与示范。

参考表达（不是唯一答案）：

- 跳绳
- 她在跳绳

观察要点：

- 看图表达小女孩跳绳的动作。
- 追问按意愿进行；记录额外帮助，不按速度或句长判断

<a id="course-37"></a>

### S003

**小朋友在洗手** · 说一说 · 教学 · L1 · 题型 picture\_description · 题目版本 v3

训练目标：看图表达小朋友洗手的动作。

题干：图片里的小朋友在做什么？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 小朋友在洗手 | speak.S003.scene.v2 | [查看图片](./public/assets/demo/s003-scene-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 图片里的小朋友在做什么？ | speak.S003.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S003.prompt.v1-4d0f715431de-v1.mp3) | 4.00秒 |
| 追问1 | 小朋友用什么洗手？ | speak.S003.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S003.followup1.v1-ca0311a0136a-v1.mp3) | 2.78秒 |
| 追问2 | 洗手后还要做什么？ | speak.S003.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S003.followup2.v1-8fbb03a2c961-v1.mp3) | 4.00秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看小朋友的手在做什么。 |
| 提示2（文字） | 手在水下面做什么？ |
| 提示3（家长示范） | 家长按需示范：“小朋友正在洗手。”再邀请孩子用自己的话说。 |

#### 家长指导

先听孩子自己的表达，不要求逐字复述。用什么洗手及洗手后的问题可选，不要求猜测画面未明确的用品。重听不自动算提示，记录实际线索与示范。

参考表达（不是唯一答案）：

- 洗手
- 他在洗手

观察要点：

- 看图表达小朋友洗手的动作。
- 追问按意愿进行；记录额外帮助，不按速度或句长判断

<a id="course-38"></a>

### S004

**妈妈在厨房做饭** · 说一说 · 教学 · L2 · 题型 picture\_description · 题目版本 v3

训练目标：看图表达人物所在地点与动作。

题干：妈妈在哪里？她在做什么？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 妈妈在厨房做饭 | speak.S004.scene.v2 | [查看图片](./public/assets/demo/s004-scene-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 妈妈在哪里？她在做什么？ | speak.S004.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S004.prompt.v1-202f6d293ebe-v1.mp3) | 4.50秒 |
| 追问1 | 妈妈在厨房做什么？ | speak.S004.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S004.followup1.v1-8d30c4606af5-v1.mp3) | 3.58秒 |
| 追问2 | 你觉得她可能在做什么饭？ | speak.S004.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S004.followup2.v1-816e3d1d4b70-v1.mp3) | 4.00秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看这是家里的什么地方，或看看她在做什么。 |
| 提示2（文字） | 这儿有锅和灶台，她在这里做什么？ |
| 提示3（家长示范） | 家长按需示范：“妈妈在厨房做饭。”再邀请孩子用自己的话说。 |

#### 家长指导

先听孩子自己的表达，不要求逐字复述。具体菜品是可选想象，画面不能确定菜名。重听不自动算提示，记录实际线索与示范。

参考表达（不是唯一答案）：

- 她在厨房做饭
- 厨房里，妈妈在煮东西

观察要点：

- 看图表达人物所在地点与动作。
- 追问按意愿进行；记录额外帮助，不按速度或句长判断

<a id="course-39"></a>

### S005

**小狗在草地上追球** · 说一说 · 教学 · L2 · 题型 picture\_description · 题目版本 v3

训练目标：看图表达小狗朝球奔跑的动作。

题干：小狗在做什么？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 小狗在草地上追球 | speak.S005.scene.v2 | [查看图片](./public/assets/demo/s005-scene-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 小狗在做什么？ | speak.S005.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S005.prompt.v1-74d2b27a020b-v1.mp3) | 2.28秒 |
| 追问1 | 小狗在哪里追球？ | speak.S005.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S005.followup1.v1-81e3989ca6ba-v1.mp3) | 2.28秒 |
| 追问2 | 小狗追到球后可能做什么？ | speak.S005.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S005.followup2.v1-f8b9e743d0cd-v1.mp3) | 4.50秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看小狗和球。 |
| 提示2（文字） | 球在前面，小狗朝球跑，它在做什么？ |
| 提示3（家长示范） | 家长按需示范：“小狗在追球。”再邀请孩子用自己的话说。 |

#### 家长指导

先听孩子自己的表达，不要求逐字复述。地点与后续想象可选，不把猜测当成画面事实。重听不自动算提示，记录实际线索与示范。

参考表达（不是唯一答案）：

- 小狗在追球
- 狗狗追着球跑

观察要点：

- 看图表达小狗朝球奔跑的动作。
- 追问按意愿进行；记录额外帮助，不按速度或句长判断

<a id="course-40"></a>

### S006

**两个小朋友搭积木** · 说一说 · 教学 · L2 · 题型 picture\_description · 题目版本 v3

训练目标：说说两人在做什么。

题干：他们在一起做什么？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 两个小朋友搭积木 | speak.S006.scene.v2 | [查看图片](./public/assets/demo/s006-scene-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 他们在一起做什么？ | speak.S006.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S006.prompt.v1-7e59b9e0e504-v1.mp3) | 3.00秒 |
| 追问1 | 小朋友们在搭什么？ | speak.S006.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S006.followup1.v1-6b7e2431f1e8-v1.mp3) | 3.00秒 |
| 追问2 | 他们可以怎样一起搭？ | speak.S006.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S006.followup2.v1-cafb526ee23c-v1.mp3) | 3.40秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看这两个小朋友的手。 |
| 提示2（文字） | 他们在一起玩什么？用积木做什么呢？ |
| 提示3（家长示范） | 家长按需示范：“他们在一起搭积木。”再邀请孩子用自己的话说。 |

#### 家长指导

先让孩子自由表达，任务自带追问是可选拓展，不强制回答；额外线索和完整示范按实际使用记录。示例仅供参考，不要求逐字一致。

参考表达（不是唯一答案）：

- 他们在搭积木
- 两个小朋友一起搭积木

观察要点：

- 基础目标：说说两人在做什么
- 拓展追问按孩子意愿进行；记录实际额外提示和示范

<a id="course-41"></a>

### S007

**小朋友吃苹果** · 说一说 · 教学 · L2 · 题型 sentence\_expansion · 题目版本 v3

训练目标：在原句中补充吃东西的地方。

题干：在哪里吃？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 小朋友吃苹果 | speak.S007.scene.v2 | [查看图片](./public/assets/demo/s007-scene-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 在哪里吃？ | speak.S007.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S007.prompt.v1-e4dcd8039620-v1.mp3) | 2.00秒 |
| 追问1 | 小朋友在哪里吃苹果？ | speak.S007.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S007.followup1.v1-9fbfed08f93d-v1.mp3) | 3.28秒 |
| 追问2 | 他还可以和谁一起吃？ | speak.S007.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S007.followup2.v1-1c62a9c9267c-v1.mp3) | 3.58秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 在原句中补充吃东西的地方 |
| 提示2（文字） | 看看桌子与小朋友的位置 |
| 提示3（家长示范） | 家长按需示范：“他在桌边吃苹果。”再邀请孩子用自己的话说。 |
| 基础句 | 小朋友吃苹果 |

#### 家长指导

先让孩子按原任务自由表达，原任务自带追问不自动算额外帮助；按需提供额外线索，完整示范后记录示范。示例仅供参考，不要求逐字一致。

参考表达（不是唯一答案）：

- 他在桌边吃苹果
- 小朋友在桌子旁吃苹果

观察要点：

- 基础目标：在原句中补充吃东西的地方
- 拓展追问按孩子意愿进行；记录实际额外提示和示范

<a id="course-42"></a>

### S008

**小狗跑** · 说一说 · 教学 · L2 · 题型 sentence\_expansion · 题目版本 v3

训练目标：在原句中补充跑步的地方。

题干：小狗在哪里跑？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 小狗跑 | speak.S008.scene.v2 | [查看图片](./public/assets/demo/s008-scene-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 小狗在哪里跑？ | speak.S008.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S008.prompt.v1-b06665a10b84-v1.mp3) | 2.78秒 |
| 追问1 | 小狗在哪里跑？ | speak.S008.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S008.followup1.v1-ddc164217e48-v1.mp3) | 2.28秒 |
| 追问2 | 小狗为什么可能跑起来？ | speak.S008.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S008.followup2.v1-3dcd5d450b2f-v1.mp3) | 4.18秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看小狗脚下是什么？ |
| 提示2（文字） | 指一指小狗脚下的地方，小狗在这里做什么？ |
| 提示3（家长示范） | 家长按需示范：“小狗在草地上跑。”再邀请孩子用自己的话说。 |
| 基础句 | 小狗跑 |

#### 家长指导

先让孩子自由表达，任务自带追问是可选拓展，不强制回答；额外线索和完整示范按实际使用记录。示例仅供参考，不要求逐字一致。

参考表达（不是唯一答案）：

- 小狗在草地上跑
- 它在草地上跑

观察要点：

- 基础目标：在原句中补充跑步的地方
- 拓展追问按孩子意愿进行；记录实际额外提示和示范

<a id="course-43"></a>

### S009

**小女孩画画** · 说一说 · 教学 · L2 · 题型 sentence\_expansion · 题目版本 v3

训练目标：在画画的基础句中补充画的对象。

题干：她画了什么？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 小女孩画画 | speak.S009.scene.v2 | [查看图片](./public/assets/demo/s009-scene-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 她画了什么？ | speak.S009.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S009.prompt.v1-396d6a8bce3f-v1.mp3) | 2.00秒 |
| 追问1 | 小女孩画了什么？ | speak.S009.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S009.followup1.v1-ed0977646d77-v1.mp3) | 3.00秒 |
| 追问2 | 她还可以给画加些什么？ | speak.S009.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S009.followup2.v1-098812fd7b14-v1.mp3) | 4.80秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看纸上画的是什么。 |
| 提示2（文字） | 看看纸上的花，把它加到“小女孩画画”里试试。 |
| 提示3（家长示范） | 家长按需示范：“小女孩画了一朵花。”再邀请孩子用自己的话说。 |
| 基础句 | 小女孩画画 |

#### 家长指导

先听孩子自己的表达，不要求颜色、固定句式或逐字复述。想象追问按意愿进行；区分画面与想象，记录额外提示和示范。

参考表达（不是唯一答案）：

- 她画了一朵花
- 小女孩画花

观察要点：

- 是否表达画的对象，不按字数或速度判断
- 想象追问可选；记录实际额外线索与示范

<a id="course-44"></a>

### S010

**小朋友搭积木** · 说一说 · 教学 · L2 · 题型 sentence\_expansion · 题目版本 v3

训练目标：在原句中补充一起搭的人。

题干：和谁一起搭？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 小朋友搭积木 | speak.S010.scene.v2 | [查看图片](./public/assets/demo/s010-scene-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 和谁一起搭？ | speak.S010.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S010.prompt.v1-ea1f07731441-v1.mp3) | 2.08秒 |
| 追问1 | 小朋友和谁一起搭积木？ | speak.S010.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S010.followup1.v1-d661eeb03bc7-v1.mp3) | 3.50秒 |
| 追问2 | 他们搭出来的东西是什么样的？ | speak.S010.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S010.followup2.v1-dce4eec5527a-v1.mp3) | 5.00秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 在原句中补充一起搭的人 |
| 提示2（文字） | 看看还有谁在搭 |
| 提示3（家长示范） | 家长按需示范：“他们两个一起搭积木。”再邀请孩子用自己的话说。 |
| 基础句 | 小朋友搭积木 |

#### 家长指导

先让孩子按原任务自由表达，原任务自带追问不自动算额外帮助；按需提供额外线索，完整示范后记录示范。示例仅供参考，不要求逐字一致。

参考表达（不是唯一答案）：

- 他们两个一起搭积木
- 她和另一个小朋友一起搭

观察要点：

- 基础目标：在原句中补充一起搭的人
- 拓展追问按孩子意愿进行；记录实际额外提示和示范

<a id="course-45"></a>

### S011

**小猫喝水** · 说一说 · 教学 · L2 · 题型 sentence\_expansion · 题目版本 v3

训练目标：在小猫喝水的基础句中补充与水碗有关的位置。

题干：小猫在哪里喝水？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 小猫喝水 | speak.S011.scene.v2 | [查看图片](./public/assets/demo/s011-scene-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 小猫在哪里喝水？ | speak.S011.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S011.prompt.v1-08353c869384-v1.mp3) | 3.00秒 |
| 追问1 | 小猫在哪里喝水？ | speak.S011.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S011.followup1.v1-5a8ce1957ca7-v1.mp3) | 2.78秒 |
| 追问2 | 它喝完水可能做什么？ | speak.S011.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S011.followup2.v1-d197925c3d16-v1.mp3) | 3.08秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 想一想，小猫喝水的地方。 |
| 提示2（文字） | 看看小猫和水碗，它在哪里喝水？ |
| 提示3（家长示范） | 家长按需示范：“小猫在碗边喝水。”再邀请孩子用自己的话说。 |
| 基础句 | 小猫喝水 |

#### 家长指导

先听孩子自己的表达，接受合理的位置说法，不要求逐字复述。喝完后的想象追问可选；重听不自动算提示，记录额外线索与示范。

参考表达（不是唯一答案）：

- 小猫在碗边喝水
- 水碗旁边
- 小猫从碗里喝水

观察要点：

- 是否表达小猫与水碗有关的位置，结合语境理解
- 区分画面与想象；记录实际提示和示范，不按速度判断

<a id="course-46"></a>

### S012

**男孩找球** · 说一说 · 教学 · L4 · 题型 sentence\_expansion · 题目版本 v2

训练目标：结合找球情境，用自己的话表达可能的原因。

题干：他为什么在找球？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 男孩找球 | speak.S012.scene.v2 | [查看图片](./public/assets/demo/s012-scene-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 他为什么在找球？ | speak.S012.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S012.prompt.v1-1cd9532e811a-v1.mp3) | 2.28秒 |
| 追问1 | 他为什么在找球？ | speak.S012.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S012.followup1.v1-491a73cae679-v1.mp3) | 2.78秒 |
| 追问2 | 他可以去哪里找？ | speak.S012.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S012.followup2.v1-af4b0610609a-v1.mp3) | 2.78秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看他想找什么。 |
| 提示2（文字） | 如果球暂时找不到，他会做什么？ |
| 提示3（家长示范） | 家长按需示范：“可能球找不到了，他在找球。”再邀请孩子用自己的话说。 |
| 基础句 | 男孩找球 |

#### 家长指导

先听孩子自己的想法，不要求逐字复述或固定连接词。找不到是可能的解释，也接纳其他合理原因；延伸寻找地点可选，不把推测当作事实。记录实际提示与示范。

参考表达（不是唯一答案）：

- 可能球找不到了，他在找球
- 他不知道球在哪里

观察要点：

- 是否表达与找球相关的可能原因，接纳不同说法
- 延伸地点可选；记录实际帮助，不按速度或句长判断

<a id="course-47"></a>

### S013

**你今天在幼儿园玩了什么？** · 说一说 · 教学 · L2 · 题型 question\_answer · 题目版本 v2

训练目标：用自己的话回应关于活动的问题。

题干：你今天在幼儿园玩了什么？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 你今天在幼儿园玩了什么？ | speak.S013.scene.v1 | [查看图片](./public/assets/demo/s013-scene-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 你今天在幼儿园玩了什么？ | speak.S013.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S013.prompt.v1-3059c05d9032-v1.mp3) | 4.50秒 |
| 追问1 | 你是和谁一起玩的？ | speak.S013.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S013.followup1.v1-f8395d4320f0-v1.mp3) | 3.50秒 |
| 追问2 | 你喜欢这个游戏的什么地方？ | speak.S013.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S013.followup2.v1-8305da2f724e-v1.mp3) | 4.58秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 想一想，今天有没有玩过什么？ |
| 提示2（文字） | 是在外面玩，还是在屋里玩？也可以说别的。 |
| 提示3（家长示范） | 家长可以示范一种说法，例如：“我玩了滑梯。”你也可以说自己的想法。 |

#### 家长指导

先听孩子自己的回答；没玩、忘了或今天没去幼儿园都可如实说。追问是可选拓展，不要求透露姓名；若孩子愿意改说其他时间或想象的活动，说明是变通或想象，不冒充当天经历。不愿继续可跳过。示例仅供参考，不要求逐字复述。

参考表达（不是唯一答案）：

- 我玩了滑梯
- 我搭了积木
- 今天没玩
- 我忘了

观察要点：

- 是否回应问题或表达自己暂时想不起来
- 按实际使用记录额外提示或示范，不按句长和速度判断

<a id="course-48"></a>

### S014

**你和谁一起玩？** · 说一说 · 教学 · L2 · 题型 question\_answer · 题目版本 v3

训练目标：说说和谁一起玩，不必说真实姓名。

题干：你和谁一起玩？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 你和谁一起玩？ | speak.S014.scene.v3 | [查看图片](./public/assets/demo/s014-scene-draft-v3-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 你和谁一起玩？ | speak.S014.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S014.prompt.v1-66432c8978cb-v1.mp3) | 3.20秒 |
| 追问1 | 你们一起玩了什么？ | speak.S014.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S014.followup1.v1-d45a310a1122-v1.mp3) | 2.78秒 |
| 追问2 | 你想问朋友什么？ | speak.S014.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S014.followup2.v1-8a31dc6de53a-v1.mp3) | 2.28秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 想一想，你玩的时候旁边有谁？ |
| 提示2（文字） | 是家人、朋友，还是其他人？你也可以说别的人。 |
| 提示3（家长示范） | 家长按需示范：“比如，我和朋友一起玩。”再邀请孩子说自己的想法，不把示例当作孩子的经历。 |

#### 家长指导

先倾听孩子的表达，追问按意愿进行；不要求真实姓名或逐字复述。尊重孩子说自己玩、不记得或不想回答，不编造同伴。额外线索记提示，完整示范后记示范。

参考表达（不是唯一答案）：

- 我和朋友一起玩
- 我和家人一起玩

观察要点：

- 是否表达一起玩的人；不必透露真实姓名
- 记录实际提示和示范；延伸追问可选，不按速度判断

<a id="course-49"></a>

### S015

**你最喜欢哪个游戏？为什么？** · 说一说 · 教学 · L4 · 题型 question\_answer · 题目版本 v3

训练目标：说出喜欢的游戏并表达相关理由，接受不同偏好和说法。

题干：你最喜欢哪个游戏？为什么？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 你最喜欢哪个游戏？为什么？ | speak.S015.scene.v2 | [查看图片](./public/assets/demo/s015-scene-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 你最喜欢哪个游戏？为什么？ | speak.S015.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S015.prompt.v1-0a7d4cfb210f-v1.mp3) | 4.00秒 |
| 追问1 | 这个游戏哪里有趣？ | speak.S015.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S015.followup1.v1-e0be2e00aae4-v1.mp3) | 2.70秒 |
| 追问2 | 你想邀请谁一起玩？ | speak.S015.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S015.followup2.v1-c99e88683ea2-v1.mp3) | 3.28秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 想想你玩过什么，哪个让你开心？ |
| 提示2（文字） | 玩这个游戏时，什么让你觉得有趣？ |
| 提示3（家长示范） | 家长按需示范：“我喜欢搭积木，因为可以搭房子。”再邀请孩子说自己的想法。 |

#### 家长指导

先倾听孩子喜欢的活动和理由，不限定积木、不要求逐字复述。尊重没有最喜欢、都喜欢或不想回答；邀请分享，不强迫选择。按需追问，记录实际额外帮助；完整示范后记示范。

参考表达（不是唯一答案）：

- 我喜欢搭积木，因为可以搭房子
- 捉迷藏很好玩，找到朋友时很开心

观察要点：

- 是否表达喜欢的活动与相关理由；理由可以简单或主观
- 延伸邀请按意愿进行；记录实际使用的线索和示范

<a id="course-50"></a>

### S016

**如果下雨不能出去玩，你还可以玩什么？** · 说一说 · 教学 · L4 · 题型 question\_answer · 题目版本 v2

训练目标：在假设不能外出时，表达一个室内活动的想法。

题干：如果下雨不能出去玩，你还可以玩什么？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 如果下雨不能出去玩，你还可以玩什么？ | speak.S016.scene.v2 | [查看图片](./public/assets/demo/s016-scene-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 如果下雨不能出去玩，你还可以玩什么？ | speak.S016.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S016.prompt.v1-e00ac34508f3-v1.mp3) | 5.80秒 |
| 追问1 | 在家玩时需要准备什么？ | speak.S016.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S016.followup1.v1-506b55da1bc4-v1.mp3) | 3.50秒 |
| 追问2 | 你还可以邀请谁一起玩？ | speak.S016.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S016.followup2.v1-6c1014a7c635-v1.mp3) | 2.78秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 想一想，在屋里你喜欢玩什么？ |
| 提示2（文字） | 你可以用什么东西玩？ |
| 提示3（家长示范） | 家长按需示范：“我可以在家搭积木。”再邀请孩子用自己的话说。 |

#### 家长指导

先听孩子自己的想法，活动不限于图中；独自玩也可以。追问按意愿选用，不要求逐字复述；重听不自动算提示，记录实际线索与示范。

参考表达（不是唯一答案）：

- 我可以在家搭积木
- 我想画画
- 我可以自己看绘本

观察要点：

- 是否表达适合室内情境的活动；不要求固定句式
- 追问可选；记录额外提示或示范，不按速度判断

<a id="course-51"></a>

### S017

**朋友不开心，你可以说什么？** · 说一说 · 教学 · L4 · 题型 question\_answer · 题目版本 v2

训练目标：尝试用自己的话关心、询问或支持朋友。

题干：朋友不开心，你可以说什么？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 朋友不开心，你可以说什么？ | speak.S017.scene.v2 | [查看图片](./public/assets/demo/s017-scene-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 朋友不开心，你可以说什么？ | speak.S017.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S017.prompt.v1-02e1a7a6af96-v1.mp3) | 4.40秒 |
| 追问1 | 你可以怎样问问朋友？ | speak.S017.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S017.followup1.v1-46e519a7b6ba-v1.mp3) | 3.50秒 |
| 追问2 | 朋友想安静一会儿时可以怎么办？ | speak.S017.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S017.followup2.v1-88057f24f3c0-v1.mp3) | 5.30秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看朋友的表情，想想你想对朋友说什么。 |
| 提示2（文字） | 你可以问问朋友，还是告诉朋友你愿意怎么陪伴？ |
| 提示3（家长示范） | 家长按需示范：“你怎么了？我可以陪你。”再邀请孩子用自己的话说。 |

#### 家长指导

先倾听孩子的表达，追问可选，不要求逐字复述。朋友想安静时尊重其意愿，不强迫拥抱或陪伴；记录实际提示和示范。

参考表达（不是唯一答案）：

- 你还好吗？
- 你想让我陪你吗？
- 你先安静一会儿。

观察要点：

- 是否尝试关心、询问或表达支持，不要求猜出原因
- 观察实际帮助；不按语速或句长判断

<a id="course-52"></a>

### S018

**如果没听懂别人说的话，你可以怎么说？** · 说一说 · 教学 · L4 · 题型 question\_answer · 题目版本 v2

训练目标：想想怎样请对方帮助你听懂。

题干：如果没听懂别人说的话，你可以怎么说？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 如果没听懂别人说的话，你可以怎么说？ | speak.S018.scene.v1 | [查看图片](./public/assets/demo/s018-scene-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 如果没听懂别人说的话，你可以怎么说？ | speak.S018.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S018.prompt.v1-trimmed-782ce39ce7ef.mp3) | 4.35秒 |
| 追问1 | 你还可以怎样请对方解释？ | speak.S018.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S018.followup1.v1-6c8dd472c53f-v1.mp3) | 4.58秒 |
| 追问2 | 听明白以后你想怎么回应？ | speak.S018.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S018.followup2.v1-1a7d9fdc38a8-v1.mp3) | 3.78秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 想想怎样请对方帮助你听懂 |
| 提示2（文字） | 想想你希望对方再做什么 |
| 提示3（家长示范） | 家长按需示范：“请再说一次。”再邀请孩子用自己的话说。 |

#### 家长指导

先让孩子按原任务自由表达，原任务自带追问不自动算额外帮助；按需提供额外线索，完整示范后记录示范。示例仅供参考，不要求逐字一致。

参考表达（不是唯一答案）：

- 请再说一次
- 能说慢一点吗

观察要点：

- 基础目标：想想怎样请对方帮助你听懂
- 拓展追问按孩子意愿进行；记录实际额外提示和示范

<a id="course-53"></a>

### S019

**加入小朋友的游戏** · 说一说 · 教学 · L3 · 题型 dialogue · 题目版本 v2

训练目标：先提出加入，再回应对方。

题干：我们来聊一聊：加入小朋友的游戏。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 加入小朋友的游戏 | speak.S019.scene.v1 | [查看图片](./public/assets/demo/s019-scene-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 我们来聊一聊：加入小朋友的游戏。 | speak.S019.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S019.prompt.v1-7eef6cb4f8ab-v1.mp3) | 4.80秒 |
| 追问1 | 你想加入他们玩什么？ | speak.S019.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S019.followup1.v1-e8ff9d1cec93-v1.mp3) | 4.00秒 |
| 追问2 | 他们回答后你可以说什么？ | speak.S019.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S019.followup2.v1-a2b2b6411ea0-v1.mp3) | 4.50秒 |
| 对话第1回合（系统） | 我们正在一起玩。 | speak.S019.turn1.v1 | [试听MP3](./public/assets/demo-audio/speak.S019.turn1.v1-f810083cc1b1-v1.mp3) | 2.08秒 |
| 对话第3回合（系统） | 好呀，你想怎么玩？ | speak.S019.turn3.v1 | [试听MP3](./public/assets/demo-audio/speak.S019.turn3.v1-99a77c9feb1e-v1.mp3) | 2.78秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 你想和他们一起做什么？ |
| 提示2（文字） | 你可以问问他们能不能一起玩，也可以说其他玩法。 |
| 提示3（家长示范） | 家长按需示范：“我可以和你们一起玩吗？”再邀请孩子用自己的话说。 |
| 儿童回合2表达意图 | 主动加入 |
| 儿童回合2参考表达 | 我可以和你们一起玩吗？ |
| 儿童回合4表达意图 | 回应对方或提出自己的想法 |

#### 家长指导

先听孩子在两次儿童回合的表达，不代答；固定台词和追问按需使用，不要求逐字复述。按实际额外帮助记录提示或示范。孩子可提出其他玩法；如果不想加入或继续，尊重并结束，不假装孩子已经请求。

参考表达（不是唯一答案）：

- 我可以一起玩吗
- 我想和你们搭积木

观察要点：

- 基础目标：先提出加入，再回应对方；观察两次儿童回合
- 拓展追问按孩子意愿进行；记录实际额外提示和示范

<a id="course-54"></a>

### S020

**想借别人的玩具** · 说一说 · 教学 · L3 · 题型 dialogue · 题目版本 v2

训练目标：先提出借用，再回应对方。

题干：我们来聊一聊：想借别人的玩具。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 想借别人的玩具 | speak.S020.scene.v1 | [查看图片](./public/assets/demo/s020-scene-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 我们来聊一聊：想借别人的玩具。 | speak.S020.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S020.prompt.v1-958457210f8a-v1.mp3) | 4.50秒 |
| 追问1 | 如果朋友还想玩一会儿，你可以怎么说？ | speak.S020.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S020.followup1.v1-97e53aeb0dae-v1.mp3) | 7.00秒 |
| 追问2 | 你等待时还想做什么？ | speak.S020.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S020.followup2.v1-e275232cb489-v1.mp3) | 3.08秒 |
| 对话第1回合（系统） | 我正在玩这辆小汽车。 | speak.S020.turn1.v1 | [试听MP3](./public/assets/demo-audio/speak.S020.turn1.v1-d0fb4179cf90-v1.mp3) | 3.00秒 |
| 对话第3回合（系统） | 我还想玩一会儿，你愿意等一下吗？ | speak.S020.turn3.v1 | [试听MP3](./public/assets/demo-audio/speak.S020.turn3.v1-f5945d573605-v1.mp3) | 5.00秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 先提出借用，再回应对方 |
| 提示2（文字） | 想想怎样说出自己的想法 |
| 提示3（家长示范） | 家长按需示范：“我可以等你玩好再玩吗。”再邀请孩子用自己的话说。 |
| 儿童回合2表达意图 | 礼貌请求 |
| 儿童回合2参考表达 | 我可以玩一下这个吗？ |
| 儿童回合4表达意图 | 回应对方或提出自己的想法 |

#### 家长指导

先让孩子按原任务自由表达，原任务自带追问不自动算额外帮助；按需提供额外线索，完整示范后记录示范。示例仅供参考，不要求逐字一致。 等待孩子完成两次回合；不代答，允许合理回应或休息。

参考表达（不是唯一答案）：

- 我可以等你玩好再玩吗
- 我先玩别的

观察要点：

- 基础目标：先提出借用，再回应对方；观察两次儿童回合
- 拓展追问按孩子意愿进行；记录实际额外提示和示范

<a id="course-55"></a>

### S021

**等待玩具** · 说一说 · 教学 · L3 · 题型 dialogue · 题目版本 v2

训练目标：先表达轮流想法，再回应对方。

题干：我们来聊一聊：等待玩具。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 等待玩具 | speak.S021.scene.v1 | [查看图片](./public/assets/demo/s021-scene-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 我们来聊一聊：等待玩具。 | speak.S021.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S021.prompt.v1-88695fdca127-v1.mp3) | 4.50秒 |
| 追问1 | 等朋友玩完后你想怎样轮流？ | speak.S021.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S021.followup1.v1-f183448c4c30-v1.mp3) | 4.58秒 |
| 追问2 | 等待的时候可以做什么？ | speak.S021.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S021.followup2.v1-520b457b0207-v1.mp3) | 4.00秒 |
| 对话第1回合（系统） | 我还在玩这个玩具。 | speak.S021.turn1.v1 | [试听MP3](./public/assets/demo-audio/speak.S021.turn1.v1-6c617526511c-v1.mp3) | 3.50秒 |
| 对话第3回合（系统） | 我玩完后告诉你，好吗？ | speak.S021.turn3.v1 | [试听MP3](./public/assets/demo-audio/speak.S021.turn3.v1-4c9f10fd6ec6-v1.mp3) | 3.50秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 先表达轮流想法，再回应对方 |
| 提示2（文字） | 想想如何知道什么时候轮到自己 |
| 提示3（家长示范） | 家长按需示范：“你玩完告诉我好吗。”再邀请孩子用自己的话说。 |
| 儿童回合2表达意图 | 等待与轮流 |
| 儿童回合2参考表达 | 你玩完可以告诉我吗？ |
| 儿童回合4表达意图 | 回应对方或提出自己的想法 |

#### 家长指导

等待孩子在两次儿童回合各自表达，不代答；固定台词和可选追问不要求逐字复述。按实际额外帮助记录提示或示范，尊重孩子休息或跳过。不强迫等待或实际分享，允许提出其他合理安排。

参考表达（不是唯一答案）：

- 你玩完告诉我好吗
- 好，我等一会儿

观察要点：

- 基础目标：先表达轮流想法，再回应对方；观察两次儿童回合
- 拓展追问按孩子意愿进行；记录实际额外提示和示范

<a id="course-56"></a>

### S022

**两人都想玩** · 说一说 · 教学 · L3 · 题型 dialogue · 题目版本 v2

训练目标：先提出商量，再回应对方。

题干：我们来聊一聊：两人都想玩。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 两人都想玩 | speak.S022.scene.v1 | [查看图片](./public/assets/demo/s022-scene-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 我们来聊一聊：两人都想玩。 | speak.S022.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S022.prompt.v1-fcb6195f3c9d-v1.mp3) | 4.30秒 |
| 追问1 | 你们还可以商量什么玩法？ | speak.S022.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S022.followup1.v1-5a8eff517052-v1.mp3) | 3.78秒 |
| 追问2 | 轮到朋友时你可以做什么？ | speak.S022.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S022.followup2.v1-91ff8f88def1-v1.mp3) | 4.50秒 |
| 对话第1回合（系统） | 我们都想玩这个玩具。 | speak.S022.turn1.v1 | [试听MP3](./public/assets/demo-audio/speak.S022.turn1.v1-a3e5dcab750f-v1.mp3) | 3.78秒 |
| 对话第3回合（系统） | 我们可以怎么安排？ | speak.S022.turn3.v1 | [试听MP3](./public/assets/demo-audio/speak.S022.turn3.v1-ea140d6a602c-v1.mp3) | 2.50秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 你想和朋友商量什么？ |
| 提示2（文字） | 你可以问问朋友的想法，也可以说说你的主意。 |
| 提示3（家长示范） | 家长按需示范：“我们可以轮流玩吗？”再邀请孩子用自己的话说。 |
| 儿童回合2表达意图 | 协商 |
| 儿童回合2参考表达 | 我们可以轮流玩吗？ |
| 儿童回合4表达意图 | 回应对方或提出自己的想法 |

#### 家长指导

先听孩子在两次儿童回合的表达，不代答；固定台词和追问按需使用，不要求逐字复述。按实际额外帮助记录提示或示范。允许一起玩、轮流或其他合理方案，不强迫等待或分享；只有选择轮流时才使用关于轮到朋友的追问。

参考表达（不是唯一答案）：

- 我们可以轮流玩
- 你先玩，我等一下

观察要点：

- 基础目标：先提出商量，再回应对方；观察两次儿童回合
- 拓展追问按孩子意愿进行；记录实际额外提示和示范

<a id="course-57"></a>

### S023

**朋友摔倒** · 说一说 · 教学 · L3 · 题型 dialogue · 题目版本 v2

训练目标：先表达关心，再回应对方。

题干：我们来聊一聊：朋友摔倒。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 朋友摔倒 | speak.S023.scene.v1 | [查看图片](./public/assets/demo/s023-scene-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 我们来聊一聊：朋友摔倒。 | speak.S023.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S023.prompt.v1-ce0fa4e196a7-v1.mp3) | 3.70秒 |
| 追问1 | 你可以怎样关心朋友？ | speak.S023.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S023.followup1.v1-9b8c52f0dd4f-v1.mp3) | 3.40秒 |
| 追问2 | 需要帮助时可以找谁？ | speak.S023.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S023.followup2.v1-9beba387df0b-v1.mp3) | 3.58秒 |
| 对话第1回合（系统） | 朋友摔倒了。 | speak.S023.turn1.v1 | [试听MP3](./public/assets/demo-audio/speak.S023.turn1.v1-eaa9007275e0-v1.mp3) | 1.70秒 |
| 对话第3回合（系统） | 谢谢你关心，我们可以找大人帮忙。 | speak.S023.turn3.v1 | [试听MP3](./public/assets/demo-audio/speak.S023.turn3.v1-958bb222e98e-v1.mp3) | 5.68秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 先表达关心，再回应对方 |
| 提示2（文字） | 想想可以向谁求助 |
| 提示3（家长示范） | 家长按需示范：“你还好吗。”再邀请孩子用自己的话说。 |
| 儿童回合2表达意图 | 关心与求助 |
| 儿童回合2参考表达 | 你还好吗？我去叫老师 |
| 儿童回合4表达意图 | 回应对方或提出自己的想法 |

#### 家长指导

等待孩子在两次儿童回合各自表达，不代答；固定台词和可选追问不要求逐字复述。按实际额外帮助记录提示或示范，尊重孩子休息或跳过。不要求孩子处理伤情、扶起或移动朋友，可向大人求助。

参考表达（不是唯一答案）：

- 你还好吗
- 我们去找大人帮忙

观察要点：

- 基础目标：先表达关心，再回应对方；观察两次儿童回合
- 拓展追问按孩子意愿进行；记录实际额外提示和示范

<a id="course-58"></a>

### S024

**和朋友聊天** · 说一说 · 教学 · L3 · 题型 dialogue · 题目版本 v2

训练目标：先提一个游戏问题，再接对方的话。

题干：我们来聊一聊：和朋友聊天。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 和朋友聊天 | speak.S024.scene.v1 | [查看图片](./public/assets/demo/s024-scene-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 我们来聊一聊：和朋友聊天。 | speak.S024.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S024.prompt.v1-359141e95df2-v1.mp3) | 4.00秒 |
| 追问1 | 朋友回答后你想说什么？ | speak.S024.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S024.followup1.v1-4d291749a530-v1.mp3) | 3.70秒 |
| 追问2 | 你还想问朋友什么？ | speak.S024.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S024.followup2.v1-de45431f9e40-v1.mp3) | 3.50秒 |
| 对话第1回合（系统） | 我们来聊聊今天的游戏。 | speak.S024.turn1.v1 | [试听MP3](./public/assets/demo-audio/speak.S024.turn1.v1-1213ff522f78-v1.mp3) | 4.18秒 |
| 对话第3回合（系统） | 我喜欢搭积木，你呢？ | speak.S024.turn3.v1 | [试听MP3](./public/assets/demo-audio/speak.S024.turn3.v1-ded95707369e-v1.mp3) | 4.58秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 先提一个游戏问题，再接对方的话 |
| 提示2（文字） | 想想你想知道对方的什么 |
| 提示3（家长示范） | 家长按需示范：“你喜欢什么游戏。”再邀请孩子用自己的话说。 |
| 儿童回合2表达意图 | 主动提问 |
| 儿童回合2参考表达 | 你今天最喜欢玩什么？ |
| 儿童回合4表达意图 | 回应对方或提出自己的想法 |

#### 家长指导

等待孩子在两次儿童回合各自表达，不代答；固定台词和可选追问不要求逐字复述。按实际额外帮助记录提示或示范，尊重孩子休息或跳过。不要求双方喜好相同，孩子可以表达不同喜好或提问。

参考表达（不是唯一答案）：

- 你喜欢什么游戏
- 我也喜欢搭积木

观察要点：

- 基础目标：先提一个游戏问题，再接对方的话；观察两次儿童回合
- 拓展追问按孩子意愿进行；记录实际额外提示和示范

<a id="course-59"></a>

### SG001

**小狗追球** · 说一说 · 泛化 · L1 · 题型 picture\_description · 题目版本 v2

训练目标：用自己的话描述图片中的小狗和动作

题干：你看到了什么？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 小狗追球 | speak.S005.scene.v2 | [查看图片](./public/assets/demo/s005-scene-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 你看到了什么？ | speak.S001.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S001.prompt.v1-bfc9eb228b8c-v1.mp3) | 2.00秒 |
| 追问1 | 小狗在做什么？ | speak.S005.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S005.prompt.v1-74d2b27a020b-v1.mp3) | 2.28秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看图片里有什么。 |
| 提示2（文字） | 小狗在做什么？ |
| 提示3（家长示范） | 家长可以示范：小狗在追球。 |
| 泛化基础题 | S001 |

#### 家长指导

先听孩子自己说；对象和动作表达清楚即可，示例不是唯一答案。

参考表达（不是唯一答案）：

- 小狗在追球
- 狗狗跑着追球

观察要点：

- 是否说出对象和动作
- 记录额外提示和示范

<a id="course-60"></a>

### SG002

**换个场景说小狗在哪里跑** · 说一说 · 泛化 · L2 · 题型 sentence\_expansion · 题目版本 v1

训练目标：在小狗追球的新画面中，为小狗跑补充地点信息

题干：小狗在哪里跑？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 换个场景说小狗在哪里跑 | speak.S005.scene.v2 | [查看图片](./public/assets/demo/s005-scene-draft-v2-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 小狗在哪里跑？ | speak.S008.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.S008.prompt.v1-b06665a10b84-v1.mp3) | 2.78秒 |
| 追问1 | 小狗在哪里跑？ | speak.S008.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.S008.followup1.v1-ddc164217e48-v1.mp3) | 2.28秒 |
| 追问2 | 小狗为什么可能跑起来？ | speak.S008.followup2.v1 | [试听MP3](./public/assets/demo-audio/speak.S008.followup2.v1-3dcd5d450b2f-v1.mp3) | 4.18秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看小狗脚下是什么？ |
| 提示2（文字） | 指一指小狗脚下的地方，小狗在这里做什么？ |
| 提示3（家长示范） | 家长按需示范：“小狗在草地上跑。”再邀请孩子用自己的话说。 |
| 泛化基础题 | S008 |
| 基础句 | 小狗跑 |

#### 家长指导

沿用S008的L2地点扩展目标，只换成小狗追球的新画面。先让孩子围绕“小狗跑”补充地点，不额外要求说出追球原因；任务自带追问可选，额外线索和完整示范按实际帮助记录。

参考表达（不是唯一答案）：

- 小狗在草地上跑
- 小狗在草地上跑着追球
- 它在草地上跑

观察要点：

- 是否在原句中补充草地这一地点信息
- 说出追球可作为自然补充，不新增必答条件
- 记录实际额外提示和示范

<a id="course-61"></a>

### ST001

**洗手** · 讲故事 · 教学 · L2 · 题型 picture\_order · 题目版本 v3

训练目标：按合理顺序组织图片并尝试讲述故事

题干：请把图片排好，再讲一讲洗手。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 打开水龙头 | story.ST001.card1.v2 | [查看图片](./public/assets/demo/st001-girl-card1-gpt-v1.png) |
| 卡片 card2 | 打湿双手 | story.ST001.card2.v2 | [查看图片](./public/assets/demo/st001-girl-card2-gpt-v1.png) |
| 卡片 card3 | 涂洗手液搓手 | story.ST001.card3.v2 | [查看图片](./public/assets/demo/st001-girl-card3-gpt-v1.png) |
| 卡片 card4 | 冲洗、关水、擦干 | story.ST001.card4.v2 | [查看图片](./public/assets/demo/st001-girl-card4-gpt-v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把图片排好，再讲一讲洗手。 | story.ST001.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.ST001.prompt.v1-759ca45486ae-v1.mp3) | 4.50秒 |
| 示范故事 | 小朋友先打开水龙头，打湿双手，然后用洗手液搓手，最后冲洗、关水、擦干。 | story.ST001.model.v1 | [试听MP3](./public/assets/demo-audio/story.ST001.model.v1-be0968457500-v1.mp3) | 10.50秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 小朋友怎样洗手？先做了什么？ |
| 提示2（文字） | 涂洗手液后还要做什么？ |
| 提示3（家长示范） | 家长可以示范：小朋友先打开水龙头，打湿双手，然后用洗手液搓手，最后冲洗、关水、擦干。 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | card1 → card2 → card3 → card4 |

#### 家长指导

分别观察排序和讲述；示范不是唯一答案，不强制逐字复述。

参考表达（不是唯一答案）：

- 小朋友先打开水龙头，打湿双手，然后用洗手液搓手，最后冲洗、关水、擦干。

观察要点：

- 是否能表达故事涉及的人物和事件
- 是否能表达先后或相关原因
- 排序和讲述分别需要哪些帮助

<a id="course-62"></a>

### ST002

**种花** · 讲故事 · 教学 · L3 · 题型 picture\_order · 题目版本 v3

训练目标：按合理顺序排列“种花”图片并用自己的话讲述主线。

题干：请把图片排好，再讲一讲种花。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 准备花盆 | story.ST002.card1.v2 | [查看图片](./public/assets/demo/st002-plant-v2-1-comic-v1.jpg) |
| 卡片 card2 | 放入种子 | story.ST002.card2.v2 | [查看图片](./public/assets/demo/st002-plant-v2-2-comic-v1.jpg) |
| 卡片 card3 | 浇水 | story.ST002.card3.v2 | [查看图片](./public/assets/demo/st002-plant-v2-3-comic-v1.jpg) |
| 卡片 card4 | 种子发芽 | story.ST002.card4.v2 | [查看图片](./public/assets/demo/st002-plant-v2-4-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把图片排好，再讲一讲种花。 | story.ST002.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.ST002.prompt.v1-b0c884095d7b-v1.mp3) | 4.00秒 |
| 示范故事 | 小女孩先准备花盆，放入种子，然后浇水。过了一些日子，小芽长出来了。 | story.ST002.model.v1 | [试听MP3](./public/assets/demo-audio/story.ST002.model.v1-357495f54ae2-v1.mp3) | 10.00秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看“种花”中事情怎样开始。 |
| 提示2（文字） | 比较“放入种子”和其他画面的先后。 |
| 提示3（家长示范） | 家长可以示范：小女孩先准备花盆，放入种子，然后浇水。过了一些日子，小芽长出来了。 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | card1 → card2 → card3 → card4 |

#### 家长指导

先排序再邀请讲述，分别观察帮助程度，一组只结算一次；示范不是唯一答案，不要求逐字复述。

参考表达（不是唯一答案）：

- 小女孩先准备花盆，放入种子，然后浇水。过了一些日子，小芽长出来了。

观察要点：

- 排序是否表达“种花”的合理先后
- 讲述是否表达事件主线；分别记录排序、讲述的提示或示范

<a id="course-63"></a>

### ST003

**穿鞋出门** · 讲故事 · 教学 · L2 · 题型 picture\_order · 题目版本 v4

训练目标：按合理顺序排列“穿鞋出门”图片并用自己的话讲述主线。

题干：请把图片排好，再讲一讲穿鞋出门。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 准备鞋子 | story.ST003.card1.v2 | [查看图片](./public/assets/demo/st003-girl-card1-gpt-v1.png) |
| 卡片 card2 | 穿好鞋子 | story.ST003.card2.v2 | [查看图片](./public/assets/demo/st003-girl-card2-gpt-v1.png) |
| 卡片 card3 | 和家长一起出门 | story.ST003.card3.v2 | [查看图片](./public/assets/demo/st003-girl-card3-gpt-v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把图片排好，再讲一讲穿鞋出门。 | story.ST003.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.ST003.prompt.v1-70367727a6dc-v1.mp3) | 5.40秒 |
| 示范故事 | 小朋友先准备好鞋子，再把鞋穿好，最后和家长一起出门。 | story.ST003.model.v2 | [试听MP3](./public/assets/demo-audio/story.ST003.model.v2-6eb692be8baf-v1.mp3) | 8.18秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看“穿鞋出门”中事情怎样开始。 |
| 提示2（文字） | 比较“穿好鞋子”和其他画面的先后。 |
| 提示3（家长示范） | 家长可以示范：小朋友先准备好鞋子，再把鞋穿好，最后和家长一起出门。 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | card1 → card2 → card3 |

#### 家长指导

先排序再邀请讲述，分别观察帮助程度，一组只结算一次；示范不是唯一答案，不要求逐字复述。

参考表达（不是唯一答案）：

- 小朋友先准备好鞋子，再把鞋穿好，最后和家长一起出门。

观察要点：

- 排序是否表达“穿鞋出门”的合理先后
- 讲述是否表达事件主线；分别记录排序、讲述的提示或示范

<a id="course-64"></a>

### ST004

**画画** · 讲故事 · 教学 · L2 · 题型 picture\_order · 题目版本 v3

训练目标：按合理顺序排列“画画”图片并用自己的话讲述主线。

题干：请把图片排好，再讲一讲画画。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 准备纸笔 | story.ST004.card1.v2 | [查看图片](./public/assets/demo/st004-draft-v2-1-comic-v1.jpg) |
| 卡片 card2 | 画出小花 | story.ST004.card2.v2 | [查看图片](./public/assets/demo/st004-draft-v2-2-comic-v1.jpg) |
| 卡片 card3 | 涂上颜色 | story.ST004.card3.v2 | [查看图片](./public/assets/demo/st004-draft-v2-3-comic-v1.jpg) |
| 卡片 card4 | 展示画作 | story.ST004.card4.v2 | [查看图片](./public/assets/demo/st004-draft-v2-4-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把图片排好，再讲一讲画画。 | story.ST004.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.ST004.prompt.v1-b5fd9bc38902-v1.mp3) | 5.00秒 |
| 示范故事 | 她先准备纸笔，画了一朵小花，然后涂上颜色，最后给家人看。 | story.ST004.model.v1 | [试听MP3](./public/assets/demo-audio/story.ST004.model.v1-bd973010d9cc-v1.mp3) | 9.18秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看“画画”中事情怎样开始。 |
| 提示2（文字） | 比较“画出小花”和其他画面的先后。 |
| 提示3（家长示范） | 家长可以示范：她先准备纸笔，画了一朵小花，然后涂上颜色，最后给家人看。 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | card1 → card2 → card3 → card4 |

#### 家长指导

先排序再邀请讲述，分别观察帮助程度，一组只结算一次；示范不是唯一答案，不要求逐字复述。

参考表达（不是唯一答案）：

- 她先准备纸笔，画了一朵小花，然后涂上颜色，最后给家人看。

观察要点：

- 排序是否表达“画画”的合理先后
- 讲述是否表达事件主线；分别记录排序、讲述的提示或示范

<a id="course-65"></a>

### ST005

**准备点心** · 讲故事 · 教学 · L3 · 题型 picture\_order · 题目版本 v3

训练目标：按合理顺序排列“准备点心”图片并用自己的话讲述主线。

题干：请把图片排好，再讲一讲准备点心。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 洗手 | story.ST005.card1.v2 | [查看图片](./public/assets/demo/st005-draft-v2-1-comic-v1.jpg) |
| 卡片 card2 | 把点心放盘中 | story.ST005.card2.v2 | [查看图片](./public/assets/demo/st005-draft-v2-2-comic-v1.jpg) |
| 卡片 card3 | 坐好吃点心 | story.ST005.card3.v2 | [查看图片](./public/assets/demo/st005-draft-v2-3-comic-v1.jpg) |
| 卡片 card4 | 整理桌面 | story.ST005.card4.v2 | [查看图片](./public/assets/demo/st005-draft-v2-4-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把图片排好，再讲一讲准备点心。 | story.ST005.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.ST005.prompt.v1-7a4060867e42-v1.mp3) | 5.40秒 |
| 示范故事 | 小朋友先洗手，把点心放进盘子，坐好慢慢吃，最后整理桌面。 | story.ST005.model.v1 | [试听MP3](./public/assets/demo-audio/story.ST005.model.v1-1e56ea257ea4-v1.mp3) | 9.00秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看“准备点心”中事情怎样开始。 |
| 提示2（文字） | 比较“把点心放盘中”和其他画面的先后。 |
| 提示3（家长示范） | 家长可以示范：小朋友先洗手，把点心放进盘子，坐好慢慢吃，最后整理桌面。 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | card1 → card2 → card3 → card4 |

#### 家长指导

先排序再邀请讲述，分别观察帮助程度，一组只结算一次；示范不是唯一答案，不要求逐字复述。

参考表达（不是唯一答案）：

- 小朋友先洗手，把点心放进盘子，坐好慢慢吃，最后整理桌面。

观察要点：

- 排序是否表达“准备点心”的合理先后
- 讲述是否表达事件主线；分别记录排序、讲述的提示或示范

<a id="course-66"></a>

### ST006

**下雨带伞** · 讲故事 · 教学 · L3 · 题型 picture\_order · 题目版本 v3

训练目标：按合理顺序排列“下雨带伞”图片并用自己的话讲述主线。

题干：请把图片排好，再讲一讲下雨带伞。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 看见外面下雨 | story.ST006.card1.v2 | [查看图片](./public/assets/demo/st006-draft-v2-1-comic-v1.jpg) |
| 卡片 card2 | 拿好雨伞 | story.ST006.card2.v2 | [查看图片](./public/assets/demo/st006-draft-v2-2-comic-v1.jpg) |
| 卡片 card3 | 和家长撑伞出门 | story.ST006.card3.v2 | [查看图片](./public/assets/demo/st006-draft-v2-3-comic-v1.jpg) |
| 卡片 card4 | 到达后收伞 | story.ST006.card4.v2 | [查看图片](./public/assets/demo/st006-draft-v2-4-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把图片排好，再讲一讲下雨带伞。 | story.ST006.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.ST006.prompt.v1-b5e4633f3575-v1.mp3) | 5.50秒 |
| 示范故事 | 外面下雨了，小朋友拿好伞，和家长撑伞出门，到地方后把伞收好。 | story.ST006.model.v1 | [试听MP3](./public/assets/demo-audio/story.ST006.model.v1-92080e510c12-v1.mp3) | 9.38秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看“下雨带伞”中事情怎样开始。 |
| 提示2（文字） | 比较“拿好雨伞”和其他画面的先后。 |
| 提示3（家长示范） | 家长可以示范：外面下雨了，小朋友拿好伞，和家长撑伞出门，到地方后把伞收好。 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | card1 → card2 → card3 → card4 |

#### 家长指导

先排序再邀请讲述，分别观察帮助程度，一组只结算一次；示范不是唯一答案，不要求逐字复述。

参考表达（不是唯一答案）：

- 外面下雨了，小朋友拿好伞，和家长撑伞出门，到地方后把伞收好。

观察要点：

- 排序是否表达“下雨带伞”的合理先后
- 讲述是否表达事件主线；分别记录排序、讲述的提示或示范

<a id="course-67"></a>

### ST007

**寻找小球** · 讲故事 · 教学 · L3 · 题型 picture\_order · 题目版本 v3

训练目标：按合理顺序排列“寻找小球”图片并用自己的话讲述主线。

题干：请把图片排好，再讲一讲寻找小球。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 发现球不见了 | story.ST007.card1.v2 | [查看图片](./public/assets/demo/st007-draft-v2-1-comic-v1.jpg) |
| 卡片 card2 | 和家长一起寻找 | story.ST007.card2.v2 | [查看图片](./public/assets/demo/st007-draft-v2-2-comic-v1.jpg) |
| 卡片 card3 | 在椅子下发现球 | story.ST007.card3.v2 | [查看图片](./public/assets/demo/st007-draft-v2-3-comic-v1.jpg) |
| 卡片 card4 | 把球收好 | story.ST007.card4.v2 | [查看图片](./public/assets/demo/st007-draft-v2-4-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把图片排好，再讲一讲寻找小球。 | story.ST007.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.ST007.prompt.v1-383e9916c62d-v1.mp3) | 5.00秒 |
| 示范故事 | 小朋友找不到球，就和家长一起找，在椅子下面找到了，最后把球收好。 | story.ST007.model.v1 | [试听MP3](./public/assets/demo-audio/story.ST007.model.v1-b9332bdea11d-v1.mp3) | 9.80秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看“寻找小球”中事情怎样开始。 |
| 提示2（文字） | 比较“和家长一起寻找”和其他画面的先后。 |
| 提示3（家长示范） | 家长可以示范：小朋友找不到球，就和家长一起找，在椅子下面找到了，最后把球收好。 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | card1 → card2 → card3 → card4 |

#### 家长指导

先排序再邀请讲述，分别观察帮助程度，一组只结算一次；示范不是唯一答案，不要求逐字复述。

参考表达（不是唯一答案）：

- 小朋友找不到球，就和家长一起找，在椅子下面找到了，最后把球收好。

观察要点：

- 排序是否表达“寻找小球”的合理先后
- 讲述是否表达事件主线；分别记录排序、讲述的提示或示范

<a id="course-68"></a>

### ST008

**搭积木** · 讲故事 · 教学 · L3 · 题型 picture\_order · 题目版本 v3

训练目标：按合理顺序排列“搭积木”图片并用自己的话讲述主线。

题干：请把图片排好，再讲一讲搭积木。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 一起商量 | story.ST008.card1.v2 | [查看图片](./public/assets/demo/st008-draft-v2-1-comic-v1.jpg) |
| 卡片 card2 | 分工搭建 | story.ST008.card2.v2 | [查看图片](./public/assets/demo/st008-draft-v2-2-comic-v1.jpg) |
| 卡片 card3 | 共同调整 | story.ST008.card3.v2 | [查看图片](./public/assets/demo/st008-draft-v2-3-comic-v1.jpg) |
| 卡片 card4 | 欣赏城堡 | story.ST008.card4.v2 | [查看图片](./public/assets/demo/st008-draft-v2-4-comic-v2.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把图片排好，再讲一讲搭积木。 | story.ST008.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.ST008.prompt.v1-2fb1ba9318f5-v1.mp3) | 4.00秒 |
| 示范故事 | 两个朋友先商量搭城堡，然后分工搭建，发现不稳就一起调整，最后欣赏城堡。 | story.ST008.model.v1 | [试听MP3](./public/assets/demo-audio/story.ST008.model.v1-6b9d193a8776-v1.mp3) | 9.50秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看“搭积木”中事情怎样开始。 |
| 提示2（文字） | 比较“分工搭建”和其他画面的先后。 |
| 提示3（家长示范） | 家长可以示范：两个朋友先商量搭城堡，然后分工搭建，发现不稳就一起调整，最后欣赏城堡。 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | 结合画面判断合理顺序，允许其他合理安排。 |

#### 家长指导

先排序再邀请讲述，分别观察帮助程度，一组只结算一次；示范不是唯一答案，不要求逐字复述。 根据图意和孩子解释判断合理顺序，不强制唯一排列。

参考表达（不是唯一答案）：

- 两个朋友先商量搭城堡，然后分工搭建，发现不稳就一起调整，最后欣赏城堡。

观察要点：

- 排序是否表达“搭积木”的合理先后
- 讲述是否表达事件主线；分别记录排序、讲述的提示或示范

<a id="course-69"></a>

### ST009

**玩具轮流玩** · 讲故事 · 教学 · L4 · 题型 picture\_order · 题目版本 v3

训练目标：按合理顺序排列“玩具轮流玩”图片并用自己的话讲述主线。

题干：请把图片排好，再讲一讲玩具轮流玩。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 两人都想玩 | story.ST009.card1.v2 | [查看图片](./public/assets/demo/st009-draft-v2-1-comic-v1.jpg) |
| 卡片 card2 | 提出轮流建议 | story.ST009.card2.v2 | [查看图片](./public/assets/demo/st009-draft-v2-2-comic-v1.jpg) |
| 卡片 card3 | 一人玩另一人等待 | story.ST009.card3.v2 | [查看图片](./public/assets/demo/st009-draft-v2-3-comic-v1.jpg) |
| 卡片 card4 | 交换玩具 | story.ST009.card4.v2 | [查看图片](./public/assets/demo/st009-draft-v2-4-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把图片排好，再讲一讲玩具轮流玩。 | story.ST009.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.ST009.prompt.v1-57fddcbb4f24-v1.mp3) | 4.90秒 |
| 示范故事 | 两个人都想玩小汽车，就商量轮流玩，一个人先玩，过一会儿再交换。 | story.ST009.model.v1 | [试听MP3](./public/assets/demo-audio/story.ST009.model.v1-4119a952481e-v1.mp3) | 9.68秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看“玩具轮流玩”中事情怎样开始。 |
| 提示2（文字） | 比较“提出轮流建议”和其他画面的先后。 |
| 提示3（家长示范） | 家长可以示范：两个人都想玩小汽车，就商量轮流玩，一个人先玩，过一会儿再交换。 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | 结合画面判断合理顺序，允许其他合理安排。 |

#### 家长指导

先排序再邀请讲述，分别观察帮助程度，一组只结算一次；示范不是唯一答案，不要求逐字复述。 根据图意和孩子解释判断合理顺序，不强制唯一排列。

参考表达（不是唯一答案）：

- 两个人都想玩小汽车，就商量轮流玩，一个人先玩，过一会儿再交换。

观察要点：

- 排序是否表达“玩具轮流玩”的合理先后
- 讲述是否表达事件主线；分别记录排序、讲述的提示或示范

<a id="course-70"></a>

### ST010

**朋友不开心** · 讲故事 · 教学 · L4 · 题型 picture\_order · 题目版本 v3

训练目标：按合理顺序排列“朋友不开心”图片并用自己的话讲述主线。

题干：请把图片排好，再讲一讲朋友不开心。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 注意到朋友低落 | story.ST010.card1.v2 | [查看图片](./public/assets/demo/st010-draft-v2-1-comic-v1.jpg) |
| 卡片 card2 | 询问并听他说 | story.ST010.card2.v2 | [查看图片](./public/assets/demo/st010-draft-v2-2-comic-v1.jpg) |
| 卡片 card3 | 提供陪伴 | story.ST010.card3.v2 | [查看图片](./public/assets/demo/st010-draft-v2-3-comic-v1.jpg) |
| 卡片 card4 | 朋友表达感受 | story.ST010.card4.v2 | [查看图片](./public/assets/demo/st010-draft-v2-4-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把图片排好，再讲一讲朋友不开心。 | story.ST010.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.ST010.prompt.v1-5c5e8b9b03d3-v1.mp3) | 5.00秒 |
| 示范故事 | 小朋友看到朋友不开心，先问发生了什么，听朋友说，再问他需不需要陪伴。朋友又说了自己的感受。 | story.ST010.model.v2 | [试听MP3](./public/assets/demo-audio/story.ST010.model.v2-53248f1eab14-v1.mp3) | 14.30秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看“朋友不开心”中事情怎样开始。 |
| 提示2（文字） | 比较“询问并听他说”和其他画面的先后。 |
| 提示3（家长示范） | 家长可以示范：小朋友看到朋友不开心，先问发生了什么，听朋友说，再问他需不需要陪伴。朋友又说了自己的感受。 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | 结合画面判断合理顺序，允许其他合理安排。 |

#### 家长指导

先排序再邀请讲述，分别观察帮助程度，一组只结算一次；示范不是唯一答案，不要求逐字复述。 根据图意和孩子解释判断合理顺序，不强制唯一排列。 不要求朋友立刻开心或说明画面未显示的原因。

参考表达（不是唯一答案）：

- 小朋友看到朋友不开心，先问发生了什么，听朋友说，再问他需不需要陪伴。朋友又说了自己的感受。

观察要点：

- 排序是否表达“朋友不开心”的合理先后
- 讲述是否表达事件主线；分别记录排序、讲述的提示或示范

<a id="course-71"></a>

### ST011

**整理书包** · 讲故事 · 教学 · L3 · 题型 picture\_order · 题目版本 v3

训练目标：按合理顺序排列“整理书包”图片并用自己的话讲述主线。

题干：请把图片排好，再讲一讲整理书包。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 看今天需要的物品 | story.ST011.card1.v2 | [查看图片](./public/assets/demo/st011-draft-v2-1-comic-v1.jpg) |
| 卡片 card2 | 整理书本 | story.ST011.card2.v2 | [查看图片](./public/assets/demo/st011-draft-v2-2-comic-v2.jpg) |
| 卡片 card3 | 放好水杯 | story.ST011.card3.v2 | [查看图片](./public/assets/demo/st011-draft-v2-3-comic-v2.jpg) |
| 卡片 card4 | 检查并关好书包 | story.ST011.card4.v2 | [查看图片](./public/assets/demo/st011-draft-v2-4-comic-v2.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把图片排好，再讲一讲整理书包。 | story.ST011.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.ST011.prompt.v1-68c89e4d0a9d-v1.mp3) | 5.40秒 |
| 示范故事 | 小朋友先看看今天要带什么，把书本和水杯放好，最后检查书包并关好。 | story.ST011.model.v1 | [试听MP3](./public/assets/demo-audio/story.ST011.model.v1-94faacdbe48c-v1.mp3) | 10.60秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看“整理书包”中事情怎样开始。 |
| 提示2（文字） | 比较“整理书本”和其他画面的先后。 |
| 提示3（家长示范） | 家长可以示范：小朋友先看看今天要带什么，把书本和水杯放好，最后检查书包并关好。 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | 结合画面判断合理顺序，允许其他合理安排。 |

#### 家长指导

先排序再邀请讲述，分别观察帮助程度，一组只结算一次；示范不是唯一答案，不要求逐字复述。 根据图意和孩子解释判断合理顺序，不强制唯一排列。 书本和水杯可互换先后。

参考表达（不是唯一答案）：

- 小朋友先看看今天要带什么，把书本和水杯放好，最后检查书包并关好。

观察要点：

- 排序是否表达“整理书包”的合理先后
- 讲述是否表达事件主线；分别记录排序、讲述的提示或示范

<a id="course-72"></a>

### ST012

**分享一天** · 讲故事 · 教学 · L4 · 题型 picture\_order · 题目版本 v3

训练目标：按合理顺序排列“分享一天”图片并用自己的话讲述主线。

题干：请把图片排好，再讲一讲分享一天。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 早上和家长出门 | story.ST012.card1.v2 | [查看图片](./public/assets/demo/st012-draft-v2-1-comic-v1.jpg) |
| 卡片 card2 | 白天和朋友游戏 | story.ST012.card2.v2 | [查看图片](./public/assets/demo/st012-draft-v2-2-comic-v1.jpg) |
| 卡片 card3 | 晚上回家分享 | story.ST012.card3.v2 | [查看图片](./public/assets/demo/st012-draft-v2-3-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把图片排好，再讲一讲分享一天。 | story.ST012.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.ST012.prompt.v1-df3c81475578-v1.mp3) | 4.50秒 |
| 示范故事 | 早上小朋友和家长出门，白天和朋友玩游戏，晚上回家分享今天的事情。 | story.ST012.model.v1 | [试听MP3](./public/assets/demo-audio/story.ST012.model.v1-2367528a5caf-v1.mp3) | 9.50秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看“分享一天”中事情怎样开始。 |
| 提示2（文字） | 比较“白天和朋友游戏”和其他画面的先后。 |
| 提示3（家长示范） | 家长可以示范：早上小朋友和家长出门，白天和朋友玩游戏，晚上回家分享今天的事情。 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | card1 → card2 → card3 |

#### 家长指导

先排序再邀请讲述，分别观察帮助程度，一组只结算一次；示范不是唯一答案，不要求逐字复述。 可以讲虚构人物，不索取真实个人信息。

参考表达（不是唯一答案）：

- 早上小朋友和家长出门，白天和朋友玩游戏，晚上回家分享今天的事情。

观察要点：

- 排序是否表达“分享一天”的合理先后
- 讲述是否表达事件主线；分别记录排序、讲述的提示或示范

<a id="course-73"></a>

### STR001

**讲讲小朋友的一天** · 讲故事 · 教学 · L4 · 题型 story\_recall · 题目版本 v1

训练目标：看着按时间展示的图片，用自己的话讲述小朋友一天的主要事件。

题干：看着图片，讲一讲小朋友的一天。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 早上和家长出门 | story.ST012.card1.v2 | [查看图片](./public/assets/demo/st012-draft-v2-1-comic-v1.jpg) |
| 卡片 card2 | 白天和朋友游戏 | story.ST012.card2.v2 | [查看图片](./public/assets/demo/st012-draft-v2-2-comic-v1.jpg) |
| 卡片 card3 | 晚上回家分享 | story.ST012.card3.v2 | [查看图片](./public/assets/demo/st012-draft-v2-3-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 看着图片，讲一讲小朋友的一天。 | story.STR001.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.STR001.prompt.v1-e9ec724eb011-v1.mp3) | 4.50秒 |
| 示范故事 | 早上小朋友和家长出门，白天和朋友玩游戏，晚上回家分享今天的事情。 | story.ST012.model.v1 | [试听MP3](./public/assets/demo-audio/story.ST012.model.v1-2367528a5caf-v1.mp3) | 9.50秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 早上发生了什么？ |
| 提示2（文字） | 后来呢？白天和晚上发生了什么？ |
| 提示3（家长示范） | 早上小朋友和家长出门，白天和朋友玩游戏，晚上回家分享今天的事情。 |
| 泛化基础题 | ST012 |

#### 家长指导

先邀请孩子自由讲述，按需提示或手动播放示范。家长根据讲述及实际帮助确认；不要求排序、逐字复述或提供个人信息。孩子不想讲时可选择暂未完成。

参考表达（不是唯一答案）：

- 早上出门，白天玩，晚上给家人讲。
- 小朋友先和家长出门，后来跟朋友玩，回家分享今天的事。

观察要点：

- 是否表达一天中的主要事件及先后
- 是否需要连接提示或完整示范
- 表达方式可以不同，不按字数或语速判断

<a id="course-74"></a>

### LX501

**整理积木再交给妈妈** · 听一听 · 教学 · L5 · 题型 instruction\_parent\_confirm · 题目版本 v1

训练目标：综合物品、颜色或对象、位置与接收者信息，完成两个连续的安全动作；没听清时可请求重述

题干：请先把蓝色积木放在盒子旁边，再把红色积木交给妈妈。如果没听清，可以请我再说一遍。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 整理积木再交给妈妈 | listen.LX501.scene.v1 | [查看图片](./public/assets/coverage-2026-11-15/listen.LX501.scene.v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请先把蓝色积木放在盒子旁边，再把红色积木交给妈妈。如果没听清，可以请我再说一遍。 | listen.LX501.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.LX501.prompt.v1-841483d397e1-v1.mp3) | 14.30秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 先听一听有哪两个动作。 |
| 提示2（文字） | 留意第一个物品放在哪里，第二个交给谁。 |
| 提示3（家长示范） | 家长按需分别示范：把蓝色积木放在盒子旁边；把红色积木交给妈妈。然后请孩子再试；示范后不记独立完成。 |
| 动作1 | 把蓝色积木放在盒子旁边 |
| 动作2 | 把红色积木交给妈妈 |

#### 家长指导

先让孩子按原任务独立尝试；原任务中的问题不算额外提示。额外线索和完整示范按实际帮助记录；不要求逐字复述，不依据速度判断能力，可重听、跳过或休息。 使用安全、大小合适的玩具和空塑料杯，成人在旁陪伴；先说明实际物品叫法，不用陌生词增加难度。系统不自动识别真实动作。

观察要点：

- 两个动作是否包含要求的对象和位置或接收者
- 重听或请求重述不自动算提示
- 不额外要求主动请求重述或固定句式

<a id="course-75"></a>

### LG501

**整理小熊再交给爸爸** · 听一听 · 泛化 · L5 · 题型 instruction\_parent\_confirm · 题目版本 v1

训练目标：综合物品、颜色或对象、位置与接收者信息，完成两个连续的安全动作；没听清时可请求重述

题干：请先把小熊放在椅子旁边，再把杯子交给爸爸。如果没听清，可以请我再说一遍。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 整理小熊再交给爸爸 | listen.LG501.scene.v1 | [查看图片](./public/assets/coverage-2026-11-15/listen.LG501.scene.v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请先把小熊放在椅子旁边，再把杯子交给爸爸。如果没听清，可以请我再说一遍。 | listen.LG501.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.LG501.prompt.v1-2f164fcb5635-v1.mp3) | 12.30秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 先听一听有哪两个动作。 |
| 提示2（文字） | 留意第一个物品放在哪里，第二个交给谁。 |
| 提示3（家长示范） | 家长按需分别示范：把小熊放在椅子旁边；把杯子交给爸爸。然后请孩子再试；示范后不记独立完成。 |
| 泛化基础题 | LX501 |
| 动作1 | 把小熊放在椅子旁边 |
| 动作2 | 把杯子交给爸爸 |

#### 家长指导

先让孩子按原任务独立尝试；原任务中的问题不算额外提示。额外线索和完整示范按实际帮助记录；不要求逐字复述，不依据速度判断能力，可重听、跳过或休息。 使用安全、大小合适的玩具和空塑料杯，成人在旁陪伴；先说明实际物品叫法，不用陌生词增加难度。系统不自动识别真实动作。

观察要点：

- 两个动作是否包含要求的对象和位置或接收者
- 重听或请求重述不自动算提示
- 不额外要求主动请求重述或固定句式

<a id="course-76"></a>

### SX501

**商量一起画画** · 说一说 · 教学 · L5 · 题型 dialogue · 题目版本 v1

训练目标：围绕共同活动表达需要、听取不同想法，再提出可以实行的安排

题干：我们来商量怎样一起画画。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 商量一起画画 | speak.SX501.scene.v1 | [查看图片](./public/assets/coverage-2026-11-15/speak.SX501.scene.v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 我们来商量怎样一起画画。 | speak.SX501.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.SX501.prompt.v1-8ae3c10f02b8-v1.mp3) | 3.50秒 |
| 对话第1回合（系统） | 这里只有一盒彩笔，我们都想用。 | speak.SX501.turn1.v1 | [试听MP3](./public/assets/demo-audio/speak.SX501.turn1.v1-8f5eb6748ee7-v1.mp3) | 3.78秒 |
| 对话第3回合（系统） | 我想先用红色，你还想用什么颜色？ | speak.SX501.turn3.v1 | [试听MP3](./public/assets/demo-audio/speak.SX501.turn3.v1-9b401cc49362-v1.mp3) | 5.90秒 |
| 对话第5回合（系统） | 如果我们想用同一种颜色，可以怎么安排？ | speak.SX501.turn5.v1 | [试听MP3](./public/assets/demo-audio/speak.SX501.turn5.v1-07fcf29312c7-v1.mp3) | 7.90秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 先说说你自己的想法。 |
| 提示2（文字） | 听听对方想用什么，再说说怎样安排。 |
| 提示3（家长示范） | 家长可以示范：我们可以先各选一支，用完再换。。示例只是一种安排，再邀请孩子自己表达。 |
| 儿童回合2表达意图 | 表达自己想怎样使用彩笔 |
| 儿童回合2参考表达 | 我们可以先各选一支，用完再换。 |
| 儿童回合4表达意图 | 回应对方选色并表达自己的选择 |
| 儿童回合6表达意图 | 针对同色需求提出安排 |

#### 家长指导

先让孩子按原任务独立尝试；原任务中的问题不算额外提示。额外线索和完整示范按实际帮助记录；不要求逐字复述，不依据速度判断能力，可重听、跳过或休息。 家长扮演图中同伴，给足每次儿童回合；可商量轮流、一起用、换材料或暂不参加，不强迫分享。固定回应不表示系统理解了孩子的实际话语。

参考表达（不是唯一答案）：

- 我们可以先各选一支，用完再换。
- 你先用红色，我等一下，也可以先用别的颜色。

观察要点：

- 是否表达自己的需要
- 是否回应对方的具体意思
- 是否提出可实行的安排；不要求固定礼貌词或必须让出物品

<a id="course-77"></a>

### SG501

**商量一起玩橡皮泥** · 说一说 · 泛化 · L5 · 题型 dialogue · 题目版本 v1

训练目标：围绕共同活动表达需要、听取不同想法，再提出可以实行的安排

题干：我们来商量怎样一起玩橡皮泥。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 商量一起玩橡皮泥 | speak.SG501.scene.v1 | [查看图片](./public/assets/coverage-2026-11-15/speak.SG501.scene.v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 我们来商量怎样一起玩橡皮泥。 | speak.SG501.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.SG501.prompt.v1-e3a4da6d595e-v1.mp3) | 4.40秒 |
| 对话第1回合（系统） | 这里只有一盒橡皮泥，我们都想用。 | speak.SG501.turn1.v1 | [试听MP3](./public/assets/demo-audio/speak.SG501.turn1.v1-72781a1ae01c-v1.mp3) | 4.50秒 |
| 对话第3回合（系统） | 我想先用小兔模具，你还想用哪个？ | speak.SG501.turn3.v1 | [试听MP3](./public/assets/demo-audio/speak.SG501.turn3.v1-4f0553732cd3-v1.mp3) | 5.90秒 |
| 对话第5回合（系统） | 如果我们想用同一个模具，可以怎么安排？ | speak.SG501.turn5.v1 | [试听MP3](./public/assets/demo-audio/speak.SG501.turn5.v1-3dc99b6776a1-v1.mp3) | 6.80秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 先说说你自己的想法。 |
| 提示2（文字） | 听听对方想用什么，再说说怎样安排。 |
| 提示3（家长示范） | 家长可以示范：我们可以先各用一个模具，用完再交换。。示例只是一种安排，再邀请孩子自己表达。 |
| 泛化基础题 | SX501 |
| 儿童回合2表达意图 | 表达自己想怎样一起使用材料 |
| 儿童回合2参考表达 | 我们可以先各用一个模具，用完再交换。 |
| 儿童回合4表达意图 | 回应同伴并表达选择 |
| 儿童回合6表达意图 | 针对同一模具的需求提出安排 |

#### 家长指导

先让孩子按原任务独立尝试；原任务中的问题不算额外提示。额外线索和完整示范按实际帮助记录；不要求逐字复述，不依据速度判断能力，可重听、跳过或休息。 家长扮演图中同伴，给足每次儿童回合；可商量轮流、一起用、换材料或暂不参加，不强迫分享。固定回应不表示系统理解了孩子的实际话语。

参考表达（不是唯一答案）：

- 我们可以先各用一个模具，用完再交换。
- 你先用小兔的，我先用小鱼的。

观察要点：

- 是否表达自己的需要
- 是否回应对方的具体意思
- 是否提出可实行的安排；不要求固定礼貌词或必须让出物品

<a id="course-78"></a>

### STX501

**野餐遇到小雨** · 讲故事 · 教学 · L5 · 题型 picture\_order · 题目版本 v1

训练目标：联系起因、遇到的问题、办法和结果讲述完整事件

题干：请把图片排好，讲讲野餐时遇到小雨，大家怎样想办法。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 家长和小朋友铺好野餐垫准备野餐 | story.STX501.card1.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STX501.card1.v1.png) |
| 卡片 card2 | 开始落小雨，大家看到野餐垫被淋湿 | story.STX501.card2.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STX501.card2.v1.png) |
| 卡片 card3 | 小朋友指向近旁的有顶凉亭，和家长商量去避雨 | story.STX501.card3.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STX501.card3.v1.png) |
| 卡片 card4 | 全家把物品带进凉亭，在屋顶下休息 | story.STX501.card4.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STX501.card4.v1.png) |
| 卡片 card5 | 雨停后全家收好物品，和家长一起回家 | story.STX501.card5.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STX501.card5.v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把图片排好，讲讲野餐时遇到小雨，大家怎样想办法。 | story.STX501.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.STX501.prompt.v1-18ec86e2c8c0-v1.mp3) | 9.80秒 |
| 示范故事 | 小朋友和家长准备野餐，忽然下起小雨。小朋友提议去旁边的凉亭，大家带好物品一起去避雨。等雨停了，他们收好东西，一起回家。 | story.STX501.model.v1 | [试听MP3](./public/assets/demo-audio/story.STX501.model.v1-79ad42aed91b-v1.mp3) | 17.00秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看开始发生了什么。 |
| 提示2（文字） | 后来发生了什么，和前面的事情有什么关系？ |
| 提示3（家长示范） | 家长可以按需用题目的参考故事示范，再请孩子用自己的话讲；不要求逐字相同。 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | card1 → card2 → card3 → card4 → card5 |

#### 家长指导

先让孩子按原任务独立尝试；原任务中的问题不算额外提示。额外线索和完整示范按实际帮助记录；不要求逐字复述，不依据速度判断能力，可重听、跳过或休息。 不做真实淋雨或雷雨模拟；图中家长始终同行。讲出问题、一个合理办法和结果即可，允许讨论其他安全办法，示范不是唯一方案。

参考表达（不是唯一答案）：

- 他们想野餐，可是下雨了，就一起去亭子里等雨停，最后回家了。

观察要点：

- 排序和讲述分别需要什么帮助
- 是否讲出本题主要事件；不以句子长短或速度判断能力

<a id="course-79"></a>

### STG501

**出门发现忘带水杯** · 讲故事 · 泛化 · L5 · 题型 picture\_order · 题目版本 v1

训练目标：在不同生活场景中联系问题、表达求助、解决办法和结果

题干：请把图片排好，讲讲出门发现没带水杯时，大家怎样想办法。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 小朋友和爸爸背好书包走到家门口 | story.STG501.card1.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STG501.card1.v1.png) |
| 卡片 card2 | 小朋友查看书包里空着的水杯位置，发现没带水杯 | story.STG501.card2.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STG501.card2.v1.png) |
| 卡片 card3 | 小朋友告诉爸爸忘带水杯，爸爸蹲下来听 | story.STG501.card3.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STG501.card3.v1.png) |
| 卡片 card4 | 小朋友和爸爸一起回家，把空塑料水杯放进书包 | story.STG501.card4.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STG501.card4.v1.png) |
| 卡片 card5 | 小朋友检查书包，和爸爸再次出门 | story.STG501.card5.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STG501.card5.v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把图片排好，讲讲出门发现没带水杯时，大家怎样想办法。 | story.STG501.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.STG501.prompt.v1-26934d09e54a-v1.mp3) | 9.00秒 |
| 示范故事 | 小朋友和爸爸走到家门口，发现书包里没有水杯。他告诉爸爸，和爸爸一起回家拿好水杯，又检查了一次，然后一起出门。 | story.STG501.model.v1 | [试听MP3](./public/assets/demo-audio/story.STG501.model.v1-65e8801f19ad-v1.mp3) | 17.00秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看开始发生了什么。 |
| 提示2（文字） | 后来发生了什么，和前面的事情有什么关系？ |
| 提示3（家长示范） | 家长可以按需用题目的参考故事示范，再请孩子用自己的话讲；不要求逐字相同。 |
| 泛化基础题 | STX501 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | card1 → card2 → card3 → card4 → card5 |

#### 家长指导

先让孩子按原任务独立尝试；原任务中的问题不算额外提示。额外线索和完整示范按实际帮助记录；不要求逐字复述，不依据速度判断能力，可重听、跳过或休息。 不要求孩子独自外出或折返；爸爸全程陪伴。可以说忘了杯子、回去拿、检查后再走，不要求复述所有细节。

参考表达（不是唯一答案）：

- 忘带水杯了，先告诉爸爸，一起回家拿，再检查书包出门。

观察要点：

- 排序和讲述分别需要什么帮助
- 是否讲出本题主要事件；不以句子长短或速度判断能力

<a id="course-80"></a>

### STX101

**拿杯子喝水** · 讲故事 · 教学 · L1 · 题型 picture\_order · 题目版本 v1

训练目标：用两个直观事件练习先后，可用词组表达，不要求完整长句

题干：请把两张图片排好，讲讲拿杯子喝水。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 小朋友在桌边拿起装少量常温水的杯子 | story.STX101.card1.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STX101.card1.v1.png) |
| 卡片 card2 | 同一小朋友用同一杯子喝一小口水 | story.STX101.card2.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STX101.card2.v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把两张图片排好，讲讲拿杯子喝水。 | story.STX101.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.STX101.prompt.v1-0e48c5beddd2-v1.mp3) | 5.00秒 |
| 示范故事 | 小朋友拿起杯子，喝了一口水。 | story.STX101.model.v1 | [试听MP3](./public/assets/demo-audio/story.STX101.model.v1-35370be5b8ad-v1.mp3) | 4.00秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看开始发生了什么。 |
| 提示2（文字） | 后来发生了什么，和前面的事情有什么关系？ |
| 提示3（家长示范） | 家长可以按需用题目的参考故事示范，再请孩子用自己的话讲；不要求逐字相同。 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | card1 → card2 |

#### 家长指导

先让孩子按原任务独立尝试；原任务中的问题不算额外提示。额外线索和完整示范按实际帮助记录；不要求逐字复述，不依据速度判断能力，可重听、跳过或休息。

观察要点：

- 排序和讲述分别需要什么帮助
- 是否讲出本题主要事件；不以句子长短或速度判断能力

<a id="course-81"></a>

### STG101

**拿毛巾擦手** · 讲故事 · 泛化 · L1 · 题型 picture\_order · 题目版本 v1

训练目标：在新的两步生活场景中表达先拿取、后使用的顺序

题干：请把两张图片排好，讲讲拿毛巾擦手。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 小朋友洗完手，在毛巾架旁拿起一条小毛巾 | story.STG101.card1.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STG101.card1.v1.png) |
| 卡片 card2 | 同一小朋友用同一条毛巾擦干双手 | story.STG101.card2.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STG101.card2.v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把两张图片排好，讲讲拿毛巾擦手。 | story.STG101.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.STG101.prompt.v1-def642c0a847-v1.mp3) | 5.50秒 |
| 示范故事 | 小朋友拿起毛巾，擦干双手。 | story.STG101.model.v1 | [试听MP3](./public/assets/demo-audio/story.STG101.model.v1-6e736ddc6b44-v1.mp3) | 3.58秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看开始发生了什么。 |
| 提示2（文字） | 后来发生了什么，和前面的事情有什么关系？ |
| 提示3（家长示范） | 家长可以按需用题目的参考故事示范，再请孩子用自己的话讲；不要求逐字相同。 |
| 泛化基础题 | STX101 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | card1 → card2 |

#### 家长指导

先让孩子按原任务独立尝试；原任务中的问题不算额外提示。额外线索和完整示范按实际帮助记录；不要求逐字复述，不依据速度判断能力，可重听、跳过或休息。

观察要点：

- 排序和讲述分别需要什么帮助
- 是否讲出本题主要事件；不以句子长短或速度判断能力

<a id="course-82"></a>

### STG201

**整理玩具** · 讲故事 · 泛化 · L2 · 题型 picture\_order · 题目版本 v1

训练目标：在新的三步日常场景中排列准备、整理、完成的事件并讲述

题干：请把图片排好，再讲一讲整理玩具。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 小朋友把空玩具篮放到散落的安全大颗粒积木旁 | story.STG201.card1.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STG201.card1.v1.png) |
| 卡片 card2 | 小朋友把积木逐个放进同一玩具篮 | story.STG201.card2.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STG201.card2.v1.png) |
| 卡片 card3 | 小朋友把装好积木的篮子放回低矮收纳格 | story.STG201.card3.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STG201.card3.v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把图片排好，再讲一讲整理玩具。 | story.STG201.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.STG201.prompt.v1-60e30318654d-v1.mp3) | 6.30秒 |
| 示范故事 | 小朋友先拿来玩具篮，再把积木收进去，最后把篮子放回低矮的收纳格。 | story.STG201.model.v1 | [试听MP3](./public/assets/demo-audio/story.STG201.model.v1-24360cbea31c-v1.mp3) | 9.80秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看开始发生了什么。 |
| 提示2（文字） | 后来发生了什么，和前面的事情有什么关系？ |
| 提示3（家长示范） | 家长可以按需用题目的参考故事示范，再请孩子用自己的话讲；不要求逐字相同。 |
| 泛化基础题 | ST003 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | card1 → card2 → card3 |

#### 家长指导

先让孩子按原任务独立尝试；原任务中的问题不算额外提示。额外线索和完整示范按实际帮助记录；不要求逐字复述，不依据速度判断能力，可重听、跳过或休息。

观察要点：

- 排序和讲述分别需要什么帮助
- 是否讲出本题主要事件；不以句子长短或速度判断能力

<a id="course-83"></a>

### STG401

**画纸破了以后** · 讲故事 · 泛化 · L4 · 题型 picture\_order · 题目版本 v1

训练目标：在新的情绪场景中讲出发生的事情、倾听和尊重对方选择

题干：请把图片排好，讲讲朋友的画纸破了以后，大家怎样交流。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 朋友发现画纸破了，有些难过，小朋友走过来关心 | story.STG401.card1.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STG401.card1.v1.png) |
| 卡片 card2 | 小朋友先问朋友怎么了，朋友指着破纸说明 | story.STG401.card2.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STG401.card2.v1.png) |
| 卡片 card3 | 小朋友听朋友说完，指向一旁的新纸，询问是否想换一张 | story.STG401.card3.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STG401.card3.v1.png) |
| 卡片 card4 | 朋友表示想休息，两人在旁边安静坐一会儿，不强迫微笑 | story.STG401.card4.v1 | [查看图片](./public/assets/coverage-2026-11-15/story.STG401.card4.v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把图片排好，讲讲朋友的画纸破了以后，大家怎样交流。 | story.STG401.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.STG401.prompt.v1-1f13d4435556-v1.mp3) | 6.50秒 |
| 示范故事 | 朋友的画纸破了，她有些难过。小朋友先问她怎么了，认真听她说，再问她想不想一起换张纸。朋友说想先休息一下，小朋友答应陪她坐一会儿。 | story.STG401.model.v1 | [试听MP3](./public/assets/demo-audio/story.STG401.model.v1-226cbcb6eff5-v1.mp3) | 20.20秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 看看开始发生了什么。 |
| 提示2（文字） | 后来发生了什么，和前面的事情有什么关系？ |
| 提示3（家长示范） | 家长可以按需用题目的参考故事示范，再请孩子用自己的话讲；不要求逐字相同。 |
| 泛化基础题 | ST010 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | card1 → card2 → card3 → card4 |

#### 家长指导

先让孩子按原任务独立尝试；原任务中的问题不算额外提示。额外线索和完整示范按实际帮助记录；不要求逐字复述，不依据速度判断能力，可重听、跳过或休息。 朋友可以暂时难过、想休息或拒绝一起画，不以马上开心作为完成条件；不要求孩子负责改变朋友情绪。

观察要点：

- 排序和讲述分别需要什么帮助
- 是否讲出本题主要事件；不以句子长短或速度判断能力

<a id="course-84"></a>

### LG301

**先拿小熊再放到椅上** · 听一听 · 泛化 · L3 · 题型 sequence\_select · 题目版本 v1

训练目标：听懂两个连续动作及其先后，在另一套熟悉玩具场景中选择完整顺序

题干：哪组图片和我说的一样？先拿小熊，再把小熊放在椅子上。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 第1幅 | 从低桌上拿起小熊 | listen.LG301.take.v1 | [查看图片](./public/assets/coverage-2026-11-15/listen.LG301.take.v1.png) |
| 选项 option1 第2幅 | 把小熊放在椅子上 | listen.LG301.chair.v1 | [查看图片](./public/assets/coverage-2026-11-15/listen.LG301.chair.v1.png) |
| 选项 option2 第1幅 | 把小熊放在椅子上 | listen.LG301.chair.v1 | [查看图片](./public/assets/coverage-2026-11-15/listen.LG301.chair.v1.png) |
| 选项 option2 第2幅 | 从椅子上拿起小熊 | listen.LG301.takeChair.v1 | [查看图片](./public/assets/coverage-2026-11-15/listen.LG301.takeChair.v1.png) |
| 选项 option3 第1幅 | 从低桌上拿起小熊 | listen.LG301.take.v1 | [查看图片](./public/assets/coverage-2026-11-15/listen.LG301.take.v1.png) |
| 选项 option3 第2幅 | 拿着小熊没有放到椅子上 | listen.LG301.hold.v1 | [查看图片](./public/assets/coverage-2026-11-15/listen.LG301.hold.v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 哪组图片和我说的一样？先拿小熊，再把小熊放在椅子上。 | listen.LG301.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.LG301.prompt.v1-a5a2751ae096-v1.mp3) | 10.00秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 听一听先做哪件事。 |
| 提示2（文字） | 看看小熊先在哪里，后来放在哪里。 |
| 提示3（家长示范） | 家长按需示范：先从桌上拿小熊，再放在椅子上。 |
| 选项 option1 文案 | 先拿小熊再放到椅上 |
| 选项 option2 文案 | 先放到椅上再拿起 |
| 选项 option3 文案 | 拿起小熊后一直抱着 |
| 泛化基础题 | L019 |
| 接受的选项ID | option1 |

#### 家长指导

先让孩子按原任务独立尝试；原任务中的问题不算额外提示。额外线索和完整示范按实际帮助记录；不要求逐字复述，不依据速度判断能力，可重听、跳过或休息。

观察要点：

- 是否区分两个动作的先后
- 选整组图不代表已经执行真实动作

<a id="course-85"></a>

### LG401

**小狗口渴了** · 听一听 · 泛化 · L4 · 题型 picture\_select · 题目版本 v1

训练目标：联系口渴与喝水，在新的动物和需求场景中选择合理行为

题干：小狗口渴了，它可能会做什么？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 选项 option1 | 小狗喝水 | listen.LG401.option1.v1 | [查看图片](./public/assets/coverage-2026-11-15/listen.LG401.option1.v1.png) |
| 选项 option2 | 小狗睡觉 | listen.LG401.option2.v1 | [查看图片](./public/assets/coverage-2026-11-15/listen.LG401.option2.v1.png) |
| 选项 option3 | 小狗玩球 | listen.LG401.option3.v1 | [查看图片](./public/assets/coverage-2026-11-15/listen.LG401.option3.v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 小狗口渴了，它可能会做什么？ | listen.LG401.prompt.v1 | [试听MP3](./public/assets/demo-audio/listen.LG401.prompt.v1-f2f8131ebe1d-v1.mp3) | 4.80秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 想一想口渴的时候需要什么。 |
| 提示2（文字） | 看看哪张图能帮助小狗解渴。 |
| 提示3（家长示范） | 家长按需指着喝水图说：小狗口渴了，可以喝水。 |
| 选项 option1 文案 | 小狗喝水 |
| 选项 option2 文案 | 小狗睡觉 |
| 选项 option3 文案 | 小狗玩球 |
| 泛化基础题 | L026 |
| 接受的选项ID | option1 |

#### 家长指导

先让孩子按原任务独立尝试；原任务中的问题不算额外提示。额外线索和完整示范按实际帮助记录；不要求逐字复述，不依据速度判断能力，可重听、跳过或休息。

观察要点：

- 是否联系口渴与喝水
- 其他合理做法可讨论，机器只反馈预设图片选择

<a id="course-86"></a>

### SG301

**借用朋友的积木** · 说一说 · 泛化 · L3 · 题型 dialogue · 题目版本 v1

训练目标：在新玩具场景中提出借用并回应对方

题干：我们来聊一聊：想借别人的积木。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 借用朋友的积木 | speak.SG301.scene.v1 | [查看图片](./public/assets/coverage-2026-11-15/speak.SG301.scene.v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 我们来聊一聊：想借别人的积木。 | speak.SG301.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.SG301.prompt.v1-79f30fa5aa40-v1.mp3) | 4.00秒 |
| 对话第1回合（系统） | 我正在玩这些积木。 | speak.SG301.turn1.v1 | [试听MP3](./public/assets/demo-audio/speak.SG301.turn1.v1-b5092e189b00-v1.mp3) | 3.58秒 |
| 对话第3回合（系统） | 我还想玩一会儿，你愿意等一下吗？ | speak.SG301.turn3.v1 | [试听MP3](./public/assets/demo-audio/speak.SG301.turn3.v1-f5945d573605-v1.mp3) | 5.00秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 先说说你自己的想法。 |
| 提示2（文字） | 听听对方想用什么，再说说怎样安排。 |
| 提示3（家长示范） | 家长可以示范：你玩完以后可以借给我吗？。示例只是一种安排，再邀请孩子自己表达。 |
| 泛化基础题 | S020 |
| 儿童回合2表达意图 | 提出借用的想法 |
| 儿童回合2参考表达 | 你玩完以后可以借给我吗？ |
| 儿童回合4表达意图 | 回应对方，表达愿意等待或其他合理安排 |

#### 家长指导

先让孩子按原任务独立尝试；原任务中的问题不算额外提示。额外线索和完整示范按实际帮助记录；不要求逐字复述，不依据速度判断能力，可重听、跳过或休息。 家长扮演图中同伴，给足每次儿童回合；可商量轮流、一起用、换材料或暂不参加，不强迫分享。固定回应不表示系统理解了孩子的实际话语。

参考表达（不是唯一答案）：

- 你玩完以后可以借给我吗？
- 那我先玩别的。

观察要点：

- 是否表达自己的需要
- 是否回应对方的具体意思
- 是否提出可实行的安排；不要求固定礼貌词或必须让出物品

<a id="course-87"></a>

### SG401

**没听清要拿哪支画笔** · 说一说 · 泛化 · L4 · 题型 question\_answer · 题目版本 v1

训练目标：在新的画画场景中表达没有听清并请求对方补充或重说

题干：如果没有听清要拿哪支画笔，你可以怎么问？

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 场景图 | 没听清要拿哪支画笔 | speak.SG401.scene.v1 | [查看图片](./public/assets/coverage-2026-11-15/speak.SG401.scene.v1.png) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 如果没有听清要拿哪支画笔，你可以怎么问？ | speak.SG401.prompt.v1 | [试听MP3](./public/assets/demo-audio/speak.SG401.prompt.v1-2fee05536174-v1.mp3) | 7.00秒 |
| 追问1 | 对方再说清楚以后，你可以怎么回应？ | speak.SG401.followup1.v1 | [试听MP3](./public/assets/demo-audio/speak.SG401.followup1.v1-83288a72c302-v1.mp3) | 7.50秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 你还需要知道什么才好拿画笔？ |
| 提示2（文字） | 可以请对方说清颜色，或者再说一遍。 |
| 提示3（家长示范） | 家长按需示范：我没听清，请再说一遍要哪支画笔。 |
| 泛化基础题 | S018 |

#### 家长指导

先让孩子按原任务独立尝试；原任务中的问题不算额外提示。额外线索和完整示范按实际帮助记录；不要求逐字复述，不依据速度判断能力，可重听、跳过或休息。

参考表达（不是唯一答案）：

- 你要哪种颜色的？
- 我没有听清，可以再说一遍吗？

观察要点：

- 是否表达未听清或请求澄清
- 不强制固定句式，不故意制造刺耳或含混声音

<a id="course-88"></a>

### STG001

**种菜苗** · 讲故事 · 泛化 · L3 · 题型 picture\_order · 题目版本 v2

训练目标：按事件先后排列种菜苗的图片并尝试讲述

题干：请把图片排好，再讲一讲种菜苗。

#### 图片对应

| 用途 | 画面说明 | imageKey | 文件 |
|---|---|---|---|
| 卡片 card1 | 准备菜地 | story.STG001.card1.v1 | [查看图片](./public/assets/demo/stg001-garden-1-comic-v1.jpg) |
| 卡片 card2 | 播下种子 | story.STG001.card2.v1 | [查看图片](./public/assets/demo/stg001-garden-2-comic-v1.jpg) |
| 卡片 card3 | 给菜地浇水 | story.STG001.card3.v1 | [查看图片](./public/assets/demo/stg001-garden-3-comic-v1.jpg) |
| 卡片 card4 | 许多天后长出菜苗 | story.STG001.card4.v1 | [查看图片](./public/assets/demo/stg001-garden-4-comic-v1.jpg) |

#### 音频与逐字文案

| 用途 | 朗读原文 | audioKey | 文件 | 时长 |
|---|---|---|---|---|
| 题干 | 请把图片排好，再讲一讲种菜苗。 | story.STG001.prompt.v1 | [试听MP3](./public/assets/demo-audio/story.STG001.prompt.v1-6a1688c21e3a-v1.mp3) | 4.30秒 |
| 示范故事 | 小朋友先准备菜地，再播下种子，然后浇水。过了一些日子，菜苗长出来了。 | story.STG001.model.v1 | [试听MP3](./public/assets/demo-audio/story.STG001.model.v1-1e32400b81f1-v1.mp3) | 9.80秒 |

#### 提示与其他训练文案

| 用途 | 原文 |
|---|---|
| 提示1（文字） | 开始种菜之前准备了什么？ |
| 提示2（文字） | 浇水以后，菜苗马上就长出来了吗？ |
| 提示3（家长示范） | 家长可以示范：小朋友先准备菜地，再播下种子，然后浇水。过了一些日子，菜苗长出来了。 |
| 泛化基础题 | ST002 |
| 复述提示 | 请用自己的话讲讲这个故事。 |
| 排序规则 | card1 → card2 → card3 → card4 |

#### 家长指导

分别观察排序和讲述；示范仅供参考，整组完成一次结算。

参考表达（不是唯一答案）：

- 先准备菜地，再播种、浇水，过了些日子长出小苗。

观察要点：

- 是否表达主要事件及先后
- 排序和讲述分别需要哪些帮助
