import { applicationStatus, getAllJobs, normalizeSearchText, type ApplicationStatus } from '@/lib/data';
import type { Job } from '@/lib/types';
import { ORG_TYPES } from '@/lib/utils';

export type MarketRoleId = 'project-management' | 'product-manager' | 'ai-for-science';

export interface MarketEmployerMatrixRow {
  orgCategory: string;
  typicalRoles: string;
  coreRequirements: string;
  hiringPreference: string;
  compensationAndStability: string;
}

export interface MarketCompetencyPillar {
  title: string;
  description: string;
  keywords: string[];
}

export interface MarketSourceLink {
  title: string;
  publisher: string;
  publishedAt: string;
  url: string;
  note: string;
}

export interface MarketRoleInsight {
  id: MarketRoleId;
  name: string;
  shortName: string;
  tagline: string;
  demandSignal: string;
  salaryReference: string;
  salaryScopeNote: string;
  educationThreshold: string;
  summary: string;
  trends: string[];
  employerMatrixIntro: string;
  employerMatrix: MarketEmployerMatrixRow[];
  competencyPillars: MarketCompetencyPillar[];
  toolStack: string[];
  crossDisciplinaryEntry: string[];
  portfolioChecklist: string[];
  riskNotes: string[];
  jobsFilterHref: string;
  jobsFilterLabel: string;
  sources: MarketSourceLink[];
}

export interface MarketRoleSampleJob {
  id: number;
  title: string;
  organization: string;
  city: string;
  org_type: Job['org_type'];
  salary: string | null;
  status: ApplicationStatus;
}

export interface MarketRoleCityCount {
  city: string;
  count: number;
}

export interface MarketRoleOrgTypeCount {
  orgType: Job['org_type'];
  count: number;
}

export interface MarketRoleLiveStats {
  totalMatched: number;
  openCount: number;
  topCities: MarketRoleCityCount[];
  orgTypeCounts: MarketRoleOrgTypeCount[];
  sampleJobs: MarketRoleSampleJob[];
}

export interface MarketRoleInsightView extends MarketRoleInsight {
  liveStats: MarketRoleLiveStats;
}

