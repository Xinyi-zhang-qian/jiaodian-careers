# market-insights 模块交互文档

# 1. 交互面总览

本模块承载的用户界面交互（`/market` 概览与 `/market/roles` 深度专题页）定义于 `docs/interaction.md` §8，对应 REST API 端点 `GET /api/v1/market/insights` 定义于 `docs/interaction.md` §10，此处只引用不重复。

本模块对外暴露的核心代码接口清单如下：
1. `MARKET_ROLE_INSIGHTS`：三类重点交叉方向的静态分析知识库常量。
2. `computeMarketRoleInsights(jobs: Job[], today?: Date): MarketRoleInsightView[]`：在指定岗位数组上实时计算三类方向统计与代表岗位的纯函数（供页面、后端 `MarketService` 与测试直接调用）。
3. `getMarketRoleInsights(today?: Date): MarketRoleInsightView[]`：基于当前站内完整目录 `getAllJobs()` 调用 `computeMarketRoleInsights` 的便捷封装。
4. `RoleDemandCards`（`src/components/market/role-demand-cards.tsx`）：渲染三方向需求概览卡片组的 React 组件。

# 2. `computeMarketRoleInsights(jobs, today)`

| 项目 | 内容 |
| --- | --- |
| 签名 | `computeMarketRoleInsights(jobs: Job[], today?: Date): MarketRoleInsightView[]`；调用方：`getMarketRoleInsights`、`MarketService`、单元测试 |
| 预期输入 | `jobs`: `Job[]`（必填，支持空数组或任意岗位子集）；`today`: `Date`（可选，默认 `new Date()`，用于确定性判定「招聘中」状态） |
| 预期输出 | 固定返回长度为 3 的数组，顺序与 ID 固定为 `project-management`、`product-manager`、`ai-for-science`。每条对象保留 `MARKET_ROLE_INSIGHTS` 全部静态分析字段，并附加实时计算的 `liveStats`（`totalMatched`、`openCount`、`topCities` 最多 4 项、`orgTypeCounts`、`sampleJobs` 最多 4 项且优先排布「招聘中」岗位）。不修改输入的 `jobs` 数组 |
| 边界检查 | `jobs` 为空数组或某方向命中 0 条时，该方向的 `totalMatched = 0`、`openCount = 0`、`topCities = []`、`orgTypeCounts = []`、`sampleJobs = []`；城市字段为空串时不计入 `topCities`；「杭州」与「杭州市」合并统计为「杭州」；已截止或截止日期早于 `today` 的记录计入 `totalMatched` 但不计入 `openCount` |
| 错误处理 | 纯函数，不抛出异常 |

# 3. `getMarketRoleInsights(today)`

| 项目 | 内容 |
| --- | --- |
| 签名 | `getMarketRoleInsights(today?: Date): MarketRoleInsightView[]`；调用方：`/market` 页面、`/market/roles` 页面 |
| 预期输入 | `today`: `Date`（可选，默认系统当前日期） |
| 预期输出 | 读取 `getAllJobs()` 全部规范岗位，委托 `computeMarketRoleInsights` 返回带有真实站内统计的 3 条 `MarketRoleInsightView` 记录 |
| 边界检查 | 与 `computeMarketRoleInsights` 一致；同时保障每个方向的 `jobsFilterHref` 在真实目录中通过 `/jobs` 筛选逻辑可命中至少 1 条岗位 |
| 错误处理 | 纯函数，不抛出异常 |

# 4. `RoleDemandCards` 组件

| 项目 | 内容 |
| --- | --- |
| 签名 | `export default function RoleDemandCards({ roles, compact }: { roles: MarketRoleInsightView[]; compact?: boolean }): JSX.Element`；调用方：`/market`（完整模式）、首页（可选紧凑模式） |
| 预期输入 | `roles`: `MarketRoleInsightView[]`（必填）；`compact`: `boolean`（可选，默认 `false`） |
| 预期输出 | 按三列网格（移动端单列）渲染各方向卡片，展示方向名称、定位副标题、趋势信号标签、薪资参考口径、实时在招数与总匹配数、热门城市（若存在）、核心能力关键词，以及指向 `/market/roles#${role.id}` 的「阅读深度需求分析」链接和指向 `role.jobsFilterHref` 的「查看站内真岗位」链接 |
| 边界检查 | 某方向 `liveStats.openCount === 0` 时如实展示「当前在招 0 条」而不隐藏卡片，保留深度分析入口与站内筛选入口；`topCities` 为空时不渲染城市标签行 |
| 错误处理 | 无副作用展示组件，不抛出运行时异常 |
