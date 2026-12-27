# ux-reputation 模块交互文档

# 1. 交互面总览

本模块承载的页面与控件交互规格完整定义于 `docs/interaction.md` §5（首页）、§6（岗位列表页）、§7（岗位详情页），此处只列出公共函数与组件接口规格，不重复展开页面交互表。

模块公共接口清单：
- `getEmployerResearchGroups(job)`（`src/lib/research-links.ts`）
- `getResearchLinks(job)`（`src/lib/research-links.ts`，向后兼容接口）
- `filterJobs(jobs, filters, today)` 新增 `deadline_soon` 筛选（`src/lib/data.ts`）
- `getJobFacets(jobs, today)`（`src/lib/data.ts`）
- `getRelatedJobs(job, limit, catalog)`（`src/lib/data.ts`）
- `EmployerResearchLinks` 与 `CopyLinkButton` 组件（`src/components/jobs/`）

# 2. `getEmployerResearchGroups(job)`

| 项目 | 内容 |
| --- | --- |
| 签名 | `getEmployerResearchGroups(job: Pick<Job, 'organization' | 'title' | 'org_type' | 'city'>): EmployerResearchGroup[]`；调用方：`EmployerResearchLinks`、`employers-service`、单元测试 |
| 预期输入 | 包含单位名称 `organization`、岗位标题 `title`、单位类型 `org_type` 与城市 `city` 的对象 |
| 预期输出 | 固定按 `['compensation', 'reputation', 'interview', 'background']` 顺序返回 4 组调研链接，每组至少 2 条链接，全部 `href` 与 `directHref` 均以 `https://` 开头。按 `org_type` 差异化配置渠道：企业配置知乎、小红书、职友集、看准网、脉脉与天眼查/企查查工商主体核验；科研院所配置知乎、小红书、职友集/看准网、科学网、脉脉与官方人事处/工商主体核验；高校与事业单位配置知乎、小红书、青塔/安家费或事业编待遇检索、科学网师资考核风评与官方人事处/单位概况检索 |
| 边界检查 | `organization`、`title`、`city` 含首尾空白或 `&`、`/`、`#` 等 URL 特殊字符时自动去除首尾空白并经 `encodeURIComponent` 编码；`city` 为空串时自动省略城市词不留多余空格 |
| 错误处理 | 纯函数，不抛异常 |

# 3. `getResearchLinks(job)`（向后兼容接口）

| 项目 | 内容 |
| --- | --- |
| 签名 | `getResearchLinks(job: Pick<Job, 'organization' | 'title'>): ResearchLink[]`；调用方：既有 `jobs-ui.test.ts` 与外部兼容调用方 |
| 预期输入 | 包含 `organization` 与 `title` 的对象 |
| 预期输出 | 固定返回 3 条小红书检索入口（待遇分享、考核与面试、工作体验），`href` 为 Bing 站内限定搜索 HTTPS 链接，`directHref` 为小红书直达 HTTPS 链接 |
| 边界检查 | 单位名与岗位名首尾空白自动 `trim()`，查询词经 `encodeURIComponent` 编码 |
| 错误处理 | 纯函数，不抛异常 |

# 4. `filterJobs` 的 `deadline_soon` 筛选扩展

| 项目 | 内容 |
| --- | --- |
| 签名 | `filterJobs(jobs: Job[], filters?: JobFilters, today?: Date): Job[]`（`JobFilters` 新增 `deadline_soon?: boolean`）；调用方：`getJobs`、`/jobs` 页面、单元测试 |
| 预期输入 | `filters.deadline_soon` 为 `true` 时启用 7 天内即将截止筛选；为 `false` 或缺省时不过滤；`today` 可选，默认取系统当天 |
| 预期输出 | 启用时仅保留 `applicationStatus(job, today) === '招聘中'` 且 `deadlineDaysLeft(job, today)` 落在 `[0, 7]` 闭区间内的岗位；与其他筛选条件按逻辑与（AND）组合 |
| 边界检查 | 无截止日期、截止日早于当天（负数）、距离截止超过 7 天（≥8）、原始状态为「已截止」或「状态待核实」、报名开始日晚于当天（「尚未开始」）的记录均被排除 |
| 错误处理 | 纯函数，不抛异常 |

# 5. `getJobFacets(jobs, today)`

