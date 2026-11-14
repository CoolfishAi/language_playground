# 语言小乐园：角色设定与人物 UI 库

## 1. 默认人物

用户已确认：儿童人物默认使用 **女孩**。当前标准人物为 6 岁小女孩，ID 为 `child-girl`；除非具体题目或用户明确指定其他人物，后续新生成的儿童主角沿用她。她是课程中的儿童，不等同于项目吉祥物“小兔芽芽”。

| 项目 | 固定设定 |
|---|---|
| 年龄与形象 | 6 岁女孩，儿童比例、自然表情，不成人化 |
| 发型 | 深棕色双低马尾、薄荷绿发圈、轻薄刘海 |
| 面部 | 温暖棕色眼睛、圆润面部、自然红润脸颊 |
| 服装 | 薄荷绿短袖，奶油色领口和袖边，蜜桃色短裤 |
| 鞋子 | 奶油色运动鞋 |
| 风格 | 精美温暖的儿童漫画绘本；柔和水粉/纸张质感，干净棕色轮廓，奶油、薄荷、蜜桃与浅蓝色系 |
| 画面 | 主体大且清楚，背景简洁，手机上也能辨认动作；无文字、水印、序号或答案标记 |

标准形象：

![默认小女孩](public/assets/characters/child-girl-v1.png)

当前图由内置 image_gen 工具生成，按本轮用户要求用于草稿演示。工具未返回可核实的精确模型版本，因此不标称 GPT-image2.6，也不代表正式素材审核通过。原有正式素材审核要求继续适用。

## 2. 文件与入口

- 人物 UI 库：运行应用后访问 `/demo/library`。
- 角色清单：[content/characters/catalog.json](content/characters/catalog.json)。记录默认人物、年龄、性别、外观与各姿态的路径、尺寸和客观描述。
- 标准形象：`public/assets/characters/child-girl-v1.png`。
- 共用组件：[src/components/characters/index.tsx](src/components/characters/index.tsx)。
- 展示页面：[src/features/characters/library.tsx](src/features/characters/library.tsx)。
- 三模块演示：`/demo`；首页、模块页和结果页使用默认女孩组件，讲故事使用同一女孩的洗手分镜。
- 分镜的 SVG 来源、实际生成提示词、像素尺寸与 SHA-256：[content/demo/illustrations.json](content/demo/illustrations.json)。

## 3. UI 组件用法

```tsx
import { CharacterIllustration } from '@/components/characters';

// 不传人物参数，默认展示 6 岁女孩。
<CharacterIllustration />

// 使用同一人物的指定动作。
<CharacterIllustration pose="wash-soap" />

// 纯装饰位置避免重复朗读，图片仍保留布局尺寸。
<CharacterIllustration decorative className="w-48 h-auto" />
```

| pose | 展示内容 | 对应文件 |
|---|---|---|
| portrait | 标准人物全身像 | `child-girl-v1.png` |
| wash-start | 打开水龙头 | `st001-girl-card1-gpt-v1.png` |
| wash-wet | 打湿双手 | `st001-girl-card2-gpt-v1.png` |
| wash-soap | 搓手起泡 | `st001-girl-card3-gpt-v1.png` |
| wash-finish | 冲洗、关水、擦干 | `st001-girl-card4-gpt-v1.png` |
| jump-rope | 公园跳绳 | `l009-girl-jump-gpt-v1.png` |
| read-book | 公园看书 | `l009-girl-read-gpt-v1.png` |
| draw-picture | 公园画画 | `l009-girl-draw-gpt-v1.png` |
| shoes-ready | 准备鞋子 | `st003-girl-card1-gpt-v1.png` |
| shoes-on | 穿好鞋子 | `st003-girl-card2-gpt-v1.png` |
| go-out | 和妈妈出门 | `st003-girl-card3-gpt-v1.png` |

组件从角色清单读取真实路径与尺寸，使用 Next Image 选源及响应式尺寸，不在业务页面重复写人物文件路径。装饰图使用空 alt；教学图片使用描述动作的 alt，不把“正确答案”等提示塞进描述。保持图片比例和关键信息，不能为了布局裁去手、道具或发型。

