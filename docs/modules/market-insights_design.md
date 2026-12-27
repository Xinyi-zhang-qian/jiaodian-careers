# market-insights 模块设计文档

# 1. 模块职责与边界
职责：研究并沉淀「项目管理、产品经理、AI for Science」三类岗位的结构化市场需求分析数据，将其与站内实时岗位目录统计联动，升级 `/market` 市场观察总览页并新增 `/market/roles` 深度需求分析专题页。
数据所有权：`src/data/market-role-insights.ts`、`src/app/market/page.tsx`、`src/app/market/roles/page.tsx`、`src/components/market/role-demand-cards.tsx`。
边界：不修改 `robotics-market` 采集脚本与既有机器人统计页面，不写死可能过期的站内岗位数字（站内计数由 `MarketService` 实时计算）。

# 2. 内部结构
- `src/data/market-role-insights.ts`：静态权威分析知识库（含 3 个方向的趋势摘要、四类用人单位对比矩阵、能力支柱、技能工具栈、人文社科交叉背景切入策略、作品集与面试准备清单、薪资与门槛参考口径、外部公开报告来源链接、站内岗位匹配规则）。
- `src/components/market/role-demand-cards.tsx`：可复用的三方向概览卡片组，供 `/market` 与首页引用。
- `src/app/market/page.tsx`：市场观察首页——突出新增三类核心岗位需求分析模块，并保留宏观人才报告、机器人样本专题与平台通道。
- `src/app/market/roles/page.tsx`：三类核心岗位深度需求分析页（支持锚点直达 `#project-management`、`#product-manager`、`#ai-for-science`，含实时站内计数、热门城市、代表在招岗位直链与一键筛选跳转）。

# 3. 内部数据流
`market-role-insights.ts` + `jobsCatalog` → `MarketRepository` / `MarketService.getRoleInsights()` → 按各方向的职能/关键词匹配器实时计算 `liveJobCount`、`openJobCount`、`topCities`、`orgTypeBreakdown` 与 `sampleJobs` → 渲染 `/market` 与 `/market/roles` 并暴露于 `GET /api/v1/market/insights`。

# 4. 内部数据结构
- `MarketRoleInsight`：`id`（`project-management` | `product-manager` | `ai-for-science`）、`name`、`tagline`、`demandSignal`、`salaryReference`、`educationThreshold`、`summary`、`trends[]`、`employerMatrix[]`、`competencyPillars[]`、`toolStack[]`、`crossDisciplinaryEntry[]`、`portfolioChecklist[]`、`riskNotes[]`、`jobsFilterHref`、`sources[]`。
- `MarketRoleInsightView`：继承 `MarketRoleInsight` 并追加实时统计字段 `liveStats: { totalMatched, openCount, topCities, orgTypeCounts, sampleJobs }`。

# 5. 内部状态机
不适用（静态预渲染与纯只读聚合）。