| 项目 | 内容 |
| --- | --- |
| 签名 | `getJobFacets(jobs?: Job[], today?: Date): JobFacets`；调用方：`/jobs` 页面、首页、单元测试 |
| 预期输入 | `jobs` 可选，缺省使用全量公开目录 `jobsCatalog`；`today` 可选，缺省取系统当天 |
| 预期输出 | 返回包含 `regions`、`orgTypes`、`jobFunctions`、`disciplines`、`statuses`、`verificationLevels`、`deadlineSoonCount`、`recent30Count` 的统计对象，各枚举键均初始化为 0 后累加；`deadlineSoonCount` 与 `filterJobs(jobs, { deadline_soon: true }, today).length` 一致，`recent30Count` 与 `filterJobs(jobs, { recent_days: '30' }, today).length` 一致 |
| 边界检查 | 空数组输入时返回各维度全为 0 的对象；`regions['其他地区']` 统计不属于北京、上海、天津、广东、浙江、江苏的岗位；非枚举职能标签不计入 `jobFunctions` |
| 错误处理 | 纯函数，不抛异常 |

# 6. `getRelatedJobs(job, limit, catalog)`

| 项目 | 内容 |
| --- | --- |
| 签名 | `getRelatedJobs(job: Job, limit?: number, catalog?: Job[]): RelatedJobsResult`；调用方：`/jobs/[id]` 页面、单元测试 |
| 预期输入 | `job` 为当前查看的岗位；`limit` 可选，默认 4；`catalog` 可选，默认全量公开目录 |
| 预期输出 | 返回 `{ sameOrgJobs, similarJobs }`：`sameOrgJobs` 为同单位其他岗位（按当前在招优先、发布日期倒序，最多 `limit` 条）；`similarJobs` 为排除自身与 `sameOrgJobs` 后，按共享主学科（+4）、共享职能（+3）、同归一化城市（+2）、同单位类型（+1）加权排序的相关岗位（仅保留得分大于 0 的记录，最多 `limit` 条） |
| 边界检查 | 两组均排除 `job.id` 且彼此无重叠 `id`；`limit <= 0` 时两组均返回空数组；目录中无同单位或无相关岗位时对应数组为空 |
| 错误处理 | 纯函数，不抛异常 |

# 7. UI 组件与页面接线契约

| 组件 / 页面 | 关键交互契约（与 `docs/interaction.md` §5–§7 对应） |
| --- | --- |
| `EmployerResearchLinks` | 根节点带 `id="employer-research"` 与 `scroll-mt-24`；显示针对当前 `org_type` 定制的提示徽标；每条外链带平台名与外链图标并使用 `target="_blank" rel="noopener noreferrer"`；底部附小红书直达备用链接与第三方参考声明 |
| `CopyLinkButton` | 客户端组件，点击复制当前页 URL，成功时 2 秒内显示「已复制链接」；浏览器不支持剪贴板接口或复制被拒时显示手动复制提示，不抛未捕获异常 |
| `JobCard` | 公开薪资以醒目样式展示；所有核验层级均展示 `org_type`；单位名链接至 `/jobs?q={单位}`；学科与职能标签链接至 `/jobs?discipline=` 与 `/jobs?function=`；底部提供「查看详情」「看待遇风评」（`/jobs/{id}#employer-research`）「查看原文」；严格保持 `hasConditionInfo` 统一提示条出现且仅出现一次 |
| `/jobs` 页面 | 支持 `deadline_soon=1` 参数；列表顶部提供 8 项快捷场景标签与已选条件胶囊条（单项 `×` 移除与一键清空）；侧边栏下拉项展示 `getJobFacets()` 计数，并新增「仅看 7 天内即将截止」勾选框 |
| `/jobs/[id]` 页面 | 主栏顶部展示动态页内锚点导航条（按区块存在性渲染 `#condition`、`#responsibilities`、`#application-window`、`#employer-research`、`#evidence`、`#related-jobs`）；单位名与学科/职能标签可点击跳筛选；右侧吸顶卡新增 `CopyLinkButton` 与「查看该单位全部岗位」；底部展示 `#related-jobs` 区块 |
| `/` 首页 | Hero 搜索框下方提供 8 项热门搜索快选词；新增重点机会实时计数快选条；新增市场观察三方向导流卡（`/market/roles#project-management`、`#product-manager`、`#ai-for-science`）；保留既有 `getJobFunctionEntries(publishedJobs)` 与 `getJobs({ limit: 1000 })` 全量本地统计方式 |
