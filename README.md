# 交点 Careers

面向人文、社会科学与理工科交叉人才的专业招聘信息与市场观察平台。项目聚合北京及江浙沪（上海、江苏、浙江）等重点城市的高校、新型研究机构、科研院所、事业单位与科技企业岗位（当前规范目录共 284 条、18 批次），按五层前后端架构组织，默认静态导出部署于 Render，同时支持独立运行 Node.js REST API 后端服务。每条岗位均标注核验层级并保留原始来源链接与原文证据，确保增补、复核与下架流程可重复。

**在线访问：[https://jiaodian-careers.onrender.com](https://jiaodian-careers.onrender.com)**

## 功能清单

- 首页（`/`）：关键词与地区/城市组合搜索、热门检索词快选（哲学、语言学、AI for Science、项目管理、产品经理、博士后、高校教师、事业单位）、重点机会快选条、市场观察三方向导流、核验摘要、交叉方向、跨学科职能入口与最新精选岗位
- 岗位列表（`/jobs`）：快捷场景标签（正在招聘、即将截止、最近新增、高校与科研、事业单位、哲学与文科、语言学）、已选筛选胶囊单项移除、侧边栏实时分面计数、12 维组合筛选与 3 种排序；卡片高亮公开薪资、单位性质、截止倒计时，支持点击单位名/学科/职能标签直筛与一键跳转详情页风评区
- 岗位详情（`/jobs/[id]`）：页内快捷锚点导览、核验层级提示条、按字段存在性全量展示条件信息与长文本、报名窗口、按单位性质定制的多平台**单位待遇与风评调研跳转中心**（知乎、小红书稳定检索与直达备用、脉脉、职友集/看准、青塔/科学网高校科研检索与工商主体/官网核验）、一键复制链接、原页核验锚点、同单位其他岗位与相似方向推荐
- 岗位匹配（`/match`）：填写教育经历（阶段 + 专业）、工作经历与技能特长，在浏览器本地按已核验信息与平台标签打分排序并给出可核对匹配理由（画像仅存浏览器本地，不上传）
- 市场观察（`/market`、`/market/roles`、`/market/robotics`）：新增**项目管理、产品经理、AI for Science**三类岗位深度需求分析（含四类用人单位对比、核心能力与工具栈、交叉背景切入路径、作品集清单与站内实时岗位计数联动），并保留人工智能宏观人才报告、全国机器人正式岗位样本分析（支持 JSON/CSV 下载）与招聘平台通道
- 江浙沪高校（`/colleges`、`/colleges/vocational`、`/colleges/undergraduate`）：按高职专科（双高计划）与普通本科分类检索江浙沪高校招聘目录，支持 CSV 下载
- 交叉方向（`/directions`）、收藏（`/favorites`）、实习岗位（`/internships`）、方向分析（`/analysis`）：11 个主×次学科方向入口、浏览器本地收藏、实习线索与七类方向比较

第三方招聘平台与外部社区内容可能随时间变化；申请前请打开原公告页面核对状态、薪资与资格要求。

## 本地运行

```bash
npm ci
npm run dev                # 启动前端开发服务器，http://localhost:3000
npm run api                # 启动独立后端 REST API 服务，默认 http://127.0.0.1:3001
npm run build              # 构建静态站点到 out/（prebuild 自动执行 offline 审计门禁）
npm run start              # 启动 Next.js 生产服务
npm run test               # 聚合运行 scripts/tests/ 下全部 15 个断言套件
npm run audit:jobs:offline # 离线结构与枚举审计
npm run maintain:jobs      # 按北京时间生成到期复核清单并刷新来源报告
```

### 独立后端 REST API 与双模式配置

`npm run api` 启动 `server/index.ts`，可通过环境变量 `HOST`（默认 `127.0.0.1`）与 `PORT`（默认 `3001`）配置监听地址，提供统一 JSON 信封（`{ ok, data, error, meta }`）的 7 个端点：

- `GET /api/v1/health`：服务健康状态与全库核验层级统计
- `GET /api/v1/jobs`：多维筛选、排序、分页与可选分面统计（`include_facets=1`、`deadline_soon=1`）
- `GET /api/v1/jobs/facets`：按地区、单位类型、岗位职能、学科、当前状态与核验层级返回实时计数
- `GET /api/v1/jobs/:id`：岗位详情、多平台单位调研链接、同单位其他岗位与相似方向推荐
- `GET /api/v1/employers/:name`：指定单位的聚合档案、在招岗位列表与多平台待遇风评链接
- `GET /api/v1/market/insights`：宏观人才报告、项目管理/产品经理/AI for Science 实时需求分析与机器人市场摘要
- `POST /api/v1/match`：根据请求体用户画像计算匹配推荐与理由

前端统一门面 `src/services/career-client.ts` 默认以 `static` 模式直调本进程领域服务（兼容纯静态导出）；配置环境变量 `NEXT_PUBLIC_API_BASE_URL` 后可切换为请求独立后端 REST API。

更新机器人市场样本时运行 `npm run collect:robotics`（离线重建用 `npm run collect:robotics:offline`），脚本会检查来源页面可访问性，按单位、岗位名称和城市去重，并生成页面数据以及 `public/data/` 下的 JSON、CSV。

## 整理微信群招聘线索

### 从手机发到 Mac

1. 让手机和 Mac 连上同一个可信的家庭 Wi-Fi，双击项目根目录的 `启动招聘收件箱.command`。首次使用本项目请先运行 `npm ci` 安装依赖。
2. 用手机相机扫 Mac 自动打开的二维码，在浏览器打开个人投稿页。若二维码没有弹出，终端也会显示完整地址。
3. 把微信中的公开招聘文字或公告网址粘贴进去，点「发送并解析」。页面会显示结果，草稿会保存在 Mac 的 `workspace/shares/`。可以在同一个页面继续发送。
4. 使用时保持电脑唤醒和终端打开，按 Control+C 停止。每次启动都会换一个口令，重启后需要重新扫码。

手机端每次最多接收 8000 个字符、5 条消息、3 个链接。用单独一行 `---` 分隔消息。收件箱自动尝试读取下文支持的网页。同一次运行期间，五分钟内重复发送完全相同的内容只保存一份。公告无法读取时会保留链接并提示复核。

如只需在电脑浏览器使用，可运行 `npm run inbox` 打开终端提示的本机地址。运行 `npm run inbox -- --lan` 与双击启动收件箱效果相同。

### 直接解析 Mac 上复制的文字或文件

在 Mac 上复制一条招聘文字或公告网址，双击项目根目录的 `解析招聘信息.command`。脚本只读取这一次复制的文字，不需要微信登录或外部 AI 服务。遇到 HTTPS 链接时，输入 `y` 并回车可尝试读取网页，直接回车只处理文字。完成后会在文本编辑器中打开结果。

```bash
npm run parse:jobs -- workspace/消息.txt          # 只处理本地文字
npm run parse:jobs -- workspace/消息.txt --fetch  # 同时尝试读取公告
pbpaste | npm run parse:jobs                     # 在 Mac 上直接解析复制的文字
```

草稿保存在 `workspace/shares/`，不直接进入前台目录。维护者应对照有效公告核对字段，补齐下节要求的来源信息后导入，并在发布前运行 `npm run audit:jobs`。

## 数据增补指引

新增岗位一律经增补脚本录入（手工编辑批次文件不被禁止，但同样必须通过审计门禁）：

```bash
npm run add:jobs -- <json路径> --batch <批次名>
```

JSON 文件为记录数组，每条记录必填字段：`title`、`organization`、`province`、`city`、`org_type`、`job_type`、`source_url`、`source_name`、`source_type`、`published_at`、`status`、`verification_level`、`source_title`、`source_evidence`。

核验层级照实标注，层级决定展示口径：

- **逐字段核验**：薪资、学历、专业、职责等条件逐项对照来源原文，`source_evidence` 至少提供 3 段能在来源页逐字命中的原文片段，来源必须使用 HTTPS；
- **来源核验**：已确认原公告中的单位与岗位名称及原文片段；
- **关键字段核验**：岗位名称、单位、地区与来源链接已纳入核验索引；
- 核对不到的字段一律留空，禁止根据机构背景或常见待遇推测补写；报名起止时间只取公告原文，`application_opens_at` 与 `deadline` 均为 `YYYY-MM-DD`，原文写明「长期有效」「招满为止」时不填截止日期，以 `application_info` 原文承载。

常用数据维护与核验命令：

```bash
npm run recheck:legacy                                        # 复核隔离清单并输出分类报告至 workspace/legacy-recheck/（清单为空时按 0 条报告）
npm run extract:fields -- --scan [--ids id1,id2] [--limit N]  # 抓取来源页抽取候选字段与证据到 workspace/extract/（只读）
npm run extract:fields -- --apply <确认json>                  # 写入人工确认的字段与证据并自动执行离线审计
npm run refresh:sources [--ids id1,id2] [--limit N]           # 在线分类来源现状到 workspace/source-refresh/
npm run audit:jobs                                            # 在线回源核验门禁（提交数据前必须通过）
```

`.github/workflows/source-maintenance.yml` 在工作日北京时间 09:00 自动运行 `maintain:jobs` 生成复核清单并刷新来源报告，不自动提交或推送代码。

平台分析标签（学科方向、岗位职能、技能）与公告原文分开标注，不得混入 `original_major_requirements`、`source_title`、`source_evidence` 等原文引用字段。

## 整体架构与目录结构

项目采用面向扩展的五层前后端分层结构：展示与交互层 → 前端统一数据门面 → 后端应用服务与 REST 路由层 → 共享领域与仓储适配器层 → 规范数据资产与采集核验管线。未来如需接入 PostgreSQL、SQLite 或全文搜索引擎，只需新增仓储适配器实现 `src/domain/repositories.ts` 端口接口，无需改动前端与业务服务。

- `server/index.ts`：独立可运行后端 REST API 服务启动入口（`npm run api`）
- `src/domain/`：共享领域模型（`types.ts`）、分类枚举与文本归一化（`taxonomy.ts`）、仓储端口接口（`repositories.ts`）
- `src/repositories/`：岗位、单位与市场洞察仓储适配器（`static-job-repository.ts`、`employer-repository.ts`、`market-repository.ts`）
- `src/server/`：后端业务服务（`services/{jobs,employers,market,match}-service.ts`）与轻量 REST 路由器（`http/router.ts`）
- `src/services/career-client.ts`：前端统一数据访问门面（支持 `static` 与 `api` 双模式）
- `src/data/`：规范岗位批次目录（`jobs/*.ts` 经 `jobs/index.ts` 显式聚合为 `jobsCatalog`）、核心方向市场需求分析（`market-role-insights.ts`）与内容数据集
- `src/lib/`：向后兼容类型/工具重导出、查询与分面统计、匹配引擎、单位多平台调研链接构造与浏览器本地 hooks
- `src/app/`、`src/components/`：Next.js App Router 页面路由与领域组件
- `scripts/`：核验审计（`audit-verified-jobs.ts`）、增补录入（`add-jobs.ts`）、字段提取（`extract-fields.ts`）、来源刷新（`refresh-sources.ts`）、遗留复核（`recheck-legacy.ts`）、定期维护（`maintenance/`）、微信线索解析与收件箱（`parse-jobs.ts`、`inbox/`）、机器人市场采集（`collect-robotics-market.ts`）、公共逻辑（`lib/`）与自动化测试（`tests/`）
- `public/data/`：可下载公开数据（机器人市场 JSON/CSV、江浙沪高校招聘清单 CSV）
- `docs/`、`plans/`：需求、系统设计、用户交互、模块规格、测试注册表与开发计划文档

## 部署

站点默认以静态形式部署在 Render（仓库根目录 `render.yaml`）：

- 运行类型：Static Site
- 构建命令：`npm ci && npm run build`
- 发布目录：`out`
- 推送到 `main` 分支后自动部署；一切远程推送经命令系统 `::push` 手动触发，offline 审计未通过时构建中止
