# 交点 Careers（jiaodian-careers）

## 软件总体设计说明书

> 版本：V4.0（第 4 轮需求分析 `::design` 更新）
> 依据：`docs/requirements.md` V5.0

目标系统：面向人文、社会科学与理工科交叉人才的专业招聘信息与市场观察平台（支持静态导出部署与独立后端 API 服务双形态）。

# 1. 文档范围与分工

本文档描述项目整体设计：架构分层、核心架构决策与契约、模块清单、各模块的职责与边界、模块间如何协作与数据如何流动。本文档不写模块内部接口（函数签名、类成员、内部数据结构、子组件细节——归 `docs/modules/{模块}_design.md` 与 `{模块}_interaction.md`），不逐条定义交互行为（归 `docs/interaction.md`）。

| 文档 | 管辖范围 |
| --- | --- |
| `docs/requirements.md` | 需求：系统要做什么、架构选择（用户决策层）与性能约束、验收口径 |
| `docs/design.md`（本文档） | 整体设计：前后端分层架构、契约、模块边界、模块间行为与演进路线 |
| `docs/interaction.md` | 交互定义：全部用户交互（逐页面/逐控件）、REST API 线协议与脚本命令交互 |
| `docs/modules/{模块}_design.md` | 模块内部设计：内部结构、内部数据流、内部数据结构、内部状态机 |
| `docs/modules/{模块}_interaction.md` | 模块逐接口交互规格（签名 + 输入/输出/边界检查/错误处理） |
| `docs/test.md` | 全局测试注册表：全部测试条目（分节）与最近一轮结果 |

# 2. 系统目标与核心抽象

系统目标：以专业招聘网站的领域分层方式，把经来源核验的交叉学科与人文社科招聘信息、单位待遇风评调研入口和核心方向市场需求分析组织成高可用、易检索、易扩展的全栈形态；默认保持纯静态导出与 Render 自动部署，同时提供独立运行的后端 REST API 能力，支持未来向数据库与全文搜索引擎演进。

核心业务能力：规范化数据源管理与核验门禁、前后端分层服务与 REST API、岗位多维筛选与实时分面计数、岗位详情锚点导览与相关岗位推荐、多平台单位待遇与风评调研跳转、个人画像本地/API 匹配推荐、项目管理/产品经理/AI for Science 市场需求观察、江浙沪院校与机器人市场专题、线索解析与本地收件箱。

核心抽象（跨模块概念，唯一定义）：

- **Job**：招聘记录，定义于 `src/domain/types.ts`（`src/lib/types.ts` 兼容重导出）。
- **JobFacets**：岗位分面统计集合（按地区、单位类型、岗位职能、主学科、当前报名状态、核验层级统计实时数量），供前端筛选项计数与后端 `/api/v1/jobs/facets` 复用。
- **EmployerProfile & EmployerResearchGroup**：单位聚合视图与按单位性质定制的多平台外部调研分组（薪酬与待遇、风评与在职体验、面试与考核、机构背景核验）。
- **MarketRoleInsight**：市场观察核心岗位需求分析实体，覆盖项目管理、产品经理、AI for Science 三个方向，关联站内实时岗位计数与筛选入口。
- **Repository Ports（`JobRepository` / `EmployerRepository` / `MarketRepository`）**：仓储端口接口，解耦业务逻辑与底层存储介质。
- **ApiEnvelope<T>**：后端 REST API 统一返回信封（字段与错误分类唯一定义于 `docs/interaction.md` §3）。
- **verification_level / source_evidence / ListingKind / 报名窗口 / UserProfile / MatchResult**：沿用既有语义不变。

需求—设计关联表：

