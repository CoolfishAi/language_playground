# 语言小乐园 UI 设计稿

可编辑分层稿：[Figma 设计文件](https://www.figma.com/design/HuIvVh5j9utuhRATgRGOua) · [目录、图层与验证说明](FIGMA.md)。

当前视觉规范 **v1.1（2026-11-15）**：[Awesome参考吸收与Figma同步](AWESOME_DESIGN_SYNC_2026-11-15.md) · [Figma新版规范板](https://www.figma.com/design/HuIvVh5j9utuhRATgRGOua?node-id=177-2)。已在现有18个分区同步规范、组件、页面和原型；[D01–D12记录](FIGMA_PROGRESS.md)保留历史阶段，不能替代本轮设计和应用验收。

归档日期：2026-11-14。11张原始PNG：1张选定设计系统参考、10张生成设计板。全部为设计草稿，不是生产素材或可编辑Figma文件。

## 设计板索引

| 编号 | 设计板 | 覆盖内容 | 实际尺寸 |
|---|---|---|---|
| 00 | [芽芽设计系统参考](boards/00-design-system-reference.png) | 品牌、颜色、字体、首页上1下2布局 | 1499×1049 |
| 01 | [核心界面](boards/01-core-pages.png) | 01–04：首页、听音选图、表达、排序 | 1536×1024 |
| 02 | [反馈与家长概览](boards/02-feedback-parent.png) | 05–08：结果、提示、退出、家长概览 | 1536×1024 |
| 03 | [家长管理界面](boards/03-parent-management.png) | 09–12：计划、历史、观察、设置 | 1536×1024 |
| 04 | [入口与状态](boards/04-entry-states.png) | 13–16：模块首页、家长入口、空记录、音频失败 | 1536×1024 |
| 05 | [手机核心界面](boards/05-mobile-core.png) | 17–20：手机首页、听音、排序、概览 | 1536×1024 |
| 06 | [组件状态库](boards/06-component-states.png) | 按钮、音频七态、图片卡、反馈与保存 | 1536×1024 |
| 07 | [六类题型补全](boards/07-question-types.png) | T01–T06：其余六题型，结合01覆盖九题型 | 1536×1024 |
| 08 | [手机表达与弹窗](boards/08-mobile-expression-dialogs.png) | M01–M04：手机表达、结果、提示、退出 | 1536×1024 |
| 09 | [手机家长管理](boards/09-mobile-parent.png) | M05–M08：手机计划、历史、观察、设置 | 1536×1024 |
| 10 | [异常与恢复](boards/10-exceptions.png) | E01–E06：题目加载、无题、模块关闭、缺图、读写失败 | 1536×1024 |

## 阅读顺序与适用范围

先读[设计规范](../DESIGN.md)，再读[UI交付补充](../UI_HANDOFF.md)，最后按索引查看设计板。[manifest.json](manifest.json)记录来源标识、版本、真实尺寸、字节数与SHA-256，不含临时下载凭据。图片保留原始字节，文件名改为稳定编号便于跨平台使用。

图稿有文字、渐变或颜色误差时，以规范为准。浅绿底用深色字；单题最多按题库取0或1星，整场星数取记录汇总。开放题家长确认，不做自动评分。390×844是布局参考，生成板实际1536×1024，不能当作等比例像素标注。

## 审核状态

当前全部draft：未完成逐页人工批准、代码还原或真机验收。原图仅用于设计沟通；不放入public，不修改content/manifest.json，不把草稿题目改为published。旧版本若被修订，应保留历史并更新本索引。