export const MARKET_ROLE_INSIGHTS: MarketRoleInsight[] = [
  {
    id: 'project-management',
    name: '项目管理',
    shortName: '项目管理 / PMO',
    tagline: '从传统进度跟踪转向人工智能不确定性项目与大型科研项目统筹',
    demandSignal: '复合型科研与技术交付项目经理需求稳步上升',
    salaryReference: '年薪 18–45 万（企业研发与 AI 交付）；12–28 万（高校与科研项目管理）',
    salaryScopeNote: '综合国内招聘平台公开区间与高校/科研机构聘用岗公告整理，实际待遇随城市、行业和项目资金规模浮动。',
    educationThreshold: '企业岗以本科及硕士为主；高校与新型研究机构科研项目岗普遍要求硕士及以上',
    summary:
      '随着大模型工程、行业智能化改造和国家级多学科课题增多，单纯盯着甘特图催进度的排期型岗位正在收缩。用人单位更看重能管理实验不确定性、拆解跨学科预算与验收节点、并在业务方与研发团队之间把控交付风险的项目管理人才。',
    trends: [
      '从确定性排期转向不确定性实验管理：大模型和算法项目往往无法在立项第一天写死全部效果指标，项目经理需要按阶段设置评测门槛、控制算力与标注成本，及时决定继续投入还是调整方案。',
      '科研项目管理成为新型研究机构和高校的稳定增量：国家重点研发计划、科学大模型专项与大科学装置协作需要专职科研项目经理负责经费合规、中期评审、知识产权梳理与多单位进度协调。',
      '项目管理办公室（PMO，指负责统一制定研发进度规范、跨团队资源调度与交付质量审查的职能团队）正在普及人工智能辅助工具：会议纪要整理、风险预警和进度周报逐步自动化，岗位价值进一步向业务判断、预算核算和干系人沟通集中。',
      '合规与数据安全进入标准交付清单：政企、医疗、金融等行业交付项目要求项目经理在立项阶段就把数据脱敏、模型备案和验收标准（SLA，即服务级别协议，用于约定系统响应速度、可用率与故障处理时限的量化承诺）纳入里程碑。',
    ],
    employerMatrixIntro:
      '下表对比了科技企业、新型研究机构、高校与重点实验室、事业单位与国有企业四类用人单位在项目管理岗位上的需求差异。读者可以先按自己偏好的工作节奏和薪酬预期定位对应行，再横向核对「典型岗位」「核心职责与门槛」「用人偏好」与「待遇与稳定性」四列。其中「新型研究机构」指采用市场化聘用机制、聚焦前沿科研任务的新设研究院或实验室。',
    employerMatrix: [
      {
        orgCategory: '科技企业与互联网大厂',
        typicalRoles: 'AI 交付项目经理、技术项目经理（TPM）、研发 PMO、政企解决方案项目经理',
        coreRequirements: '熟悉软件与模型研发流程，能拆解工作分解结构（WBS，把大型项目逐层拆成可估算工期与验收标准的具体任务包）、管理需求变更与客户验收，核算投入产出比（ROI，衡量项目投入成本与实际回报的比例）。',
        hiringPreference: '偏好有复杂系统交付、B 端客户沟通或大模型落地经验的候选人；看重结构化表达与突发问题处置能力。',
        compensationAndStability: '薪酬上限最高，常见年薪 25–45 万（资深可更高）；项目冲刺期加班较多，业绩与交付回款挂钩。',
      },
      {
        orgCategory: '新型研究机构',
        typicalRoles: '科研项目经理、实验室运营与项目主管、国际合作项目专员、开源生态项目经理',
        coreRequirements: '理解前沿人工智能或交叉科研产出节奏，能够协调算法研究员、工程团队和合作高校，跟进论文发表、开源发布、算力配额和横向课题结题。',
        hiringPreference: '高度欢迎理工与人文社科交叉硕士或博士，有科研助理经历、学术会议组织或中英双语公文写作能力者优势明显。',
        compensationAndStability: '市场化薪酬，常见年薪 18–32 万；采用聘期制合同，学术氛围浓厚，工作节奏介于高校与科技大厂之间。',
      },
      {
        orgCategory: '高校与重点实验室',
        typicalRoles: '科研项目管理助理、国家重点课题行政秘书、院系交叉中心项目主管',
        coreRequirements: '熟悉国家自然科学基金、国家社会科学基金及省部级科研项目申报、经费报销审计、中期检查和结题材料撰写规范。',
        hiringPreference: '看重细心稳重、高校科研财务制度熟悉度与文字功底；本校或相关学科硕士、有实验室助管经历者容易入围。',
        compensationAndStability: '常见年薪 10–20 万，多为非事业编聘用制或劳务派遣；寒暑假与工作节律相对规律，适合兼顾备考或深造。',
      },
      {
        orgCategory: '事业单位与国有企业',
        typicalRoles: '数字化转型项目主管、产业园区项目运营专员、信息化建设项目管理岗',
        coreRequirements: '掌握政府采购与招投标流程、公文写作、供应商履约监督与项目竣工审计要求，能稳妥处理多部门协作。',
        hiringPreference: '重视政治素养、公文能力、学历与专业对口情况，部分岗位需参加统一笔试与结构化面试。',
        compensationAndStability: '常见年薪 12–26 万，福利和工作稳定性高，职业晋升遵循职级与考核体系。',
      },
    ],
    competencyPillars: [
      {
        title: '范围拆解与风险控制',
        description: '能够把模糊的业务目标或科研课题拆解成可检查的阶段成果，提前识别算力瓶颈、数据延迟和关键人员依赖，并准备替代方案。',
        keywords: ['工作分解结构 WBS', '里程碑验收', '风险台账', '需求变更管理'],
      },
      {
        title: '跨团队沟通与资源协调',
        description: '能够听懂算法、工程、法务、采购和领域专家的不同关注点，把各方约束转化为清晰的责任分工和时间表。',
        keywords: ['干系人管理', '跨学科协作', '会议决策纪要', '冲突协调'],
      },
      {
        title: '预算核算与合规交付',
        description: '理解科研经费科目或企业项目成本结构，把招投标规范、数据合规、安全评审与验收条款嵌入项目全周期。',
        keywords: ['经费预算与审计', '投入产出比 ROI', '服务级别协议 SLA', '数据安全合规'],
      },
    ],
    toolStack: [
      '飞书项目 / Jira / Linear（研发任务与迭代追踪）',
      'Notion / Confluence / 飞书文档（知识库与项目台账管理）',
      'Microsoft Project / 甘特图工具（关键路径与多部门排期）',
      'Excel / SQL 基础（经费预算、工时与交付达成率统计）',
      '科研管理系统与招投标文档规范（面向高校与政企项目）',
    ],
    crossDisciplinaryEntry: [
      '公共管理、法学、社会学与管理学背景：在政策合规审查、多方利益协调、科研经费制度解读和结构化公文写作上有天然优势，适合切入科研项目管理、政企 AI 交付与国企数字化 PMO。',
      '哲学、历史与语言学背景：擅长梳理复杂概念边界、提炼长文档核心结论和发现论证漏洞，可重点准备「需求澄清文档」「风险清单」和「跨部门评审纪要」样例，证明自己能降低团队沟通损耗。',
      '理科转项目管理：利用自身对实验误差和科研周期的切身理解，切入新型研究机构、生物医药研发或人工智能实验室的专职科研项目经理岗位。',
    ],
    portfolioChecklist: [
      '准备 1 份完整项目复盘案例（可来自课题组科研、社团大型活动或实习）：包含立项背景、任务拆解表、真实遇到的一次延期或变更，以及你的止损措施和量化结果。',
      '准备 1 份「人工智能或科研项目风险与验收清单」模板：展示你如何处理数据准备延迟、模型效果不达标、经费审计或接口联调阻塞。',
      '准备 1 份面向非技术领导与技术团队的双版本周报：证明你能根据不同读者的决策需求提炼信息。',
      '针对企业岗可补充熟悉敏捷开发迭代节奏，针对科研/事业单位岗需提前了解国家科研经费包干制与招投标基本流程。',
    ],
    riskNotes: [
      '警惕只写「项目助理」但实际职责仅限端茶倒水、单纯报销或纯电话销售的岗位；面试时应核实自己是否参与排期、预算或验收决策。',
      '企业外包交付岗常伴随高频出差与驻场压力，签约前应确认差旅补贴、驻场周期与绩效考核口径。',
    ],
    jobsFilterHref: '/jobs?function=%E9%A1%B9%E7%9B%AE%E7%AE%A1%E7%90%86',
    jobsFilterLabel: '查看站内项目管理岗位',
    sources: [
      {
        title: 'Pulse of the Profession 2026: Driving Success in Complex Projects',
        publisher: 'Project Management Institute (PMI)',
        publishedAt: '2026',
        url: 'https://www.pmi.org/learning/thought-leadership/pulse-of-the-profession-2026',
        note: '探讨复杂项目环境下系统思维、跨团队协作与人工智能工具普及对项目管理角色的重塑。',
      },
      {
        title: 'Pulse of the Profession 2025: Boosting Business Acumen',
        publisher: 'Project Management Institute (PMI)',
        publishedAt: '2025',
        url: 'https://www.pmi.org/learning/thought-leadership/pulse-of-the-profession-2025',
        note: '指出项目管理人员需要从单纯关注进度转向理解业务价值、预算回报与组织战略。',
      },
      {
        title: 'The Future of Jobs Report 2025',
        publisher: 'World Economic Forum',
        publishedAt: '2025-01',
        url: 'https://www.weforum.org/publications/the-future-of-jobs-report-2025/',
        note: '分析技术变革期分析性思维、复杂问题协调与项目管理能力在未来五年岗位结构中的持续需求。',
      },
    ],
  },
  {
    id: 'product-manager',
    name: '产品经理',
    shortName: 'AI / 行业产品经理',
    tagline: '传统功能堆叠型岗位收缩，人工智能产品与智能体工作流方向增长明显',
    demandSignal: '智联招聘 2026 上半年数据显示 AI 产品经理职位数同比增长 87.7%',
    salaryReference: '月薪 20–45k（AI 应用与垂直行业 PM）；校招年薪 22–38 万（头部科技企业）',
    salaryScopeNote: '参考智联招聘 2026 上半年人工智能产业人才报告与公开企业招聘公告；传统纯功能维护岗薪酬显著低于具备模型与业务经验的 AI 产品经理。',
    educationThreshold: '本科及以上为主；知识密集型行业（医疗、金融、科研、法律）偏好硕士或具备领域研究背景者',
    summary:
      '传统互联网产品经理的存量竞争依然激烈，但人工智能产品经理成为非算法类岗位中增长最快的细分方向。企业不再满足于会画线框图和写产品需求文档（PRD，指把业务目标拆解成研发与设计可直接执行的功能说明与验收标准的文件）的执行者，而是急需能定义模型边界、设计评测集并把人工智能嵌入真实业务流程的复合型产品经理。',
    trends: [
      '结构性分化加剧：根据智联招聘《2026 年人工智能产业人才发展报告》，2026 年上半年 AI 产品经理职位数同比增长 87.7%，远高于行业整体职位增速；与此同时，缺乏技术理解与业务深度的普通功能型产品岗位持续收紧。',
      '从单轮对话转向智能体（Agent，指能够自主拆解任务、调用外部工具并多步执行流程的软件程序）与工作流编排：产品设计重心从写一条提示词转向拆解多步任务、设计人工复核节点和失败回退机制。',
      '检索增强生成（RAG，指在生成回答前先从外部知识库检索真实依据，从而降低大模型编造事实概率的技术方案）与数据评测成为基本功：产品经理需要亲自构建测试题库、定义准确率、幻觉率与召回率指标，不能只凭主观体验验收模型效果。',
      '垂直实体行业成为重要增长点：汽车座舱、医疗辅助、法律检索、金融合规、教育科研与政务知识库都在招募懂行业规则又懂模型能力的 AI 产品经理，行业知识壁垒正在成为护城河。',
    ],
    employerMatrixIntro:
      '下表对比了四类用人单位对产品经理（尤其是 AI 与数据产品经理）的需求侧重点。读者阅读时应注意，高校和新型研究机构中的产品岗有时会以「科研平台产品专家」「数据平台经理」等名称发布，但核心工作同样围绕需求定义、用户调研与评测体系建设展开。',
    employerMatrix: [
      {
        orgCategory: '科技企业与互联网大厂',
        typicalRoles: 'AI 产品经理、大模型应用 PM、Agent 平台产品经理、增长与内容策略产品经理',
        coreRequirements: '能评估大模型能力边界，完成检索增强生成（RAG）知识库流程设计、评测集构建与线上效果归因分析，用数据证明留存、转化或成本优化效果。',
        hiringPreference: '偏好有真实 AI 应用上线案例、能独立搭建原型并讲清楚模型失败边界的候选人；对专业限制较宽，重视逻辑与迭代速度。',
        compensationAndStability: '薪酬竞争力强，AI 标签岗位较同级别传统产品经理存在明显溢价；业务调整节奏快，需要持续跟进模型技术迭代。',
      },
      {
        orgCategory: '新型研究机构',
        typicalRoles: '科学平台产品经理、开源社区与评测平台产品经理、大模型安全产品专家',
        coreRequirements: '面向科研人员或开发者设计数据平台、模型评测基准和工具链体验，将实验室前沿技术转化为外部用户可稳定使用的公共服务。',
        hiringPreference: '欢迎具备科研背景、计算社会科学、科技哲学或人机交互（HCI）训练的硕士与博士，重视对学术生态的理解。',
        compensationAndStability: '待遇接近二线大厂或头部科技企业中档水平，注重长期技术影响力和公共平台建设，商业变现短期压力较小。',
      },
      {
        orgCategory: '高校与重点实验室',
        typicalRoles: '智慧校园数据产品专员、数字人文平台产品设计、科研数据库运营与产品岗',
        coreRequirements: '梳理师生和研究人员的实际检索、语料标注或教学管理需求，对接校内信息中心与外包开发团队完成系统验收与迭代。',
        hiringPreference: '看重跨学科理解能力、文献与语料组织经验，以及耐心细致的校内跨院系沟通能力。',
        compensationAndStability: '薪酬相对温和，工作节律稳定，适合希望深耕数字人文、教育技术或高校信息化方向的人才。',
      },
      {
        orgCategory: '事业单位与国有企业',
        typicalRoles: '行业数字化产品经理、政务/金融数据产品岗、人工智能合规与场景规划经理',
        coreRequirements: '结合政策法规、行业标准和内部业务流程规划信息系统或大模型助手，确保数据分级分类、隐私保护与信创适配达标。',
        hiringPreference: '重视行业业务知识、方案撰写与汇报能力，偏好法学、经济、金融、公管及计算机复合背景。',
        compensationAndStability: '综合福利与岗位稳定性较高，晋升节奏平稳，适合看重长期行业积累的求职者。',
      },
    ],
    competencyPillars: [
      {
        title: '业务问题建模与场景判断',
        description: '能够区分哪些环节适合使用大模型、哪些环节应使用确定性规则或人工审核，避免为了使用新技术而制造高成本低价值的功能。',
        keywords: ['场景拆解', '用户研究', '成本与效果权衡', '产品需求文档 PRD'],
      },
      {
        title: '模型边界理解与评测体系设计',
        description: '熟悉提示词设计、检索增强生成（RAG）切片策略与智能体（Agent）工具调用，能建设高质量评测集衡量准确率、拒答率与幻觉率。',
        keywords: ['RAG 知识库', 'Agent 工作流', '评测集构建', '幻觉治理'],
      },
      {
        title: '语料治理、伦理安全与合规意识',
        description: '理解训练与评测语料的版权、偏见与隐私边界，在内容安全、算法备案和用户知情同意方面建立可执行的产品防护机制。',
        keywords: ['语料标准设计', '内容安全红线', '算法伦理合规', '人机协同体验'],
      },
    ],
    toolStack: [
      'Figma / Axure / 墨刀（交互原型与用户流程图）',
      'Dify / Coze / FastGPT（低代码搭建 RAG 与智能体工作流原型）',
      'SQL / Python 基础（线上日志分析、评测脚本与指标看板）',
      'PromptFoo / 评测表格模板（批量对比不同模型与提示词版本表现）',
      '用户访谈与可用性测试方法（定性需求挖掘与假设验证）',
    ],
    crossDisciplinaryEntry: [
      '心理学、社会学与人类学背景：在深度用户访谈、行为归因、问卷实验设计与人机交互体验评估上具备扎实训练，非常适合切入用户研究驱动型 AI 产品、教育与内容产品。',
      '语言学、中文与外语背景：对语义歧义、语篇结构、多语种表达与标注规范极为敏感，是构建高质量领域语料库、优化检索切分规则和设计评测标准的稀缺人才。',
      '哲学、法学与传播学背景：在人工智能伦理治理、生成式内容安全规范、复杂逻辑追问与跨学科信息组织上有明显优势，可重点关注 AI 安全产品经理、合规数据产品和知识服务产品。',
    ],
    portfolioChecklist: [
      '上线或录制 1 个自己亲手搭建的最小可用人工智能原型（如基于真实文档的垂直领域知识问答助手或工作流工具），公开展示输入样例、失败案例与改进前后对比。',
      '撰写 1 份带评测数据的产品方案书：包含目标用户痛点、为什么选择当前技术路线、至少 30 条真实测试题的准确率对比表，以及上线后的风险兜底方案。',
      '准备 1 份竞品拆解报告：不只罗列界面截图，而是针对同一组测试任务横评 2–3 款主流产品在准确性、响应延迟和交互引导上的差异。',
      '整理一份「模型翻车记录簿」：记录你在测试大模型时遇到的典型错误（如编造引用、上下文遗忘、工具调用死循环）以及对应的产品层缓解办法。',
    ],
    riskNotes: [
      '招聘市场上出现大量「简历堆砌大模型名词但缺乏真实评测经验」的现象；面试官通常会追问具体指标和失败案例，空谈概念很难通过专业面。',
      '部分初创团队的「AI 产品经理」实际承担大量重复性客服标注或无产品话语权的演示制作，入职前务必确认团队是否有独立研发资源和明确商业用户。',
    ],
    jobsFilterHref: '/jobs?function=%E4%BA%A7%E5%93%81%E7%BB%8F%E7%90%86',
    jobsFilterLabel: '查看站内产品经理岗位',
    sources: [
      {
        title: '智联招聘《2026年人工智能产业人才发展报告》报道',
        publisher: '经济网',
        publishedAt: '2026-07-17',
        url: 'https://www.ceweekly.cn/economic/industry/2026/0717/497479.html',
        note: '公布 2026 年上半年 AI 行业招聘企业数同比增 24.8%、AI 产品经理职位数同比增 87.7% 等核心统计。',
      },
      {
        title: 'AI Index Report 2026',
        publisher: 'Stanford Institute for Human-Centered AI (HAI)',
        publishedAt: '2026',
        url: 'https://hai.stanford.edu/ai-index/2026-report',
        note: '系统追踪全球人工智能企业落地率、岗位技能需求变化以及模型评测与安全治理趋势。',
      },
      {
        title: '国务院关于深入实施“人工智能+”行动的意见（国发〔2025〕11号）',
        publisher: '中国政府网政策库',
        publishedAt: '2025-08',
        url: 'https://www.gov.cn/zhengce/zhengceku/',
        note: '明确提出推动新一代智能终端和智能体在产业发展、消费服务与公共治理等场景广泛落地。',
      },
    ],
  },
  {
    id: 'ai-for-science',
    name: 'AI for Science（科学智能）',
    shortName: 'AI for Science',
    tagline: '从单一模型预测迈向干湿实验协同、科研智能体与跨学科基础研究平台',
    demandSignal: '国家“人工智能+”科学技术重点部署，新型研究机构与高校持续扩招',
    salaryReference: '博士后 25–50 万/年；企业与头部实验室研究员/工程师 35–80 万+/年；非研发支撑岗 15–32 万/年',
    salaryScopeNote: '综合国内新型研究机构博士后公告、高校教职与企业科学计算招聘公开区间整理；高层次人才补贴因城市政策差异较大。',
    educationThreshold: '核心算法与科研岗普遍要求博士；科学工程、科学数据治理、AI4S 产品与科研项目管理岗对硕士开放',
    summary:
      'AI for Science（科学智能，简称 AI4S）指将机器学习、科学大模型和自动化实验技术用于加速物理、化学、生物医药、材料科学乃至计算社会科学的研究发现。2025 至 2026 年，该领域已从早期的单点论文验证迈向「科学基础模型 + 科研智能体 + 自动化实验室」的体系化建设，对跨学科研发与科研支撑人才同时形成长期需求。',
    trends: [
      '国家战略与基础设施投入加码：国务院《关于深入实施“人工智能+”行动的意见》将「人工智能+」科学技术列为六大重点行动之首，明确支持科学大模型建设、科研范式变革以及哲学社会科学研究方法创新。',
      '从辅助计算走向干湿实验协同（把计算机模拟预测的「干实验」与实验室仪器合成验证的「湿实验」连接起来反复迭代）和科研智能体（AI Scientist，能辅助完成文献阅读、提出研究假设、编写实验代码并分析数据的自动研究系统），高通量实验编排与科研软件工程需求快速扩大。',
      '垂直学科模型与通用多模态科学模型并行推进：上海人工智能实验室、北京智源人工智能研究院、之江实验室及高校团队在生命科学、新材料、气象物理、脑科学乃至人文社科大模型等方向密集布局，物理信息神经网络（PINN，把已知物理规律方程写进深度学习训练过程以提升预测物理一致性的方法）与几何深度学习成为常见工具。',
      '非纯算法岗位正在成形：科学数据清洗与标准化、学科知识图谱标注、科学大模型多学科评测基准构建、科研算力平台运维、AI4S 产品经理及科技伦理与生物安全评估岗为跨学科人才打开了新入口。',
    ],
    employerMatrixIntro:
      '下表对比了科技企业、新型研究机构、高校课题组与国家级科研事业单位在 AI for Science 方向上的岗位形态与录用偏好。阅读本表时可重点关注「核心职责与门槛」与「用人偏好」两列：同一领域内，算法研究岗通常要求博士与顶会发表记录，但数据治理、评测、科研工程和科研项目管理岗位为硕士及跨专业背景留出了切实通道。',
    employerMatrix: [
      {
        orgCategory: '科技企业与 AI4S 专业公司',
        typicalRoles: '科学计算算法研究员、分子/材料模拟工程师、科研平台产品经理、AI4S 解决方案架构师',
        coreRequirements: '面向制药、新能源电池、化工材料或半导体研发场景交付可用模型与计算平台，关注预测精度、计算耗时与工业客户复购。',
        hiringPreference: '偏好具备计算化学/计算生物/材料模拟经验且代码工程能力扎实的硕博，也招募懂行业研发流程的产品与商务拓展人才。',
        compensationAndStability: '薪酬弹性高，核心研发岗常达 35–80 万+/年；商业化节奏紧，需承受产品落地与融资周期考验。',
      },
      {
        orgCategory: '新型研究机构（如上海 AI Lab、智源、之江实验室等）',
        typicalRoles: '科学大模型研究员、博士后、科学智能体工程师、多学科评测与数据治理专家、科研项目经理',
        coreRequirements: '承担跨学科科学基础模型、开源评测基准、高质量科学数据集和重大科研平台研发，兼顾前沿论文与开源社区影响。',
        hiringPreference: '高度重视交叉背景与开源贡献；除理工科博士外，也持续吸纳科学数据标准、人文社科大模型评测与科研项目管理方向的硕士人才。',
        compensationAndStability: '博士后与专职研究员待遇普遍具备竞争力（常含地方人才补贴），算力与合作资源充足，多采用聘期考核制。',
      },
      {
        orgCategory: '高校课题组与重点实验室',
        typicalRoles: '教职（助理教授/预聘副教授）、AI+Science 博士后、科研助理与实验数据工程师',
        coreRequirements: '围绕具体科学问题（如等离子体物理、蛋白质设计、神经科学或计算社会科学）开展原创理论与实验研究，指导学生并申请国家级基金。',
        hiringPreference: '教职与博士后重点考察代表性论文与独立选题潜力；科研助理岗接受跨专业硕士与高年级本科生作为申博或转行跳板。',
        compensationAndStability: '教职长期学术自由度高，前期面临「非升即走」考核；博士后通常 2–3 年一聘，适合有志于学术路线或核心研发的候选人。',
      },
      {
        orgCategory: '国家级科研院所与事业单位',
        typicalRoles: '科研骨干、科学大数据中心工程师、科技情报与政策研究员、科研平台管理岗',
        coreRequirements: '依托大科学装置与国家科学数据中心开展长期基础数据积累、行业标准制定、科技安全评估与重大工程软件研发。',
        hiringPreference: '重视基础学科扎实功底、合规意识与长期服务意愿，部分岗位按事业单位公开招聘程序录用。',
        compensationAndStability: '编制或长期聘用稳定性高，平台底蕴深厚，适合追求长期积累与国家级重大课题参与感的求职者。',
      },
    ],
    competencyPillars: [
      {
        title: '双语转换能力（领域科学 × 计算方法）',
        description: '能够把具体学科的实验问题抽象为机器学习可解的任务，也能把模型输出的概率结果还原为可检验的科学假设。',
        keywords: ['物理信息神经网络 PINN', '科学多模态模型', '实验设计', '领域问题抽象'],
      },
      {
        title: '科学数据治理与可复现评测',
        description: '理解科学数据的噪声、稀疏性和多尺度特征，能够清洗文献、光谱、结构或社科语料数据，并建立严格的跨学科评测基准。',
        keywords: ['科学数据清洗', '多学科评测基准', '开源复现', '元数据标准'],
      },
      {
        title: '科研工程协作与科技安全治理',
        description: '熟悉分布式算力调度、自动化实验接口、科研项目管理以及生物安全、科研诚信与人工智能伦理审查规范。',
        keywords: ['干湿实验协同', '科研智能体编排', '生物与科技安全', '科研诚信规范'],
      },
    ],
    toolStack: [
      'PyTorch / JAX / PyTorch Geometric（科学深度学习与图神经网络框架）',
      'RDKit / OpenMM / ASE / BioPython（化学、分子动力学与生物信息工具包）',
      'Slurm / Docker / Linux 集群环境（高校与实验室高性能算力调度）',
      'Python 科学计算栈（NumPy / SciPy / Pandas / Jupyter）',
      '科学文献检索与语料标注工具（用于构建领域评测集与知识库）',
    ],
    crossDisciplinaryEntry: [
      '传统理工农医背景（生物、化学、材料、物理、地学）转 AI4S：不必一开始与纯计算机博士拼底层架构创新，可以优先从「本学科高质量数据集构建 + 开源科学模型微调复现 + 湿实验验证设计」切入。',
      '科学技术哲学、科技史、科学社会学与法学背景：可直接瞄准科学大模型伦理与安全评估（如生物安全红队测试、科研署名与学术诚信规范）、科技政策研究及「人文社科大模型」评测基准岗位。',
      '语言学、信息管理与项目管理背景：可切入多模态科学文献知识库构建、科研智能体交互评测、开源科学社区运营以及大型 AI4S 联合课题的专职科研项目管理岗。',
    ],
    portfolioChecklist: [
      '研发或工程方向：在 GitHub 公开 1–2 个可复现的科学计算项目（含清晰的数据预处理脚本、基线模型对比和误差分析，而不只跑通官方示例）。',
      '数据与评测方向：整理 1 份小规模但高质量的学科评测题集或语料标注规范文档，说明样本来源、标注一致性检验方法和主流模型的典型失误。',
      '科研管理与产品方向：撰写 1 份「科研智能体或科学数据平台使用体验诊断报告」，结合一线博士生/研究员访谈指出流程断点与改进方案。',
      '提前精读目标实验室或研究院近一年发布的代表论文、开源仓库或科研计划说明，面试时能针对具体科学问题提出有理有据的疑问。',
    ],
    riskNotes: [
      'AI for Science 对真实科研价值和可复现性的审查越来越严，仅靠简单套用通用大模型接口而不懂学科验证标准，很难在研究机构立足。',
      '部分高校与新型研究机构岗位为项目聘用制或博士后出站考核制，申请前应明确经费来源周期、算力保障、论文署名规则与出站去向。',
    ],
    jobsFilterHref: '/jobs?q=AI+for+Science',
    jobsFilterLabel: '查看站内 AI for Science 岗位',
    sources: [
      {
        title: '上海人工智能实验室（科学大模型与科学认知评测生态）',
        publisher: '上海人工智能实验室官网',
        publishedAt: '2026',
        url: 'https://www.shlab.org.cn/',
        note: '发布科学多模态基础模型与多学科科学认知评测基准，推进通专融合的科学智能开放生态。',
      },
      {
        title: '北京智源人工智能研究院（跨学科科学智能与开源社区）',
        publisher: '北京智源人工智能研究院官网',
        publishedAt: '2026',
        url: 'https://www.baai.ac.cn/',
        note: '持续推进脑科学、生命科学等多模态科学基础模型研发与开源学术协作。',
      },
      {
        title: '之江实验室（科学基础模型与跨学科科学数据平台）',
        publisher: '之江实验室官网',
        publishedAt: '2026',
        url: 'https://www.zhejianglab.org/',
        note: '布局覆盖天文、生命科学、材料与地学的科学基础模型和开放科学数据设施。',
      },
      {
        title: '国务院关于深入实施“人工智能+”行动的意见（国发〔2025〕11号）',
        publisher: '中国政府网政策库',
        publishedAt: '2025-08',
        url: 'https://www.gov.cn/zhengce/zhengceku/',
        note: '将「人工智能+」科学技术列为六大重点行动之首，明确支持新型科研范式与哲学社会科学研究方法创新。',
      },
    ],
  },
];