| 需求章节 | 承载模块 | 用户入口（页面 / API / 脚本） | 验收条目 |
| --- | --- | --- | --- |
| 需求 §7 项目清理与仓库规范化 | platform-arch | 仓库结构与 `.gitignore` | AC-24 |
| 需求 §8 正式前后端可扩展架构 | platform-arch | `npm run api`、`/api/v1/*`、`src/domain/`、`src/repositories/`、`src/server/`、`src/services/` | AC-25、AC-26 |
| 需求 §9 岗位展示与交互便利性优化 | ux-reputation | `/`、`/jobs`、`/jobs/[id]`（卡片/快捷筛选/锚点/相关推荐/单位待遇风评跳转中心） | AC-27、AC-28、AC-29 |
| 需求 §10 北京与江浙沪人文交叉岗位增补（≥40 条） | data-acquisition-r4 | `src/data/jobs/` 新批次、`npm run audit:jobs` | AC-30 |
| 需求 §11 市场观察三类岗位需求分析 | market-insights | `/market`、`/market/roles`、`/api/v1/market/insights` | AC-31 |
| 既有：匹配、详情充实、数据管线、院校与收件箱 | match、detail-enrich、jobs-dataset、verification-pipeline、site-shell 等 | `/match`、`/colleges`、`/colleges/[category]`、`/directions`、`/favorites`、`/internships`、`/analysis`、`/market/robotics`、维护脚本 | AC-1 ~ AC-23 |

# 3. 总体架构

参考专业招聘网站（聚合检索 + 单位画像 + 市场洞察 + 数据采集审核管线）的分层实践，将系统划分为**五层架构**，并同时支持**静态导出模式（默认部署于 Render）**与**前后端分离 API 模式（独立运行 `server/index.ts`）**：

```text
┌──────────────────────────────────────────────────────────────────────┐
│  1. 展示与交互层（Frontend UI — Next.js App Router + React + Tailwind） │
│     src/app/**  src/components/{layout,jobs,match,market}            │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ 调用统一门面
┌───────────────────────────────▼──────────────────────────────────────┐
│  2. 前端数据访问门面（Client Gateway — src/services/career-client.ts） │
│     模式 A（默认 static）：直调领域服务（零网络延迟，兼容静态导出）     │
│     模式 B（api）：经 HTTP 请求 NEXT_PUBLIC_API_BASE_URL (/api/v1/*)  │
└───────────────┬──────────────────────────────────┬───────────────────┘
                │ static                           │ HTTP REST JSON
                ▼                                  ▼
┌──────────────────────────────────────────────────────────────────────┐
│  3. 后端应用服务与 HTTP 路由层（Backend — src/server/ + server/）      │
│     server/index.ts（Node HTTP 服务，npm run api，默认端口 3001）       │
│     src/server/http/router.ts（路由/校验/CORS/统一信封与错误码）        │
│     src/server/services/{jobs,employers,market,match}-service.ts     │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ 依赖端口接口（Port）
┌───────────────────────────────▼──────────────────────────────────────┐
│  4. 领域层与仓储适配器层（Domain & Repositories）                      │
│     src/domain/{types,taxonomy,repositories}.ts（纯模型与端口契约）    │
│     src/repositories/{static-job,employer,market}-repository.ts      │
│     （未来可无侵入新增 PostgresJobRepository / SearchEngineAdapter）    │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ 读取规范数据
┌───────────────────────────────▼──────────────────────────────────────┐
│  5. 数据资产与采集核验管线（Data & Offline Pipeline）                  │
│     src/data/jobs/*.ts（按批次聚合）  src/data/market-role-insights.ts │
│     scripts/{add-jobs,audit-verified-jobs,extract-fields,            │
│              refresh-sources,parse-jobs,inbox/*,maintenance/*}       │
└──────────────────────────────────────────────────────────────────────┘
```

**面向未来的扩展演进路径**：
- **存储扩展**：当岗位量超过万级或需要在线后台录入时，新增 `PostgresJobRepository` 或 `SqliteJobRepository` 实现 `src/domain/repositories.ts` 中的 `JobRepository` 接口，并在 `server/index.ts` 中注入新适配器，前端组件与业务服务无需改动。
- **检索扩展**：在 `JobRepository.search()` 内部可无缝切换为 Meilisearch / Elasticsearch 查询，保持 `JobSearchQuery` 与 `PaginatedResult<Job>` 契约不变。
- **部署扩展**：当前 Render 静态构建（`output: "export"`）继续使用 `static` 模式零成本托管；需开启在线检索或外部应用接入时，可直接部署 `server/index.ts` 为 Node Web Service 并配置 `NEXT_PUBLIC_API_BASE_URL`。

# 4. 核心架构决策与契约