## 4. 后续人物生成提示词

生成新动作时同时提供两类参考：标准女孩图用于锁定人物身份、发型、服装与画风；该题的 SVG 渲染图只用于锁定任务与动作。SVG 中原有男孩不应覆盖本轮默认女孩要求。

```text
请使用提供的标准女孩形象作为唯一人物身份参考，生成适合 6 岁儿童观看的精美漫画绘本插画。

固定人物：6 岁女孩，深棕色双低马尾、薄荷绿发圈和轻薄刘海，温暖棕色眼睛；薄荷绿短袖与奶油色领袖边、蜜桃色短裤、奶油色运动鞋。保持同一张脸、儿童比例、发型、服装与配色，不改变为男孩或其他年龄。

动作与情节：以本次提供的 SVG 参考和题目正文为准，只改变需要的动作、表情与场景，不增加无关人物、答案标记或新的训练目标。

画风：温暖的儿童漫画绘本，柔和水粉和纸张质感，清晰棕色轮廓，薄荷、蜜桃、奶油与浅蓝配色。主体大、背景简洁、动作和道具在手机尺寸也能辨认。

检查手指、手臂、道具、物体数量与接触关系；同一故事的环境和人物保持连续。不添加字幕、数字、文字、箭头、水印或品牌。不模仿真实儿童照片。
```

### 标准形象本次实际生成提示词

```text
Use case: illustration-story. Create a canonical reusable character reference illustration for a language-learning web app for 6-year-old children. Use the attached image ONLY as an art-style and palette reference; do NOT preserve the boy. The default child character MUST be a 6-year-old GIRL. Exactly one friendly East Asian little girl, dark brown shoulder-length hair in TWO LOW PIGTAILS with small mint hair ties, soft wispy bangs, warm brown eyes, rosy cheeks, natural small child's proportions, gentle curious smile. Mint-green short-sleeved T-shirt with simple cream trim, peach knee-length shorts and simple cream sneakers. Full body standing naturally facing front, both arms relaxed and all limbs intact, hands simple and plausible. No age-inappropriate styling or makeup. Beautiful soft hand-painted gouache children's picture-book comic art, gently textured warm ivory paper background, rounded clean brown outlines, sophisticated pastel mint/peach/cream palette, subtle soft shading; match the supplied illustration's rendering quality. Single centered character, large and clear, landscape 4:3 canvas with generous margins for reuse in UI. NO text, letters, numbers, labels, speech bubbles, logos, watermark, scenery, extra children, character-sheet panels or alternate poses.
```

## 5. 洗手故事连续性

四张图均使用标准女孩作身份参考，并沿用 SVG 中的动作目标。浴室固定为白色水盆、单个银色弯曲水龙头、左侧琥珀色洗手液瓶、右侧黄色毛巾、浅薄荷墙面和蜜桃色台面。

1. 打开水龙头：女孩手触开关，瞬间尚未出水。
2. 打湿双手：水只能从水龙头唯一出水口流到双手上；不能多出一根管道或第二个出水口。
3. 搓手：双手相搓并有泡泡，水龙头关闭；不能误画成按压洗手液瓶。
4. 最后一张采用三个清楚的小分格，从左到右表达冲洗、关水、擦干；不加序号和箭头。

分镜用于排序练习，顺序由儿童操作；小分格只表示最后一张图内部的连续动作。第 4 张在窄屏是否容易理解，仍需要实际儿童与家长观察，不能仅凭图片生成成功认定通过。

## 6. 维护与审核

- 新人物或新姿态先更新设定与清单，再复用组件；不在各模块分别生成不同长相的默认儿童。
- 重生成先保存版本化文件，检查身份、动作、手部、物品数量及跨图连续性；不静默覆盖已发布资源。
- 角色库、演示素材与正式题库的发布状态分开。当前演示题目仍是 draft，不新增假审核或正式音频。
- 历史 SVG 和旧制作稿保留为来源；本轮临时生成的男孩候选不接入女孩演示或 UI 库。
- 正式发布前继续进行内容与审美审核、儿童理解、手机/平板可辨性、无障碍描述及实际设备检查。

