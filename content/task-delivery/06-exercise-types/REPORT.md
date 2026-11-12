# 任务 06 交付报告

## 交付与合并

- `exercises.json` 是两道完整候选题的 JSON 数组，非测试夹具，也尚未进入运行时题库。主协调可将 LA001 追加至 `content/question-bank/listen.json`，将 STR001 追加至 `content/question-bank/story.json`，保留独立 ID、`variantOf` 和 `draft`；不要修改原 L015、ST012 的题型。合并时重新检查共享工作树中的 ID 和引用，并按项目流程更新索引及题库文档。
- LA001 是真实动作，由陪伴家长观察红球是否放入盒子并按实际帮助确认；图片仅为辅助。STR001 按已有顺序展示三幅图，仅进行家长确认的复述，不要求再次排序。参考表达不是唯一答案；不采集、转写、上传或自动评分儿童语音。
- `tests/unit/delivery06-exercises.test.ts` 校验两个候选题与当前题库的 Schema、ID 唯一性、草稿状态、关联和题型边界。运行时现有实现仍须由主协调在集成后检查完整流程和一次结算。

## 素材登记候选与待办

| 用途 | 资源键 | 当前情况 |
| --- | --- | --- |
| LA001 辅助图 | `listen.L015.option1.v2` | 已登记且文件存在；历史 SVG 草稿，正式版本须按 DESIGN 第 13 节制作并审核 PNG/JPG |
| STR001 三幅图 | `story.ST012.card1.v2`、`story.ST012.card2.v2`、`story.ST012.card3.v2` | 已登记且文件存在；历史 SVG 草稿，正式版本须制作并审核 PNG/JPG |
| LA001 任务语音 | `listen.LA001.prompt.v1` | 候选键，未登记、无文件；文本为“把红色的球放进盒子里。” |
| STR001 任务语音 | `story.STR001.prompt.v1` | 候选键，未登记、无文件；文本为“看着图片，讲一讲小朋友的一天。” |
| STR001 示范语音 | `story.ST012.model.v1` | 复用既有题目预留键；当前未登记、无文件；文本见候选题 `modelStory` |

音频应按用户决定使用 GPT 生成文件，确认统一音色、听检和素材元数据后再登记 manifest；当前无直接音频生成工具，没有制作音频或虚构路径。文本提示当前不引用提示音频，正式制作应覆盖实际使用的提示语音及资源审核。尚未进行内容、图片、音色、儿童理解或真机人工验收；均不得伪称通过，也不得将题目改为 published。

## 验证

- TDD 红灯：`pnpm exec vitest run tests/unit/delivery06-exercises.test.ts`，候选 JSON 尚不存在时导入失败，符合预期。
- 实现后同一命令：1 个测试文件、2 项测试通过。
- 只读检查 manifest：4 个图片键已登记且本地 SVG 存在；上述 3 个音频键未登记。
- `git status --short` 和限定路径 `git diff` 已检查；新增文件为未跟踪文件，普通 `git diff` 不展示其内容。其他并行工作文件未修改、未提交。
- 按任务分工，未运行全仓 lint、typecheck、build、E2E；由主协调集中执行。候选题未合入共享题库，不能宣称最终验收完成。
