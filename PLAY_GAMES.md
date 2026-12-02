# 玩一玩 · 专注力小游戏

## 定位

“玩一玩”是儿童端新增的第四个栏目，专门放专注力小游戏。它不是第四个训练模块：不进入题库、不参与家长训练计划，也不使用训练引擎的答题与判分流程。

儿童入口：首页“今天想玩什么？”三张训练卡下方的“玩一玩”卡片。栏目首页列出全部小游戏，每个小游戏单独一页。

## 路由

| 路由 | 内容 |
|---|---|
| `/child/play` | 栏目首页，以统一游戏卡片列出全部已完成小游戏（三个小游戏 + 已接入选题），并保留游戏清单入口 |
| `/child/play/games` | 专注力游戏清单，顶部「现在就能玩」以同一套统一卡片列出全部已完成游戏，下方 30 项选题按方向筛选 |
| `/child/play/schulte` | 数字小侦探 |
| `/child/play/find` | 火眼金睛 |
| `/child/play/memory` | 记忆翻翻乐 |
| `/child/play/a1` | A1 冰块舒尔特 |
| `/child/play/a2` | A2 倒序舒尔特 |
| `/child/play/a3` | A3 残影舒尔特 |
| `/child/play/a4` | A4 数字划消 · 找 8 |
| `/child/play/a5` | A5 形近字划消 |
| `/child/play/a6` | A6 找不同 · 像素侦探 |
| `/child/play/b1` | B1 红绿灯 · 反应刹车 |
| `/child/play/b2` | B2 急刹车 · Stop-Signal |
| `/child/play/b3` | B3 萤火虫追踪 |
| `/child/play/b4` | B4 嘈杂教室 · 找目标 |
| `/child/play/b5` | B5 接住小球 · 视觉追踪 |
| `/child/play/c1` | C1 格子亮了 · 记忆矩阵 |
| `/child/play/c2` | C2 荷叶序列 · 青蛙跳 |
| `/child/play/c3` | C3 倒着跳 · 逆序复现 |
| `/child/play/c4` | C4 闪烁舒尔特 · 捕光 |
| `/child/play/c5` | C5 双流小侦探 · n-back |
| `/child/play/d1` | D1 色词大作战 · Stroop |
| `/child/play/e1` | E1 听数报数 · 数字捕获 |
| `/child/play/e2` | E2 听词做动作 · 规则反转 |
| `/child/play/e3` | E3 声音在哪里 · 听声辨位 |
| `/child/play/e4` | E4 节奏模仿 · 拍手复刻 |
| `/child/play/f1` | F1 限时拼图 · 碎片复原 |
| `/child/play/f2` | F2 迷宫寻宝 |
| `/child/play/f3` | F3 数字迷宫 · 按序通路 |
| `/child/play/f4` | F4 专注小树 · 番茄钟 |

未知 `gameId` 返回 404。

## 三个小游戏

### 数字小侦探（视觉搜索 · 顺序专注）

舒尔特方格玩法：3×3 找 1～9，4×4 找 1～16，5×5 找 1～25，按从小到大顺序点数字。点错不扣分，只提示“下一个是几”。三关完成即通关。

### 火眼金睛（选择性注意 · 观察比较）

4×4 图形格子，共六关：圆圈 ×3、星星 ×4、三角形 ×4、爱心 ×5、菱形 ×5、方块 ×6。点错会说出点到的是什么图形，不扣分。找齐当前目标进入下一关。

### 记忆翻翻乐（工作记忆 · 持续专注）

一次翻两张，图案相同则配对保留，不同则在短暂停留后盖回。道具使用系统 Emoji（动物、水果、星星等），四关分别为 3 对、4 对、6 对、8 对。全部配对即通关。动画关闭时，配错停留时间从 900ms 缩短到 400ms。

## 专注力游戏清单（30 项选题）

清单用于展示和挑选专注力训练小游戏，不是新增的第四个训练模块。每张卡片显示游戏名称、一句话玩法（简短介绍）、训练重点（主/次训练维度）、预计时长、适合场景，并标注方向分组与 P0/P1/P2 优先级。页面顶部「现在就能玩」与玩一玩首页共用同一套统一游戏卡片（`playableGameCards` 注册表 + `PlayGameCardView`），列出全部已完成游戏并链接到各自页面；下方 30 项选题可按六个训练方向筛选，筛选按钮用 `aria-pressed` 标明当前状态，结果数量实时播报。

统一卡片约定：玩一玩首页与清单页的游戏卡片共用 `src/features/play/game-card.tsx` 的 `PlayGameCardView` 与 `play.module.css` 的 `gameCard` 样式族——网格 `auto-fill, minmax(280px, 1fr)`、间距 24px、内边距 24px、圆角 `--radius-card`、阴影 `--shadow-card`（hover 加深）、封面区 96px、标题 26px、底部「开始玩 →」按钮；移动端单列内边距收窄为 16px。新增已完成游戏时只在 `src/config/play-games.ts` 登记卡片信息（标题、玩法、训练重点、时长、配色、路由、封面图案），首页与清单自动同步。

数据来自 `专注力小游戏选题清单_30项.xlsx` 的「选题清单」工作表：名称、玩法、训练维度、时长、方向分组和优先级按原文登记；原表没有「适合场景」字段，该项依据同表机制说明与备注整理为家庭使用建议，并在 JSON 的 `note` 中说明。来源表标注目标年龄为 6～12 岁小学生，与本项目儿童端 5～7 岁的定位不同，清单仅作选题展示，不改变现有题目与训练计划。已实现选题在卡片上显示「开始玩 →」，未实现的选题不提供虚假入口。

## 按提示词逐项开发的选题游戏

开发提示词来自 `专注力小游戏选题清单_30项 (2).xlsx` 的「开发提示词」工作表。按用户要求按表格顺序逐个开发（A2→A6→B1→B2→B3→B4→B5→C1→C2→C3→…→F4），每个游戏实现并完成全量回归后提交 git，再继续下一个；已接入的选题在清单卡片上显示「开始玩 →」，路由见 `src/config/focus-game-catalog.ts` 的 `focusGameRoutes`。

### A1 冰块舒尔特（`/child/play/a1`）

- 游戏目标：在无序数字冰块中按 1→N 顺序完成视觉搜索，同时保持“下一个数”的顺序。
- 核心玩法：默认 5×5；从第一次点击开始计时，点完最后一个数字停止；点对变绿并轻微弹跳，点错扣 0.5 秒并给出提示与视觉抖动，不中断本局；成绩 = 完成秒数 + 点错次数。
- 操作方式：说明页点「开始找数字」进入；点击数字格；可点「中途退出」；结束后可「再玩一次」或返回玩一玩。键盘可聚焦每个格子，状态用 `role="status"` 播报。
- 基本界面：说明页含 3×3 示意图和规则；游戏页含关卡/进度/用时/点错、冰面质感网格、下一个数字提示；结果页含用时、点错、成绩和鼓励语。
- 必要逻辑：可调参数集中在 `ICE_SCHULTE_CONFIG`，支持 URL 覆盖（`size` / `distractors` / `limit` / `penalty` / `unlock8=1`）；8×8 需显式解锁；最近三局正确率 >90% 升一档、<60% 降一档，并在 `window.__telemetry` 记录 start/level_up/level_down/end/exit；结束或退出写入本地 `tt_a1` 并在控制台输出汇总。
- 与提示词的技术约束差异：不交付独立 `index.html`，而是按本项目规范实现为复用共享组件的 React 页面；不引入任何外部依赖或第三方追踪；本地汇总不写训练记录表、不发星星。要求 10 秒的阅读时间改为可自行停留的说明页，不强制等待。

### A2 倒序舒尔特（`/child/play/a2`）

- 游戏目标：在舒尔特方格上完成规则切换——从大到小、先偶后奇交替，训练任务切换与顺序保持。
- 核心玩法：默认 5×5、6 轮，每 3 轮换一次规则；每轮开始有 1.5 秒规则横幅，横幅期间不接收点击；点错闪烁并累计，不结束本轮；成绩 = 用时 + 点错次数 + 换规则次数。
- 操作方式：说明页点「开始闯关」；按当前规则点完所有数字自动进入下一轮；可「中途退出」；结果页可「再玩一次」或返回玩一玩。格子有行列 `aria-label`，状态用 `role="status"` 播报。
- 基本界面：说明页含 3×3 逆序示意图；游戏页含轮次/规则/用时/点错/换规则数、规则横幅、进度条与数字网格；结果页含四项统计和鼓励语。
- 必要逻辑：参数集中在 `REVERSE_SCHULTE_CONFIG`，URL 覆盖 `size` / `rounds` / `switchEvery` / `banner` / `limit`；自适应沿用最近三局正确率 >90% 升档、<60% 降档；`window.__telemetry` 记录 start/level_up/level_down/end/exit，结束或退出写入本地 `tt_a2` 并控制台汇总。
- 已知限制：提示词未说明“先偶后奇”的方向，本实现采用偶数降序后奇数降序；每轮换规则时清空已点状态并重新开始本轮点击，总用时持续累计作为成绩。不交付独立 `index.html`。

