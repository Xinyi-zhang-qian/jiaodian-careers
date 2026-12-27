# data-acquisition-r4 模块交互文档

# 1. 交互面总览
本模块无新增 UI 控件或独立 CLI 命令，通过 `src/data/jobs/index.ts` 接入前台唯一目录 `jobsCatalog`，接受 `npm run audit:jobs:offline` 与定向在线回源脚本校验。

# 2. 批次导出契约
| 项目 | 内容 |
| --- | --- |
| 签名 | `export default bjYrdHumanities202612: Job[]` |
| 预期输入 | 静态模块导入 |
| 预期输出 | ≥40 条合法 `Job` 记录；每条记录带唯一 `id`（≥3481）、真实 HTTPS/官方 `source_url`、`source_title`、`source_evidence`、`verification_level` 与合法日期/枚举值 |
| 边界检查 | 不与既有 `jobsCatalog` 任何记录在 `(title, organization, source_url)` 上重复；原文未提供的薪资记 `null`、未提供截止日期记 `null` |
| 错误处理 | 不满足 schema 或枚举时由 `audit:jobs:offline` 退出码 1 拦截 |
