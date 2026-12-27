# 交点 Careers（jiaodian-careers）

## 用户交互设计说明书

> 版本：V4.0（第 4 轮需求分析 `::design` 更新）
> 交互方式：求职者侧为 Web GUI（默认静态导出运行，支持对接独立后端 API）；开发者与扩展集成侧为独立 Node REST API（`/api/v1/*`）；维护者侧为 npm 脚本命令行。

# 1. 文档定位与边界

本文档定义全部用户侧交互（Web 页面逐控件与命令行逐脚本）以及前后端 REST API 交互线协议：每项交互写明预期输入、预期输出、边界检查与错误处理。不重复需求理由与模块内部实现（分别归 `docs/requirements.md`、`docs/design.md` 与 `docs/modules/`）。

# 2. 交互面总览

| 通道 | 形态 | 承载内容 | 协议约定 |
| --- | --- | --- | --- |
| Web 页面（求职者） | 静态 HTML + React 水合 | 岗位检索与快捷筛选、详情锚点与风评调研、画像匹配、市场需求分析、院校与方向浏览 | URL 参数协议（§3）、localStorage 键（§3） |
| REST API（独立后端服务） | HTTP + JSON（`npm run api`，默认 `http://127.0.0.1:3001`） | 岗位查询/分面/详情、单位聚合与风评链接、市场需求分析、画像匹配、健康检查 | 统一 JSON 信封与状态码（§3、§10） |
| npm 脚本（维护者） | 命令行 | 数据核验、增补录入、字段提取、来源刷新、微信线索解析与收件箱、构建与测试 | 退出码与控制台输出（§11） |

入口清单：
- Web 页面：`/`、`/match`、`/jobs`、`/jobs/[id]`、`/colleges`、`/colleges/[category]`、`/directions`、`/favorites`、`/internships`、`/analysis`、`/market`、`/market/roles`（第 4 轮新增）、`/market/robotics`、`/404`。
- REST API：`GET /api/v1/health`、`GET /api/v1/jobs`、`GET /api/v1/jobs/facets`、`GET /api/v1/jobs/:id`、`GET /api/v1/employers/:name`、`GET /api/v1/market/insights`、`POST /api/v1/match`。
- npm 脚本：`dev`、`api`（第 4 轮新增）、`build`、`start`、`audit:jobs [--offline]`、`add:jobs`、`recheck:legacy`、`extract:fields`、`refresh:sources`、`maintain:jobs`、`collect:robotics [--offline]`、`parse:jobs`、`inbox`、`test`。

# 3. 全局交互协议

- **URL 参数协议（`/jobs` 页）**：`q`、`region`、`city`、`org_type`、`job_type`、`education`、`discipline`、`secondary_discipline`、`function`、`status`、`recent`（7/30）、`deadline_soon`（`1`，第 4 轮新增：仅看 7 天内即将截止的在招岗位）、`sort`（`newest`/`verified`/`deadline`，缺省 `newest`）、`page`（缺省 `1`）。筛选变化经 `router.replace` 同步到 URL（`scroll: false`）；空值与缺省值不写入。
- **浏览器存储协议**：收藏键 `jiaodian-favorites`（数字数组）；画像键 `jiaodian-profile`（`{ education, work, skills }`）。解析失败自动回退为空值，不抛页面异常。
- **REST API 统一返回信封（唯一权威定义）**：
  - 成功响应（HTTP 200）：`{ "ok": true, "data": <业务载荷>, "error": null, "meta": { "timestamp": "<ISO8601>", "apiVersion": "v1" } }`
  - 失败响应（HTTP 400/404/405/500）：`{ "ok": false, "data": null, "error": { "code": "<错误码>", "message": "<中文错误说明>", "details": <可选对象> }, "meta": { "timestamp": "<ISO8601>", "apiVersion": "v1" } }`
  - 错误码表：`E_BAD_REQUEST`（400，参数或请求体格式非法）、`E_NOT_FOUND`（404，路由或岗位/单位不存在）、`E_METHOD_NOT_ALLOWED`（405，HTTP 方法不支持）、`E_INTERNAL`（500，服务内部异常）。
- **核验徽标色彩协议**：逐字段核验=绿、来源核验=蓝、关键字段核验=琥珀、待核实=黄；「即将截止」=红色强调；「报名已截止」=中性灰；公开薪资=品牌深绿高亮胶囊。
- **外链行为**：全部来源链接与外部风评跳转链接均使用 `target="_blank" rel="noopener noreferrer"`，并注明第三方参考性质。

# 4. 全局框架（Header / Footer）