### A3 残影舒尔特（`/child/play/a3`）

- 游戏目标：在舒尔特方格上按 1→N 找数字，同时记住已点位置，训练空间工作记忆与抗干扰。
- 核心玩法：点过的数字在 200–800ms 内渐隐消失，需凭记忆确认已点位置；重复点已点位置或顺序不对各记一次错误，不中断本局；顶部常驻「已点 n/N」降低心理地图负荷；成绩 = 完成秒数 + 错误次数。
- 操作方式：说明页点「开始闯关」；按 1 到最后一个数字依次点击；可「中途退出」；结果页可「再玩一次」或返回玩一玩。格子有行列 `aria-label` 与已点标记，状态用 `role="status"` 播报。
- 基本界面：说明页含 3×3 数字示意图；游戏页含用时/错误/消失时长、已点计数、进度条与数字网格；结果页含用时、错误、已点、成绩和鼓励语。
- 必要逻辑：参数集中在 `AFTERIMAGE_SCHULTE_CONFIG`，URL 覆盖 `size` / `fade` / `gray` / `limit`；`fade` 钳制 200–800ms、`gray=1` 开低龄变灰档（数字保留并标 ✓，仍可点）；渐隐时长随档位 800→500→200ms、网格 5×5→7×7；自适应沿用最近三局正确率 >90% 升档、<60% 降档；`window.__telemetry` 记录 start/level_up/level_down/end/exit，结束或退出写本地 `tt_a3` 并控制台汇总。
- 已知限制：提示词未说明低龄档判定方式，本实现用 `gray=1` 手动开启；渐隐完成的格子保留可点击状态以便重复点击计错。不交付独立 `index.html`，10 秒说明页改为可自行停留。

### A4 数字划消 · 找 8（`/child/play/a4`）

- 游戏目标：在数字矩阵中圈出所有目标数字 8，区分形似的 6/9/0/3，训练持续性注意与视觉辨别。
- 核心玩法：8×8 起数字方阵；点选或按住手指滑动多选目标；漏划不提示，交卷后统一高亮；分别输出漏划数与误划数；成绩 = 漏划 + 误划（越小越好）。
- 操作方式：说明页点「开始找数字」；点选/划选格子；点「交卷看结果」；结果页可「再玩一次」或返回玩一玩。格子有 `aria-label` 与 `aria-pressed`，状态用 `role="status"` 播报。
- 基本界面：说明页含 3×3 目标/干扰示意图；游戏页含用时、已划数、数字方阵；结果页含用时、漏划、误划、成绩四项统计，并在方阵上用红虚线标漏划、黄虚线标误划、绿色标找对。
- 必要逻辑：参数集中在 `STROKE_CANCEL_CONFIG`，URL 覆盖 `size` / `ratio` / `limit`；网格 8×8→14×14，目标占比可调；自适应沿用最近三局正确率 >90% 升档、<60% 降档；`window.__telemetry` 记录 start/level_up/level_down/end/exit，结束或退出写本地 `tt_a4` 并控制台汇总。
- 已知限制：提示词要求单文件 `index.html`，本实现按项目规范用 React 页面 + 独立 CSS；限时到点自动交卷；交卷后高亮在结果页展示（游戏中不逐格提示）。

### A5 形近字划消（`/child/play/a5`）

- 游戏目标：在汉字串中圈出所有目标字，区分形近字，训练持续性注意与汉字视觉辨别。
- 核心玩法：默认三四年级字表「未」与干扰「末/木/体」；矩形网格 6×8→12×14；点选或滑动多选；判分口径与 A4 相同，分别统计漏划与误划；成绩 = 漏划 + 误划。
- 操作方式：说明页点「开始找字」；点选/划选汉字；点「交卷看结果」；结果页可「再玩一次」或返回玩一玩。汉字按钮有 `aria-label` 与 `aria-pressed`。
- 基本界面：说明页含目标/形近字示意图与年级标注；游戏页含用时、已划数、汉字方阵；结果页含四项统计并在方阵上分类高亮漏划/误划/找对。
- 必要逻辑：参数集中在 `HANZI_CANCEL_CONFIG`，URL 覆盖 `rows` / `cols` / `grade` / `ratio` / `limit`；字表按年级三档（g12/g34/g56）内置人工校验过的常见形近字对，不出现超纲字；自适应沿用最近三局正确率规则；`window.__telemetry` 五时机埋点，结束或退出写本地 `tt_a5` 并控制台汇总。
- 已知限制：字表为内置静态预校验数据，未接入语文老师在线审校流程；提示词要求单文件 `index.html`，本实现用 React 页面 + 独立 CSS。

### A6 找不同 · 像素侦探（`/child/play/a6`）

- 游戏目标：在两幅矢量图中找出所有不同之处，训练视觉辨别与细节观察。
- 核心玩法：左图为原图、右图藏着 3→10 处差异；点右图差异位置即标记星标，点错震动提示但不扣时；找出全部差异即过关；成绩 = 找出差异数/总数（全部找到为满分），用时与点错数单独展示。
- 操作方式：说明页点「开始找不同」；点击右图格子；可「中途退出」；结果页可「再玩一次」或返回玩一玩。格子有行列 `aria-label` 与找到标记，状态用 `role="status"` 播报。
- 基本界面：说明页含两组图形对比示意图（直观展示一处差异）；游戏页含关卡/进度/用时/点错、左右（移动上下）双图与差异星标；结果页含用时、找出数、点错、关数四项统计与鼓励语。
- 必要逻辑：参数集中在 `DIFF_DETECT_CONFIG`，URL 覆盖 `level` / `diff` / `limit` / `shake`；差异用程序化矢量图形（CSS clip-path 形状 + 配色）生成，类型含颜色 / 形状 / 增删 / 镜像，差异尺寸随档位缩小但点击热区恒 ≥48px；自适应沿用最近三局正确率 >90% 升档、<60% 降档；`window.__telemetry` 记录 start/level_up/level_down/end/exit，结束或退出写本地 `tt_a6` 并控制台汇总。
- 已知限制：提示词要求单文件 `index.html`，本实现用 React 页面 + 独立 CSS；差异位置通过程序化生成器植入，不做人工手绘；严格遵循 `prefers-reduced-motion` 时不播放震动动画。

### B1 红绿灯 · 反应刹车（`/child/play/b1`）

- 游戏目标：绿灯点「走」、红灯点「停」，在少数试次中压制已启动的反应，训练抑制控制与持续性注意（Go/No-Go 范式）。
- 核心玩法：刺激间隔 ISI 从 1200ms 逐级缩到 500ms、No-Go 比例 20%→40%；第 5 档引入反向灯（绿灯停、红灯走）；No-Go 误触触发「急刹」动画；分别输出虚警率与漏报率，虚警率为主指标。
- 操作方式：说明页点「开始反应刹车」；看灯点「走」或「停」，响应窗口内不点则按超时判定（Go 记漏报、No-Go 记正确抑制）；可「中途退出」；结果页可「再玩一次」或返回玩一玩。信号灯与按钮有可读标注，状态用 `role="status"` 播报。
- 基本界面：说明页含红黄绿三灯示意图；游戏页含档位/进度/用时/急刹次数、发光三灯箱与「走/停」大按钮；结果页含虚警率（主指标）、漏报率、用时、档位四项统计与鼓励语。
- 必要逻辑：参数集中在 `TRAFFIC_CONFIG`，URL 覆盖 `level` / `trials` / `interval` / `nogo` / `limit` / `stimulus` / `brake` / `reverse`；单局固定试次数（24→40）为主、60 秒限时兜底，单试次 = 800ms 响应窗口 + ISI，实测约 48–52 秒；No-Go 数量精确且连续 No-Go 不超过 2 次；`accuracy = 1 − 虚警率` 驱动最近三局 >90% 升档、<60% 降档（漏报率不参与升降档）；`window.__telemetry` 记录 start/level_up/level_down/end/exit，`misses` 字段填虚警次数，结束或退出写本地 `tt_b1` 并控制台汇总。
- 已知限制：反向灯只由最高档或 URL `reverse=1` 开启且整局恒定、中途不变规则；提示词要求单文件 `index.html`，本实现用 React 页面 + 独立 CSS；10 秒说明页改为可自行停留；严格遵循 `prefers-reduced-motion` 时不播放急刹动画。

