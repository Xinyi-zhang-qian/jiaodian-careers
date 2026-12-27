# ux-reputation 模块交互文档

# 1. 交互面总览
- 页面控件交互规格完整定义于 `docs/interaction.md` §5、§6、§7，此处不重复。
- 模块公共函数接口：`getEmployerResearchGroups(job)`、`getResearchLinks(job)`。

# 2. `getEmployerResearchGroups(job)`
| 项目 | 内容 |
| --- | --- |
| 签名 | `getEmployerResearchGroups(job: Pick<Job, 'organization' | 'title' | 'org_type' | 'city'>): EmployerResearchGroup[]` |
| 预期输入 | 包含单位名、岗位名、单位类型与可选城市的岗位子集 |
| 预期输出 | 固定返回 4 个分组（`compensation` 薪酬与待遇、`reputation` 风评与在职体验、`interview` 面试与考核、`background` 机构背景核验），每组 ≥2 条有效 HTTPS 外链；高校/科研院所/事业单位组含青塔/科学网/人事处官网等针对性入口，企业组含脉脉/看准/职友集与工商主体核验入口 |
| 边界检查 | `organization` 或 `title` 含空白或特殊符号时正确 `encodeURIComponent` 编码；全部 `href` 以 `https://` 开头 |
| 错误处理 | 纯函数不抛异常 |

# 3. `getResearchLinks(job)`（向后兼容接口）
| 项目 | 内容 |
| --- | --- |
| 签名 | `getResearchLinks(job: Pick<Job, 'organization' | 'title'>): ResearchLink[]` |
| 预期输入 | 单位名与岗位名 |
| 预期输出 | 保持原有 3 条小红书站内稳定搜索链接与 `directHref` 直达链接，兼容既有 `jobs-ui.test.ts` 断言 |
| 边界检查 | 首尾空白自动 `trim()` |
| 错误处理 | 纯函数不抛异常 |