既有契约（契约 1–21，全部保持有效）：前台数据白名单（`jobsCatalog`）、核验层级、证据可复核、数据隔离、分析标签与原文分离、ID 唯一递增、状态三枚举、静态导出与 prebuild 门禁、日期与空值语义、报名窗口、职能标签枚举、批次文件显式聚合、增补入口、遗留复核、手动推送通道、两阶段提取辅助、来源刷新、空字段展示与过期标识、本地画像存储与匹配纯函数契约。

第 4 轮新增契约：

22. **领域与仓储解耦契约**：跨层共享类型与枚举统一权威定义于 `src/domain/`，`src/lib/types.ts`、`src/lib/utils.ts`、`src/lib/data.ts` 保持向后兼容重导出，避免破坏既有页面与测试；业务查询统一依赖 `JobRepository`、`EmployerRepository`、`MarketRepository` 端口接口。
23. **REST API 契约**：独立后端服务通过 `src/server/http/router.ts` 提供 `/api/v1/*` 路由，所有响应必须使用 `docs/interaction.md` §3 定义的统一 JSON 信封 `{ ok, data, error, meta }`；路由处理器为可脱离端口监听直接测试的纯调度函数，既可被 `server/index.ts` 托管，也可在单元测试中零端口冲突调用。
24. **双模式前端门面契约**：前端通过 `src/services/career-client.ts` 访问岗位、分面、单位与市场洞察数据；默认同步/静态执行不产生构建期外部网络依赖，保证 `next build`（`output: "export"`）完全离线可构建。
25. **单位待遇与风评多平台跳转契约**：`src/lib/research-links.ts`（并由 `EmployerRepository` 复用）根据单位名称、岗位名称与 `org_type` 生成分组外部检索链接（薪酬与待遇、风评与在职体验、面试与考核、机构背景核验），所有链接必须使用稳定 HTTPS 查询地址并标注第三方参考声明，不得抓取或伪造评分/评论文本。
26. **市场观察数据联动契约**：`src/data/market-role-insights.ts` 定义项目管理、产品经理与 AI for Science 的结构化分析内容与参考来源 URL；站内岗位计数与城市分布由 `MarketService` 在构建期/运行期基于 `jobsCatalog` 实时计算，不在静态文案中写死可能过期的站内计数。

# 5. 模块划分与职责边界

本轮新增/重点改造的 4 个开发模块（既有模块保持边界不变）：

| 模块 | 性质 | 职责与数据所有权 | 边界（不负责什么） | 模块文档 |
| --- | --- | --- | --- | --- |
| `platform-arch` | 新增 + 清理 | 清理仓库冗余文件；建立 `src/domain/`、`src/repositories/`、`src/server/`、`src/services/`、`server/index.ts`；配置 `npm run api` 与后端测试；保持 `src/lib/` 兼容导出 | 不改动页面视觉样式；不新增岗位批次数据 | `docs/modules/platform-arch_{design,interaction}.md` |
| `ux-reputation` | 改造 | 升级 `research-links.ts` 与 `EmployerResearchLinks`（多平台分组待遇风评跳转）；升级 `JobCard`、`/jobs`（快捷场景、激活胶囊、分面计数）、`/jobs/[id]`（锚点导览、复制链接、同单位/相似推荐）与首页门户快捷入口 | 不修改后端路由；不改动岗位原始批次数据 | `docs/modules/ux-reputation_{design,interaction}.md` |
| `market-insights` | 新增 + 改造 | 建立 `src/data/market-role-insights.ts` 与站内实时联动统计；重构 `/market` 展示三类岗位核心分析并新增 `/market/roles` 深度分析页；接入 `MarketService` | 不修改机器人市场采集脚本与岗位批次 | `docs/modules/market-insights_{design,interaction}.md` |
| `data-acquisition-r4` | 数据增补 | 多途径采集并核验北京及江浙沪（上海、江苏、浙江）高校、新型研究机构、事业单位的哲学、交叉学科、基础文科、语言学岗位 ≥40 条；写入新批次并注册进 `src/data/jobs/index.ts`；编写覆盖断言测试 | 不改动 UI 与后端路由 | `docs/modules/data-acquisition-r4_{design,interaction}.md` |

源码布局（第 4 轮目标状态）：