### B2 急刹车 · Stop-Signal（`/child/play/b2`）

- 游戏目标：标准停止信号任务（Stop-Signal Task）。看到小车尽快点「冲」，若出现大红 X 则要立刻中止、忍住不点，训练抑制控制与反应速度。
- 核心玩法：急刹（stop）试次比例 25%→40%（Go 75%→60%）；SSD 从 250ms 起，成功抑制 +50ms、冲过头 −50ms（1-up-1-down，收敛到约 50% 成功率）；Go 命中率为主指标，stop 成功率与 SSRT 只展示不参与升降档。
- 操作方式：说明页点「开始急刹车」；Go 试次点「冲」，stop 试次 X 出现后忍住到窗口结束；X 出现前点算「抢跑」、X 出现后点算「冲过头」；可「中途退出」；结果页可「再玩一次」或返回玩一玩。状态用 `role="status"` 播报。
- 基本界面：说明页含道路+小车+大红 X 示意图；游戏页含档位/进度/用时/冲过头次数、道路小车与覆盖大红 X、单个「冲」大按钮；结果页含 Go 命中率（主指标）、成功抑制率、平均 Go 反应、平均 SSD、SSRT、用时、档位七项统计与鼓励语。
- 必要逻辑：参数集中在 `STOP_CONFIG`，URL 覆盖 `level` / `trials` / `isi` / `go` / `stopratio` / `limit` / `ssd` / `ssdstep` / `ssdmin` / `ssdmax` / `stopwait` / `brake`；单局固定试次数（24→40）为主、60 秒限时兜底；stop 数量精确且连续 stop 不超过 2 次，X 出现时机由运行时 SSD 决定（`performance.now()` 实测）；局内 SSD staircase 与跨局档位完全隔离；`accuracy = goHits / goTotal` 驱动最近三局 >90% 升档、<60% 降档；`window.__telemetry` 记录 start/level_up/level_down/end/exit，`misses` 字段填冲过头次数，结束或退出写本地 `tt_b2` 并控制台汇总。
- 已知限制：提示词「SSRT≈平均 SSD−平均 RT」符号疑似笔误（典型参数下为负值），本实现采用学术标准 `SSRT = 平均 Go RT − 平均 SSD`；25% 是起始档、Go 60% 是最高档；提示词要求单文件 `index.html`，本实现用 React 页面 + 独立 CSS；`performance.now()` 受浏览器帧率影响，结果页注明「浏览器计时，仅作趋势参考」；严格遵循 `prefers-reduced-motion` 时不播放动画。

### B3 萤火虫追踪（`/child/play/b3`）

- 游戏目标：多目标注意追踪（MOT）。多只萤火虫同色同速随机游走，持续追踪开局带光环的那一辆，训练注意分配与持续性注意。
- 核心玩法：1 只目标 + 3→10 只干扰物；目标光环 2 秒后消失，此后所有萤火虫外观完全一致；孩子用手指按住目标并跟着它移动，松手或离开目标超过 2 秒算一次脱离。主指标为追踪保持率。
- 操作方式：说明页点「开始追踪」；光环期记住目标，之后按住目标跟随；松开或跟丢超过 2 秒记一次脱离，重新按住可恢复；可「中途退出」；结果页可「再玩一次」或返回玩一玩。
- 基本界面：说明页含夜色草丛与带光环萤火虫示意图；游戏页含追踪进度、保持率、脱离次数、暗色追踪场与发光萤火虫；结果页含保持率（主指标）、脱离次数、有效追踪、用时、档位五项统计与鼓励语。
- 必要逻辑：参数集中在 `FIREFLY_CONFIG`，URL 覆盖 `level` / `limit` / `mark` / `speed` / `distractors` / `detach` / `wander` / `ramp` / `grab` / `autohold`；`requestAnimationFrame` 驱动运动并直接写 DOM `transform`（UI 每 100ms 节流刷新）；所有萤火虫速度模长恒等、四边反弹；`accuracy = keepMs / (keepMs + failMs + graceMs)` 驱动最近三局 >90% 升档、<60% 降档；宽限期计入分母但不算失败，持续脱离超过 2 秒才累加失败时长并记一次脱离；`window.__telemetry` 记录 start/level_up/level_down/end/exit，`misses` 填脱离次数，结束或退出写本地 `tt_b3` 并控制台汇总。
- 已知限制：提示词「目标数 1→4」与「按住其中一只」在触屏上冲突，按已确认决策简化为单目标按住，难度改用运动速度 + 干扰物数 + 光环时长三轴（提示词自述 6-8 岁多目标挫败感强）；`?autohold=1` 仅供 E2E 自动锁定目标，产品默认关闭；页面切到后台时暂停计时；提示词要求单文件 `index.html`，本实现用 React 页面 + 独立 CSS；`prefers-reduced-motion` 仅关闭装饰性光环动画，运动本身是核心玩法不可关闭。

### B4 嘈杂教室 · 找目标（`/child/play/b4`）

- 游戏目标：干扰物抑制（Distractor Interference）。在飘动图形与可选环境音的干扰下完成 A4 式数字划消，训练选择性注意与抗干扰。
- 核心玩法：8×8 数字方阵里找出所有 8；背景漂浮 2/6/12 个形近数字，相似度分低/中/高三档；漏划不提示，交卷后统一显示绿（对）、红虚线（漏）、黄虚线（误）。
- 操作方式：说明页点「开始找目标」；点选或按住划过格子；可点「开启环境音」，必须再点「确认开启」才发声，随时可关闭；可「中途退出」；结果页可「再玩一次」或返回清单。
- 基本界面：说明页含 3×3 干扰数字示意图；游戏页含漂浮数字层、方阵、用时/已划、相似数字提示、环境音开关与交卷；结果页含用时、漏划、误划、成绩四项统计与题板复盘。
- 必要逻辑：参数集中在 `CLASSROOM_CONFIG`，URL 覆盖 `level` / `size` / `ratio` / `limit` / `distractors` / `similarity`；三档干扰为 2/6/12 并分别配低/中/高相似数字池（高相似度用 6/9/0/3），覆盖对所有档位生效；`accuracy = correct / (correct + omissions + falseAlarms)` 驱动最近三局 >90% 升档、<60% 降档；`window.__telemetry` 记录 start/level_up/level_down/end/exit，`misses` 为漏划+误划，结束或退出写本地 `tt_b4` 并控制台汇总。
- 已知限制：环境音由 Web Audio 本地生成低通棕噪声，默认关闭且不支持 URL 参数开启，避免公共场合外放；开启需二次确认，结束/退出自动停止；提示词要求单文件 `index.html`，本实现用 React 页面 + 独立 CSS；窄屏下 8 列格子会横向滚动以保证 48px 热区；`prefers-reduced-motion` 只停止装饰性漂浮动画。

### B5 接住小球 · 视觉追踪（`/child/play/b5`）

- 游戏目标：视觉运动追踪。左右移动球拍接住下落小球，训练持续注意与手眼协调，适合做几乎不用读文字的新手引导。
- 核心玩法：手指横移或键盘左右方向键移动球拍；漏掉 3 个小球立即结束；每接 5 个球速 +10%、球径 −5%；三档速度 1.0/1.6/2.5 倍，最高档同时落下两球。主指标为接球率，综合成绩再加最长连击（上限 0.2）。
- 操作方式：说明页只有一张「球下落 + 球拍」示意图和一句引导；游戏页按住/移动场地即可移拍；可「中途退出」；结果页可「再玩一次」或返回清单。
- 基本界面：说明页含示意小球场；游戏页含下落球、圆角球拍、接住/漏掉/连击即时反馈；结果页含接球率、接住、漏掉、最长连击、综合成绩、用时六项统计与鼓励语。
- 必要逻辑：参数集中在 `CATCH_CONFIG`，URL 覆盖 `level` / `limit` / `speed` / `radius` / `balls` / `base` / `boost` / `step` / `shrink` / `maxmiss` / `paddle`；球拍跟随 pointer 横移并记录键盘方向键；`requestAnimationFrame` 驱动下落与侧向反弹，到拍线判定接住或漏掉并立即补充新球；加速缩径只对后续新球生效；`accuracy = catches / (catches + misses)` 驱动最近三局 >90% 升档、<60% 降档；`window.__telemetry` 记录 start/level_up/level_down/end/exit，结束或退出写本地 `tt_b5` 并控制台汇总。
- 已知限制：提示词要求单文件 `index.html`，本实现用 React 页面 + 独立 CSS；`?autocatch=1` / `?automiss=1` 仅供 E2E 自动判定，产品默认关闭；球径随连击缩小，320px 下仍按初始半径保证 48px 热区；`prefers-reduced-motion` 只关闭装饰过渡，运动本身是核心玩法不可关闭。

