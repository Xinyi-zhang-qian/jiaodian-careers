# 交点 Careers

面向人文、社会科学与理工科交叉人才的招聘信息静态站点。项目整理北京、上海等重点城市的科研、公共部门与产业机会，每条岗位记录都标注核验层级、保留来源链接与原文证据，使岗位的持续增补、复核与下架成为可重复的流程。

**在线访问：[https://jiaodian-careers.onrender.com](https://jiaodian-careers.onrender.com)**

## 功能清单

- 岗位匹配（/match）：填写教育经历（阶段 + 专业）、工作经历与技能特长，在浏览器本地按岗位核验信息打分排序，获得推荐岗位与逐条匹配理由（画像仅存浏览器本地，不上传）
- 首页：关键词与地区、城市组合搜索；三级核验摘要（逐字段 / 来源 / 关键字段）；交叉方向与跨学科职能入口；最新精选岗位
- 岗位列表（/jobs）：按地区、城市、单位类型、岗位类型、岗位职能、学历、主学科、第二学科/技能、招聘状态与关键词筛选；最新发布、核验时间、截止日期三种排序与分页；「即将截止」岗位显示红色徽标
- 岗位详情（/jobs/[id]）：核验层级提示、报名窗口（报名开始、截止与方式）、原页核验锚点（来源标题与原文证据逐条展示）、来源页外链
- 交叉方向（/directions）：11 个「主学科 × 次学科」方向卡与岗位计数
- 收藏（/favorites）：浏览器本地收藏（localStorage），无需登录
- 实习岗位（/internships）：按方向分组的实习线索与回源复核说明
- 方向分析（/analysis）：机器人与 AI 等七类方向的岗位比较、核心技能与作品集建议
- 市场观察（/market、/market/robotics）：人才趋势摘要与机器人岗位样本统计（统计页支持 JSON/CSV 下载）

第三方招聘平台的职位可能随时下架或变更；申请前请打开原页面核对状态、薪资与要求。

## 本地运行

```bash
npm ci
npm run dev      # 开发服务器，http://localhost:3000
npm run build    # 构建静态站点（prebuild 自动执行 offline 审计门禁）
npm run test     # 聚合运行 scripts/tests/ 下全部断言脚本
npm run maintain:jobs  # 按北京时间生成到期复核清单并刷新来源报告
```

更新机器人市场样本时运行 `npm run collect:robotics`（离线重建用 `npm run collect:robotics:offline`），脚本会检查来源页面可访问性，按单位、岗位名称和城市去重，并生成页面数据以及 `public/data/` 下的 JSON、CSV。

## 整理微信群招聘线索

### 从手机发到 Mac

1. 让手机和 Mac 连上同一个可信的家庭 Wi-Fi，双击项目根目录的 `启动招聘收件箱.command`。首次使用本项目请先运行 `npm ci` 安装依赖。
2. 用手机相机扫 Mac 自动打开的二维码，在浏览器打开个人投稿页。若二维码没有弹出，终端也会显示完整地址。
3. 把微信中的公开招聘文字或公告网址粘贴进去，点「发送并解析」。页面会显示结果，草稿会保存在 Mac 的 `workspace/shares/`。可以在同一个页面继续发送。
4. 使用时保持电脑唤醒和终端打开，按 Control+C 停止。每次启动都会换一个口令，重启后需要重新扫码。

手机端每次最多接收 8000 个字符、5 条消息、3 个链接。用单独一行 `---` 分隔消息。收件箱自动尝试读取下文支持的网页。同一次运行期间，五分钟内重复发送完全相同的内容只保存一份。公告无法读取时会保留链接并提示复核。

二维码和完整地址包含投稿口令，请勿转发。收件箱使用局域网 HTTP，传输未加密，只适合发送公开信息。手机打不开时，确认电脑允许收件箱接收局域网连接，且两台设备可以相互访问。收件箱不读取微信聊天记录，也不提供浏览历史草稿的网络接口。

如只需在电脑浏览器使用，可运行 `npm run inbox` 打开终端提示的本机地址。运行 `npm run inbox -- --lan` 与双击启动收件箱效果相同。

### 直接解析 Mac 上复制的文字或文件

在 Mac 上复制一条招聘文字或公告网址，双击项目根目录的 `解析招聘信息.command`。脚本只读取这一次复制的文字，不需要微信登录或 AI 服务。遇到 HTTPS 链接时，输入 `y` 并回车可尝试读取网页，直接回车只处理文字。完成后会在文本编辑器中打开结果。

多条消息可以存为 UTF-8 文本，每两条之间用单独一行 `---` 隔开。以下内容仅用于演示格式。

```text
单位：示例大学
岗位：科研助理
工作地点：上海 学历要求：硕士
报名截止：2027年3月5日
https://example.org/jobs/1
---
示例研究所招聘编辑2名，工作地点：杭州
```

```bash
npm run parse:jobs -- workspace/消息.txt          # 只处理本地文字
npm run parse:jobs -- workspace/消息.txt --fetch  # 同时尝试读取公告
pbpaste | npm run parse:jobs                     # 在 Mac 上直接解析复制的文字
```

每次运行会在 `workspace/shares/` 新建一个目录。`线索.txt` 供阅读，`drafts.json` 分开保存群消息字段、网页字段和可在网页中找到的原文片段。同一批中完全相同的消息只处理一次，同一链接也只抓取一次。站内已有同一链接时会列出相关岗位编号，一份公告可能对应多个岗位。

脚本按标签和常见短句提取信息。日期请写全年月日。图片、附件、需要登录或执行网页脚本的内容请另行核对。联网时只访问本站岗位库已有的域名及 `mp.weixin.qq.com`，仅接受默认端口的 HTTPS 网页，不跟随跳转。请只复制可供整理的招聘信息，避免带入私聊内容和私人联系方式。

草稿不直接进入网站。维护者应对照有效公告核对字段，补齐下节要求的来源信息，按实际核验层级整理后导入，并在发布前运行 `npm run audit:jobs`。

## 数据增补指引

新增岗位一律经增补脚本录入（手工编辑批次文件不被禁止，但同样必须通过审计门禁）：

```bash
npm run add:jobs -- <json路径> --batch <批次名>
```

JSON 文件为记录数组，每条记录必填字段：`title`、`organization`、`province`、`city`、`org_type`、`job_type`、`source_url`、`source_name`、`source_type`、`published_at`、`status`、`verification_level`、`source_title`、`source_evidence`。

核验层级照实标注，层级决定展示范围：「逐字段核验」表示全部条件字段逐项对照来源原文（证据片段 ≥3 段）；「来源核验」表示已确认来源页中的单位与岗位名称，条件字段以原文为准；「关键字段核验」表示岗位名称、单位、地区与来源链接已纳入核验索引。核对不到原文的字段一律留空，禁止按机构类型或常见待遇推测补写；报名起止时间只取公告原文。

复核历史遗留或隔离数据时运行：

```bash
npm run recheck:legacy
```

脚本对隔离的历史数据清单逐条回源访问，按「可升级 / 需人工复核 / 建议下架 / 未核验」分类，报告与逐条明细写入 `workspace/legacy-recheck/`（本地工作产物，不入库）。2026-11-04 已完成首轮全量复核与处置（见批次文件头注释）；清单文件已清理完毕时脚本按 0 条处理并如实报告。支持 `--offline`、`--ids id1,id2` 与 `--limit N`。

充实现有记录的条件字段或核实来源现状时运行：

```bash
npm run extract:fields -- --scan [--ids id1,id2] [--limit N]   # 抓取来源页，抽取候选条件字段与证据片段到 workspace/extract/（只读，不写库）
npm run extract:fields -- --apply <确认json>                    # 把人工确认的字段与证据写入批次文件，末尾自动执行 offline 审计
npm run refresh:sources [--ids id1,id2] [--limit N]             # 在线分类来源现状「现行有效/内容失配/来源过期」到 workspace/source-refresh/
npm run maintain:jobs [-- --limit=40]                            # 按日期找出过期、临近截止、长期未复核记录并运行来源刷新
```

scan 产出的候选字段供人工逐条确认后生成 apply 输入 JSON（记录 id → 字段值 + `_evidence` 证据片段，可选 `_level` 声明层级升级）；apply 逐条在线复核证据命中，未命中的记录整条拒绝、不做部分写入；「待核实」记录写入条件字段时自动升为「关键字段核验」。refresh:sources 的分类结果供后续处置（刷新来源或删除）参考，处置本身在批次文件中留痕。两类命令的本地产物均写入 `workspace/` 下，不入库。

`.github/workflows/source-maintenance.yml` 会在工作日北京时间 09:00 自动运行 `maintain:jobs`，生成复核清单并刷新来源报告；也可以在 GitHub Actions 中手动触发。该流程只生成报告，不自动提交或推送代码，便于维护者复核后再更新数据。

运行测试套件：

```bash
npm run test
```

聚合执行 `scripts/tests/` 下的全部断言脚本，任一失败即退出码 1。

核验层级与证据要求：

- 逐字段核验：薪资、学历、专业、职责等条件逐项对照来源原文，`source_evidence` 至少提供 3 段能在来源页逐字命中的原文片段；
- 来源核验：已确认原公告中的单位与岗位名称；
- 关键字段核验：岗位名称、单位、地区和来源链接已纳入核验索引；
- 核对不到的字段一律留空，禁止根据机构背景、研究方向或常见要求补写专业、学历、职责、薪资或优先条件；
- 报名起止时间只取公告原文：`application_opens_at` 与 `deadline` 均为 `YYYY-MM-DD`；原文写明「长期有效」「招满为止」时不填截止日期，以报名方式原文承载。

录入脚本会校验结构与枚举、自动分配全目录唯一 ID、写入 `src/data/jobs/` 下的批次文件并自动执行 offline 审计。`npm run audit:jobs` 为在线回源核验门禁：实际访问来源页核对标题、发布日期与证据片段，任一证据未命中即以退出码 1 结束，提交数据前必须通过；构建阶段自动执行 offline 模式检查证据结构。

平台分析标签（学科方向、岗位职能、技能）必须与公告原文分开标注，不得混入 `original_major_requirements`、`source_title`、`source_evidence` 等原文引用字段。

## 目录结构

- `src/data/jobs/`：规范岗位数据源，按批次组织，`index.ts` 聚合导出 `jobsCatalog`（前台唯一数据入口）
- `src/lib/`：类型定义、岗位查询与枚举常量
- `src/app/`、`src/components/`：页面路由与界面组件
- `scripts/`：数据审计（audit-verified-jobs）、增补录入（add-jobs）、字段提取辅助（extract-fields）、来源刷新分类（refresh-sources）、遗留复核（recheck-legacy）、机器人市场采集（collect-robotics-market）、公共逻辑（lib/）与模块测试（tests/）
- `public/data/`：机器人市场可下载数据（JSON、CSV）
- `docs/`：需求、设计、交互与测试文档体系

## 部署

站点以静态形式部署在 Render（仓库根目录 `render.yaml`）：

- 运行类型：Static Site
- 构建命令：`npm ci && npm run build`
- 发布目录：`out`
- 推送到 `main` 分支后自动部署；一切远程推送经命令系统 `::push` 触发，offline 审计未通过时构建中止、不会发布
