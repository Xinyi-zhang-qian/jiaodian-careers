/**
 * platform-arch 模块测试：
 * 依据 docs/design.md 契约 22–24、AC-24/25/26、docs/interaction.md §3/§10/§11
 * 与 docs/modules/platform-arch_interaction.md §2–§7 编写。
 * 运行：npx tsx scripts/tests/platform-arch.test.ts
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { Job, MarketRoleInsight, ApiEnvelope } from '../../src/domain/types';
import * as domainTaxonomy from '../../src/domain/taxonomy';
import * as libUtils from '../../src/lib/utils';
import { filterJobs } from '../../src/lib/data';
import { StaticJobRepository } from '../../src/repositories/static-job-repository';
import { StaticEmployerRepository } from '../../src/repositories/employer-repository';
import { StaticMarketRepository } from '../../src/repositories/market-repository';
import { JobsService } from '../../src/server/services/jobs-service';
import { EmployersService } from '../../src/server/services/employers-service';
import { MarketService } from '../../src/server/services/market-service';
import { MatchService } from '../../src/server/services/match-service';
import { handleApiRequest } from '../../src/server/http/router';
import { createApiServer } from '../../server/index';
import { careerClient, createCareerClient } from '../../src/services/career-client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');

function makeJob(id: number, overrides: Partial<Job> = {}): Job {
  return {
    id,
    title: `测试岗位 ${id}`,
    organization: '示例大学',
    province: '北京',
    city: '北京',
    location: '北京',
    org_type: '高校',
    job_type: '科研',
    original_major_requirements: '哲学、计算语言学或相关交叉学科',
    platform_disciplines: ['人工智能×人文社会科学'],
    required_skills: ['Python', '数据分析'],
    preferred_skills: ['政策研究'],
    education: '博士',
    experience: '不限',
    salary: '25-35万/年',
    description: '面向交叉学科研究者的测试岗位。',
    responsibilities: '负责跨学科项目研究与协调。',
    application_info: '请通过官网投递简历。',
    published_at: '2026-11-01',
    deadline: '2026-11-10',
    source_name: '示例大学人事处',
    source_type: '官网',
    source_url: `https://example.edu.cn/jobs/${id}`,
    fetched_at: '2026-11-01',
    last_verified: '2026-11-02',
    status: '招聘中',
    is_demo: false,
    verification_level: '逐字段核验',
    source_title: `测试公告 ${id}`,
    source_evidence: ['示例证据一', '示例证据二', '示例证据三'],
    job_functions: ['科研', '项目管理'],
    ...overrides,
  };
}

const TODAY = new Date(2026, 10, 5); // 2026-11-05

const fixtureJobs: Job[] = [
  makeJob(101, {
    title: '科技伦理研究助理教授',
    organization: '示例大学',
    province: '北京',
    city: '北京',
    org_type: '高校',
    platform_disciplines: ['人工智能×人文社会科学'],
    job_functions: ['科研', 'AI伦理'],
    published_at: '2026-11-04',
    fetched_at: '2026-11-04',
    last_verified: '2026-11-04',
    deadline: '2026-11-08', // 剩余 3 天 -> deadline_soon
  }),
  makeJob(102, {
    title: '人文交叉科研项目经理',
    organization: '示例大学',
    province: '北京',
    city: '北京',
    org_type: '高校',
    platform_disciplines: ['人工智能×人文社会科学', '哲学×社会科学'],
    job_functions: ['项目管理'],
    published_at: '2026-11-03',
    fetched_at: '2026-11-03',
    last_verified: '2026-11-05',
    deadline: '2099-12-31', // 远期截止 -> 非 deadline_soon，且长期在招不受系统日期影响
  }),
  makeJob(103, {
    title: 'AI 产品经理',
    organization: '江南创新研究院',
    province: '浙江',
    city: '杭州',
    location: '杭州',
    org_type: '科研院所',
    platform_disciplines: ['人工智能×人文社会科学'],
    job_functions: ['产品经理', 'AI伦理'],
    required_skills: ['Python', '产品规划'],
    published_at: '2026-11-02',
    fetched_at: '2026-10-20',
    last_verified: '2026-11-02',
    deadline: '2026-11-05', // 今天截止 -> 剩余 0 天 -> deadline_soon
  }),
  makeJob(104, {
    title: '已截止测试岗位',
    organization: '江南创新研究院',
    province: '浙江',
    city: '杭州',
    location: '杭州',
    org_type: '科研院所',
    platform_disciplines: ['人工智能×人文社会科学'],
    job_functions: ['项目管理'],
    published_at: '2026-09-10',
    fetched_at: '2026-09-10',
    last_verified: '2026-09-15',
    deadline: '2026-11-07',
    status: '已截止', // 已截止状态不应出现在 deadline_soon 中
  }),
  makeJob(105, {
    title: '语言学语料库数据专员',
    organization: '沪上出版集团',
    province: '上海',
    city: '上海',
    location: '上海',
    org_type: '事业单位',
    platform_disciplines: ['人文社科×学术出版'],
    job_functions: ['编辑出版', '数据'],
    published_at: '2026-10-15',
    fetched_at: '2026-09-01',
    last_verified: '2026-10-15',
    deadline: '2026-11-01', // 已过期但 status='招聘中' -> applicationStatus='已截止' -> 不进 deadline_soon
    verification_level: '来源核验',
  }),
];

const fixtureRoleInsights: MarketRoleInsight[] = [
  {
    id: 'project-management',
    name: '项目管理',
    tagline: '连接科研团队与工程交付的复合角色',
    demandSignal: '高校与新型研究机构需求稳定上升',
    salaryReference: '20-45万/年',
    educationThreshold: '本科及以上，科研机构偏好硕士',
    summary: '项目管理岗位在跨学科课题和研发机构中承担进度、资源与多方协同职责。',
    trends: ['科研项目制推动专职项目经理岗位增长'],
    employerMatrix: [
      {
        orgCategory: '高校与科研院所',
        coreFocus: '科研课题全周期管理与经费合规',
        typicalTitles: ['科研项目经理', '项目主管'],
        threshold: '硕士及以上',
        hiringPreference: '熟悉科研项目申报与学术沟通',
      },
    ],
    competencyPillars: [{ title: '跨团队协同', detail: '拆解里程碑并控制交付风险。' }],
    toolStack: ['飞书项目', 'Jira', 'Notion'],
    crossDisciplinaryEntry: ['从高校课题协调或学术会议组织经验切入'],
    portfolioChecklist: ['提交一份完整的项目排期与风险复盘文档'],
    riskNotes: ['部分机构岗位偏行政事务，投递前需核实职责边界。'],
    jobsFilterHref: '/jobs?function=项目管理',
    sources: [
      { title: '智联招聘报告', publisher: '经济网', url: 'https://www.ceweekly.cn/economic/industry/2026/0717/497479.html' },
    ],
    matcher: {
      jobFunctions: ['项目管理'],
      keywords: ['项目经理', '项目管理'],
    },
  },
];

let passed = 0;
const failures: string[] = [];

async function test(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    passed += 1;
    console.log(`通过 ${name}`);
  } catch (err) {
    const message = err instanceof Error ? err.stack || err.message : String(err);
    failures.push(`${name}：${message}`);
    console.log(`失败 ${name}`);
  }
}

async function main() {
  // 1. 仓库冗余清理与配置规范
  await test('仓库冗余文件与失效配置已清理且配置就绪', () => {
    const deletedPaths = [
      'public/file.svg',
      'public/globe.svg',
      'public/next.svg',
      'public/vercel.svg',
      'public/window.svg',
      'scripts/tmp-merge-acq.ts',
      'scripts/tmp-verify-acq.ts',
      '.openai/hosting.json',
      '.openai',
      'docs/platform-review-2026-12-15.html',
    ];
    for (const rel of deletedPaths) {
      assert.equal(existsSync(path.join(ROOT_DIR, rel)), false, `冗余路径未被删除：${rel}`);
    }

    const gitignore = readFileSync(path.join(ROOT_DIR, '.gitignore'), 'utf-8');
    assert.ok(gitignore.split(/\r?\n/).some((line) => line.trim() === '招聘文件/'), '.gitignore 必须包含 招聘文件/');

    const pkg = JSON.parse(readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf-8')) as {
      scripts?: Record<string, string>;
    };
    assert.equal(pkg.scripts?.api, 'tsx server/index.ts', 'package.json 必须注册 api 启动脚本');
  });

  // 2. 共享领域层与向后兼容导出
  await test('共享领域层与 src/lib 向后兼容导出一致', () => {
    assert.deepEqual(libUtils.REGIONS, domainTaxonomy.REGIONS);
    assert.deepEqual(libUtils.ZHEJIANG_CITIES, domainTaxonomy.ZHEJIANG_CITIES);
    assert.deepEqual(libUtils.JIANGSU_CITIES, domainTaxonomy.JIANGSU_CITIES);
    assert.deepEqual(libUtils.DISCIPLINES, domainTaxonomy.DISCIPLINES);
    assert.deepEqual(libUtils.ORG_TYPES, domainTaxonomy.ORG_TYPES);
    assert.deepEqual(libUtils.JOB_TYPES, domainTaxonomy.JOB_TYPES);
    assert.deepEqual(libUtils.EDUCATION_LEVELS, domainTaxonomy.EDUCATION_LEVELS);
    assert.deepEqual(libUtils.JOB_STATUSES, domainTaxonomy.JOB_STATUSES);
    assert.deepEqual(libUtils.JOB_FUNCTIONS, domainTaxonomy.JOB_FUNCTIONS);
    assert.equal(libUtils.getListingKind('2026年度公开招聘公告'), domainTaxonomy.getListingKind('2026年度公开招聘公告'));
    assert.equal(domainTaxonomy.normalizeCity('杭州市'), '杭州');
    assert.equal(domainTaxonomy.educationMatches('硕士及以上', '博士'), true);

    const soonFromLib = filterJobs(fixtureJobs, { deadline_soon: true }, TODAY);
    assert.deepEqual(soonFromLib.map((j) => j.id), [101, 103]);
  });

  // 3. StaticJobRepository 检索、筛选与分页
  await test('StaticJobRepository 支持多维筛选、deadline_soon、排序与分页钳制', () => {
    const repo = new StaticJobRepository(fixtureJobs);
    assert.equal(repo.findAll().length, 5);
    assert.equal(repo.findById(101)?.title, '科技伦理研究助理教授');
    assert.equal(repo.findById(999999), null);

    // deadline_soon 只命中状态招聘中且剩余 0-7 天的 101、103
    const soonResult = repo.search({ deadline_soon: true }, TODAY);
    assert.deepEqual(soonResult.items.map((j) => j.id), [101, 103]);
    assert.equal(soonResult.total, 2);

    // 非枚举 job_function 忽略；合法 job_function 精确过滤
    assert.equal(repo.search({ job_function: '不存在职能' }, TODAY).total, 5);
    assert.deepEqual(repo.search({ job_function: 'AI伦理' }, TODAY).items.map((j) => j.id), [101, 103]);

    // 排序 verified 与 deadline
    const byVerified = repo.search({ sort: 'verified' }, TODAY);
    assert.equal(byVerified.items[0].id, 102);
    const byDeadline = repo.search({ sort: 'deadline' }, TODAY);
    assert.equal(byDeadline.items[0].id, 105);

    // 分页与越界页码钳制
    const paged = repo.search({ page: 99, limit: 2 }, TODAY);
    assert.equal(paged.total, 5);
    assert.equal(paged.totalPages, 3);
    assert.equal(paged.page, 3);
    assert.equal(paged.items.length, 1);
  });

  // 4. StaticJobRepository 分面计数与相关岗位推荐
  await test('StaticJobRepository getFacets 与 findRelated 满足计数与互不重复约束', () => {
    const repo = new StaticJobRepository(fixtureJobs);
    const facets = repo.getFacets({}, TODAY);
    assert.equal(facets.total, 5);
    assert.equal(facets.deadlineSoonCount, 2);
    assert.equal(facets.recent30Count, 3); // fetched_at >= 2026-10-06: 101, 102, 103
    assert.equal(facets.regions.find((item) => item.value === '北京')?.count, 2);
    assert.equal(facets.orgTypes.find((item) => item.value === '科研院所')?.count, 2);
    assert.equal(facets.jobFunctions.find((item) => item.value === '项目管理')?.count, 2);
    assert.equal(facets.disciplines.find((item) => item.value === '人工智能×人文社会科学')?.count, 4);
    assert.equal(facets.statuses.find((item) => item.value === '招聘中')?.count, 3);
    assert.equal(facets.statuses.find((item) => item.value === '已截止')?.count, 2);
    assert.equal(facets.verificationLevels.find((item) => item.value === '逐字段核验')?.count, 4);

    // 相关岗位推荐：排除自身且 sameOrgJobs 与 similarJobs 互不重复
    const related = repo.findRelated(fixtureJobs[0], 4);
    assert.deepEqual(related.sameOrgJobs.map((j) => j.id), [102]);
    assert.ok(!related.sameOrgJobs.some((j) => j.id === 101));
    assert.ok(!related.similarJobs.some((j) => j.id === 101));
    const sameOrgIds = new Set(related.sameOrgJobs.map((j) => j.id));
    for (const sim of related.similarJobs) {
      assert.ok(!sameOrgIds.has(sim.id), '相似岗位不得与同单位岗位重复');
    }
    assert.ok(related.similarJobs.some((j) => j.id === 103), '同方向且同职能岗位 103 应入选相似推荐');

    // getStats 统计校验
    const stats = repo.getStats();
    assert.equal(stats.total, 5);
    assert.equal(stats.verifiedCounts['逐字段核验'], 4);
    assert.equal(stats.verifiedCounts['来源核验'], 1);
  });

  // 5. EmployerRepository 与 MarketService 聚合与挂接
  await test('EmployerRepository 单位聚合与 MarketService 角色统计联动正常', () => {
    const jobRepo = new StaticJobRepository(fixtureJobs);
    const employerRepo = new StaticEmployerRepository(jobRepo);
    const employersService = new EmployersService(employerRepo);

    const profile = employersService.getEmployerProfile('示例大学');
    assert.ok(profile, '应查到示例大学单位档案');
    assert.equal(profile.name, '示例大学');
    assert.equal(profile.orgType, '高校');
    assert.equal(profile.jobCount, 2);
    assert.deepEqual(profile.cities, ['北京']);
    assert.equal(profile.researchGroups.length, 4);
    for (const group of profile.researchGroups) {
      assert.ok(group.links.length >= 2, `分组 ${group.id} 应至少包含 2 条链接`);
      for (const link of group.links) {
        assert.ok(link.href.startsWith('https://'), `外部链接必须使用 HTTPS：${link.href}`);
      }
    }
    assert.equal(employersService.getEmployerProfile('不存在的机构名'), null);

    // MarketRepository 与 MarketService 挂接测试
    const marketRepo = new StaticMarketRepository({ roleInsights: fixtureRoleInsights });
    const marketService = new MarketService(marketRepo, jobRepo);
    const roleViews = marketService.getRoleInsights(TODAY);
    assert.equal(roleViews.length, 1);
    assert.equal(roleViews[0].liveStats.totalMatched, 2); // 102 与 104 命中项目管理
    assert.equal(roleViews[0].liveStats.openCount, 1); // 仅 102 为招聘中
    assert.ok(roleViews[0].liveStats.topCities.some((c) => c.value === '北京' && c.count === 1));

    const payload = marketService.getMarketInsights(TODAY);
    assert.ok(payload.macroReport.title.length > 0);
    assert.ok(payload.roboticsSummary.total > 0);
    assert.equal(payload.roles.length, 1);
  });

  // 6. handleApiRequest 全部 7 个 REST 端点成功响应
  await test('handleApiRequest 全部 7 个 REST 端点返回规范 200 信封与 CORS 头', () => {
    const jobRepo = new StaticJobRepository(fixtureJobs);
    const employerRepo = new StaticEmployerRepository(jobRepo);
    const marketRepo = new StaticMarketRepository({ roleInsights: fixtureRoleInsights });
    const deps = {
      jobsService: new JobsService(jobRepo, employerRepo),
      employersService: new EmployersService(employerRepo),
      marketService: new MarketService(marketRepo, jobRepo),
      matchService: new MatchService(jobRepo),
    };

    const assertOkEnvelope = (res: ReturnType<typeof handleApiRequest>) => {
      assert.equal(res.status, 200);
      assert.equal(res.headers['Content-Type'], 'application/json; charset=utf-8');
      assert.equal(res.headers['Access-Control-Allow-Origin'], '*');
      assert.ok(res.body && res.body.ok === true);
      assert.equal(res.body.error, null);
      assert.equal(res.body.meta.apiVersion, 'v1');
      assert.ok(typeof res.body.meta.timestamp === 'string' && res.body.meta.timestamp.length > 0);
      return res.body.data as Record<string, unknown>;
    };

    // 1. GET /api/v1/health
    const health = assertOkEnvelope(handleApiRequest({ method: 'GET', url: '/api/v1/health', today: TODAY }, deps));
    assert.equal(health.status, 'ok');
    assert.equal(health.catalogCount, 5);
    assert.equal(health.apiVersion, 'v1');

    // 2. GET /api/v1/jobs (含 include_facets=1 与 deadline_soon=1)
    const jobsRes = assertOkEnvelope(
      handleApiRequest({ method: 'GET', url: '/api/v1/jobs?deadline_soon=1&include_facets=1&limit=10', today: TODAY }, deps),
    );
    assert.equal(jobsRes.total, 2);
    assert.ok(Array.isArray(jobsRes.items) && jobsRes.items.length === 2);
    assert.ok(jobsRes.facets && (jobsRes.facets as { deadlineSoonCount: number }).deadlineSoonCount === 2);

    // 3. GET /api/v1/jobs/facets
    const facetsRes = assertOkEnvelope(
      handleApiRequest({ method: 'GET', url: '/api/v1/jobs/facets?region=%E5%8C%97%E4%BA%AC', today: TODAY }, deps),
    );
    assert.equal(facetsRes.total, 2);

    // 4. GET /api/v1/jobs/:id
    const detailRes = assertOkEnvelope(
      handleApiRequest({ method: 'GET', url: '/api/v1/jobs/101', today: TODAY }, deps),
    );
    assert.equal((detailRes.job as Job).id, 101);
    assert.ok(Array.isArray(detailRes.researchGroups) && detailRes.researchGroups.length === 4);
    assert.ok(Array.isArray(detailRes.sameOrgJobs) && detailRes.sameOrgJobs.length === 1);

    // 5. GET /api/v1/employers/:name
    const employerRes = assertOkEnvelope(
      handleApiRequest({ method: 'GET', url: `/api/v1/employers/${encodeURIComponent('示例大学')}`, today: TODAY }, deps),
    );
    assert.equal(employerRes.name, '示例大学');
    assert.equal(employerRes.jobCount, 2);

    // 6. GET /api/v1/market/insights
    const marketRes = assertOkEnvelope(
      handleApiRequest({ method: 'GET', url: '/api/v1/market/insights', today: TODAY }, deps),
    );
    assert.ok(marketRes.macroReport);
    assert.ok(Array.isArray(marketRes.roles) && marketRes.roles.length === 1);
    assert.ok(marketRes.roboticsSummary);

    // 7. POST /api/v1/match
    const matchRes = assertOkEnvelope(
      handleApiRequest(
        {
          method: 'POST',
          url: '/api/v1/match',
          bodyText: JSON.stringify({
            profile: {
              education: [{ stage: '博士', major: '哲学' }],
              work: [{ title: '项目经理' }],
              skills: ['Python'],
            },
            filters: { region: '北京' },
          }),
          today: TODAY,
        },
        deps,
      ),
    );
    assert.ok(typeof matchRes.total === 'number' && matchRes.total >= 1);
    assert.ok(Array.isArray(matchRes.results) && matchRes.results.length === matchRes.total);
  });

  // 7. handleApiRequest 边界检查与错误处理
  await test('handleApiRequest 正确处理 OPTIONS/400/404/405/500 错误边界', () => {
    const jobRepo = new StaticJobRepository(fixtureJobs);
    const employerRepo = new StaticEmployerRepository(jobRepo);
    const marketRepo = new StaticMarketRepository({ roleInsights: fixtureRoleInsights });
    const deps = {
      jobsService: new JobsService(jobRepo, employerRepo),
      employersService: new EmployersService(employerRepo),
      marketService: new MarketService(marketRepo, jobRepo),
      matchService: new MatchService(jobRepo),
    };

    // OPTIONS 204
    const optRes = handleApiRequest({ method: 'OPTIONS', url: '/api/v1/jobs' }, deps);
    assert.equal(optRes.status, 204);
    assert.equal(optRes.headers['Access-Control-Allow-Origin'], '*');
    assert.ok(optRes.headers['Access-Control-Allow-Methods'].includes('POST'));
    assert.equal(optRes.body, null);

    // 400: 越界 limit / 非数字 page / 非正整数 id / 非法 JSON / 缺 profile
    const badLimit = handleApiRequest({ method: 'GET', url: '/api/v1/jobs?limit=101' }, deps);
    assert.equal(badLimit.status, 400);
    assert.equal(badLimit.body?.ok, false);
    assert.equal(badLimit.body?.error?.code, 'E_BAD_REQUEST');

    const badPage = handleApiRequest({ method: 'GET', url: '/api/v1/jobs?page=abc' }, deps);
    assert.equal(badPage.status, 400);
    assert.equal(badPage.body?.error?.code, 'E_BAD_REQUEST');

    const badId = handleApiRequest({ method: 'GET', url: '/api/v1/jobs/not-a-number' }, deps);
    assert.equal(badId.status, 400);
    assert.equal(badId.body?.error?.code, 'E_BAD_REQUEST');

    const badJson = handleApiRequest({ method: 'POST', url: '/api/v1/match', bodyText: '{broken' }, deps);
    assert.equal(badJson.status, 400);
    assert.equal(badJson.body?.error?.code, 'E_BAD_REQUEST');

    const missingProfile = handleApiRequest({ method: 'POST', url: '/api/v1/match', bodyText: '{}' }, deps);
    assert.equal(missingProfile.status, 400);
    assert.equal(missingProfile.body?.error?.code, 'E_BAD_REQUEST');

    // 404: 未知路径 / 查无岗位 / 查无单位
    const unknownRoute = handleApiRequest({ method: 'GET', url: '/api/v1/unknown' }, deps);
    assert.equal(unknownRoute.status, 404);
    assert.equal(unknownRoute.body?.error?.code, 'E_NOT_FOUND');

    const missingJob = handleApiRequest({ method: 'GET', url: '/api/v1/jobs/99999' }, deps);
    assert.equal(missingJob.status, 404);
    assert.equal(missingJob.body?.error?.code, 'E_NOT_FOUND');

    const missingEmployer = handleApiRequest(
      { method: 'GET', url: `/api/v1/employers/${encodeURIComponent('不存在单位')}` },
      deps,
    );
    assert.equal(missingEmployer.status, 404);
    assert.equal(missingEmployer.body?.error?.code, 'E_NOT_FOUND');

    // 405: 错用 HTTP 方法
    const wrongMethodHealth = handleApiRequest({ method: 'POST', url: '/api/v1/health' }, deps);
    assert.equal(wrongMethodHealth.status, 405);
    assert.equal(wrongMethodHealth.body?.error?.code, 'E_METHOD_NOT_ALLOWED');

    const wrongMethodMatch = handleApiRequest({ method: 'GET', url: '/api/v1/match' }, deps);
    assert.equal(wrongMethodMatch.status, 405);
    assert.equal(wrongMethodMatch.body?.error?.code, 'E_METHOD_NOT_ALLOWED');

    // 500: 顶层异常捕获且不泄露堆栈
    const brokenDeps = {
      ...deps,
      jobsService: {
        ...deps.jobsService,
        getCatalogStats: () => {
          throw new Error('secret-internal-stack-boom');
        },
      } as unknown as JobsService,
    };
    const internalErr = handleApiRequest({ method: 'GET', url: '/api/v1/health' }, brokenDeps);
    assert.equal(internalErr.status, 500);
    assert.equal(internalErr.body?.ok, false);
    assert.equal(internalErr.body?.error?.code, 'E_INTERNAL');
    assert.ok(!JSON.stringify(internalErr.body).includes('secret-internal-stack-boom'));
  });

  // 8. 独立后端 HTTP 服务端到端测试（临时空闲端口 + fetch）
  await test('createApiServer 真实启动临时端口 HTTP 服务完成端到端请求', async () => {
    const server = createApiServer();
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });

    try {
      const address = server.address() as AddressInfo;
      const baseUrl = `http://127.0.0.1:${address.port}`;

      // GET /api/v1/health
      const healthRes = await fetch(`${baseUrl}/api/v1/health`);
      assert.equal(healthRes.status, 200);
      assert.equal(healthRes.headers.get('access-control-allow-origin'), '*');
      const healthJson = (await healthRes.json()) as ApiEnvelope<{ status: string; catalogCount: number }>;
      assert.equal(healthJson.ok, true);
      assert.equal(healthJson.data?.status, 'ok');
      assert.ok((healthJson.data?.catalogCount ?? 0) > 0);

      // GET /api/v1/jobs?limit=3&include_facets=1
      const jobsRes = await fetch(`${baseUrl}/api/v1/jobs?limit=3&include_facets=1`);
      assert.equal(jobsRes.status, 200);
      const jobsJson = (await jobsRes.json()) as ApiEnvelope<{ items: Job[]; total: number; facets?: unknown }>;
      assert.equal(jobsJson.ok, true);
      assert.equal(jobsJson.data?.items.length, 3);
      assert.ok(jobsJson.data?.facets);

      // POST /api/v1/match
      const matchRes = await fetch(`${baseUrl}/api/v1/match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: {
            education: [{ stage: '硕士', major: '哲学' }],
            work: [],
            skills: ['Python'],
          },
        }),
      });
      assert.equal(matchRes.status, 200);
      const matchJson = (await matchRes.json()) as ApiEnvelope<{ total: number; results: unknown[] }>;
      assert.equal(matchJson.ok, true);
      assert.equal(matchJson.data?.results.length, matchJson.data?.total);

      // OPTIONS 预检
      const optRes = await fetch(`${baseUrl}/api/v1/jobs`, { method: 'OPTIONS' });
      assert.equal(optRes.status, 204);

      // 404 未知路径
      const notFoundRes = await fetch(`${baseUrl}/api/v1/does-not-exist`);
      assert.equal(notFoundRes.status, 404);
      const notFoundJson = (await notFoundRes.json()) as ApiEnvelope<null>;
      assert.equal(notFoundJson.ok, false);
      assert.equal(notFoundJson.error?.code, 'E_NOT_FOUND');

      // 9. careerClient 指向真实临时后端的 API 模式
      const apiModeClient = createCareerClient({ apiBaseUrl: `${baseUrl}/` });
      const remoteHealth = await apiModeClient.getHealth();
      assert.equal(remoteHealth.status, 'ok');
      assert.equal(remoteHealth.catalogCount, healthJson.data?.catalogCount);
      const remoteJobs = await apiModeClient.searchJobs({ limit: 2, includeFacets: true });
      assert.equal(remoteJobs.items.length, 2);
      assert.ok(remoteJobs.facets);
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
  });

  // 9. 前端统一数据门面 careerClient 静态模式与错误解包
  await test('careerClient 静态同步/异步模式与 API 模式错误处理正常', async () => {
    const syncJobs = careerClient.searchJobsSync({ limit: 5 });
    const asyncJobs = await careerClient.searchJobs({ limit: 5 });
    assert.equal(syncJobs.total, asyncJobs.total);
    assert.deepEqual(
      syncJobs.items.map((j) => j.id),
      asyncJobs.items.map((j) => j.id),
    );

    const facets = careerClient.getJobFacetsSync();
    assert.equal(facets.total, syncJobs.total);

    const firstId = syncJobs.items[0]?.id;
    assert.ok(typeof firstId === 'number');
    const detail = careerClient.getJobDetailSync(firstId);
    assert.ok(detail && detail.job.id === firstId);
    assert.equal(detail.researchGroups.length, 4);

    // API 模式收到错误信封时抛出含错误码的异常
    const failingClient = createCareerClient({
      apiBaseUrl: 'http://mock.local',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            ok: false,
            data: null,
            error: { code: 'E_NOT_FOUND', message: '未找到指定岗位' },
            meta: { timestamp: new Date().toISOString(), apiVersion: 'v1' },
          }),
          { status: 404, headers: { 'Content-Type': 'application/json' } },
        ),
    });
    await assert.rejects(
      () => failingClient.getJobDetail(999999),
      /E_NOT_FOUND.*未找到指定岗位/,
    );
  });

  console.log(`\nplatform-arch 模块测试汇总：通过 ${passed}/${passed + failures.length}`);
  if (failures.length > 0) {
    console.error('失败明细：');
    for (const item of failures) {
      console.error(`- ${item}`);
    }
    process.exitCode = 1;
  }
}

void main();