- Header：品牌「交点 Careers」回首页；导航 8 链接——岗位匹配（`/match`）、探索岗位（`/jobs`）、江浙沪高校（`/colleges`）、方向分析（`/analysis`）、市场观察（`/market`）、实习岗位（`/internships`）、交叉方向（`/directions`）、收藏（`/favorites`）。移动端横向滚动。
- Footer：品牌标语、数据核验原则与来源免责声明。

# 5. 首页（/）

初始化行为：静态生成；读取最新岗位、全量核验统计、交叉方向计数、职能统计与三类重点方向市场观察入口。

| 控件 | 触发 | 期望输入 | 成功时的界面表现 | 非法输入/失败时的界面表现 |
| --- | --- | --- | --- | --- |
| 关键词搜索框 + 「搜索」按钮 | 提交表单 | 关键词/地区/城市组合 | 跳转 `/jobs?q=…&region=…&city=…` | 空提交跳转全量 `/jobs` |
| 热门检索快选词（第 4 轮新增） | 点击 | 预设热词（哲学、语言学、AI for Science、项目管理、产品经理、博士后、高校教师、事业单位） | 一键跳转对应 `/jobs` 筛选 URL | 无 |
| 地区与城市按钮组 | 点击 | 单选/再点取消 | 高亮选中；选浙/苏展开城市按钮；切换地区清空城市 | 无 |
| 重点机会快选条（第 4 轮新增） | 点击 | 「即将截止」「最近新增」「高校与科研」「事业单位」 | 跳转对应预设参数 `/jobs` 页 | 计数为 0 时仍可跳转并展示空态 |
| 市场观察核心方向导流卡（第 4 轮新增） | 点击 | 项目管理 / 产品经理 / AI for Science | 跳转 `/market/roles#{roleId}` 深度分析对应区块 | 无 |
| 江浙沪院校、方向分析、核验摘要、交叉方向、职能入口、精选岗位 | 点击 | — | 跳转对应详情或筛选页 | 无岗位方向/职能自动隐藏 |

# 5a. 岗位匹配页（/match）

沿用第 3 轮规格：教育经历（阶段+专业，可自定义阶段）、工作经历（岗位名）、技能特长三组动态增删与本地持久化，纯本地实时打分与可核对理由展示，支持地区与单位类型组合筛选与一键清空。

# 6. 岗位列表页（/jobs）

初始化行为：从 URL 恢复全部筛选参数；调用统一数据门面计算匹配结果与各维度实时分面计数（facets）。

| 控件 | 触发 | 期望输入 | 成功时的界面表现 | 非法输入/失败时的界面表现 |
| --- | --- | --- | --- | --- |
| 快捷场景标签栏（第 4 轮新增） | 点击 | 全部 / 正在招聘 / 即将截止 / 最近新增 / 高校与科研 / 事业单位 / 哲学与文科 / 语言学 | 一键设置对应筛选组合并高亮当前场景，分页重置为 1 | 再次点击已选中场景恢复全部 |
| 已选条件胶囊条（第 4 轮新增） | 点击 `×` 或「清空全部」 | — | 单项移除对应筛选并刷新列表与 URL；无激活筛选时隐藏本条 | 无 |
| 侧边栏筛选项（含实时计数，第 4 轮强化） | 输入/选择 | 关键词、地区、城市、单位类型、岗位类型、岗位职能、学历、主学科、第二学科/技能、招聘状态、新增时间、仅看即将截止 | 地区、单位类型与岗位职能选项附带当前目录计数；变更即过滤并同步 URL | 非枚举/非法值按无筛选处理 |
| 排序与分页控件 | 选择/点击 | `newest`/`verified`/`deadline`；页码 | 重排或翻页；越界页码钳制为合法范围 | 非法排序回退 `newest`，非法页码按 `1` |
| JobCard（第 4 轮专业升级） | 点击 | 标题、单位名、学科/职能标签、「看单位风评」、「查看原文」、收藏心形 | 醒目展示公开薪资、截止倒计时、单位性质与学历；点单位名跳转 `/jobs?q={单位}`；点学科/职能标签跳转对应筛选；点「看单位风评」直达 `/jobs/{id}#employer-research`；收藏同步 localStorage | localStorage 不可用时收藏静默回退 |

# 7. 岗位详情页（/jobs/[id]）

初始化行为：构建期静态生成；按 ID 查询岗位、同单位其他岗位、相似方向/职能推荐岗位及按单位性质定制的多平台外部调研分组；ID 不存在渲染 404 页。

