# platform-arch 模块设计文档

# 1. 模块职责与边界

职责：清理仓库中的历史冗余文件与失效托管配置，建立面向扩展的前后端分层架构（共享领域层、仓储适配器层、独立运行的后端应用程序接口服务与双模式前端数据访问门面），同时保持既有静态导出构建与 `src/lib/` 兼容导出路径稳定。

数据所有权：`src/domain/`、`src/repositories/`、`src/server/`、`src/services/`、`server/index.ts`、`.gitignore`（仅新增忽略项）与 `package.json`（仅新增 `api` 启动脚本）。

边界：不修改岗位原始批次文件内容，不改动前端页面与展示组件视觉样式，不触碰 `src/lib/research-links.ts`（归属 `ux-reputation` 模块）与 `src/data/market-role-insights.ts`（归属 `market-insights` 模块），不破坏 Render 静态站点导出流程。全局架构契约引用 `docs/design.md` §4 契约 22–24，统一返回信封与错误码引用 `docs/interaction.md` §3 与 §10。

# 2. 内部结构

```text
server/
└── index.ts                             # 独立后端 HTTP 服务入口（npm run api，支持优雅关闭）
src/
├── domain/
│   ├── types.ts                         # 共享领域模型与数据传输对象定义
│   ├── taxonomy.ts                      # 地区、城市、学科、职能、单位类型、学历、状态枚举与文本归一化
│   └── repositories.ts                  # JobRepository / EmployerRepository / MarketRepository 仓储端口接口
├── repositories/
│   ├── static-job-repository.ts         # 基于 jobsCatalog 的静态岗位仓储（筛选、排序、分页、分面、相关推荐）
│   ├── employer-repository.ts           # 基于岗位聚合与外部调研链接生成器的单位仓储
│   └── market-repository.ts             # 聚合宏观报告、角色需求分析与机器人市场数据的市场仓储
├── server/
│   ├── services/
│   │   ├── jobs-service.ts              # 岗位检索、分面统计、详情聚合与相关岗位推荐服务
│   │   ├── employers-service.ts         # 单位聚合档案与多平台风评调研链接服务
│   │   ├── market-service.ts            # 市场洞察与三类角色站内实时岗位计数联动服务
│   │   └── match-service.ts             # 个人画像匹配打分与可选地区/单位过滤服务
│   └── http/
│       └── router.ts                    # 无第三方框架依赖的 REST 路由调度器（校验、CORS、统一信封、错误处理）
├── services/
│   └── career-client.ts                 # 前端统一数据访问门面（static 同步静态模式 / api 异步网络模式）
└── lib/
    ├── types.ts                         # 向后兼容重导出（转出 src/domain/types.ts）
    ├── utils.ts                         # 向后兼容重导出（转出 src/domain/taxonomy.ts）
    └── data.ts                          # 复用 domain 文本归一化与类型，新增 deadline_soon 筛选兼容支持
```

注：REST（表现层状态转换）指基于 HTTP 方法与路径资源定位的接口风格；CORS（跨源资源共享）指通过 HTTP 响应头允许不同域名下的前端页面调用后端接口。

# 3. 内部数据流

1. **仓库清理流**：
   移除默认脚手架图标 `public/{file,globe,next,vercel,window}.svg` → 移除临时脚本 `scripts/tmp-merge-acq.ts` 与 `scripts/tmp-verify-acq.ts` → 移除失效配置 `.openai/hosting.json` 及空的 `.openai/` 目录 → 移除旧版评审文件 `docs/platform-review-2026-12-15.html` → 在 `.gitignore` 末尾追加 `招聘文件/`（保留本地文件不删）。
2. **静态直调流（默认模式，供 Next.js 静态导出与构建期页面使用）**：
   页面或组件 → `careerClient` 同步方法 → `JobsService` / `EmployersService` / `MarketService` / `MatchService` → 仓储适配器（读取 `jobsCatalog`、`marketReport`、`roboticsMarketData`）→ 返回领域数据传输对象。
3. **独立后端 REST 接口流（`npm run api`）**：
   HTTP 请求 → `server/index.ts` 读取请求体并转交 `handleApiRequest` → 归一化路径与方法 → 处理 `OPTIONS` 预检请求 → 匹配 7 个 `/api/v1/*` 路由并校验查询参数或 JSON 请求体 → 调用对应应用服务 → 包装统一信封 `{ ok, data, error, meta }` 并附加 CORS 与 JSON 响应头返回；任意未预期异常由顶层捕获转为 HTTP 500 `E_INTERNAL`。
4. **前端异步 API 模式流**：
   当配置 `NEXT_PUBLIC_API_BASE_URL`（或调用 `createCareerClient({ apiBaseUrl })`）时，`careerClient` 异步方法通过 `fetch` 请求对应 `/api/v1/*` 端点，解析统一信封并在 `ok === false` 时抛出含错误码的结构化错误；未配置 `apiBaseUrl` 时自动回退到本进程服务直调。