```text
jiaodian-careers/
├── server/
│   └── index.ts                    # ★ 独立可运行后端 REST API 入口（npm run api）
├── src/
│   ├── domain/                     # ★ 共享领域模型、分类枚举与仓储接口
│   │   ├── types.ts
│   │   ├── taxonomy.ts
│   │   └── repositories.ts
│   ├── repositories/               # ★ 仓储适配器实现
│   │   ├── static-job-repository.ts
│   │   ├── employer-repository.ts
│   │   └── market-repository.ts
│   ├── server/                     # ★ 后端业务服务与 REST 路由层
│   │   ├── http/router.ts
│   │   └── services/
│   │       ├── jobs-service.ts
│   │       ├── employers-service.ts
│   │       ├── market-service.ts
│   │       └── match-service.ts
│   ├── services/                   # ★ 前端统一数据门面（static / api 双模式）
│   │   └── career-client.ts
│   ├── app/                        # 页面路由（新增 /market/roles）
│   ├── components/                 # layout / jobs / match / market
│   ├── data/
│   │   ├── jobs/                   # 规范岗位数据源（新增第 4 轮人文交叉批次）
│   │   ├── market-role-insights.ts # ★ 项目管理/产品经理/AI4S 市场需求分析数据
│   │   └── ...
│   └── lib/                        # 兼容重导出 + 前端 hooks / 展示辅助函数
├── scripts/                        # 核验、增补、提取、刷新、解析、收件箱、测试
├── public/data/                    # 可下载公开数据（清理未使用默认 SVG）
└── docs/  plans/                   # 规范文档体系
```

# 6. 模块间行为与数据流

依赖方向严格单向，避免循环依赖：
`app/* + components/* → services/career-client + lib/* → server/services/* → repositories/* → domain/* + data/*`；
`server/index.ts → server/http/router.ts → server/services/*`。

关键数据链：

1. **前端岗位检索与分面链**：静态导出页面通过同源纯函数 `src/lib/data.ts`（与后端仓储 `StaticJobRepository` 共用同一过滤逻辑）计算匹配结果与分面计数，`/jobs` 同步 URL、渲染已选条件胶囊、更新筛选计数与 `JobCard`；独立 API 模式与外部调用方经 `career-client` → `jobs-service` → `StaticJobRepository.search()` 返回 `{ items, total, page, totalPages, facets }`。
2. **岗位详情与单位调研链**：静态详情页 `/jobs/[id]` 复用 `getJob`、`getEmployerResearchGroups` 与 `getRelatedJobs`；后端 API 经 `jobs-service.getJobDetail(id)` 与 `employers-service.getResearchGroups(job)` 复用同一 `getEmployerResearchGroups` 构建器，提供同口径数据。
3. **市场需求分析联动链**：静态页面 `/market` 与 `/market/roles` 调用 `getMarketRoleInsights()`（纯函数 `computeMarketRoleInsights`），后端 API 经 `MarketService.getRoleInsights()` 通过 `StaticMarketRepository` 适配同一 `MARKET_ROLE_INSIGHTS` 知识库并在实时 `jobsCatalog` 上统计分布，两边均无硬编码站内计数。
4. **独立后端 REST API 链**：外部客户端或 `api` 模式前端发起 `GET/POST /api/v1/*` → `server/http/router.ts` 解析参数与校验 → 调度对应 `server/services/*` → 包装 `{ ok, data, error, meta }` JSON 响应返回；非法参数或未命中 ID 返回结构化错误（400/404）。

跨模块 DTO 清单：`Job`、`JobSearchQuery`、`JobFacets`、`PaginatedResult<Job>`、`JobDetailBundle`、`EmployerProfile`、`EmployerResearchGroup`、`MarketRoleInsightView`、`MatchResponse`、`ApiEnvelope<T>`。字段级定义归 `docs/modules/platform-arch_design.md` 与 `src/domain/types.ts`。

# 7. 生命周期与状态机

- `Job.status`、`verification_level` 与动态 `applicationStatus`（招聘中/尚未开始/已截止/状态待核实）状态机保持不变。
- `server/index.ts` 后端进程生命周期：`启动监听 → 就绪（/api/v1/health 返回 200）→ 收到 SIGINT/SIGTERM 优雅关闭`。

# 8. 并发模型与时间模型

- 前端构建期与静态运行期仍为单线程同步计算。
- 后端 `server/index.ts` 为 Node.js 单进程事件循环 HTTP 服务，服务层全部为只读无状态查询（无共享可变写状态，无并发竞态风险）。日期比较统一按本地日历日 `YYYY-MM-DD` 口径。

