# 正式音频来源回执

本目录保存离线导入生成的来源快照。2026-11-14 首次登记 141 条豆包来源 MP3，全为 draft，音色选用已获用户确认，逐条内容听检仍 pending。文件名包含导入身份、MP3 内容哈希及来源记录哈希；重复导入复用匹配的资源，不覆盖 review/published 资源。

`voiceId: sample-set:<hash>` 是项目对已选样本集合的标识，不是服务商音色 ID。服务商标识为 `providerVoiceId`，本批 null；`model`、`speed`、精确 `generatedAt` 也为 null，已知日期为 `generatedDate`。`voiceSelection` 保存用户确认范围和六段样本，不能替代逐条内容审批。

输入回执 schemaVersion 2 和旧版兼容格式、预检及重现命令见仓库根目录 TTS_GUIDE.md。JSON 为机器生成快照，不直接手工改写听检结论；人工审核使用 content/reviews/ledger.json 中的逐题流程。