### C1 格子亮了 · 记忆矩阵（`/child/play/c1`）

- 游戏目标：视觉矩阵记忆（Matrix Span）。短暂记住亮起的格子，熄灭后按原位置点回，训练工作记忆与视空加工。
- 核心玩法：3×3→6×6 网格、亮格 3→8，每格呈现 800→400ms（整层呈现 = 格数 × 每格时长）；「亮—灭—输入」三态；全对升一层，点错立即结束本层并回退一层（阶梯法）；连续两层全对才把当前格数记入广度。
- 操作方式：说明页点「开始记格子」；亮起时只看不点，熄灭后依次点回亮格；结果页可「再玩一次」或返回清单。
- 基本界面：说明页含 3×3 亮格示意图；游戏页含网格、当前层数、广度/连对反馈与三态提示；结果页含广度、正确率、通关层数、点错次数、综合成绩、用时六项统计与鼓励语。
- 必要逻辑：参数集中在 `MATRIX_CONFIG`，URL 覆盖 `level` / `limit` / `size` / `span` / `percell`；呈现时长按层计算，点错或漏点立即判失败并按阶梯回退；`accuracy = passed / attempts` 驱动最近三局 >90% 升档、<60% 降档；`window.__telemetry` 记录 start/level_up/level_down/end/exit，`misses` 为点错次数+失败层数，结束或退出写本地 `tt_c1` 并控制台汇总。
- 已知限制：提示词要求单文件 `index.html`，本实现用 React 页面 + 独立 CSS；`?autosolve=1` / `?wrongfirst=1` 仅供 E2E 自动判定，产品默认关闭；题板在输入期保留 `data-solution` 供测试读取，正式玩法不显示；`prefers-reduced-motion` 只关闭装饰过渡。

### C2 荷叶序列 · 青蛙跳（`/child/play/c2`）

- 游戏目标：Corsi 方块敲击的空间版本。荷叶依次亮起，按同样顺序点回去，训练工作记忆与空间注意。
- 核心玩法：序列长 3→9、干扰荷叶 9→20、呈现间隔 600→320ms；「亮—灭—输入」三态，每片荷叶配不同音高的短音；严格按顺序点回，点错任意位置立即结束本序列并回退一关（阶梯法）；广度=最长正确序列长度。
- 操作方式：说明页点「开始跳荷叶」；亮起时只看不点，熄灭后按原样顺序点回荷叶；结果页可「再玩一次」或返回清单。
- 基本界面：说明页含三片编号荷叶的示意；游戏页含圆形荷塘、关卡、广度/连对反馈、三态提示；结果页含广度、正确率、通关关数、点错次数、综合成绩、用时六项统计与鼓励语。
- 必要逻辑：与 C3 共用 `corsi-logic.ts`（序列生成、呈现计划、严格按位判分、阶梯与广度、埋点）与 `corsi-stage.tsx` 荷塘舞台；C2 固定 `direction=forward`，`C2_CONFIG` 默认 75 秒；URL 覆盖 `level` / `limit` / `span` / `pads` / `interval` / `voice`，方向不可被覆盖；`accuracy = passed / attempts` 驱动最近三局 >90% 升档、<60% 降档；`window.__telemetry` 记录 start/level_up/level_down/end/exit，结束或退出写本地 `tt_c2` 并控制台汇总。
- 已知限制：提示词要求单文件 HTML，本实现用 React 页面 + 独立 CSS；音高由 Web Audio 在用户点「开始」后合成，无外部音频文件，浏览器不支持时静默跳过；`?autosolve=1` / `?wrongfirst=1` / `?voice=0` 仅供 E2E，产品默认关闭；`prefers-reduced-motion` 只关闭装饰过渡。

### C3 倒着跳 · 逆序复现（`/child/play/c3`）

- 游戏目标：Corsi 逆序版本。荷叶依次亮起，按相反顺序从最后一片点回去，训练工作记忆与认知灵活性。
- 核心玩法：与 C2 共用题板与生成逻辑，序列长 3→7、干扰荷叶 9→16、呈现间隔 600→440ms；亮起仍是正序，答案为反转序列；「亮—灭—输入」三态，界面常驻「↩ 倒着跳」图标提示；严格按逆序点回，点错立即结束本序列并回退一关；广度=最长正确序列长度。
- 操作方式：说明页点「开始倒着跳」；亮起时只看不点，熄灭后从最后一片倒着点回去；结果页可「再玩一次」或返回清单。
- 基本界面：说明页含倒序三片荷叶示意；游戏页含圆形荷塘、常驻倒着跳图标、关卡、广度/连对反馈、三态提示；结果页含六项统计与鼓励语。
- 必要逻辑：复用 `corsi-logic.ts` 与 `corsi-stage.tsx`，`C3_CONFIG` 固定 `direction=reverse`、默认 60 秒；`C3_LADDER` 取 `CORSI_LADDER` 中 span≤7 的档；URL 覆盖同 C2，方向不可被覆盖；`accuracy = passed / attempts` 驱动最近三局 >90% 升档、<60% 降档；`window.__telemetry` 记录五时机，结束或退出写本地 `tt_c3` 并控制台汇总。
- 已知限制：与 C2 共用题板与样式，边际成本低；E2E 调试开关 `?autosolve=1` / `?wrongfirst=1` / `?voice=0` 默认关闭；页面切后台仍在计时；提示词要求单文件 HTML，本实现用 React 页面 + 独立 CSS。

### D1 色词大作战 · Stroop（`/child/play/d1`）

- 游戏目标：字义与字色冲突时只按「字的颜色」作答，训练抑制控制与选择性注意，并记录 Stroop 干扰量。
- 核心玩法：单局 60 秒、不限试次；四档从 3 种颜色、30% 不一致、3 个选项，升到 6 种颜色、70% 不一致、6 个选项；题面是大字号颜色词，点色块作答；答对 560ms 后下一题，答错抖动并高亮正确色。
- 操作方式：说明页点「开始看颜色」；每题点一个色块；点错立即显示正确颜色但不扣时间；结果页可「再玩一次」或返回清单。
- 基本界面：说明页含红字「蓝」示意与三个色点；游戏页含档位、正确率、已答题数、剩余秒、计时条、大字号题面与 3–6 个色块；结果页含正确率、答对、点错次数、干扰量、一致/不一致样本数、用时与鼓励语。
- 必要逻辑：共用 `stroop-logic.ts`（六色调色板、按块精确不一致比例且不连续三次不一致、选项唯一、正确反应时统计、干扰量）；`D1_CONFIG` 默认 60 秒；URL 覆盖 `level` / `limit` / `palette` / `options` / `incongruent` / `labels`；`accuracy` 驱动最近三局 >90% 升档、<60% 降档；`window.__telemetry` 记录 start/level_up/level_down/end/exit，结束或退出写本地 `tt_d1`；干扰量 = 不一致平均 RT − 一致平均 RT，样本不足显示「样本不足」，不用 0 冒充。
- 已知限制：提示词要求单文件 HTML，本实现用 React 页面 + 独立 CSS；Stroop 天然依赖辨色，默认不显示色名，`?labels=1` 可开色名文字（色块另有 `aria-label`），对色觉差异仍以视觉辨色为主；`?autosolve=1` / `?wrongfirst=1` 仅供 E2E，产品默认关闭；题面 `data-word` / `data-ink` 供测试读取，正式玩法不额外提示答案；`prefers-reduced-motion` 关闭抖动与过渡。

### C4 闪烁舒尔特 · 捕光（`/child/play/c4`）

- 游戏目标：整片数字闪现后立刻消失，凭瞬时记忆按 1→N 的顺序点回，训练工作记忆与视觉搜索。
- 核心玩法：整阵列先同时显示，闪现 400ms→150ms（不低于 120ms），随后全部隐藏；孩子从 1 开始按顺序点回，点对翻开该格并保留标记，点错只累计错误、不清除任何已找到的数字；点完最后一个数字进入下一轮，90 秒结束。网格 4×4→6×6，共六档。
- 操作方式：说明页点「开始捕光」；闪现时只看不点，消失后按顺序点击；可「中途退出」；结果页可「再玩一次」或返回清单。
- 基本界面：说明页含 3×3 亮相示意；游戏页显示档位、网格、闪现时长、用时、轮次、点错和「下一个：N」；结果页显示网格、完成轮次、点错、用时、平均准确率和综合成绩。
- 必要逻辑：参数集中在 `FLASH_LADDER` / `FLASH_CONFIG`，URL 覆盖 `level` / `limit` / `size` / `flash`，闪现下限 120ms、网格 3–8 钳制；单轮准确率 `N / (N + 点错)`，最近三局 >90% 升档、<60% 降档；`window.__telemetry` 记录五时机，结束或退出写本地 `tt_c4` 并控制台汇总。
- 已知限制：提示词的「按年龄分档」没有年龄数据源，改用六档难度代替；6×6 在 320px 下需容器内横向滚动才能保住 48px 热区；`?autosolve=1` / `?wrongfirst=1` 仅供 E2E，产品默认关闭。

