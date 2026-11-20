# 2026-11-17 batch90 音频交付目录

本目录记录 2026-11-17 content batch 90（90 题，listen L041–L070 / speak S035–S064 / story ST023–ST052）缺失音频的生成与落位结果。

## 结论

- 本批 **194 条**音频已全部生成，逐条落位到 `public/assets/audio/{listen,speak,story}/<audioKey>.wav`。
- 叠加同批落位的上一批 64 条后，项目题库 208 题引用的 **429** 个 audioKey 已全部有 WAV 文件，缺 0、多余 0、非 WAV 0。
- 格式：双声道 / 40000 Hz / 16 bit PCM 的合法 WAV；做过一次确定性静音修剪（语音样本数守恒校验通过）。
- 尚未做：MP3 转码与 `content/manifest.json` 正式登记（缺 ffmpeg 与音色确认记录），人工听检（非阻塞项）。

## 校验状态

`pnpm validate:content`、`pnpm validate:assets`、`pnpm typecheck` 均通过；`test:unit` 383 项中 375 通过，8 项失败均因 ffmpeg 缺失、Windows 符号链接或既有工作区状态，与音频落位无关。详见 `音频交付说明.md` 第 7 节。

## 文件

| 文件 | 用途 |
|---|---|
| `delivery-manifest.json` | 逐条清单（数组，15 字段）：audioKey、文件路径、正文、format、reuse/reuseFrom、字节数、时长、采样参数、峰值、最长静音间隔、sha256、来源 URL |
| `delivery-manifest.csv` | 同上，列序与 2026-11-15 一致，UTF-8 BOM，Excel 可直接打开 |
| `validation-summary.json` | 数量、字节、时长与 WAV 头修复统计（口径同 2026-11-13） |
| `音频交付说明.md` | 完整交付说明：范围、参数、后处理、机器核验、偏差、待检项 |
| `missing-audio.md` / `missing-audio.csv` | 生成前题目侧缺口清单（源） |
| `to-generate-164.csv` / `TO_GENERATE_README.md` | 生成前的待办与说明（历史留档） |

## 复核方式

```powershell
# 项目音频覆盖率（题库引用 vs 磁盘文件）
pnpm validate:content
node -e "const d=require('./content/audio-deliveries/2026-11-17-batch90/delivery-manifest.json');console.log(d.length)"
```

清单格式与 2026-11-15 批次、`public/assets/audio/delivery-manifest.json` 保持一致（数组、15 字段、同一列序）；`sha256` 为落盘文件整体哈希，`sourceUrl` 为 TTS 原始产物地址，两者不互相对应属预期。
