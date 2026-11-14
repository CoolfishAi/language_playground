# 家长控件 Figma 收尾与复验

日期：2026-11-14。用户已明确回复“授权本会话接手”，范围为家长开关状态文字、难度、模式、观察场景展开菜单及相关测试。先前等待归属的四处缺口已落实。本文只记录本轮实现与固定快照，其他会话后续改动不自动获得本轮测试结论。

## 设计与实现

设计文件 `HuIvVh5j9utuhRATgRGOua`，读取了对应高保真上下文及截图。

| 控件 | 节点 | 已还原规格 |
|---|---|---|
| 难度 | 32:56 | 白色圆角容器、16px内边距、8px间距；展开触发器54px，五个48px选项；L1～L5实际值、浅绿选中行和勾号；五行面板420px |
| 模式 | 32:83 | 同一标记式控件，两项教学/泛化；展开面板240px |
| 观察场景 | 48:134 | 薄边框50px展开触发器、五个48px行和8px间距，394px内容；保留设计的普通白色选项样式 |
| 开关 | 43:6861 | 原56×32 SVG轨道，右侧16px“开启/关闭”，8px间距；160×80控制区、整行可操作 |

`src/features/parent/controls.tsx`、`controls.module.css` 封装父页面共享控件；`views.tsx`、`parent.module.css` 替换原生展开菜单及开关外观，保留原ID、实际选项、模块设置、观察内容和显式保存。没有新增依赖，没有修改Repository、训练记录、数据迁移、审核记录或发布规则。

选择控件使用带标签的combobox/listbox，DOM焦点留在触发器，活动选项通过ARIA关联。支持方向键、Home/End、PageUp/PageDown、首字查找、Enter/Space确认、Escape取消、Tab确认后正常离开；外部指针取消，程序焦点离开确认。探索不会提前保存。快速事件使用同步目标引用，忽略Enter/Space自动重复，选项替换或禁用后清除旧目标。键盘与点击收起后恢复触发器的可见焦点。

键盘语义参考 [WAI-ARIA APG select-only combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/)，没有直接复制示例实现；外部指针取消是本实现的明确约定。桌面自动化未替代真实辅助技术验收。

## 测试与实际发现

- `tests/unit/parent/controls.test.tsx`：15项，涵盖ARIA、焦点、指针、键盘暂选/确认/取消、Tab、重复/快速按键、首字与边界、外部点击、程序失焦、选项替换/禁用、普通样式和开关。
- `tests/integration/parent/controls-flow.test.tsx`：3项，保留按模块持久化、观察内容、未提交草稿和开关显式保存。新增流程先在旧原生控件上失败，再在实现后通过。
- `tests/fixtures/parent-control.ts`、`parent-select.ts`：测试通过实际展开和选项点击操作；迁移原测试的原生change/selectOption，不删除保存、恢复、失败重试断言。
- `tests/e2e/parent-controls.spec.ts`：四流程×七视口=28项/内核。覆盖真实触摸、键盘、刷新后持久化、行高/间距、焦点可见、控制台无错误和截图。
- 截图核对发现已保存L5后，鼠标悬停L1会错误移动勾号。新增“悬停L1后仍选L5，Enter不改值”的回归，在旧处理器上实际失败；移除悬停改值处理后，三内核专项3/3通过。键盘暂选和指针点击选择保留。修复前截图及失败trace随证据保存。

Firefox曾在批量DOM几何求值处崩溃，改为逐个Locator.boundingBox测量；47.999938px的浮点结果使用48px、8px的两位小数近似断言，没有放弃触摸尺寸检查。不能据此断言崩溃由产品代码造成。

第一次并发兼容轮为135通过/5超时，均在WebKit入口/计划截图流程的30秒预算内；部分堆栈停在滚动稳定等待。保留失败JSON和trace，最终改为独立单worker重跑，原超时、产品源码、图片完整性、布局和业务断言保持不变。失败轮不计入最终通过数。

## 验证版本及结果

独立目录：`C:/Users/C5/AppData/Local/Temp/language-playground-final-verified-20261114`，锁文件离线安装，生产Build ID `2uLq9u-kxCUme4KSBx8WK`。测试期间不重新构建。

| 检查 | 本轮结果 |
|---|---|
| 单元 / 集成 | 345/345、112/112，共85文件457项，0失败/待执行 |
| Chromium完整E2E | 285/285，0跳过/不稳定/失败 |
| Firefox / Windows Playwright WebKit | 各70/70，共140/140，0跳过/不稳定/失败 |
| L5悬停回归三内核 | 3/3 |
| lint / typecheck / production build | 通过 |
| 内容 / 资源校验 | 固定快照70题及有效资源通过 |

证据：`output/qa/figma-isolated-final/` 内的 `final-unit.json`、`final-e2e.json`、`final-compat.json`、`hover-fixed.json`、`snapshot-source-hashes.json`、对应配置和截图；`compat-parallel-failed.json`与同名trace目录保存此前失败。七视口为320/360/375/430/768/1024/1440；控件每内核63张PNG；基础/训练239张、三内核家长状态735张、新控件189张，共1163张PNG。已查看七视口联系表及375px三内核、L5和焦点重点单屏。

## 并行改动与剩余边界

本会话没有修改审核门槛。固定快照仍是正式0题、演示70草稿题/170图片引用/141待听检音频。**测试期间共享工作区的其他会话继续修改发布脚本、schema、demo路由及公共组件/CSS；当前工作区已不等同本轮快照。** 这些差异逐文件列入哈希报告，未覆盖或回滚它们，也不把固定快照结果声称为当前合并工作区全部通过。后续正式发布规则和公共组件改动需由所属任务验证。

本轮四处缺口已关闭；剩余视觉差异是实际内容/记录/星数、现有恢复操作、系统字体光栅化及固定快照的待审素材边界。内容/图片人工审核、141条语音逐字听检、真实读屏、儿童体验、iOS/Android/iPad真机不由本轮自动化代签。本会话未创建提交，其他会话既有提交和工作区改动保留。