| 控件/区块 | 触发 | 期望输入 | 成功时的界面表现 | 非法输入/失败时的界面表现 |
| --- | --- | --- | --- | --- |
| 页内快捷锚点导航条（第 4 轮新增） | 点击 | 条件信息 / 岗位职责 / 报名窗口 / 单位待遇与风评 / 原页核验 / 相关岗位 | 平滑定位至页面对应区块，仅渲染当前岗位存在的区块锚点 | 区块不存在时自动不展示该锚点 |
| 单位名与学科/职能标签（第 4 轮强化） | 点击 | — | 点击单位名跳 `/jobs?q={单位}`；点击学科/职能标签跳对应 `/jobs` 筛选列表 | 无 |
| 核验层级条、条件信息区、职责区、优先条件区、本站说明区、报名窗口区、原页核验锚点 | 纯展示 | — | 沿用按字段存在性全量展示与长文本不截断规则 | 字段缺失行不渲染、不编造 |
| 单位待遇与风评跳转中心（`#employer-research`，第 4 轮大幅升级） | 点击 | 外部平台跳转按钮 | 按单位性质分四组展示稳定 HTTPS 链接：①薪酬与待遇（知乎、小红书、职友集/看准）；②风评与在职体验（知乎评价、小红书体验、脉脉/高校青椒与科学网评价）；③面试与考核（小红书/知乎面经与考核）；④机构背景核验（单位官方招聘检索、企查查/天眼查公开主体核验）。附小红书直达备用链接与第三方参考声明 | 全部新标签页打开，不阻断主页面 |
| 右侧吸顶摘要与操作卡（第 4 轮升级） | 点击 | 「前往来源页面」「收藏」「复制岗位链接」「查看该单位全部岗位」 | 主 CTA 新标签打开原公告；复制链接后按钮短时反馈「已复制链接」；展示公开薪资高亮、学历、地点、单位类型、发布/截止与倒计时 | 剪贴板 API 不可用时降级提示手动复制 |
| 同单位其他岗位 & 相似方向推荐（`#related-jobs`，第 4 轮新增） | 点击 | 岗位卡链接 | 展示同单位其他在招岗位（最多 4 条）与同方向/同职能相似岗位（最多 4 条），点击跳转对应详情页 | 无相关岗位时不渲染对应子块 |

# 8. 市场观察页（/market）与核心方向需求分析页（/market/roles）

初始化行为：静态生成；由 `MarketService` 将 `market-role-insights.ts` 与 `jobsCatalog` 实时统计聚合后渲染。

| 控件/区块 | 触发 | 期望输入 | 成功时的界面表现 | 非法输入/失败时的界面表现 |
| --- | --- | --- | --- | --- |
| `/market` 三类核心岗位需求分析总览（第 4 轮新增） | 点击 | 项目管理 / 产品经理 / AI for Science 卡片与「查看深度需求分析」按钮 | 展示每个方向的核心趋势摘要、薪资与门槛口径、站内实时在招岗位数、热门城市与直达 `/jobs` 筛选按钮及 `/market/roles#{id}` 深度入口 | 某方向站内为 0 条时仍展示分析与市场参考链接 |
| `/market/roles` 方向锚点切换与深度报告（第 4 轮新增） | 点击 | 顶部三方向快速切换锚点 + 每个方向的站内岗位跳转 + 外部权威报告链接 | 每个方向完整呈现：①市场趋势与需求画像；②四类用人单位（科技企业/新型研究机构/高校实验室/事业单位与国企）需求对比表；③核心能力模型与技能工具栈；④人文社科与交叉背景切入路径及作品集清单；⑤站内实时岗位分布与直达筛选；⑥公开报告来源链接 | 外链新标签打开；无输入错误场景 |
| 既有宏观报告、机器人样本专题（`/market/robotics`）与平台通道 | 点击 | — | 沿用既有行为不变 | — |

# 9. 其他 Web 页面

- `/colleges`、`/colleges/[category]`、`/directions`、`/favorites`、`/internships`、`/analysis`、`/404` 沿用既有交互规格，保持全部链接与筛选兼容。

# 10. 模块间交互线协议（独立后端 REST API）

独立后端服务监听 `http://127.0.0.1:${PORT || 3001}`，全部响应返回 `Content-Type: application/json; charset=utf-8` 并携带 `Access-Control-Allow-Origin: *`，使用 §3 统一信封。