## 7. 家长角色与穿鞋故事

新增成年家长 ID `parent-mother`：深棕色低马尾，淡紫色长袖上衣、奶油色长裤、棕色平底鞋。保持成人比例，明显高于女孩。标准图为 `public/assets/characters/parent-mother-v1.png`，实际提示词和来源记录于 `content/characters/provenance.json`。

```tsx
<CharacterIllustration characterId="parent-mother" />
<CharacterIllustration pose="jump-rope" />
<CharacterIllustration pose="go-out" />
```

默认参数继续展示女孩。母亲角色仅用于需要成年陪伴者的情节，不改变题库中“家长”的中性文案，也不要求儿童把所有照顾者都称作妈妈。

穿鞋场景允许为动作需要脱鞋：第一张为袜子加地面一双鞋，第二张为双脚穿好同一双鞋，第三张穿鞋与成人牵手向门外走。保持薄荷墙、蜜桃地面、左侧木凳与右侧木门的大方向一致；不增加多余鞋子。最后一张人物朝外、背向室内，避免“进屋”和“出门”混淆。家居小装饰不是排序判断条件。

公园动作三图使用同一女孩；教学差异来自跳绳、阅读和画画，不能依赖服装颜色辨认答案。配套案例见 [content/demo/THEMES.md](content/demo/THEMES.md)。

## 8. 动物角色 UI 库

`/demo/library#animals` 提供动物分区，顶部“动物角色”链接支持键盘进入。复用训练中已有的 4 张 GPT-image 漫画，不重复生成或复制文件；实际生成提示词、SVG 来源与 SHA-256 继续保留于 [content/demo/illustrations.json](content/demo/illustrations.json)。

| characterId | 角色与固定特征 | pose | 原图与用途 |
|---|---|---|---|
| animal-cat | 橘色虎斑、奶油色口鼻与胸口、三角耳、细胡须 | portrait | `l001-cat-gpt-v1.png`，L001 动物辨认 |
| animal-cat | 同款橘色虎斑猫、闭眼蜷卧、浅蓝沙发 | sleeping | `s001-sleeping-cat-gpt-v1.png`，S001 看图表达 |
| animal-dog | 金棕色毛发、下垂耳、奶油色口鼻、翘起的尾巴 | portrait | `l001-dog-gpt-v1.png`，L001 动物辨认 |
| animal-rabbit | 奶油白毛色、长竖耳、粉色内耳、小鼻子 | portrait | `l001-rabbit-gpt-v1.png`，L001 动物辨认 |

```tsx
<CharacterIllustration characterId="animal-cat" />
<CharacterIllustration characterId="animal-cat" pose="sleeping" />
<CharacterIllustration characterId="animal-dog" />
<CharacterIllustration characterId="animal-rabbit" decorative />
```

所有动物图均为 1448×1086，完整保持 4:3 比例。教学图片使用描述动物与动作的 alt，纯装饰位置显式传 `decorative`。默认不传 `characterId` 时仍展示女孩；TypeScript 限制动物可用姿态，不能给小狗传入小猫的 sleeping 姿态。

课程动物小兔与吉祥物“小兔芽芽”分别维护，当前动物图不冒充已确认的吉祥物标准形象。动物 UI 库、题库与素材继续按草稿演示管理，正式审核与配音仍按原计划。

## 9. 家庭成员与幼儿园角色

家庭入口 `/demo/library#family`，幼儿园入口 `/demo/library#kindergarten`。角色事实按用户提供的信息记录；发型、衣着与表情属于可修改的漫画外观草稿，不代表真实人物肖像或已确认外貌。默认主角仍为 6 岁女孩，原有妈妈形象继续复用。

