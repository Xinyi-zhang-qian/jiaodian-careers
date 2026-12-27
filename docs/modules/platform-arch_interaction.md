# platform-arch 模块交互文档

# 1. 交互面总览
- 外部 REST API 端点（7 个）：定义于 `docs/interaction.md` §10。
- 命令行入口：`npm run api`（定义于 `docs/interaction.md` §11）。
- 模块内部公共接口：`StaticJobRepository`、`JobsService`、`EmployersService`、`MarketService`、`MatchService`、`handleApiRequest`、`careerClient`。

# 2. `handleApiRequest(input)`
| 项目 | 内容 |
| --- | --- |
| 签名 | `handleApiRequest(input: { method: string; url: string; bodyText?: string; today?: Date }): ApiHttpResponse`；调用方：`server/index.ts` 与测试套件 |
| 预期输入 | `method`（HTTP 方法，大写归一化）、`url`（路径及可选 query）、`bodyText`（POST JSON 文本）、`today`（可选注入日期） |
| 预期输出 | `{ status: number; headers: Record<string, string>; body: ApiEnvelope<unknown> }` |
| 边界检查 | `OPTIONS` 返回 204 预检响应；未知路径返回 404 `E_NOT_FOUND`；错误 HTTP 方法返回 405 `E_METHOD_NOT_ALLOWED`；非法 `id`/`limit`/`page`/JSON 请求体返回 400 `E_BAD_REQUEST` |
| 错误处理 | 服务层抛出的意外异常被顶层捕获并转为 500 `E_INTERNAL`，不泄露内部堆栈到响应体 |

# 3. `StaticJobRepository.search(query, today)` 与 `getFacets(query, today)`
| 项目 | 内容 |
| --- | --- |
| 签名 | `search(query?: JobSearchQuery, today?: Date): PaginatedResult<Job>`；`getFacets(query?: JobSearchQuery, today?: Date): JobFacets` |
| 预期输入 | 可选多维筛选参数；`deadline_soon` 为 `true` 时只保留剩余 0–7 天且当前状态为「招聘中」的记录 |
| 预期输出 | 分页结果（`items`、`total`、`page`、`limit`、`totalPages`）与全维度分面计数 |
| 边界检查 | `page` 越界钳制至 `[1, totalPages || 1]`；`limit` 默认 12；非枚举筛选值忽略 |
| 错误处理 | 纯函数不抛异常 |

# 4. `JobsService.getRelatedJobs(job, limit)`
| 项目 | 内容 |
| --- | --- |
| 签名 | `getRelatedJobs(job: Job, limit?: number): { sameOrgJobs: Job[]; similarJobs: Job[] }` |
| 预期输入 | 当前岗位 `job`，可选每组条数上限 `limit`（默认 4） |
| 预期输出 | 排除自身后的同单位岗位列表与按学科/职能/城市/单位类型相关度排序的相似岗位列表（两组互不重复） |
| 边界检查 | 目录中无其他同单位或相似岗位时返回空数组 |
| 错误处理 | 纯函数不抛异常 |
