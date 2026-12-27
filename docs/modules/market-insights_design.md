# market-insights 模块设计文档

# 1. 模块职责与边界

本模块负责整理「项目管理、产品经理、AI for Science（科学智能）」三类重点交叉方向的岗位需求分析数据，将其与站内真实岗位目录的实时统计结合，升级 `/market` 市场观察总览页并新增 `/market/roles` 深度需求分析专题页。

数据所有权归属以下四个文件：`src/data/market-role-insights.ts`、`src/components/market/role-demand-cards.tsx`、`src/app/market/page.tsx` 与 `src/app/market/roles/page.tsx`。

边界约束：本模块不修改机器人市场采集脚本与机器人明细页面，不改动任何岗位原始批次数据，也不在静态文案中写死可能过期的站内岗位数量（站内岗位数、热门城市与代表岗位全部由纯函数在当前 `jobsCatalog` 上实时计算）。全局契约（包括契约 26 市场观察数据联动契约）见 `docs/design.md` §4，本文件不重复展开。

# 2. 内部结构

```text
src/
├── data/
│   └── market-role-insights.ts          # 三方向结构化分析知识库 + 站内实时统计纯函数
├── components/
│   └── market/
│       └── role-demand-cards.tsx        # 可复用的三方向概览卡片组件（供 /market 与首页调用）
└── app/
    └── market/
        ├── page.tsx                     # /market 市场观察总览页（顶部横向对比表 + 三方向卡片 + 原有宏观报告/机器人专题/平台入口）
        └── roles/
            └── page.tsx                 # /market/roles 三方向深度需求分析专题页（锚点导航 + 四类单位对比表 + 能力与切入路径 + 站内在招直链）
```

各文件职责说明：
- `src/data/market-role-insights.ts`：定义三类方向的完整类型、`MARKET_ROLE_INSIGHTS` 静态分析知识库、纯函数 `computeMarketRoleInsights(jobs, today)` 及面向页面层的便捷入口 `getMarketRoleInsights(today)`。
- `src/components/market/role-demand-cards.tsx`：以统一视觉层级展示三个方向的趋势信号、薪资口径、实时在招岗位数、热门城市、核心能力关键词，以及「阅读深度需求分析」（`/market/roles#{id}`）和「查看站内真岗位」（`jobsFilterHref`）两个跳转按钮。
- `src/app/market/page.tsx`：更新页面时间为 `2026 年 12 月`；在顶部突出展示「重点交叉方向岗位需求分析（项目管理 · 产品经理 · AI for Science）」板块，包含横向对比速览表（表前配完整解读段）、`RoleDemandCards` 三卡联动与进入 `/market/roles` 的主按钮；完整保留既有宏观人才报告、全国机器人正式岗位样本分析、招聘平台通道与交叉背景求职提示。
- `src/app/market/roles/page.tsx`：提供返回 `/market` 的导航、三方向锚点导航栏（`#project-management`、`#product-manager`、`#ai-for-science`）和站内实时聚合统计；每个方向依次呈现核心趋势、四类用人单位需求对比表（表前配完整解读段）、核心能力支柱与工具栈、人文社科与交叉背景切入策略、作品集与面试准备清单、风险与避坑提示、站内在招代表岗位直链（跳转 `/jobs/[id]`）、查看全部该方向岗位按钮与公开参考来源外链。

# 3. 内部数据流

