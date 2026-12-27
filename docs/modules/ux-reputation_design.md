# ux-reputation 模块设计文档

# 1. 模块职责与边界

本模块负责提升招聘网站的展示专业度与求职决策效率，覆盖以下业务闭环：在首页提供热词检索、重点机会入口与市场观察导流；在岗位列表页提供快捷场景切换、已选条件胶囊与分面实时计数；在岗位卡片突出薪资、单位性质与快捷跳转；在岗位详情页提供页内锚点导航、链接复制、同单位及相似岗位推荐，以及按单位性质定制的多平台待遇与风评调研跳转中心。

数据与代码所有权：
- `src/lib/research-links.ts`（多平台外部调研链接生成与旧版兼容导出）
- `src/lib/data.ts`（新增 `deadline_soon` 筛选条件、`getJobFacets` 分面统计与 `getRelatedJobs` 相关岗位推荐纯函数）
- `src/components/jobs/employer-research-links.tsx`（多平台分组单位待遇与风评跳转组件）
- `src/components/jobs/copy-link-button.tsx`（详情页复制链接客户端按钮）
- `src/components/jobs/job-card.tsx`（岗位列表卡片组件）
- `src/app/jobs/page.tsx`（岗位列表与筛选页）
- `src/app/jobs/[id]/page.tsx`（岗位详情页）
- `src/app/page.tsx`（首页门户）

边界（不负责什么）：不修改 `src/data/jobs/` 下的原始岗位批次数据；不抓取或伪造第三方社区评论与评分文本；不修改独立后端 REST API 路由与仓储层；严格保留既有核验层级色彩协议、空字段统一提示条契约（契约 19）、详情页区块判定纯函数契约（`detailSections`）与第三方参考声明契约（契约 25）。

# 2. 内部结构

```text
src/
├── lib/
│   ├── research-links.ts              # 保留 getResearchLinks；新增 getEmployerResearchGroups（按 org_type 分四组生成稳定 HTTPS 检索链接）
│   └── data.ts                        # 扩展 JobFilters.deadline_soon；新增 getJobFacets、getRelatedJobs 纯函数
├── components/jobs/
│   ├── employer-research-links.tsx    # 四组卡片式多平台调研中心（带 #employer-research 锚点、单位性质提示、小红书备用直链与免责声明）
│   ├── copy-link-button.tsx           # 客户端「复制岗位链接」按钮，带 2 秒反馈与剪贴板降级提示
│   └── job-card.tsx                   # 薪资高亮、全层级单位性质展示、单位/标签可点击跳转、底部直达详情/待遇风评/原文操作区
└── app/
    ├── page.tsx                       # Hero 热词快选、重点机会实时计数快选条、市场观察三方向导流卡
    └── jobs/
        ├── page.tsx                   # 快捷场景标签栏、已选条件胶囊条、带分面计数的侧边栏与 deadline_soon 勾选框
        └── [id]/page.tsx              # 动态页内锚点导航条、可点击单位/标签、升级吸顶摘要卡、底部 #related-jobs 相关岗位区
```

# 3. 内部数据流

1. **单位待遇与风评调研链**：`Job`（单位名、岗位名、单位性质、城市） → `getEmployerResearchGroups(job)` 按 `org_type` 区分高校、事业单位、科研院所、企业，对检索词执行 URL 百分号编码（`encodeURIComponent`）后组装为四组固定 HTTPS（加密超文本传输协议）检索链接 → `EmployerResearchLinks` 渲染分组卡片、外链图标与小红书直达备用入口。
2. **岗位列表检索与分面链**：URL 查询参数（`URLSearchParams`） ↔ 客户端 `filters` 状态双向同步（含 `deadline_soon=1`）→ `getJobs(filters)` 执行筛选排序分页，`getJobFacets()` 计算全目录分面计数 → 渲染快捷场景栏、已选条件胶囊条、带计数的侧边栏控件与 `JobCard`。
3. **岗位详情与相关推荐链**：路由参数 `id` → `getJob(id)` 取岗位记录，`detailSections(job)` 与 `applicationWindow` 决定区块显隐，`getEmployerResearchGroups(job)` 生成四组调研入口，`getRelatedJobs(job, 4)` 计算同单位其他岗位与相似方向岗位 → 生成仅包含当前存在区块的页内锚点导航条，静态渲染正文、吸顶摘要卡与 `#related-jobs` 区块。
4. **首页门户导流链**：`getJobs({ limit: 1000 }).jobs` 读取全量公开目录 → `getJobFacets(publishedJobs)` 与 `getJobFunctionEntries(publishedJobs)` 本地计算计数 → 渲染 Hero 热门检索词、重点机会快选条、市场观察三方向导流卡与既有核验摘要、交叉方向、职能入口、精选岗位。

# 4. 内部数据结构

- **`EmployerResearchGroupId`**：`'compensation' | 'reputation' | 'interview' | 'background'`，必填，固定四个取值，对应薪酬与待遇、风评与在职体验、面试与考核、机构背景核验。
- **`EmployerResearchLink`**：
  - `platform`：`string`，必填，目标平台中文名称（如「知乎」「小红书」「职友集」「脉脉」「科学网」「天眼查」）。
  - `label`：`string`，必填，向求职者展示的动作文案。
  - `query`：`string`，必填，拼接后的检索关键词文本（已去除首尾空白）。
  - `href`：`string`，必填，必须以 `https://` 开头且查询参数经 `encodeURIComponent` 编码的稳定检索地址。
  - `directHref`：`string`，可选，仅小红书条目提供，指向小红书网页站内直达搜索地址（以 `https://` 开头）。
  - `badge`：`string`，可选，渠道性质短标签（如「薪酬口碑」「高校专项」「主体核验」）。
- **`EmployerResearchGroup`**：
  - `id`：`EmployerResearchGroupId`，必填。
  - `title`：`string`，必填，分组标题。
  - `subtitle`：`string`，必填，分组说明。
  - `links`：`EmployerResearchLink[]`，必填，每组至少包含 2 条链接。
- **`JobFacets`**：
  - `regions` / `orgTypes` / `jobFunctions` / `disciplines` / `statuses` / `verificationLevels`：`Record<string, number>`，必填，各维度枚举值对应的当前岗位数（非负整数）。
  - `deadlineSoonCount`：`number`，必填，当前处于「招聘中」且距离截止日剩余 0 至 7 天的岗位数。
  - `recent30Count`：`number`，必填，入库日期（`fetched_at`）在最近 30 天内（含第 30 天边界）的岗位数。
- **`RelatedJobsResult`**：
  - `sameOrgJobs`：`Job[]`，必填，同单位其他岗位列表（排除自身，上限由 `limit` 控制，默认 4）。
  - `similarJobs`：`Job[]`，必填，按共享主学科、共享职能、同城市、同单位类型加权排序的相似岗位列表（排除自身及 `sameOrgJobs` 中已出现的岗位，上限由 `limit` 控制，默认 4）。

跨字段约束：`sameOrgJobs` 与 `similarJobs` 均不得包含当前岗位 `job.id`，且两个数组的岗位 `id` 集合互斥无重叠。

# 5. 内部状态机

不适用（本模块不含跨页面持久化状态机；客户端组件仅维护页面局部交互态，包括移动端筛选抽屉开关状态与 `CopyLinkButton` 的 `idle → copied / fallback → idle` 短时提示状态）。
