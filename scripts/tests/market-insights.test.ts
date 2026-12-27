/**
 * market-insights 模块测试：覆盖 docs/modules/market-insights_interaction.md §2–4、
 * docs/interaction.md §8 与 docs/design.md 契约 26（市场观察数据联动契约）。
 * 运行：npx tsx scripts/tests/market-insights.test.ts
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  MARKET_ROLE_INSIGHTS,
  computeMarketRoleInsights,
  getMarketRoleInsights,
} from '../../src/data/market-role-insights';
import { filterJobs, getAllJobs } from '../../src/lib/data';
import type { Job } from '../../src/lib/types';

const ROOT = path.resolve(__dirname, '../..');
const FIXED_TODAY = new Date('2026-12-27');

function makeJob(id: number, overrides: Partial<Job> = {}): Job {
  const base: Job = {
    id,
    title: '测试岗位',
    organization: '测试机构',
    province: '北京',
    city: '北京',
    location: '北京市',
    org_type: '企业',
    job_type: '管理',
    original_major_requirements: '',
    platform_disciplines: [],
    required_skills: [],
    preferred_skills: [],
    education: '硕士及以上',
    experience: '',
    salary: '20-35万/年',
    description: '',
    responsibilities: '',
    application_info: '',
    published_at: '2026-12-01',
    deadline: '2027-02-28',
    source_name: '测试官网',
    source_type: '官网',
    source_url: `https://example.org/job/${id}`,
    fetched_at: '2026-12-10',
    last_verified: '2026-12-10',
    status: '招聘中',
    is_demo: false,
  };
  return { ...base, ...overrides };
}

let passedGroups = 0;

// —— 1. MARKET_ROLE_INSIGHTS 结构完整性与真实公开来源校验 ————————————

assert.equal(MARKET_ROLE_INSIGHTS.length, 3, '静态知识库应固定包含 3 个重点方向');
assert.deepEqual(
  MARKET_ROLE_INSIGHTS.map((role) => role.id),
  ['project-management', 'product-manager', 'ai-for-science'],
  '三个方向 ID 顺序必须固定为 project-management / product-manager / ai-for-science',
);

for (const role of MARKET_ROLE_INSIGHTS) {
  assert.ok(role.name.trim().length > 0, `${role.id}: name 不能为空`);
  assert.ok(role.shortName.trim().length > 0, `${role.id}: shortName 不能为空`);
  assert.ok(role.tagline.trim().length > 0, `${role.id}: tagline 不能为空`);
  assert.ok(role.demandSignal.trim().length > 0, `${role.id}: demandSignal 不能为空`);
  assert.ok(role.salaryReference.trim().length > 0, `${role.id}: salaryReference 不能为空`);
  assert.ok(role.salaryScopeNote.trim().length > 0, `${role.id}: salaryScopeNote 不能为空`);
  assert.ok(role.educationThreshold.trim().length > 0, `${role.id}: educationThreshold 不能为空`);
  assert.ok(role.summary.trim().length >= 30, `${role.id}: summary 内容过短`);
  assert.ok(role.trends.length >= 3, `${role.id}: trends 应至少包含 3 条趋势分析`);
  assert.ok(role.employerMatrixIntro.trim().length >= 30, `${role.id}: 表格前导读段落不能为空`);
  assert.equal(role.employerMatrix.length, 4, `${role.id}: 四类用人单位对比表必须恰为 4 行`);

  for (const row of role.employerMatrix) {
    assert.ok(row.orgCategory.trim().length > 0, `${role.id}: orgCategory 不能为空`);
    assert.ok(row.typicalRoles.trim().length > 0, `${role.id}: typicalRoles 不能为空`);
    assert.ok(row.coreRequirements.trim().length > 0, `${role.id}: coreRequirements 不能为空`);
    assert.ok(row.hiringPreference.trim().length > 0, `${role.id}: hiringPreference 不能为空`);
    assert.ok(row.compensationAndStability.trim().length > 0, `${role.id}: compensationAndStability 不能为空`);
  }

  assert.ok(role.competencyPillars.length >= 3, `${role.id}: 核心能力支柱至少 3 项`);
  for (const pillar of role.competencyPillars) {
    assert.ok(pillar.title.trim().length > 0 && pillar.description.trim().length > 0);
    assert.ok(pillar.keywords.length >= 2, `${role.id}/${pillar.title}: 至少包含 2 个关键词`);
  }

  assert.ok(role.toolStack.length >= 4, `${role.id}: 工具栈至少 4 项`);
  assert.ok(role.crossDisciplinaryEntry.length >= 3, `${role.id}: 交叉背景切入策略至少 3 条`);
  assert.ok(role.portfolioChecklist.length >= 3, `${role.id}: 作品集与面试准备清单至少 3 条`);
  assert.ok(role.riskNotes.length >= 2, `${role.id}: 风险与避坑提示至少 2 条`);
  assert.ok(role.jobsFilterHref.startsWith('/jobs?'), `${role.id}: jobsFilterHref 必须以 /jobs? 开头`);
  assert.ok(role.jobsFilterLabel.trim().length > 0, `${role.id}: jobsFilterLabel 不能为空`);
  assert.ok(role.sources.length >= 2, `${role.id}: 参考来源至少 2 条`);

  for (const source of role.sources) {
    assert.ok(source.url.startsWith('https://'), `${role.id}: 来源链接必须使用 https:// (${source.url})`);
    assert.ok(
      !source.url.includes('vertexaisearch.cloud.google.com'),
      `${role.id}: 禁止写入搜索重定向链接 (${source.url})`,
    );
    assert.ok(!source.url.includes('example.com'), `${role.id}: 禁止使用占位域名 (${source.url})`);
    assert.ok(source.title.trim().length > 0 && source.publisher.trim().length > 0);
  }
}
passedGroups += 1;

// —— 2. computeMarketRoleInsights 夹具匹配、状态判定与统计聚合 ——————————

const fixtureJobs: Job[] = [
  // 项目管理：5 条（4 条招聘中，1 条已过期；覆盖 5 个城市且含「杭州」「杭州市」合并测试）
  makeJob(101, {
    title: '大模型交付项目经理',
    organization: '甲科技',
    city: '北京',
    org_type: '企业',
    job_functions: ['项目管理'],
    published_at: '2026-12-20',
  }),
  makeJob(102, {
    title: '科研项目主管',
    organization: '乙研究院',
    city: '杭州市',
    org_type: '科研院所',
    job_functions: ['项目管理'],
    published_at: '2026-12-18',
  }),
  makeJob(103, {
    title: '重点实验室项目管理助理',
    organization: '丙大学',
    city: '杭州',
    org_type: '高校',
    required_skills: ['项目管理'],
    published_at: '2026-12-15',
  }),
  makeJob(104, {
    title: '数字化 PMO 专员',
    organization: '丁国企',
    city: '上海',
    org_type: '事业单位',
    published_at: '2026-12-12',
  }),
  makeJob(105, {
    title: '历史已过期项目经理岗',
    organization: '戊公司',
    city: '深圳',
    org_type: '企业',
    job_functions: ['项目管理'],
    deadline: '2026-11-01', // 早于 FIXED_TODAY，applicationStatus 为已截止
    published_at: '2026-12-25', // 发布日期更新，但已过期应排在在招之后
  }),
  makeJob(106, {
    title: '已关闭科研项目运营',
    organization: '己单位',
    city: '南京',
    org_type: '事业单位',
    job_functions: ['项目管理'],
    status: '已截止',
    published_at: '2026-12-24',
  }),
  // 产品经理：2 条
  makeJob(201, {
    title: 'AI 产品经理（智能体工作流方向）',
    organization: '庚科技',
    city: '上海',
    org_type: '企业',
    job_functions: ['产品经理'],
    published_at: '2026-12-22',
  }),
  makeJob(202, {
    title: '垂直行业数据产品专家',
    organization: '辛研究院',
    city: '北京',
    org_type: '科研院所',
    required_skills: ['产品设计'],
    published_at: '2026-12-19',
  }),
  // AI for Science：2 条
  makeJob(301, {
    title: '科学大模型博士后研究员',
    organization: '上海科学智能研究院',
    city: '上海市',
    org_type: '科研院所',
    platform_disciplines: ['AI4S'],
    published_at: '2026-12-21',
  }),
  makeJob(302, {
    title: 'AI for Science 计算材料工程师',
    organization: '某高校重点实验室',
    city: '',
    org_type: '高校',
    description: '从事 AI for Science 分子模拟与自动化实验工作',
    published_at: '2026-12-10',
    status: '已截止',
  }),
];

const snapshotIds = fixtureJobs.map((j) => j.id);
const computed = computeMarketRoleInsights(fixtureJobs, FIXED_TODAY);

assert.deepEqual(
  fixtureJobs.map((j) => j.id),
  snapshotIds,
  'computeMarketRoleInsights 不应修改输入数组',
);
assert.equal(computed.length, 3);

const pmStats = computed.find((r) => r.id === 'project-management')!.liveStats;
assert.equal(pmStats.totalMatched, 6, `项目管理应命中 6 条（实际 ${pmStats.totalMatched}）`);
assert.equal(pmStats.openCount, 4, `项目管理在招应为 4 条（实际 ${pmStats.openCount}）`);
assert.equal(pmStats.topCities.length, 4, 'topCities 最多返回 4 个城市');
assert.deepEqual(pmStats.topCities[0], { city: '杭州', count: 2 }, '「杭州」与「杭州市」应合并为杭州且排第一');
assert.equal(pmStats.sampleJobs.length, 4, 'sampleJobs 最多返回 4 条');
assert.ok(
  pmStats.sampleJobs.every((j) => j.status === '招聘中'),
  '当在招岗位 >= 4 条时，sampleJobs 应优先全部挑选在招岗位',
);
assert.equal(pmStats.sampleJobs[0].id, 101, '在招岗位应按发布日期倒序排布');
assert.equal(
  pmStats.orgTypeCounts.reduce((acc, item) => acc + item.count, 0),
  pmStats.totalMatched,
  'orgTypeCounts 合计应等于 totalMatched',
);

const prodStats = computed.find((r) => r.id === 'product-manager')!.liveStats;
assert.equal(prodStats.totalMatched, 2);
assert.equal(prodStats.openCount, 2);

const ai4sStats = computed.find((r) => r.id === 'ai-for-science')!.liveStats;
assert.equal(ai4sStats.totalMatched, 2);
assert.equal(ai4sStats.openCount, 1);
assert.deepEqual(ai4sStats.topCities, [{ city: '上海', count: 1 }], '空白城市字段不应计入 topCities');
assert.equal(ai4sStats.sampleJobs[0].id, 301, '在招岗位应排在已截止岗位之前');
passedGroups += 1;

// —— 3. computeMarketRoleInsights 空目录与零命中边界 ————————————————————

const emptyResult = computeMarketRoleInsights([], FIXED_TODAY);
assert.equal(emptyResult.length, 3, '空目录输入也应返回 3 个方向');
for (const role of emptyResult) {
  assert.equal(role.liveStats.totalMatched, 0);
  assert.equal(role.liveStats.openCount, 0);
  assert.deepEqual(role.liveStats.topCities, []);
  assert.deepEqual(role.liveStats.orgTypeCounts, []);
  assert.deepEqual(role.liveStats.sampleJobs, []);
}

const unrelatedResult = computeMarketRoleInsights(
  [makeJob(999, { title: '后勤水电维修工', organization: '某物业公司', org_type: '企业' })],
  FIXED_TODAY,
);
for (const role of unrelatedResult) {
  assert.equal(role.liveStats.totalMatched, 0, '无关岗位不应命中任何方向');
}
passedGroups += 1;

// —— 4. 真实站内目录联动与筛选链接一致性 ————————————————————————————————

const liveRoles = getMarketRoleInsights(FIXED_TODAY);
const allCatalogJobs = getAllJobs();

assert.equal(liveRoles.length, 3);
for (const role of liveRoles) {
  assert.ok(
    role.liveStats.totalMatched > 0,
    `真实目录中方向 ${role.id} 应至少匹配 1 条岗位（实际 ${role.liveStats.totalMatched}）`,
  );
  assert.ok(
    role.liveStats.openCount <= role.liveStats.totalMatched,
    `方向 ${role.id} 的 openCount 不能超过 totalMatched`,
  );

  // 验证 jobsFilterHref 解析后在 /jobs 筛选逻辑下确实有结果
  const parsedUrl = new URL(role.jobsFilterHref, 'https://jiaodian.local');
  const fnParam = parsedUrl.searchParams.get('function') || undefined;
  const qParam = parsedUrl.searchParams.get('q') || undefined;
  const discParam = parsedUrl.searchParams.get('discipline') || undefined;
  const filtered = filterJobs(
    allCatalogJobs,
    { job_function: fnParam, keyword: qParam, primary_discipline: discParam },
    FIXED_TODAY,
  );
  assert.ok(
    filtered.length > 0,
    `方向 ${role.id} 的筛选链接 ${role.jobsFilterHref} 在 /jobs 应至少命中 1 条岗位（实际 ${filtered.length}）`,
  );
}
passedGroups += 1;

// —— 5. 页面与组件接线断言（/market、/market/roles、RoleDemandCards） ————

const cardsSrc = fs.readFileSync(
  path.join(ROOT, 'src/components/market/role-demand-cards.tsx'),
  'utf-8',
);
assert.ok(cardsSrc.includes('MarketRoleInsightView'), 'RoleDemandCards 应接收 MarketRoleInsightView 类型');
assert.ok(cardsSrc.includes('/market/roles#'), 'RoleDemandCards 应包含指向 /market/roles#{id} 的深度分析链接');
assert.ok(cardsSrc.includes('jobsFilterHref'), 'RoleDemandCards 应渲染指向站内岗位的 jobsFilterHref 链接');

const marketPageSrc = fs.readFileSync(path.join(ROOT, 'src/app/market/page.tsx'), 'utf-8');
assert.ok(marketPageSrc.includes('2026 年 12 月'), '/market 页更新日期应为 2026 年 12 月');
assert.ok(marketPageSrc.includes('getMarketRoleInsights'), '/market 页应通过 getMarketRoleInsights 获取实时统计');
assert.ok(marketPageSrc.includes('RoleDemandCards'), '/market 页应渲染 RoleDemandCards 组件');
assert.ok(marketPageSrc.includes('/market/roles'), '/market 页应提供跳转 /market/roles 专题页按钮');
assert.ok(marketPageSrc.includes('<table'), '/market 页应包含三方向横向对比速览表');
assert.ok(marketPageSrc.includes('marketReport'), '/market 页应保留宏观人才报告板块');
assert.ok(marketPageSrc.includes('roboticsSummary'), '/market 页应保留机器人正式岗位样本分析板块');
assert.ok(marketPageSrc.includes('platformChannels'), '/market 页应保留招聘平台通道板块');

const rolesPageSrc = fs.readFileSync(path.join(ROOT, 'src/app/market/roles/page.tsx'), 'utf-8');
assert.ok(rolesPageSrc.includes('getMarketRoleInsights'), '/market/roles 页应调用 getMarketRoleInsights');
assert.ok(rolesPageSrc.includes('href="/market"'), '/market/roles 页应具备返回 /market 的导航链接');
assert.ok(rolesPageSrc.includes('id={role.id}'), '/market/roles 页应为每个方向绑定锚点 id');
assert.ok(rolesPageSrc.includes('/jobs/${job.id}') || rolesPageSrc.includes('`/jobs/${'), '/market/roles 页应提供代表岗位直达 /jobs/[id] 链接');
assert.ok(rolesPageSrc.includes('rel="noopener noreferrer"'), '/market/roles 页外链必须带安全属性');
assert.ok(rolesPageSrc.includes('employerMatrixIntro'), '/market/roles 页四类单位对比表前应渲染导读段落');
passedGroups += 1;

console.log(`market-insights 模块测试：通过 ${passedGroups}/${passedGroups} 组断言`);