| 端点 | 方法 | 预期输入 | 成功输出（`data` 字段） | 边界检查与错误处理 |
| --- | --- | --- | --- | --- |
| `/api/v1/health` | `GET` | 无 | `{ status: "ok", catalogCount, verifiedCounts, apiVersion: "v1" }` | 非 GET → `405 E_METHOD_NOT_ALLOWED` |
| `/api/v1/jobs` | `GET` | 查询参数：`q, region, city, org_type, job_type, function, education, discipline, secondary_discipline, status, recent, deadline_soon, sort, page, limit, include_facets` | `{ items: Job[], total, page, limit, totalPages, facets?: JobFacets }` | `limit` 限制 1–100（越界返回 `400 E_BAD_REQUEST`）；非数字 `page`/`limit` 返回 `400`；非枚举筛选按无筛选处理 |
| `/api/v1/jobs/facets` | `GET` | 同 `/api/v1/jobs` 的筛选参数（可选） | `JobFacets`（`total`, `regions`, `orgTypes`, `jobFunctions`, `disciplines`, `statuses`, `verificationLevels`, `deadlineSoonCount`, `recent30Count`） | 非 GET → `405` |
| `/api/v1/jobs/:id` | `GET` | 路径参数 `id`（正整数） | `{ job: Job, researchGroups: EmployerResearchGroup[], sameOrgJobs: Job[], similarJobs: Job[] }` | 非正整数 `id` → `400 E_BAD_REQUEST`；查无记录 → `404 E_NOT_FOUND` |
| `/api/v1/employers/:name` | `GET` | 路径参数 `name`（URL 编码单位名） | `{ name, orgType, jobCount, cities, jobs: Job[], researchGroups: EmployerResearchGroup[] }` | 空单位名 → `400`；站内无记录 → `404 E_NOT_FOUND` |
| `/api/v1/market/insights` | `GET` | 无 | `{ updatedAt, macroReport, roles: MarketRoleInsightView[], roboticsSummary }` | 非 GET → `405` |
| `/api/v1/match` | `POST` | JSON 请求体：`{ profile: UserProfile, filters?: { region?, org_type? } }` | `{ total, results: MatchResult[] }` | 非法 JSON 或缺少合法 `profile` 对象 → `400 E_BAD_REQUEST`；非 POST → `405` |

# 11. 维护者命令行交互规格

沿用既有 `audit:jobs`、`audit:jobs:offline`、`add:jobs`、`recheck:legacy`、`extract:fields`、`refresh:sources`、`maintain:jobs`、`collect:robotics`、`collect:robotics:offline`、`parse:jobs`、`inbox`、`build`、`dev`、`start`、`test` 规格，新增：

| 命令 | 输入 | 成功输出 | 失败表现 |
| --- | --- | --- | --- |
| `npm run api` | 可选环境变量 `PORT`（默认 `3001`）、`HOST`（默认 `127.0.0.1`） | 控制台打印 `Jiaodian Careers API listening on http://{host}:{port}` 与当前岗位目录总数，进入服务监听 | 端口被占用或绑定失败时向 stderr 打印原因并以退出码 1 退出 |

# 12. 端到端交互序列

1. **求职者发现与决策链**：首页点热词「哲学」或「语言学」→ `/jobs` 通过快捷标签和实时计数二次收敛 → 在卡片上查看薪资/截止状态并点击「看单位风评」直达详情页 `#employer-research` → 查看知乎/小红书/青塔等平台待遇与风评 → 浏览页尾「同单位其他岗位」→ 点击「前往来源官网」投递并收藏。
2. **求职者市场洞察链**：导航进 `/market` → 浏览项目管理/产品经理/AI for Science 概览 → 进入 `/market/roles` 细读四类单位要求与作品集清单 → 点击「查看站内该方向在招岗位」直达过滤后的 `/jobs`。
3. **前后端分离 API 链**：开发者运行 `npm run api` → 请求 `GET /api/v1/health` 确认就绪 → 请求 `GET /api/v1/jobs?region=浙江&include_facets=1` 与 `GET /api/v1/jobs/:id` 获取完整结构化数据与单位风评跳转集。

# 13. 交互验收口径

1. 既有交互验收口径 1–12 全部保持通过。
2. `/jobs` 快捷场景标签、已选条件胶囊单项移除、`deadline_soon=1` 筛选与筛选器实时计数均工作正常且与 URL 双向同步。
3. JobCard 突出薪资、单位性质、截止倒计时，支持点击单位名/学科/职能跳转筛选与直达详情页 `#employer-research`。
4. 岗位详情页锚点导航、复制链接按钮、多平台分组单位待遇风评跳转中心（按 `org_type` 差异化呈现）、同单位及相似岗位推荐均正常渲染。
5. `/market` 与 `/market/roles` 完整展示项目管理、产品经理与 AI for Science 三类需求分析，计数与直达 `/jobs` 筛选一致。
6. 独立后端 REST API 七个端点全部按 §10 契约返回规范信封与状态码（200/400/404/405）。