| characterId | 用户已提供的信息 | 尚未提供的信息 |
|---|---|---|
| family-sister | 姐姐，10 岁，小学五年级 | 姓名、性格与实际外貌 |
| family-father | 爸爸，38 岁，程序员 | 姓名、性格与实际外貌 |
| family-grandmother | 外婆，50 多岁，情商高，为人亲切 | 精确年龄、姓名与实际外貌 |
| family-brother | 哥哥，平时她叫他“尼尼”，小学一年级 | 年龄、正式姓名、性格与实际外貌 |
| family-grandfather | 外公，平时话不多，对孩子们很好 | 年龄、姓名、职业与实际外貌 |
| kindergarten-friend-a | 幼儿园同伴占位 A | 姓名、年龄、班级、性别、性格与实际外貌 |
| kindergarten-friend-b | 幼儿园同伴占位 B | 姓名、年龄、班级、性别、性格与实际外貌 |
| kindergarten-teacher | 幼儿园老师占位 | 姓名、年龄、班级、性别、性格与实际外貌 |

姐姐的“10 岁、五年级”按原信息保留，不自行按常见入学年龄改写年级。尼尼是日常称呼，不推断正式姓名或年龄；外婆保留“50 多岁”的范围，不虚填精确年龄。幼儿园暂用两位女孩同伴和一位成年女性教师的可替换造型，性别和身份细节均未确认；A/B 只是素材编号，不是姓名。后续资料补充后更新原 ID，避免因改名重复建立人物。

角色清单的 `facts` 保存已提供信息，`visualNotes` 保存外观设计，`detailsStatus` 为 `partial` 或 `pending`。幼儿园角色当前 `facts` 为空，UI 明示资料待补充；不为真实人物添加未经提供的性格、经历、兴趣或口头禅。

创作时保持外婆亲切、愿意倾听的表达，外公可以用温和行动体现关心；不把“话少”画成冷漠或严厉。爸爸的程序员职业可以通过电脑道具表达，不要求每次出现都在工作。姐姐与尼尼始终保持儿童比例，不成人化。这些是故事创作原则，不新增现实人物事实。

```tsx
<CharacterIllustration characterId="family-sister" />
<CharacterIllustration characterId="family-father" />
<CharacterIllustration characterId="family-grandmother" />
<CharacterIllustration characterId="family-brother" />
<CharacterIllustration characterId="family-grandfather" />
<CharacterIllustration characterId="kindergarten-friend-a" />
<CharacterIllustration characterId="kindergarten-friend-b" />
<CharacterIllustration characterId="kindergarten-teacher" />
```

八张标准图保存为 `public/assets/characters/<characterId>-v1.png`，由内置 image_gen 生成，以默认女孩和妈妈作为画风参考；精确模型版本未返回。实际完整提示词、参考图、尺寸与哈希保存在 [content/characters/provenance.json](content/characters/provenance.json) 的 `supportingCharacters` 中。当前均为草稿，未新增训练题或正式审核记录。

## 10. 家庭互动与全局插画

新增 5 张虚构活动示例：和姐姐共读、和尼尼搭积木、向爸爸描述图片、外婆倾听心情、和外公照顾植物。它们只用于看图聊天素材，不添加真实家庭经历、习惯或爱好，人物事实继续以第九节为准。入口为 `/demo/library#scenes`。

新增小兔芽芽标准图、欢迎、空态、击掌庆祝及准备游戏 5 张 UI 插画。芽芽是头顶两片绿芽的白兔，和课程动物小兔分别维护。欢迎和庆祝采用默认女孩搭配芽芽；奖励数量仍由真实训练记录显示，不绘入图片。入口为 `/demo/library#ui-art`。

共享组件为 `AppIllustration`，显式传入 `illustrationId`；用于装饰时传 `decorative`，不重复朗读。完整提示词、角色参考、文件路径和 SHA-256 保存于 `content/illustrations/library.json`，项目文件在 `public/assets/scenes/` 和 `public/assets/ui/`。这 10 张素材由内置 image_gen 生成并进行制作检查，继续保持 draft，尚未作为人工审批通过的正式素材发布。


## UI 设计板中的人物使用（2026-11-14）

本轮UI整板参考归档于 [design/README.md](design/README.md)。板内女孩和小兔仅作布局与风格示意，不替代本文件的标准人物，不直接作为新增角色素材发布。若整板中的发圈、发型、服装或比例发生漂移，工程素材仍以本文件的固定设定和审核后的标准图为准；不得从整板裁切后自动标记为正式角色。
