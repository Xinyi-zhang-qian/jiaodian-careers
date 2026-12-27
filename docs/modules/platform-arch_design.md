# platform-arch 模块设计文档

# 1. 模块职责与边界
职责：清理项目历史冗余文件与失效配置，建立面向扩展的前后端分层架构（共享领域层、仓储适配器层、独立可运行后端 REST API 服务与双模式前端数据门面），同时保持既有静态导出与 `src/lib/` 兼容接口稳定。
数据所有权：`src/domain/`、`src/repositories/`、`src/server/`、`src/services/`、`server/index.ts`。
边界：不修改岗位原始批次内容，不改变页面视觉组件样式，不移除 Render 静态构建能力。架构契约引用 `docs/design.md` §4 契约 22–24。

# 2. 内部结构
```text
server/
└── index.ts                             # Node HTTP 服务启动入口（npm run api）
src/
├── domain/
│   ├── types.ts                         # 共享领域模型（Job/JobFacets/EmployerProfile/MarketRoleInsight/ApiEnvelope 等）
│   ├── taxonomy.ts                      # 地区/城市/学科/职能/单位类型/学历/状态枚举与纯文本归一化
│   └── repositories.ts                  # JobRepository / EmployerRepository / MarketRepository 端口接口
├── repositories/
│   ├── static-job-repository.ts         # 基于 jobsCatalog 的静态仓储适配器（支持筛选、排序、分面、相关推荐）
│   ├── employer-repository.ts           # 基于岗位聚合与 research-links 的单位仓储适配器
│   └── market-repository.ts             # 聚合宏观报告、角色需求分析与机器人市场数据的仓储适配器
├── server/
│   ├── services/
│   │   ├── jobs-service.ts              # 岗位检索、分面、详情聚合（含同单位与相似岗位）
│   │   ├── employers-service.ts         # 单位聚合档案与多平台风评跳转
│   │   ├── market-service.ts            # 市场洞察与三方向站内实时岗位计数联动
│   │   └── match-service.ts             # 封装用户画像匹配打分
│   └── http/
│       └── router.ts                    # 无框架轻量 REST 路由器、参数校验、CORS、统一信封封装
└── services/
    └── career-client.ts                 # 前端统一数据门面（static 同步直调 / api HTTP 请求双模式）
```

# 3. 内部数据流
1. **清理流**：移除 `public/{file,globe,next,vercel,window}.svg`、`scripts/tmp-{merge,verify}-acq.ts`、`.openai/hosting.json`、`docs/platform-review-2026-12-15.html`；向 `.gitignore` 追加 `招聘文件/`。
2. **静态查询流（默认）**：前端页面/组件 → `career-client` → `server/services/*` → `repositories/*` → 返回领域 DTO。
3. **HTTP API 流（`npm run api`）**：HTTP 请求 → `server/index.ts` → `router.handleApiRequest(req)` → 解析路径与 query/body → 校验合法性 → 调用 `server/services/*` → 包装 `ApiEnvelope<T>` 返回 JSON（异常统一捕获转 400/404/405/500）。

# 4. 内部数据结构
- `JobSearchQuery`：`region? / city? / org_type? / job_type? / job_function? / education? / primary_discipline? / secondary_discipline? / status? / recent_days? / deadline_soon? / keyword? / sort? / page? / limit?`。
- `JobFacets`：`total: number`、`regions: FacetItem[]`、`orgTypes: FacetItem[]`、`jobFunctions: FacetItem[]`、`disciplines: FacetItem[]`、`statuses: FacetItem[]`、`verificationLevels: FacetItem[]`、`deadlineSoonCount: number`、`recent30Count: number`。
- `ApiEnvelope<T>`：详见 `docs/interaction.md` §3。

# 5. 内部状态机
不适用：全部仓储与服务均为无状态只读查询；HTTP 服务进程仅具「启动监听 → 运行 → 优雅退出」三态。
