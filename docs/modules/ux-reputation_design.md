# ux-reputation 模块设计文档

# 1. 模块职责与边界
职责：升级站点专业性与求职决策便利性——强化岗位卡片关键字段高亮与直达跳转、岗位列表快捷场景与分面计数、岗位详情页内锚点导航与相关岗位推荐、首页热词快选，以及按单位性质定制的多平台待遇与风评外部调研跳转中心。
数据所有权：`src/lib/research-links.ts`、`src/components/jobs/employer-research-links.tsx`、`src/components/jobs/copy-link-button.tsx`、`src/components/jobs/job-card.tsx`、`src/app/jobs/page.tsx`、`src/app/jobs/[id]/page.tsx`、`src/app/page.tsx`。
边界：不修改岗位原始批次数据；不抓取第三方社区评论；保留既有核验层级色彩与空字段提示契约（契约 19、25）。

# 2. 内部结构
- `src/lib/research-links.ts`：向后兼容保留 `getResearchLinks(job)`，新增 `getEmployerResearchGroups(job)`，按 `org_type` 区分高校/科研院所/事业单位/企业，生成四组结构化多平台检索链接（薪酬与待遇、风评与在职体验、面试与考核、机构背景核验）。
- `src/components/jobs/employer-research-links.tsx`：四组卡片式多平台跳转面板，附小红书直达备用链接与第三方参考声明，锚点 `id="employer-research"`。
- `src/components/jobs/copy-link-button.tsx`：客户端「复制岗位链接」按钮组件，复制当前页 URL 并提供短时成功反馈。
- `src/components/jobs/job-card.tsx`：突出公开薪资、截止倒计时、单位性质与学历；支持点击单位名/学科/职能跳转筛选；新增「看待遇风评」快捷跳转链接至 `/jobs/{id}#employer-research`。
- `src/app/jobs/page.tsx`：新增快捷场景栏、激活筛选胶囊、侧边栏分面计数与 `deadline_soon` URL 参数联动。
- `src/app/jobs/[id]/page.tsx`：新增页内快捷锚点条、吸顶摘要操作区升级、同单位其他岗位与相似方向推荐区块（`#related-jobs`）。
- `src/app/page.tsx`：新增 Hero 热门关键词快选条、重点机会快捷入口与市场观察三方向导流卡。

# 3. 内部数据流
- 列表页：`URLSearchParams` ↔ `filters` 状态 → `careerClient.searchJobs` + `careerClient.getJobFacets` → 渲染快捷标签、激活胶囊、带计数下拉项与 `JobCard`。
- 详情页：`id` → `careerClient.getJobDetail(id)` → 同时获得 `job`、`researchGroups`、`sameOrgJobs`、`similarJobs` → 静态渲染主内容、锚点栏、风评中心与相关岗位。

# 4. 内部数据结构
- `EmployerResearchGroup`：`{ id: 'compensation' | 'reputation' | 'interview' | 'background'; title: string; subtitle: string; links: EmployerResearchLink[] }`。
- `EmployerResearchLink`：`{ platform: string; label: string; query: string; href: string; directHref?: string; badge?: string }`。

# 5. 内部状态机
不适用（仅客户端组件含局部 UI 态：移动端筛选抽屉开关、复制成功 2 秒瞬态提示）。