# 4. 内部数据结构

## 4.1 岗位检索与分面模型（`src/domain/types.ts`）

- `JobFilters`：
  - `region?`、`city?`、`org_type?`、`job_type?`、`education?`、`primary_discipline?`、`secondary_discipline?`、`job_function?`、`status?`、`keyword?`、`recent_days?`：均为可选字符串，空串或非枚举值按无筛选处理。
  - `deadline_soon?`：可选布尔值；为 `true` 时仅保留当前状态为「招聘中」且截止剩余天数在 `0` 到 `7` 天内的岗位。
  - `sort?`：`'newest' | 'verified' | 'deadline'`，缺省 `'newest'`。
- `JobSearchQuery`：继承 `JobFilters`，新增 `page?: number`（默认 `1`）、`limit?: number`（默认 `12`）。
- `FacetItem`：`{ value: string; count: number }`，按计数降序、同数按名称排序。
- `JobFacets`：`{ total: number; regions: FacetItem[]; orgTypes: FacetItem[]; jobFunctions: FacetItem[]; disciplines: FacetItem[]; statuses: FacetItem[]; verificationLevels: FacetItem[]; deadlineSoonCount: number; recent30Count: number }`。
- `PaginatedResult<T>`：`{ items: T[]; total: number; page: number; limit: number; totalPages: number }`。
- `JobCatalogStats`：`{ total: number; verifiedCounts: Record<string, number> }`。

## 4.2 单位画像与岗位详情聚合模型（`src/domain/types.ts`）

- `EmployerResearchLink`：`{ platform: string; label: string; query: string; href: string; directHref?: string; badge?: string }`，其中 `href` 必须为有效 `https://` 地址。
- `EmployerResearchGroup`：`{ id: 'compensation' | 'reputation' | 'interview' | 'background'; title: string; subtitle: string; links: EmployerResearchLink[] }`。
- `EmployerProfile`：`{ name: string; orgType: Job['org_type']; jobCount: number; cities: string[]; jobs: Job[]; researchGroups: EmployerResearchGroup[] }`。
- `JobDetailBundle`：`{ job: Job; researchGroups: EmployerResearchGroup[]; sameOrgJobs: Job[]; similarJobs: Job[] }`。
  - 跨字段约束：`sameOrgJobs` 与 `similarJobs` 均不包含 `job.id`，且两组之间不存在重复的岗位 ID。

## 4.3 市场角色需求分析模型（`src/domain/types.ts`）

- `MarketRoleEmployerNeed`：`{ orgCategory: string; coreFocus: string; typicalTitles: string[]; threshold: string; hiringPreference: string }`。
- `MarketRoleInsight`：定义静态角色需求分析实体，包含 `id`（`'project-management' | 'product-manager' | 'ai-for-science'`）、`name`、`tagline`、`demandSignal`、`salaryReference`、`educationThreshold`、`summary`、`trends: string[]`、`employerMatrix: MarketRoleEmployerNeed[]`、`competencyPillars: Array<{ title: string; detail: string }>`、`toolStack: string[]`、`crossDisciplinaryEntry: string[]`、`portfolioChecklist: string[]`、`riskNotes: string[]`、`jobsFilterHref: string`、`sources: Array<{ title: string; publisher: string; url: string }>` 及可选站内匹配规则 `matcher?: { jobFunctions?: string[]; keywords?: string[]; disciplines?: string[] }`。
- `MarketRoleLiveStats`：`{ totalMatched: number; openCount: number; topCities: FacetItem[]; orgTypeCounts: FacetItem[]; sampleJobs: Job[] }`。
- `MarketRoleInsightView`：继承 `MarketRoleInsight` 并包含实时统计字段 `liveStats: MarketRoleLiveStats`。

## 4.4 REST 响应信封模型（`src/domain/types.ts`）

- `ApiErrorCode`：`'E_BAD_REQUEST' | 'E_NOT_FOUND' | 'E_METHOD_NOT_ALLOWED' | 'E_INTERNAL'`。
- `ApiErrorBody`：`{ code: ApiErrorCode; message: string; details?: Record<string, unknown> }`。
- `ApiMeta`：`{ timestamp: string; apiVersion: 'v1' }`。
- `ApiEnvelope<T>`：成功时 `{ ok: true; data: T; error: null; meta: ApiMeta }`；失败时 `{ ok: false; data: null; error: ApiErrorBody; meta: ApiMeta }`。

# 5. 内部状态机

全部仓储与服务均为无状态只读计算。独立后端进程 `server/index.ts` 仅包含三个生命周期状态：`启动绑定监听 → 运行中（/api/v1/health 返回 200）→ 收到 SIGINT 或 SIGTERM 后停止接受新连接并优雅关闭`。