### C5 双流小侦探 · n-back（`/child/play/c5`）

- 游戏目标：每次亮一个 3×3 格子并读一个字母，判断它和 N 步前是否相同，训练工作记忆刷新与注意分配。
- 核心玩法：默认单流位置 n-back，每流 20+N 试次；前 N 试次热身不计分，之后左「一样」右「不一样」判断当前位置/字母是否等于 N 步前；漏答与点错都计入可计分试次。六档从 N=1/2600ms 到 N=3/1400ms；最后一档可开双流，同时增加字母响应区。
- 操作方式：说明页点「开始单流」；双流需 `?dual=1` 由家长开启，点「开始双流挑战（家长陪同）」；听完即判断，可「中途退出」；结果页显示位置正确率、字母正确率（双流）、综合成绩、档位、判断步数、漏答/点错与用时。
- 基本界面：说明页含位置格 + 字母示意；游戏页显示档位、N、试次进度、3×3 位置格、语音状态和一对（双流两对）48px 响应按钮；做对给 ✓，做错给出正确答案提示。
- 必要逻辑：参数集中在 `NBACK_LADDER` / `NBACK_CONFIG`，URL 覆盖 `level` / `limit` / `n` / `trials` / `trialms` / `dual` / `voice`，试次默认 20+N；位置与字母分别按 N 步前真值计分，综合成绩为各流正确率平均；最近三局 >90% 升档、<60% 降档；`window.__telemetry` 记录五时机，结束或退出写本地 `tt_c5`。
- 已知限制：现有设置没有年龄字段，无法判断「10 岁以上」，双流默认关闭，仅 `?dual=1` 作家长陪同/测试开关；字母语音用浏览器 `SpeechSynthesis`（与 E1/E2 同源），音色依赖设备，`?voice=0` 可关闭；n-back 只作注意力练习，不作智力或诊断评价；`?autosolve=1` / `?wrongfirst=1` 仅供 E2E。

### E1 听数报数 · 数字捕获（`/child/play/e1`）

- 游戏目标：在连续数字语流中持续注意并数出目标数字出现次数，训练听觉持续注意与计数保持。
- 核心玩法：默认 60 秒；四档语速 1.0/1.2/1.4/1.6，目标数字分别为 5/2/1/3，目标次数 8/9/11/13，背景噪声逐档增加；播放中只显示进度条，不显示数字文字；结束后用 0–9 键盘输入次数，成绩 = 计数误差绝对值。
- 操作方式：说明页选语速后点「开始听」；播放中可「中途退出」；听完用数字键盘输入并提交；结果页可「再听一次」或返回清单。
- 必要逻辑：数字流由 `createSeededRandom` 生成并保证目标次数精确；`createSpeechStream` 使用浏览器 `SpeechSynthesis`（`lang=zh-CN`、`pitch=1`、语速 0.9–1.6），背景噪声由 Web Audio 生成；`window.__telemetry` 记录 start/level_up/level_down/end/exit，结束写本地 `tt_e1`。
- 已知限制：提示词要求预录音频变速播放，但项目未提供对应语音资产，经用户确认改用浏览器语音合成；音色和断句依赖设备，不等同预录音频。未点「开始听」前不会出声；`?voice=0` / `?autosolve=1` / `?seconds=` 仅用于 E2E 与调试。

### E2 听词做动作 · 规则反转（`/child/play/e2`）

- 游戏目标：听到动物/水果后按当前规则点左或点右，中途规则反转，训练听觉 Go/No-Go 与抑制控制。
- 核心玩法：默认 60 秒；动物先点左、水果先点右；每 10–16 个相关词反转一次规则，横幅变色提示；干扰词不点；成绩 = 正确率 − 虚警率，正确率用于自适应。
- 操作方式：说明页选语速后点「开始听词」；只听词语不显示文字，看横幅决定左右；点左/右大按钮，可「中途退出」；结果页显示正确率、虚警率、拍对/漏拍。
- 必要逻辑：词库内置动物 8、水果 8、干扰 12；`createWordStream` 给每个词固化当时规则；浏览器语音合成朗读，噪声由 Web Audio 生成；结束写 `tt_e2`。
- 已知限制：网页端以点按替代拍手/跺脚，避免摄像头与动作识别；语音为浏览器合成，音色依赖设备；`?voice=0` / `?autosolve=1` / `?wordms=` / `?seconds=` 仅用于 E2E 与调试。

### E3 声音在哪里 · 听声辨位（`/child/play/e3`）

- 游戏目标：听空间短音判断声源在左/右/前/后，训练听觉空间注意与方向辨别。
- 核心玩法：默认 45 秒；四档精度 90°/45°/30°/15°，每轮听 3 下短音，拖动指针或点 8 个方位快捷键，再点「听到了」；越接近目标角度越容易命中；成绩 = 定位正确率。
- 操作方式：说明页点「开始听声」先做耳机检查；确认后开始；每轮可「再听一次」（每轮一次）；可「中途退出」；结果页显示定位正确、正确率、未作答和平均偏差。
- 必要逻辑：`scheduleSpatialCue` 用 `PannerNode` + `HRTF` 实时合成，浏览器不支持时退回 `StereoPanner`；角度按圆误差判定；试次角度落在当前精度网格上；结束写 `tt_e3`。
- 已知限制：浏览器只能按设备名称猜测耳机，无法确认是否真的佩戴；外放会让前后左右失真。`?headphones=1` / `?mute=1` / `?autosolve=1` / `?seconds=` 仅用于 E2E 与调试。

### E4 节奏模仿 · 拍手复刻（`/child/play/e4`）

- 游戏目标：听两遍节奏后按拍点复刻，训练时间知觉、节奏保持与工作记忆。
- 核心玩法：默认 45 秒、4 轮，序列 4→6→9→12 拍，拍间隔 460→270ms；每轮先听 2 遍再录 1 遍；拍点落在 ±120ms 内命中；成绩 = 命中率百分比 + 最长连续命中。
- 操作方式：说明页选起始档后点「开始节奏」；首次先做 4 下热身校准；听的时候不拍，提示「轮到你拍」后点大鼓按钮或空格键；可「中途退出」；结果页显示命中、命中率、最长连续与成绩。
- 必要逻辑：节拍用 `AudioContext.currentTime` 提前调度，界面帧循环只读时钟，不用 `setTimeout` 排节拍；拍点时间取同一 AudioContext 时钟；校准延迟取 4 下热身拍中位数并限制 0–250ms；结束写 `tt_e4`。
- 已知限制：手机外放、蓝牙耳机仍有额外延迟，校准只能减小不能消除；页面切后台时 `requestAnimationFrame` 会暂停，计时与判定可能失真；`?autotap=1` / `?calibrate=0` / `?latency=` / `?seconds=` 仅用于 E2E 与调试。

### F1 限时拼图 · 碎片复原（`/child/play/f1`）

- 游戏目标：把打散的图片碎片拖回原位，训练整体—局部比对与视空加工。
- 核心玩法：四档 6 块（3×2）/ 12 块（4×3）/ 24 块（6×4）/ 48 块（8×6），120 秒限时；先整体预览 3 秒再打散；拖拽碎片或用方向键/回车「拿起—移动—放下」，双击碎片旋转 90°；落点距正确位置 ≤12px 自动吸附。成绩 = 用时秒数 + 旋转次数，块数越多成绩越低。
- 操作方式：说明页选场景、看块数与时间后点「开始拼图」；拼图区支持鼠标/触摸拖拽，也支持选中碎片后用方向键移动、回车放下；`R` 键旋转当前碎片；可「中途退出」；结果页可「再玩一次」或返回清单。
- 基本界面：四幅自制 SVG 场景（小兔花园、火箭星空、海底小鱼、森林小屋）；游戏页显示场景名、块数、剩余时间、旋转次数、进度和拼图板；结果页显示用时、旋转、块数、成绩与鼓励语，不做广告。
- 必要逻辑：参数集中在 `PUZZLE_CONFIG`，URL 覆盖 `level` / `pieces` / `cols` / `rows` / `rotate` / `limit` / `preview` / `scene`；24/48 块档初始随机旋转，低档保持正向；`window.__telemetry` 记录 `tt_f1` 的 start/rotate/place/complete/timeout/exit；结束写本地 `tt_f1`，最近三局 >90% 升档、<60% 降档。
- 已知限制：提示词要求单文件 HTML，本实现为 React 页面 + 独立 CSS；场景全部为自制 SVG，不使用外部图片；24/48 块允许旋转，但非正方形场景的旋转以「把碎片转回正向」为复原目标；`?autosolve=1` / `?wrongfirst=1` 仅供 E2E，产品默认关闭。

