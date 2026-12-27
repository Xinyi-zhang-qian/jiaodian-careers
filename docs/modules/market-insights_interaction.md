# market-insights 模块交互文档

# 1. 交互面总览
- 页面交互规格定义于 `docs/interaction.md` §8，API 端点 `/api/v1/market/insights` 定义于 §10。
- 模块核心纯函数接口：`MarketService.getRoleInsights()`。

# 2. `MarketService.getRoleInsights()`
| 项目 | 内容 |
| --- | --- |
| 签名 | `getRoleInsights(today?: Date): MarketRoleInsightView[]`；调用方：`/market`、`/market/roles`、`/api/v1/market/insights` |
| 预期输入 | 可选注入日期 `today`（用于实时判断在招状态） |
| 预期输出 | 固定返回 3 条记录（项目管理、产品经理、AI for Science），每条含完整静态分析内容、≥2 条公开来源链接及基于当前 `jobsCatalog` 实时计算的 `liveStats` |
| 边界检查 | 某方向在当前目录匹配 0 条岗位时，`liveStats.totalMatched` 为 0、`sampleJobs` 为空数组，不抛异常 |
| 错误处理 | 纯函数不抛异常 |