1. **静态知识库载入**：从 `src/data/market-role-insights.ts` 读取 `MARKET_ROLE_INSIGHTS`（按固定顺序排列：`project-management`、`product-manager`、`ai-for-science`）。
2. **岗位目录输入**：调用方传入任意 `Job[]`（页面默认通过 `getAllJobs()` 读取 `jobsCatalog`，后端 `MarketService` 与单元测试可传入自定义目录）与可选日期 `today`（默认系统当前日期）。
3. **规则匹配与状态判定**：`computeMarketRoleInsights(jobs, today)` 对每个方向运行专属匹配器（结合 `job_functions` 枚举标签、岗位标题、单位名称、学科标签、技能要求及职责文本），并复用 `applicationStatus(job, today)` 判定每条命中记录是否处于「招聘中」。
4. **统计聚合与代表岗位挑选**：
   - 计算 `totalMatched`（命中总数）与 `openCount`（当前「招聘中」条数）；
   - 将城市名去掉末尾「市」后合并计数，取数量前 4 名作为 `topCities`（同数按中文排序保证输出稳定）；
   - 统计各 `org_type` 命中数量并保留大于 0 的项，按数量降序排列作为 `orgTypeCounts`；
   - 按「招聘中优先 → 发布日期倒序 → ID 升序」排序，截取最多 4 条作为 `sampleJobs`。
5. **视图渲染与对外暴露**：返回 `MarketRoleInsightView[]`，供 `/market`、`/market/roles` 直接渲染，同时支持后端 `MarketRepository` / `MarketService` 在 `GET /api/v1/market/insights` 复用。

失败点说明：所有聚合步骤均为只读纯函数，不发起外部网络请求；遇到空目录、缺省 `job_functions` 或空白城市字段时自动返回 0 或空数组，不抛出异常。

# 4. 内部数据结构

本模块在 `src/data/market-role-insights.ts` 中定义以下数据结构：

| 类型名称 | 核心字段与类型 | 约束与空值语义 |
| --- | --- | --- |
| `MarketRoleId` | `'project-management' \| 'product-manager' \| 'ai-for-science'` | 固定三值联合类型，对应 `/market/roles` 锚点 ID |
| `MarketEmployerMatrixRow` | `orgCategory`, `typicalRoles`, `coreRequirements`, `hiringPreference`, `compensationAndStability`（均为 `string`） | 全部必填非空；每个方向固定覆盖四类用人单位（科技企业、新型研究机构、高校与重点实验室、事业单位与国有企业） |
| `MarketCompetencyPillar` | `title`, `description`（`string`）；`keywords`（`string[]`） | 全部必填；`keywords` 至少包含 2 项 |
| `MarketSourceLink` | `title`, `publisher`, `publishedAt`, `url`, `note`（均为 `string`） | `url` 必须为真实公开的 `https://` 网页地址，禁止写入搜索重定向链接 |
| `MarketRoleInsight` | `id`, `name`, `shortName`, `tagline`, `demandSignal`, `salaryReference`, `salaryScopeNote`, `educationThreshold`, `summary`, `trends[]`, `employerMatrixIntro`, `employerMatrix[]`, `competencyPillars[]`, `toolStack[]`, `crossDisciplinaryEntry[]`, `portfolioChecklist[]`, `riskNotes[]`, `jobsFilterHref`, `jobsFilterLabel`, `sources[]` | 全部必填；`employerMatrix` 恰好 4 行；`sources` 至少 2 条；`jobsFilterHref` 以 `/jobs?` 开头且在站内目录有真实匹配结果 |
| `MarketRoleSampleJob` | `id: number`, `title`, `organization`, `city`, `org_type: Job['org_type']`, `salary: string \| null`, `status: ApplicationStatus` | `salary` 允许为 `null`（原公告未公开薪资时保持 `null`） |
| `MarketRoleLiveStats` | `totalMatched: number`, `openCount: number`, `topCities: { city: string; count: number }[]`, `orgTypeCounts: { orgType: Job['org_type']; count: number }[]`, `sampleJobs: MarketRoleSampleJob[]` | `openCount <= totalMatched`；`topCities.length <= 4`；`sampleJobs.length <= 4` |
| `MarketRoleInsightView` | 继承 `MarketRoleInsight`，附加 `liveStats: MarketRoleLiveStats` | 由 `computeMarketRoleInsights` 动态生成，静态数据不写死统计值 |

# 5. 内部状态机

不适用。本模块全部页面与组件均为静态预渲染与纯只读统计聚合，不维护运行时可变状态。
