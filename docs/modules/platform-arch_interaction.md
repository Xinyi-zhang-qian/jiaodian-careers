# platform-arch 模块交互文档

# 1. 交互面总览

- 外部 REST API 端点（7 个）：完整请求与响应协议定义于 `docs/interaction.md` §3 与 §10，此处不重复。
- 命令行入口：`npm run api`（定义于 `docs/interaction.md` §11）。
- 模块内部公共接口：
  1. `StaticJobRepository`（岗位静态仓储适配器）
  2. `StaticEmployerRepository`（单位静态仓储适配器）
  3. `StaticMarketRepository`（市场洞察静态仓储适配器）
  4. `JobsService`、`EmployersService`、`MarketService`、`MatchService`（后端应用服务）
  5. `handleApiRequest`（纯函数 REST 路由调度器）与 `createApiServer`（Node HTTP 服务工厂）
  6. `careerClient` 与 `createCareerClient`（前端双模式统一数据门面）

# 2. `StaticJobRepository`（实现 `JobRepository`）

| 项目 | 内容 |
| --- | --- |
| 签名 | `findAll(): Job[]`；`findById(id: number): Job \| null`；`search(query?: JobSearchQuery, today?: Date): PaginatedResult<Job>`；`getFacets(query?: JobSearchQuery, today?: Date): JobFacets`；`findByOrganization(organization: string): Job[]`；`findRelated(job: Job, limit?: number): { sameOrgJobs: Job[]; similarJobs: Job[] }`；`getStats(): JobCatalogStats`；调用方：`JobsService`、`EmployersService`、`MarketService`、`MatchService` |
| 预期输入 | 构造参数 `jobs?: readonly Job[]`（缺省取 `jobsCatalog`）；`search` 与 `getFacets` 接收可选 `JobSearchQuery` 与注入日期 `today`；`findRelated` 接收当前岗位 `job` 与可选每组条数上限 `limit`（默认 `4`） |
| 预期输出 | `search` 返回按条件过滤并排序后的分页结果；`getFacets` 返回各维度分面计数以及 7 天内即将截止数和近 30 天新增数；`findByOrganization` 返回单位名精确或归一化匹配的岗位列表；`findRelated` 返回排除自身且两组互不重复的同单位岗位与相似岗位；`getStats` 返回总数与各核验层级分布 |
| 边界检查 | `deadline_soon: true` 只保留当前状态为「招聘中」且截止剩余 `0–7` 天的岗位；`page` 越界时钳制到 `[1, totalPages \|\| 1]`；`limit` 缺省或非正数时回退 `12`；非枚举 `job_function` 忽略；无同单位或相似岗位时返回空数组 |
| 错误处理 | 全部方法均为纯内存计算，不抛异常 |

# 3. `StaticEmployerRepository` 与 `EmployersService`

| 项目 | 内容 |
| --- | --- |
| 签名 | `StaticEmployerRepository.findByName(name: string): EmployerProfile \| null`；`StaticEmployerRepository.getResearchGroups(job: Pick<Job, 'organization' \| 'title' \| 'org_type' \| 'city'>): EmployerResearchGroup[]`；`EmployersService.getEmployerProfile(name: string): EmployerProfile \| null`；`EmployersService.getResearchGroups(job): EmployerResearchGroup[]`；调用方：`JobsService`、`router.ts`、`careerClient` |
| 预期输入 | 单位名称字符串 `name` 或岗位摘要字段对象；构造时可注入 `JobRepository` 与自定义外部调研链接构建函数 |
| 预期输出 | 命中站内单位时返回包含 `name`、`orgType`、`jobCount`、`cities`、`jobs`、`researchGroups` 的 `EmployerProfile`；`getResearchGroups` 固定返回 4 组（薪酬与待遇、风评与在职体验、面试与考核、机构背景核验），每组不少于 2 条合法 `https://` 链接 |
| 边界检查 | 单位名首尾空格自动裁剪；空白字符串或站内查无对应岗位时 `findByName` 返回 `null`；特殊字符经 `encodeURIComponent` 编码 |
| 错误处理 | 纯计算不抛异常；路由层收到 `null` 后返回 HTTP 404 `E_NOT_FOUND` |

# 4. `StaticMarketRepository` 与 `MarketService`

| 项目 | 内容 |
| --- | --- |
| 签名 | `StaticMarketRepository.getMacroReport(): MarketMacroReport`；`StaticMarketRepository.getRoboticsDataset(): RoboticsMarketDataset`；`StaticMarketRepository.getRoleInsights(): MarketRoleInsight[]`；`MarketService.getRoleInsights(today?: Date): MarketRoleInsightView[]`；`MarketService.getMarketInsights(today?: Date): MarketInsightsPayload`；调用方：`router.ts`、`careerClient`、市场观察页面 |
| 预期输入 | `StaticMarketRepository` 可通过构造参数注入 `roleInsights?: MarketRoleInsight[]`（缺省读取已注册角色洞察或空数组，方便 `market-insights` 模块合并对接）；`MarketService` 可注入日期 `today` 用于判定在招状态 |
| 预期输出 | `getRoleInsights` 为每条 `MarketRoleInsight` 动态计算站内 `liveStats`（总匹配数、在招数、热门城市、单位类型分布、最多 4 条代表岗位）；`getMarketInsights` 汇总 `updatedAt`、`macroReport`、`roles` 与 `roboticsSummary` |
| 边界检查 | 角色分析列表为空或某角色匹配 0 条岗位时，`liveStats.totalMatched` 为 `0`、`sampleJobs` 为空数组，不抛异常 |
| 错误处理 | 纯计算不抛异常 |

