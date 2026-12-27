# data-acquisition-r4 模块交互文档

# 1. 交互面总览
本模块无新增 UI 控件或独立 CLI 命令，通过 `src/data/jobs/index.ts` 接入前台唯一目录 `jobsCatalog`，接受 `scripts/tests/data-acquisition-r4.test.ts`、`npm run audit:jobs:offline` 与定向在线回源脚本校验。

# 2. 批次导出契约
| 项目 | 内容 |
| --- | --- |
| 签名 | `export default bjYrdHumanities202612: Job[]`（定义于 `src/data/jobs/bj-yrd-humanities-2026-12.ts`，并注册进 `src/data/jobs/index.ts`） |
| 预期输入 | 静态模块导入 |
| 预期输出 | ≥42 条合法 `Job` 记录；每条记录带连续唯一 `id`（自 `3481` 起递增）、真实可访问 `source_url`（禁止 `vertexaisearch.cloud.google.com` 等重定向链接）、`source_title`、`source_evidence`、`verification_level`、合法 `YYYY-MM-DD` 日期与合法枚举值（`org_type` / `source_type` / `status` / `platform_disciplines` / `job_functions`）；北京、上海、江苏、浙江各 ≥10 条，高校 ≥18 条、科研院所 ≥10 条、事业单位 ≥10 条，哲学/交叉学科/基础文科/语言学四大方向均覆盖；`逐字段核验` 与 `来源核验` 合计 ≥30 条 |
| 边界检查 | 不与既有 `jobsCatalog` 任何记录在 `id` 或 `(title, organization, source_url)` 上重复；原文未提供的薪资记 `null`、未提供截止日期记 `null` 并在 `application_info` 如实说明；状态为 `招聘中` 的记录 `deadline` 为 `null` 或 `>= 2026-12-27`；`application_opens_at` 与 `deadline` 同时存在时前者不晚于后者；`is_demo` 恒为 `false`；`fetched_at` 与 `last_verified` 为 `2026-12-27` |
| 错误处理 | 不满足 schema、覆盖范围、去重或枚举约束时，由 `scripts/tests/data-acquisition-r4.test.ts` 或 `npm run audit:jobs:offline` 以退出码 1 拦截并输出具体记录 ID 与违规原因 |
