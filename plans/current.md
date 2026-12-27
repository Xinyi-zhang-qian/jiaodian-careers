# 当前计划 — 第 4 轮：正式前后端架构重构、体验与风评跳转升级、京沪江浙人文交叉岗位增补及市场观察分析

创建日期：2026-12-27
状态：已批准并全部执行完毕（`::ci` 于 2026-12-27 通过）

## 1. 核心功能

（继承自 `docs/requirements.md` V5.0）本轮交付四项核心能力：
1. 清理仓库冗余残留（未使用默认 SVG、临时脚本、废弃托管配置、审查 HTML、过期 worktree），建立面向扩展的正式前后端分层架构（`src/domain/` 领域层、`src/repositories/` 仓储适配器层、`src/server/` 后端业务服务与 REST 路由、`server/index.ts` 独立可运行 API 服务、`src/services/career-client.ts` 双模式前端门面）。
2. 专业化改造招聘前端体验与跳转链路：岗位列表新增快捷场景、已选条件胶囊、实时分面计数与即将截止筛选；岗位卡片突出薪资/单位性质/截止状态与快捷跳转；详情页新增页内锚点导览、复制链接、同单位与相似方向岗位推荐；按单位性质全面升级多平台**单位待遇与风评调研跳转中心**；优化首页热词与重点机会入口。
3. 在市场观察（`/market` 与新增 `/market/roles`）发布**项目管理、产品经理、AI for Science**三类岗位深度需求分析，并与站内实时岗位计数和直达筛选联动。
4. 多途径检索、核验并新增至少 40 条北京及江浙沪（上海、江苏、浙江）地区高校、新型研究机构、事业单位的哲学、交叉学科、基础文科、语言学岗位。

## 2. 接口与测试

- 前端 Web 接口：`/`、`/jobs`、`/jobs/[id]`、`/market`、`/market/roles`（新增）。
- 后端 REST API 接口：`npm run api` 启动 `server/index.ts`，暴露 `/api/v1/health`、`/api/v1/jobs`、`/api/v1/jobs/facets`、`/api/v1/jobs/:id`、`/api/v1/employers/:name`、`/api/v1/market/insights`、`POST /api/v1/match`。
- 拟新增测试（全部登记 `docs/test.md` 并纳入 `npm run test`）：
  - `scripts/tests/platform-arch.test.ts`：冗余清理断言、仓储与分面统计断言、REST API 全端点（含真实 HTTP 端口请求与 200/400/404/405 边界）断言。
  - `scripts/tests/ux-reputation.test.ts`：多平台单位待遇风评分组链接（区分高校/科研院所/事业单位/企业）、`deadline_soon` 过滤与页面接线断言。
  - `scripts/tests/market-insights.test.ts`：三类核心岗位需求分析数据完整性、来源 URL 合法性与实时站内计数一致性断言。
  - `scripts/tests/data-acquisition-r4.test.ts`：新增批次 ≥40 条、四地覆盖、三类单位覆盖、四类人文交叉学科覆盖与唯一性断言。
  - `scripts/tests/integration.test.ts` 扩展：新增 `/market/roles/index.html` 导出与全量详情页断言。

## 3. 模块划分

| 模块 | 性质 | 模块文档 |
| --- | --- | --- |
| `platform-arch` | 新增 + 清理 | `docs/modules/platform-arch_{design,interaction}.md` |
| `ux-reputation` | 改造 | `docs/modules/ux-reputation_{design,interaction}.md` |
| `market-insights` | 新增 + 改造 | `docs/modules/market-insights_{design,interaction}.md` |
| `data-acquisition-r4` | 数据增补 | `docs/modules/data-acquisition-r4_{design,interaction}.md` |

耦合与并行策略：`platform-arch` 先行落地领域层与仓储/服务基座，或者 4 模块在各自独立 git worktree（`dev/*`）中分工明确、互不冲突（`data-acquisition-r4` 只新增批次与注册 `index.ts`；`market-insights` 新增 `src/data/market-role-insights.ts` 与 `/market` 页面；`platform-arch` 新建 `domain/repositories/server/services/server` 并清理冗余；`ux-reputation` 改造 `research-links` 与页面组件）；`::mergelocal` 统一合并并处理共享文件（`package.json`、`docs/test.md`、`src/app/page.tsx`）并跑受影响测试。

## 4. 模块间接口与数据流（diff）

- 新增领域契约：`src/domain/{types,taxonomy,repositories}.ts`，由 `src/lib/{types,utils}.ts` 兼容重导出。
- 岗位查询扩展：`JobFilters` 增加 `deadline_soon?: boolean`；`StaticJobRepository` 产出 `JobFacets` 供 `/jobs` 与 `/api/v1/jobs/facets` 共用。
- 单位调研扩展：`getEmployerResearchGroups(job)` 产出 4 组多平台链接，供 `EmployerResearchLinks` 与 `/api/v1/employers/:name` 共用。
- 市场洞察扩展：`market-role-insights.ts` 经 `MarketService` 结合 `jobsCatalog` 产出实时 `MarketRoleInsightView[]`，供 `/market`、`/market/roles` 与 `/api/v1/market/insights` 共用。

## 5. 模块内数据流

见各模块设计文档 §3。

## 修改清单

### 代码
- 清理删除：`public/{file,globe,next,vercel,window}.svg`、`scripts/tmp-{merge,verify}-acq.ts`、`.openai/hosting.json`、`docs/platform-review-2026-12-15.html`；`.gitignore` 追加 `招聘文件/`
- 新增架构层：`src/domain/*`、`src/repositories/*`、`src/server/**/*`、`src/services/career-client.ts`、`server/index.ts`；`package.json` 新增 `api` 脚本
- 体验与风评升级：`src/lib/research-links.ts`、`src/lib/data.ts`、`src/components/jobs/{employer-research-links,copy-link-button,job-card}.tsx`、`src/app/{page,jobs/page,jobs/[id]/page}.tsx`
- 市场需求分析：`src/data/market-role-insights.ts`、`src/components/market/role-demand-cards.tsx`、`src/app/market/{page,roles/page}.tsx`
- 岗位数据增补：`src/data/jobs/bj-yrd-humanities-2026-12.ts`、`src/data/jobs/index.ts`
- 测试新增与更新：`scripts/tests/{platform-arch,ux-reputation,market-insights,data-acquisition-r4}.test.ts`、`scripts/tests/integration.test.ts`

### 文档
- `docs/requirements.md`（V5.0）、`docs/design.md`（V4.0）、`docs/interaction.md`（V4.0）
- `docs/modules/{platform-arch,ux-reputation,market-insights,data-acquisition-r4}_{design,interaction}.md`
- `docs/test.md`、`README.md`、`plans/current.md`、`plans/2026-11-06.md`

## Checklist

- [x] `platform-arch`：清理冗余文件与旧配置 + 落地领域层/仓储层/后端 REST API（`npm run api`）与前端双模式门面 + 模块测试
- [x] `ux-reputation`：升级岗位卡片/列表（快捷场景、激活胶囊、分面计数）/详情页（锚点导航、复制链接、相关推荐）/首页热词 + 多平台单位待遇与风评跳转中心 + 模块测试
- [x] `market-insights`：整理并上线项目管理、产品经理、AI for Science 深度需求分析（`/market` 与 `/market/roles`）+ 站内实时数据联动 + 模块测试
- [x] `data-acquisition-r4`：多途径采集并核验北京及江浙沪高校、新型研究机构、事业单位的哲学、交叉学科、基础文科、语言学岗位 ≥40 条 + 模块测试
- [x] 模块间级和整库级的整合测试