### F2 迷宫寻宝（`/child/play/f2`）

- 游戏目标：在只有唯一解的迷宫里规划路线，先收齐宝物再走到出口，训练计划性与视觉广度。
- 核心玩法：默认 12×12，四档 8×8 / 12×12 / 18×18 / 24×24 对应 3 / 3 / 4 / 5 个宝物；递归回溯生成完美迷宫（任意两点唯一路径、无环）；宝物优先放在死路且不在入口—出口最短路径上；点击相邻格移动，宝物必须全部收集后出口才开放；90 秒限时；成绩 = 用时 + 宝物数 × 5。
- 操作方式：说明页点「开始寻宝」；点击上下左右相邻格移动，也可用方向键；撞墙不移动、不计错误；可「中途退出」；结果页可「再玩一次」或返回清单。
- 基本界面：说明页含小迷宫示意图与宝物规则；游戏页显示剩余时间、宝物进度、步数、位置，宝物格与出口有明显图标，走过的路径高亮；18×18 以上棋盘在容器内横向滚动，格子仍保持 48px；结果页显示用时、步数、宝物、成绩。
- 必要逻辑：参数集中在 `TREASURE_MAZE_CONFIG`，URL 覆盖 `level` / `size` / `treasures` / `seed` / `limit`；默认种子为当天日期 `YYYYMMDD`，同一天进入得到同一张迷宫；`window.__telemetry` 记录 `tt_f2` 的 start/collect/exit/complete/timeout/exit；结束写本地 `tt_f2` 并沿用最近三局升降档。
- 已知限制：与 F3 共用 `maze-logic.ts` 的生成器；宝物位置若死路不足则回退到非最短路径格；`?autosolve=1` 仅供 E2E，自动按「先宝物后出口」路线移动。

### F3 数字迷宫 · 按序通路（`/child/play/f3`）

- 游戏目标：在迷宫里按 1→N 顺序走通路径，把路线记忆与顺序规则结合，训练计划性与工作记忆。
- 核心玩法：三档 7×7 / 9×9 / 11×11，对应数字 10 / 16 / 24；取入口到出口的唯一最短路径，把路径前 N 格编号 1..N，第 N 格即终点；非路径格散布 2..N 的干扰数字；必须依次踩到下一个数字，走错时先展示走入的错误格，320ms 后自动退回上一个数字并计一次回退，不结束本局；90 秒限时；成绩 = 用时 + 回退次数。
- 操作方式：说明页点「开始走迷宫」；点击相邻格移动，也可用方向键；数字格按 1→N 依次点亮；可「中途退出」；结果页可「再玩一次」或返回清单。
- 基本界面：说明页含数字路径示意图；游戏页显示剩余时间、下一个数字、已到达数字数、回退次数，当前数字格高亮；棋盘在容器内滚动，格子保持 48px；结果页显示用时、回退、数字数、成绩。
- 必要逻辑：参数集中在 `NUMBER_MAZE_CONFIG`，URL 覆盖 `level` / `size` / `numbers` / `seed` / `limit`；生成器与 F2 共用，路径与干扰数字由种子固定；`window.__telemetry` 记录 `tt_f3` 的 start/wrong/complete/timeout/exit；结束写本地 `tt_f3` 并沿用最近三局升降档。
- 已知限制：提示词的「走错自动回退到上一个数字」实现为短暂展示错误格后回退，避免孩子不知道自己点错；`?autosolve=1` 仅供 E2E，按路径顺序点击。

### F4 专注小树 · 番茄钟（`/child/play/f4`）

- 游戏目标：用番茄钟完成一段不离开页面的专注时间，用「小树成长」给出可见反馈，训练专注习惯与自我监控。
- 核心玩法：三档 15 / 25 / 45 分钟，默认 25 分钟；小树随进度经历 4 个成长阶段；页面切到后台连续超过 10 秒记一次违约，小树枯萎一档；完成当前时长即结算并解锁一个树种（苹果树、银杏、松树、樱花），已解锁树种会保存在本地；成绩 = 专注分钟数 + 违约次数。
- 操作方式：说明页选时长后点「开始专注 N 分钟」；专注中可「放弃」；首次进入会请求本地通知授权（`notify=0` 可关闭），完成时尝试发一条本地通知；结果页可「再种一棵」或返回清单。
- 基本界面：说明页含成长阶段示意与「H5 无法在切后台后常驻计时」的说明；专注页显示剩余时间、成长阶段、违约次数和小树插画；结果页显示专注时长、违约、树种解锁与鼓励语。
- 必要逻辑：参数集中在 `FOCUS_TREE_CONFIG`，URL 覆盖 `level` / `minutes` / `seconds` / `species` / `notify`；`document.visibilitychange` 记录离开与返回时间，超过 `FOCUS_TREE_AWAY_LIMIT_MS=10000` 计违约；`window.__telemetry` 记录 `tt_f4` 的 start/away/complete/exit；树种解锁写 `tt_f4_species`，进行中的会话写 `tt_f4_active`，重新进入若发现上次未完成会提示中断并清除。
- 已知限制：提示词要求单文件 HTML，本实现为 React 页面 + 独立 CSS；浏览器限制后台计时精度，页面切后台不会持续可靠计时，文案已明确说明；通知需浏览器授权，拒绝或无权限时静默跳过；`?seconds=` 仅供 E2E 缩短时长，产品默认按分钟计时。

## 开发进度