interface RoleMatcher {
  matches: (job: Job) => boolean;
  isPrimaryMatch: (job: Job) => boolean;
}

const ROLE_MATCHERS: Record<MarketRoleId, RoleMatcher> = {
  'project-management': {
    matches: (job) => {
      if (job.job_functions?.includes('项目管理')) return true;
      const titleText = normalizeSearchText(job.title);
      if (/项目经理|项目管理|科研项目|项目主管|项目助理|pmo|项目运营|科研计划/.test(titleText)) {
        return true;
      }
      const skillsText = normalizeSearchText([...job.required_skills, ...job.preferred_skills].join(' '));
      return /项目管理|科研项目管理|pmo|项目运营/.test(skillsText);
    },
    isPrimaryMatch: (job) => {
      if (job.job_functions?.includes('项目管理')) return true;
      const titleText = normalizeSearchText(job.title);
      return /项目经理|项目管理|科研项目|项目主管|项目助理|pmo|项目运营/.test(titleText);
    },
  },
  'product-manager': {
    matches: (job) => {
      if (job.job_functions?.includes('产品经理')) return true;
      const text = normalizeSearchText([job.title, ...job.required_skills, ...job.preferred_skills].join(' '));
      return /产品经理|ai产品|产品策划|产品专家|产品设计|产品运营/.test(text);
    },
    isPrimaryMatch: (job) => {
      const titleText = normalizeSearchText(job.title);
      return /产品经理|ai产品|产品策划|产品专家|产品设计|产品运营/.test(titleText);
    },
  },
  'ai-for-science': {
    matches: (job) => {
      if (job.platform_disciplines.includes('AI4S')) return true;
      const text = normalizeSearchText(
        [
          job.title,
          job.organization,
          job.description,
          job.responsibilities,
          ...job.platform_disciplines,
          ...job.required_skills,
          ...job.preferred_skills,
        ].join(' '),
      );
      return /ai\s*for\s*science|ai\s*\+\s*science|ai4s|科学智能|科学大模型|科研智能体|ai4materials|ai\s*scientist|计算生物|计算材料|计算化学|计算物理/.test(
        text,
      );
    },
    isPrimaryMatch: (job) => {
      if (job.platform_disciplines.includes('AI4S')) return true;
      const primaryText = normalizeSearchText([job.title, job.organization].join(' '));
      return /ai\s*for\s*science|ai\s*\+\s*science|ai4s|科学智能|科学大模型|科研智能体|ai4materials|ai\s*scientist/.test(
        primaryText,
      );
    },
  },
};