# 5. `JobsService` 与 `MatchService`

| 项目 | 内容 |
| --- | --- |
| 签名 | `JobsService.searchJobs(query?: JobSearchQuery, options?: { includeFacets?: boolean; today?: Date })`；`JobsService.getJobFacets(query?: JobSearchQuery, today?: Date): JobFacets`；`JobsService.getJobDetail(id: number): JobDetailBundle \| null`；`JobsService.getRelatedJobs(job: Job, limit?: number)`；`JobsService.getCatalogStats(): JobCatalogStats`；`MatchService.match(profile: Profile, filters?: { region?: string; org_type?: string }, today?: Date): { total: number; results: MatchResult[] }`；调用方：`router.ts`、`careerClient` |
| 预期输入 | `id` 为数字；`MatchService.match` 接收用户画像 `Profile` 与可选地区/单位类型过滤条件 |
| 预期输出 | `getJobDetail` 聚合岗位主体、单位调研分组、同单位岗位与相似岗位；`MatchService.match` 先按可选 `region`/`org_type` 过滤目录再调用 `matchProfile` 返回 `{ total, results }` |
| 边界检查 | `getJobDetail` 未命中或 `id` 非正整数时返回 `null`；空画像匹配返回 `{ total: 0, results: [] }` |
| 错误处理 | 纯计算不抛异常 |

# 6. `handleApiRequest(input)` 与 `createApiServer(options)`

| 项目 | 内容 |
| --- | --- |
| 签名 | `handleApiRequest(input: ApiHttpRequest, deps?: ApiRouterDeps): ApiHttpResponse`；`createApiServer(options?: { deps?: ApiRouterDeps }): http.Server`；调用方：`server/index.ts` 与测试套件 |
| 预期输入 | `ApiHttpRequest` 包含 `method: string`、`url: string`、`bodyText?: string`、`today?: Date`；可选 `deps` 注入自定义服务实例（便于测试错误边界或隔离数据） |
| 预期输出 | `ApiHttpResponse` 包含 `status: number`、`headers: Record<string, string>`（固定含 `Content-Type: application/json; charset=utf-8` 与 CORS 响应头）和 `body: ApiEnvelope<unknown> \| null`（仅 `OPTIONS` 204 为 `null`） |
| 边界检查 | `OPTIONS` 返回 `204` 且附带 `Access-Control-Allow-Methods` 与 `Access-Control-Allow-Headers`；`/api/v1/jobs` 中 `page` 非正整数或 `limit` 不在 `1–100` 返回 `400 E_BAD_REQUEST`；`/api/v1/jobs/:id` 中 `id` 非正整数返回 `400`，未命中返回 `404`；`/api/v1/employers/:name` 空名或编码非法返回 `400`，未命中返回 `404`；`/api/v1/match` 非法 JSON 或缺少含数组字段的 `profile` 返回 `400`；已知路径错用 HTTP 方法返回 `405 E_METHOD_NOT_ALLOWED`；未知路径返回 `404 E_NOT_FOUND` |
| 错误处理 | 顶层 `try/catch` 捕获服务层抛出的意外异常并统一返回 `500 E_INTERNAL`，响应体不暴露内部堆栈 |

# 7. `careerClient` 与 `createCareerClient(options)`

| 项目 | 内容 |
| --- | --- |
| 签名 | 同步方法：`searchJobsSync`、`getJobFacetsSync`、`getJobDetailSync`、`getEmployerProfileSync`、`getMarketInsightsSync`、`matchProfileSync`、`getHealthSync`；异步方法：`searchJobs`、`getJobFacets`、`getJobDetail`、`getEmployerProfile`、`getMarketInsights`、`matchProfile`、`getHealth`；调用方：前端页面与组件 |
| 预期输入 | `createCareerClient({ apiBaseUrl?, fetchImpl?, services? })`；默认实例自动读取 `process.env.NEXT_PUBLIC_API_BASE_URL` |
| 预期输出 | 同步方法始终直调本进程服务，供静态导出页面零延迟使用；异步方法在配置了 `apiBaseUrl` 时请求对应 `/api/v1/*` 接口并解包信封 `data`，未配置时回退至本进程服务 |
| 边界检查 | `apiBaseUrl` 末尾斜杠自动规范化去除；异步请求返回 HTTP 非 2xx 或信封 `ok === false` 时抛出带有错误码和中文说明的 `Error` |
| 错误处理 | 静态模式不发起网络请求；API 模式网络异常或信封错误向上抛出明确错误对象 |