| 编号 | 名称 | 路由 | Commit | 回归结果 | 已知限制 |
|---|---|---|---|---|---|
| A1 | 冰块舒尔特 | `/child/play/a1` | `33bb74c` | lint/typecheck/unit/integration/E2E/build 全绿 | 单 HTML 改为 React 页面；10 秒说明页不自强制 |
| A2 | 倒序舒尔特 | `/child/play/a2` | `dd72b29` | lint/typecheck/unit/integration/E2E/build 全绿 | 先偶后奇采用降序；总用时持续累计 |
| A3 | 残影舒尔特 | `/child/play/a3` | `b77c771` | 全量回归通过（424 通过/3 个无关基线失败） | 低龄档用 `gray=1` 手动开启；渐隐格保留可点 |
| A4 | 数字划消 · 找 8 | `/child/play/a4` | `5d89992` | lint/typecheck/unit/integration/E2E/build 全绿 | 交卷后高亮在结果页展示；独立 CSS |
| A5 | 形近字划消 | `/child/play/a5` | `5092875` | lint/typecheck/unit/integration/E2E/build 全绿 | 字表为内置预校验静态数据；独立 CSS |
| A6 | 找不同 · 像素侦探 | `/child/play/a6` | `574f06e` | lint/typecheck/unit/integration/E2E/build 全绿 | 差异为程序化矢量图形；独立 CSS |
| B1 | 红绿灯 · 反应刹车 | `/child/play/b1` | `b882df7` | lint/typecheck/unit/integration/E2E/build 全绿（全量 448 通过/3 个无关基线失败） | 反向灯仅最高档或 `reverse=1`；独立 CSS |
| B2 | 急刹车 · Stop-Signal | `/child/play/b2` | `10c06df` | lint/typecheck/unit/integration/E2E/build 全绿（全量 457 通过/3 个无关基线失败） | SSD−RT 符号按学术标准修正；独立 CSS |
| B3 | 萤火虫追踪 | `/child/play/b3` | `9cef8c4` | lint/typecheck/unit/integration/build 全绿；B3 E2E 8/8、play 67/67；全量 463 通过、3 个已知基线失败、2 个并发抖动（隔离复测通过） | 单目标按住（目标数轴简化）；独立 CSS |
| B4 | 嘈杂教室 · 找目标 | `/child/play/b4` | `ef6dd91` | lint/typecheck/unit/integration/build 全绿；B4 E2E 9/9、play 76/76；全量 472 通过、3 个已知基线失败、2 个并发超时（隔离复测通过） | 环境音本地生成、默认关闭且二次确认；窄屏横向滚动保 48px 热区 |
| B5 | 接住小球 · 视觉追踪 | `/child/play/b5` | `bb6beaf` | lint/typecheck/unit(522)/integration(111)/build 全绿；B5 E2E 9/9、play 85/85；全量 481 通过、3 个已知基线失败、2 个并发抖动（隔离复测通过） | 球径随连击缩小；E2E 自动接/漏开关默认关闭 |
| C1 | 格子亮了 · 记忆矩阵 | `/child/play/c1` | `b374cc6` | lint/typecheck/unit/integration/build 全绿；C1 E2E 10/10、play 95/95；全量 E2E C1 相关用例全绿（3 个已知基线失败、2 个并发抖动，隔离复测通过） | 阶梯一次只加一格；E2E 自动答/先点错开关默认关闭 |
| C2 | 荷叶序列 · 青蛙跳 | `/child/play/c2` | `222edae` | lint/typecheck/unit(578)/integration(111)/build 全绿；C2 E2E 10/10、play 118/118；全量 516 通过、3 个已知基线失败 | 与 C3 共用 Corsi 题板；音高 Web Audio 合成；E2E 自动答/先点错开关默认关闭 |
| C3 | 倒着跳 · 逆序复现 | `/child/play/c3` | `33bf346` | C3 单测 4/4、E2E 9/9、catalog/layout 9/9 全绿 | 与 C2 共用题板仅反转答案；常驻倒着跳图标 |
| C4 | 闪烁舒尔特 · 捕光 | `/child/play/c4` | `ba0a155` | HEAD 单测 9/9、C4 E2E 9/9、catalog/layout 9/9；typecheck 通过 | 年龄档改为难度档；6×6 窄屏容器内滚动；E2E 自动点/先点错开关默认关闭 |
| C5 | 双流小侦探 · n-back | `/child/play/c5` | `ba0a155` | HEAD 单测 12/12、C5 E2E 9/9、catalog/layout 9/9；typecheck 通过 | 双流默认关闭仅 `dual=1` 家长开启；字母语音依赖设备；不作智力评价 |
| E1 | 听数报数 · 数字捕获 | `/child/play/e1` | `33bf346` | lint/typecheck/unit(32)/integration(111)/build 全绿；E1 E2E 6/6、E1–E4 E2E 25/25、catalog/layout 34/34 | 浏览器语音合成替代预录音频；音色依赖设备 |
| E2 | 听词做动作 · 规则反转 | `/child/play/e2` | `33bf346` | lint/typecheck/unit(32)/integration(111)/build 全绿；E2 E2E 7/7、E1–E4 E2E 25/25、catalog/layout 34/34 | 点按替代拍手/跺脚；语音合成 |
| E3 | 声音在哪里 · 听声辨位 | `/child/play/e3` | `33bf346` | lint/typecheck/unit(32)/integration(111)/build 全绿；E3 E2E 6/6、E1–E4 E2E 25/25、catalog/layout 34/34 | HRTF 可能退化为立体声；耳机只能按设备名检测 |
| E4 | 节奏模仿 · 拍手复刻 | `/child/play/e4` | `33bf346` | lint/typecheck/unit(32)/integration(111)/build 全绿；E4 E2E 6/6、E1–E4 E2E 25/25、catalog/layout 34/34 | AudioContext 调度；移动端延迟需校准 |
| F1 | 限时拼图 · 碎片复原 | `/child/play/f1` | `33bf346` | lint/typecheck/unit/build 全绿；F1 E2E 3/3、play 108/108、integration 111 通过 | 未旋转档不随机转；24/48 档可旋转；E2E 自动拼/先放错开关默认关闭 |
| F2 | 迷宫寻宝 | `/child/play/f2` | `33bf346` | lint/typecheck/unit/build 全绿；F2 E2E 3/3、play 108/108、integration 111 通过 | 宝物优先死路；大棋盘容器内滚动 |
| F3 | 数字迷宫 · 按序通路 | `/child/play/f3` | `33bf346` | lint/typecheck/unit/build 全绿；F3 E2E 3/3、play 108/108、integration 111 通过 | 走错先展示再回退；与 F2 共用生成器 |
| F4 | 专注小树 · 番茄钟 | `/child/play/f4` | `33bf346` | lint/typecheck/unit/build 全绿；F4 E2E 3/3、play 108/108、integration 111 通过 | H5 后台不常驻；通知需授权；`?seconds=` 仅测试 |

期间另有稳定性修复 `495d116`：B3 萤火虫热区由 48px 调到 49px 避免亚像素舍入低于 48px；B2 的 X 时序改为单次快照写入，自动结算计数断言改为不小于预期值。

## 记录与奖励

- 小游戏不写训练记录、不增加星星，也不影响首页“今天完成 X 次 / X 颗星星”。
- 结果页只显示本局用时、点错次数与关卡数，作为当场反馈，不落库。
- 因此家长历史与观察页不会出现小游戏场次；如后续需要家长查看专注练习情况，需单独设计记录表与隐私说明，不复用训练记录表。

## 实现位置

| 文件 | 作用 |
|---|---|
| `src/config/play-games.ts` | 栏目与小游戏元数据（标题、说明、规则、配色），含已完成游戏统一卡片注册表 `playableGameCards` |
| `content/play-game-catalog.json` | 30 项选题清单数据，含来源与字段口径说明 |
| `src/lib/content/play-games-catalog.ts` | Zod Schema 与解析：字段非空、编号/名称唯一、方向与优先级限定 |
| `src/config/focus-game-catalog.ts` | 清单单一出口，提供按方向筛选、计数与可玩路由映射 |
| `src/features/play/game-card.tsx` | 统一游戏卡片 `PlayGameCardView` 与二十八种封面图案 `GameArt`，首页与清单共用 |
| `src/features/play/catalog.tsx` | 清单页面：可玩入口、方向筛选与选题卡片 |
| `src/features/play/focus-game-kit.ts` | 共享埋点、自适应难度与 URL 参数读取工具 |
| `src/features/play/schulte-board.tsx` | A2/A3 共用的舒尔特数字网格 |
| `src/features/play/ice-schulte.tsx` / `ice-schulte-logic.ts` | A1 冰块舒尔特：题板、自适应档位与本地汇总 |
| `src/features/play/reverse-schulte.tsx` / `reverse-schulte-logic.ts` | A2 倒序舒尔特：规则切换、轮次与本地汇总 |
| `src/features/play/afterimage-schulte.tsx` / `afterimage-schulte-logic.ts` | A3 残影舒尔特：渐隐、重复点击计错、低龄变灰档与本地汇总 |
| `src/features/play/stroke-cancel.tsx` / `stroke-cancel-logic.ts` / `stroke-cancel.module.css` | A4 数字划消：矩形划选、漏划/误划判分与结果页高亮 |
| `src/features/play/hanzi-cancel.tsx` / `hanzi-cancel-logic.ts` / `hanzi-cancel.module.css` | A5 形近字划消：年级字表、矩形划选与漏划/误划判分 |
| `src/features/play/diff-detect.tsx` / `diff-detect-logic.ts` / `diff-detect.module.css` | A6 找不同：程序化矢量双图、差异生成、星标与震动提示 |
| `src/features/play/traffic-light.tsx` / `traffic-light-logic.ts` / `traffic-light.module.css` | B1 红绿灯：Go/No-Go 试次序列、反向灯、急刹、虚警/漏判分与本地汇总 |
| `src/features/play/stop-signal.tsx` / `stop-signal-logic.ts` / `stop-signal.module.css` | B2 急刹车：Go/X 试次序列、SSD staircase、抢跑/冲过头判分、SSRT 与本地汇总 |
| `src/features/play/firefly.tsx` / `firefly-logic.ts` / `firefly.module.css` | B3 萤火虫追踪：rAF 运动、pointer 按住跟随、脱离宽限与保持率、本地汇总 |
| `src/features/play/noisy-classroom.tsx` / `noisy-classroom-logic.ts` / `noisy-classroom.module.css` | B4 嘈杂教室：三档漂浮干扰、Web Audio 本地噪声与二次确认、划消判分与本地汇总 |
| `src/features/play/catch-ball.tsx` / `catch-ball-logic.ts` / `catch-ball.module.css` | B5 接住小球：rAF 下落与球拍跟随、加速缩径、双球档、接球率与连击汇总 |
| `src/features/play/matrix-memory.tsx` / `matrix-memory-logic.ts` / `matrix-memory.module.css` | C1 记忆矩阵：亮—灭—输入三态、阶梯升降层、广度统计与本地汇总 |
| `src/features/play/corsi-logic.ts` / `corsi-stage.tsx` / `corsi-stage.module.css` / `corsi-game.module.css` | C2/C3 共用：荷叶题板生成、呈现计划、严格按位判分、阶梯广度、Web Audio 音高与荷塘舞台 |
| `src/features/play/c2.tsx` / `c2-logic.ts` | C2 荷叶序列：Corsi 正序、75 秒限时、本地汇总 |
| `src/features/play/c3.tsx` / `c3-logic.ts` | C3 倒着跳：Corsi 逆序、span≤7、常驻倒着跳提示、本地汇总 |
| `src/features/play/flash-schulte.tsx` / `flash-schulte-logic.ts` / `flash-schulte.module.css` | C4 闪烁舒尔特：整片闪现、隐藏按序点回、六档网格与闪现时长、点错不清标记、本地汇总 |
| `src/features/play/dual-nback.tsx` / `dual-nback-logic.ts` / `dual-nback.module.css` | C5 双流 n-back：单流位置默认、N 步前判定、双流字母线、SpeechSynthesis 语音、各流正确率与本地汇总 |
| `src/features/play/puzzle-game.tsx` / `puzzle-logic.ts` / `puzzle-art.tsx` / `puzzle.module.css` | F1 限时拼图：四档块数、旋转与 12px 吸附、限时计分、四幅自制 SVG 场景 |
| `src/features/play/maze-logic.ts` | F2/F3 共用：递归回溯完美迷宫、最短路径、死路、宝物候选与收宝路线 |
| `src/features/play/treasure-maze.tsx` / `treasure-maze-logic.ts` / `maze-game.module.css` | F2 迷宫寻宝：每日种子、宝物收集、出口门禁与计分 |
| `src/features/play/number-maze.tsx` / `number-maze-logic.ts` | F3 数字迷宫：路径编号、顺序判定、走错自动回退与计分 |
| `src/features/play/focus-tree.tsx` / `focus-tree-logic.ts` / `focus-tree-art.tsx` / `focus-tree.module.css` | F4 专注小树：三档番茄钟、后台违约、成长阶段、树种解锁与本地通知 |
| `src/features/play/logic.ts` | 纯逻辑：洗牌、舒尔特棋盘、找图形棋盘、翻牌牌组、用时格式化 |
| `src/features/play/shapes.tsx` | 图形道具（SVG，形状与颜色双重区分） |
| `src/features/play/schulte.tsx` / `find.tsx` / `memory.tsx` | 三个小游戏 |
| `src/features/play/play-page.tsx` | 栏目首页、游戏页、结果页与清单入口 |
| `src/features/play/play.module.css` | 栏目、棋盘与清单样式 |
| `src/app/(child)/child/play/**` | 路由（含 `/games`、`a1`～`a6`、`b1`～`b5`、`c1`～`c5`、`d1`、`e1`～`e4`、`f1`～`f4`） |
| `src/features/child-app/home.tsx` | 首页“玩一玩”入口卡片 |