function formatDisplayCity(city: string): string {
  return city.trim().replace(/市$/, '');
}

const ORG_TYPE_ORDER: Record<Job['org_type'], number> = ORG_TYPES.reduce(
  (acc, orgType, index) => {
    acc[orgType] = index;
    return acc;
  },
  {} as Record<Job['org_type'], number>,
);

/**
 * 纯函数：基于给定岗位数组与日期，实时计算三大重点交叉方向的站内岗位分布与代表岗位。
 */
export function computeMarketRoleInsights(jobs: Job[], today: Date = new Date()): MarketRoleInsightView[] {
  return MARKET_ROLE_INSIGHTS.map((role) => {
    const matcher = ROLE_MATCHERS[role.id];
    const matchedEntries = jobs
      .filter((job) => matcher.matches(job))
      .map((job) => ({
        job,
        status: applicationStatus(job, today),
        primary: matcher.isPrimaryMatch(job),
      }));

    const openCount = matchedEntries.filter((entry) => entry.status === '招聘中').length;

    const cityCounter = new Map<string, number>();
    const orgTypeCounter = new Map<Job['org_type'], number>();

    for (const { job } of matchedEntries) {
      const displayCity = formatDisplayCity(job.city);
      if (displayCity) {
        cityCounter.set(displayCity, (cityCounter.get(displayCity) ?? 0) + 1);
      }
      orgTypeCounter.set(job.org_type, (orgTypeCounter.get(job.org_type) ?? 0) + 1);
    }

    const topCities: MarketRoleCityCount[] = [...cityCounter.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
      .slice(0, 4)
      .map(([city, count]) => ({ city, count }));

    const orgTypeCounts: MarketRoleOrgTypeCount[] = [...orgTypeCounter.entries()]
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1] || ORG_TYPE_ORDER[a[0]] - ORG_TYPE_ORDER[b[0]])
      .map(([orgType, count]) => ({ orgType, count }));

    const sampleJobs: MarketRoleSampleJob[] = [...matchedEntries]
      .sort((a, b) => {
        const openDiff = Number(b.status === '招聘中') - Number(a.status === '招聘中');
        if (openDiff !== 0) return openDiff;
        const primaryDiff = Number(b.primary) - Number(a.primary);
        if (primaryDiff !== 0) return primaryDiff;
        const pubDiff = b.job.published_at.localeCompare(a.job.published_at);
        if (pubDiff !== 0) return pubDiff;
        return a.job.id - b.job.id;
      })
      .slice(0, 4)
      .map(({ job, status }) => ({
        id: job.id,
        title: job.title,
        organization: job.organization,
        city: formatDisplayCity(job.city) || job.province,
        org_type: job.org_type,
        salary: job.salary,
        status,
      }));

    return {
      ...role,
      liveStats: {
        totalMatched: matchedEntries.length,
        openCount,
        topCities,
        orgTypeCounts,
        sampleJobs,
      },
    };
  });
}

/**
 * 基于当前站内全量规范岗位目录实时生成三方向洞察视图。
 */
export function getMarketRoleInsights(today: Date = new Date()): MarketRoleInsightView[] {
  return computeMarketRoleInsights(getAllJobs(), today);
}