# 9. 开发轮次规划

本项目共规划 4 轮完整 loop：
- 第 1–3 轮已交付：规范数据源、核验与维护工具链、多批次数据充实、画像匹配推荐与详情全量展示。
- **第 4 轮（当前轮，需求 V5.0）**：
  - **轮次目标**：清理冗余残留并建立正式前后端分层可扩展架构；全面优化岗位展示、筛选便利性与多平台单位待遇风评跳转；新增北京及江浙沪高校/新型研究机构/事业单位的人文交叉岗位 ≥40 条；在市场观察中上线项目管理、产品经理、AI for Science 需求分析专题。
  - **交付物**：清理后的洁净仓库、`src/domain/` + `src/repositories/` + `src/server/` + `src/services/` + `server/index.ts`、升级版首页/列表/详情与多平台风评跳转组件、`/market` 重构与 `/market/roles` 专题页、北京与江浙沪新批次（≥40 条）、完整模块与集成测试、同步更新的文档与测试注册表。

# 10. 承接被中断的上轮开发

不适用：第 3 轮已完整交付并通过 `::ci`，本轮为新一轮迭代。

# 11. 测试架构概览

测试分层扩展为五类：①模块单元测试（`scripts/tests/`，新增 `platform-arch.test.ts`、`ux-reputation.test.ts`、`market-insights.test.ts`、`data-acquisition-r4.test.ts`）；②后端 REST API 契约测试（直接调用路由调度器并启动临时端口进行真实 HTTP 请求断言）；③数据核验门禁（`audit:jobs:offline` 必过 + 新增批次在线回源核验）；④整库静态构建与集成测试（`integration.test.ts` 覆盖 `/market/roles` 与全部详情页导出）；⑤GUI 视觉验收（`::ci` 阶段按环境能力执行或诚实记录）。全部测试注册于 `docs/test.md` 并由 `npm run test` 聚合执行。

# 12. 架构验收标准

既有 AC-1 ~ AC-23 保持有效，新增第 4 轮验收项：

- AC-24：仓库冗余清理完成——`public/{file,globe,next,vercel,window}.svg`、`scripts/tmp-{merge,verify}-acq.ts`、`.openai/hosting.json`、`docs/platform-review-2026-12-15.html` 与过期 `.worktrees/security-upgrade` 均已移除；`招聘文件/` 列入 `.gitignore`。
- AC-25：分层架构落地——`src/domain/`、`src/repositories/`、`src/server/`、`src/services/`、`server/index.ts` 存在且职责清晰；`src/lib/` 原有导出保持兼容；`tsc --noEmit` 零错误。
- AC-26：后端 REST API 完整可用——`GET /api/v1/health`、`GET /api/v1/jobs`、`GET /api/v1/jobs/facets`、`GET /api/v1/jobs/:id`、`GET /api/v1/employers/:name`、`GET /api/v1/market/insights`、`POST /api/v1/match` 均返回规范信封，非法参数返回 400、不存在资源返回 404，测试全部通过。
- AC-27：岗位列表页具备快捷场景筛选、已选条件胶囊（可单项移除）、筛选项实时计数；岗位卡片突出薪资、单位性质、截止状态、可点击单位/标签跳转与风评直达链接。
- AC-28：岗位详情页具备页内锚点导览、复制链接按钮、单位在招岗位跳转、同单位其他岗位与相似方向推荐岗位区块。
- AC-29：单位待遇与风评跳转中心按单位性质生成多平台分组稳定 HTTPS 入口（覆盖薪酬待遇、风评体验、面试考核、机构背景核验，整合知乎、小红书、脉脉/职友集/看准、高校科研渠道与工商主体核验），全部带第三方参考声明。
- AC-30：新增北京与江浙沪（上海、江苏、浙江）地区高校、新型研究机构、事业单位的哲学、交叉学科、基础文科、语言学岗位 ≥40 条；全部通过 `npm run audit:jobs:offline`，可达静态页逐条通过在线回源验证。
- AC-31：市场观察 `/market` 与 `/market/roles` 完整展示项目管理、产品经理与 AI for Science 三类岗位需求分析，站内岗位计数由真实 `jobsCatalog` 动态计算，直达链接与筛选结果一致；`out/market/roles/index.html` 静态导出成功。