## 工程约束

- 随机棋盘只在浏览器挂载后生成（`next/dynamic` + `ssr: false`），避免服务端与客户端首屏随机结果不一致。
- 图形道具同时用形状和颜色区分，不只靠颜色；记忆翻翻乐使用系统 Emoji（不新增图片文件，不依赖外部图标服务）。每个格子按钮都有可读名称（图形/图标名 + 行列位置）。
- 触摸目标不小于 48px，键盘可达，状态播报使用 `role="status"`；遵守 `prefers-reduced-motion` 与家长“开启动画”设置。
- 不自动播放声音，不引入新的第三方依赖，不使用不存在的图片资源。

## 测试

```bash
pnpm vitest run tests/unit/play
pnpm playwright test tests/e2e/play.spec.ts tests/e2e/play-catalog.spec.ts tests/e2e/play-a1.spec.ts tests/e2e/play-a2.spec.ts tests/e2e/play-a3.spec.ts tests/e2e/play-a4.spec.ts tests/e2e/play-a5.spec.ts tests/e2e/play-a6.spec.ts tests/e2e/play-b1.spec.ts tests/e2e/play-b2.spec.ts tests/e2e/play-b3.spec.ts tests/e2e/play-b4.spec.ts tests/e2e/play-b5.spec.ts tests/e2e/play-c1.spec.ts tests/e2e/play-c2.spec.ts tests/e2e/play-c3.spec.ts tests/e2e/play-c4.spec.ts tests/e2e/play-c5.spec.ts tests/e2e/play-f1.spec.ts tests/e2e/play-f2.spec.ts tests/e2e/play-f3.spec.ts tests/e2e/play-f4.spec.ts tests/e2e/play-layout.spec.ts
```

单测覆盖洗牌、三种棋盘/牌组的数量与合法性、计时格式化、清单 30 项数据完整性与 Zod 校验失败场景、统一卡片注册表（二十八张卡、路由唯一、字段非空、与选题路由对齐），以及各选题游戏的规则序列、参数覆盖与自适应边界（含 B1 的 Go/No-Go 试次序列、No-Go 比例、连续抑制上限、反向灯、虚警率/漏报率判分；B2 的 stop 比例、连续 stop 上限、SSD staircase、抢跑/冲过头/成功抑制判分、Go 命中率与 SSRT 计算；B3 的萤火虫场景生成、同速运动与四边反弹、宽限期拆分与脱离计数、保持率与自适应；B4 的三档干扰与相似数字池、漂浮物数量与位置、URL 覆盖、漏划/误划判分与埋点；B5 的三档球速/双球、生成与边界反弹、每 5 球加速缩径、接球/漏球连击与埋点；C1 的阶梯网格/亮格/呈现时长、亮格去重、三态输入判定、升降层与广度统计；C2 的荷叶分布/序列生成/严格按位判分/正序答案/升降层与广度；C3 的逆序答案、span≤7 阶梯与常驻提示；C4 的六档网格/闪现下限钳制、数字棋盘唯一性、顺序判定、点错不清标记与准确率；C5 的 20+N 试次、N 步前真值、前 N 步热身、双流各流判分、漏答计错与自适应；F1 的四档块数、碎片覆盖与唯一归属、旋转归一、吸附容差、计分与参数覆盖；F2 的完美迷宫树结构/唯一解、每日种子、宝物非最短路径、宝物齐才开出口与计分；F3 的路径编号、干扰数字、顺序判定、走错回退计数与计分；F4 的三档时长、10 秒违约边界、成长阶段与枯萎、树种解锁顺序、通知与参数覆盖；E1 的种子数字流、目标次数、四档语速/噪声与计分；E2 的词语分类、规则固化与反转、干扰词判定、正确率/虚警率综合分；E3 的角度归一、圆误差、四档精度网格、HRTF 回退与计分；E4 的节奏序列生成、拍点 ±120ms 匹配、4 下校准延迟中位数、命中率与最长连续计分）；E2E 覆盖首页入口（二十八个游戏统一卡片）、清单展示与筛选、可玩入口、三个小游戏与各选题游戏的完整或关键流程（含 B1 误触急刹、漏报、反向灯、限时兜底、320px 触摸目标；B2 冲过头急刹、抢跑、X 出现时机核对、Go 超时、限时兜底、320px 触摸目标；B3 autohold 快速通关、手动按住跟随、松手脱离、重新按住恢复、限时兜底、320px 热区；B4 全对交卷、漏划/误划、干扰数量与相似度、环境音二次确认与关闭、升档、退出、限时兜底、320px 热区；B5 自动接球限时结束、3 漏结束、鼠标跟随接球、加速缩径、双球、升档、退出、320px 热区；C1 三态切换、按亮格点回升层、点错回退、自动答完与连续点错、升档、退出、限时兜底、320px 热区；C2 亮灭输入三态、正序点回、点错回退、自动答完与连续点错、升档、退出、限时兜底、320px 热区；C3 逆序点回、正序判错、自动答完、升档、退出、限时兜底、320px 热区；C4 整片闪现转隐藏、按序点回、点错不清标记、自动点完结算、升档、退出、限时兜底、320px 热区；C5 单流作答、N=2 热身、双流两组响应区、先答错后补齐、升档、退出、限时兜底、320px 热区；F1 自动拼合、先放错、旋转与限时、退出、320px 热区；F2 自动收宝通关、宝物未齐出口门禁、每日种子、限时、退出、320px 热区；F3 自动按序通关、走错回退、限时、退出、320px 热区；F4 三档时长切换、短时长完成结算、写 `tt_f4` 与树种解锁、通知开关；E1 数字键盘与物理键输入、到时自动结算、退出、320px 热区；E2 规则横幅与反转、干扰词虚警、自动作答结算、退出、320px 热区；E3 耳机弹窗与无设备继续、方向盘/方位快捷键、自动作答结算、退出、320px 热区；E4 四档起始节奏、先听两遍再录制、空格键热身校准、自动拍点结算、退出、320px 热区）、训练模块仍为三个，以及清单页与 E1–F4 说明页在手机/平板/PC 下不横向溢出。
