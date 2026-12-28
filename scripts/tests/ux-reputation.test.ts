/**
 * ux-reputation 模块测试：覆盖 docs/modules/ux-reputation_interaction.md §2–§7、
 * docs/interaction.md §5–§7 与 docs/design.md 契约 25。
 * 运行：npx tsx scripts/tests/ux-reputation.test.ts
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getEmployerResearchGroups,
  getResearchLinks,
} from '../../src/lib/research-links';
import {
  filterJobs,
  getJobFacets,
  getRelatedJobs,
} from '../../src/lib/data';
import type { Job } from '../../src/lib/types';

// —— 测试夹具 ————————————————————————————————————————————————

function makeJob(id: number, overrides: Partial<Job> = {}): Job {
  const base: Job = {
    id,
    title: '测试岗位',
    organization: '测试单位',
    province: '北京',
    city: '北京',
    location: '北京',
    org_type: '高校',
    job_type: '科研',
    original_major_requirements: '',
    platform_disciplines: [],
    required_skills: [],
    preferred_skills: [],
    education: '博士',
    experience: '不限',
    salary: null,
    description: '',
    responsibilities: '',
    application_info: '',
    published_at: '2026-11-01',
    deadline: null,
    source_name: '测试来源',
    source_type: '官网',
    source_url: 'https://example.com/source',
    fetched_at: '2026-11-01',
    last_verified: '2026-11-01',
    status: '招聘中',
    is_demo: false,
    verification_level: '逐字段核验',
  };
  return Object.assign(base, overrides);
}

const TODAY = new Date(2026, 10, 10); // 2026-11-10

let passed = 0;
const failures: string[] = [];

function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`通过 ${name}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    failures.push(`${name}：${message}`);
    console.log(`失败 ${name}`);
  }
}

// —— 一、getEmployerResearchGroups 与 getResearchLinks ————————————

test('getEmployerResearchGroups 固定返回四组且每组至少两条 HTTPS 链接', () => {
  const orgTypes: Array<Job['org_type']> = ['高校', '科研院所', '企业', '事业单位', '其他'];
  for (const org_type of orgTypes) {
    const groups = getEmployerResearchGroups({
      organization: '清源大学',
      title: '哲学与科技伦理助理教授',
      org_type,
      city: '北京',
    });
    assert.deepEqual(
      groups.map((g) => g.id),
      ['compensation', 'reputation', 'interview', 'background'],
      `org_type=${org_type} 分组顺序应固定`,
    );
    for (const group of groups) {
      assert.ok(group.title.length > 0, `分组 ${group.id} 应有标题`);
      assert.ok(group.subtitle.length > 0, `分组 ${group.id} 应有说明`);
      assert.ok(group.links.length >= 2, `org_type=${org_type} 分组 ${group.id} 应至少包含 2 条链接`);
      for (const link of group.links) {
        assert.ok(link.platform.length > 0, '每条链接应有平台名');
        assert.ok(link.label.length > 0, '每条链接应有文案');
        assert.ok(link.href.startsWith('https://'), `href 必须以 https:// 开头：${link.href}`);
        if (link.directHref) {
          assert.ok(link.directHref.startsWith('https://'), `directHref 必须以 https:// 开头：${link.directHref}`);
        }
      }
    }
  }
});

test('getEmployerResearchGroups 正确处理含空白和特殊符号的单位与岗位名', () => {
  const groups = getEmployerResearchGroups({
    organization: '  A&B 实验室/研究院  ',
    title: '  AI+人文 & 产品经理  ',
    org_type: '企业',
    city: ' 上海 ',
  });
  const allLinks = groups.flatMap((g) => g.links);
  for (const link of allLinks) {
    assert.equal(link.query.startsWith(' '), false, 'query 不应带前导空格');
    assert.equal(link.query.endsWith(' '), false, 'query 不应带尾部空格');
    assert.ok(
      link.href.includes(encodeURIComponent('A&B 实验室/研究院')),
      `href 应包含经 encodeURIComponent 编码的单位名：${link.href}`,
    );
  }
  const xhsLinks = allLinks.filter((l) => l.platform === '小红书');
  assert.ok(xhsLinks.length >= 3, '三组社区调研应包含小红书入口');
  for (const xhs of xhsLinks) {
    assert.ok(
      xhs.href.startsWith('https://www.xiaohongshu.com/search_result?keyword='),
      '小红书主链接应直接跳转小红书站点',
    );
    assert.ok(
      xhs.directHref?.startsWith('https://www.xiaohongshu.com/search_result?keyword='),
      '小红书条目应提供直达链接',
    );
  }
  const zhihuLinks = allLinks.filter((l) => l.platform === '知乎');
  assert.ok(zhihuLinks.length >= 3, '三组社区调研应包含知乎入口');
  for (const zh of zhihuLinks) {
    assert.ok(
      zh.href.startsWith('https://www.zhihu.com/search?'),
      '知乎主链接应直接跳转知乎站点，不经过搜索引擎 site: 检索',
    );
  }
});

test('getEmployerResearchGroups 按单位性质差异化配置企业、高校、事业单位与科研院所渠道', () => {
  const enterpriseGroups = getEmployerResearchGroups({
    organization: '星河科技有限公司',
    title: '大模型产品经理',
    org_type: '企业',
    city: '杭州',
  });
  const enterpriseById = Object.fromEntries(enterpriseGroups.map((g) => [g.id, g]));
  assert.ok(
    enterpriseById.compensation.links.some((l) => l.href.includes('jobui.com') || l.href.includes('kanzhun.com')),
    '企业薪酬组应包含职友集或看准网入口',
  );
  assert.ok(
    enterpriseById.reputation.links.some((l) => l.href.includes('maimai.cn')),
    '企业风评组应包含脉脉公开职言检索',
  );
  assert.ok(
    enterpriseById.background.links.some((l) => l.href.includes('tianyancha.com') || l.href.includes('qcc.com')),
    '企业背景核验组应包含天眼查或企查查工商主体查询',
  );

  const universityGroups = getEmployerResearchGroups({
    organization: '江南大学',
    title: '语言学讲师',
    org_type: '高校',
    city: '无锡',
  });
  const univById = Object.fromEntries(universityGroups.map((g) => [g.id, g]));
  assert.ok(
    univById.compensation.links.some((l) => l.label.includes('安家费') || l.platform.includes('青塔')),
    '高校薪酬组应包含青塔或安家费待遇检索',
  );
  assert.ok(
    univById.reputation.links.some((l) => l.href.includes('sciencenet.cn')),
    '高校风评组应包含科学网师资与考核讨论入口',
  );
  assert.ok(
    univById.background.links.some((l) => l.query.includes('人事处') || l.query.includes('院系')),
    '高校背景组应包含人事处或院系师资检索',
  );

  const instituteGroups = getEmployerResearchGroups({
    organization: '之江实验室',
    title: 'AI4S 研究员',
    org_type: '科研院所',
    city: '杭州',
  });
  const instById = Object.fromEntries(instituteGroups.map((g) => [g.id, g]));
  assert.ok(
    instById.compensation.links.some((l) => l.href.includes('jobui.com') || l.href.includes('kanzhun.com')),
    '科研院所薪酬组应包含职友集或看准网薪酬参考',
  );
  assert.ok(
    instById.reputation.links.some((l) => l.href.includes('sciencenet.cn')) &&
      instById.reputation.links.some((l) => l.href.includes('maimai.cn')),
    '科研院所风评组应覆盖科学网与脉脉检索',
  );

  const publicGroups = getEmployerResearchGroups({
    organization: '上海社会科学院',
    title: '哲学研究所科研人员',
    org_type: '事业单位',
    city: '上海',
  });
  const pubById = Object.fromEntries(publicGroups.map((g) => [g.id, g]));
  assert.ok(
    pubById.compensation.links.some((l) => l.query.includes('事业编') || l.label.includes('编制')),
    '事业单位薪酬组应包含编制与绩效待遇检索',
  );
  assert.ok(
    pubById.reputation.links.some((l) => l.href.includes('sciencenet.cn')),
    '事业单位风评组应包含科学网考核风评检索',
  );
});

test('getResearchLinks 保持原有 3 条小红书直达链接向后兼容', () => {
  const links = getResearchLinks({ organization: '  北京大学  ', title: '  哲学系博士后  ' });
  assert.equal(links.length, 3);
  assert.equal(links[0].label, '看待遇分享');
  assert.ok(links[0].href.startsWith('https://www.xiaohongshu.com/search_result?keyword='));
  assert.ok(links[0].directHref.startsWith('https://www.xiaohongshu.com/search_result?keyword='));
});

// —— 二、filterJobs.deadline_soon ————————————————————————————

test('deadline_soon=true 仅保留招聘中且剩余 0 至 7 天截止的岗位', () => {
  const catalog: Job[] = [
    makeJob(1, { title: '今天截止', deadline: '2026-11-10', status: '招聘中' }),
    makeJob(2, { title: '3天后截止', deadline: '2026-11-13', status: '招聘中' }),
    makeJob(3, { title: '7天后截止', deadline: '2026-11-17', status: '招聘中' }),
    makeJob(4, { title: '8天后截止', deadline: '2026-11-18', status: '招聘中' }),
    makeJob(5, { title: '已过期', deadline: '2026-11-09', status: '招聘中' }),
    makeJob(6, { title: '无截止日', deadline: null, status: '招聘中' }),
    makeJob(7, { title: '已截止状态', deadline: '2026-11-12', status: '已截止' }),
    makeJob(8, { title: '状态待核实', deadline: '2026-11-12', status: '状态待核实' }),
    makeJob(9, {
      title: '尚未开始',
      application_opens_at: '2026-11-12',
      deadline: '2026-11-15',
      status: '招聘中',
    }),
  ];

  const soon = filterJobs(catalog, { deadline_soon: true }, TODAY);
  assert.deepEqual(soon.map((j) => j.id), [1, 2, 3]);

  const off = filterJobs(catalog, { deadline_soon: false }, TODAY);
  assert.equal(off.length, catalog.length);

  const combined = filterJobs(
    [
      makeJob(11, { province: '浙江', city: '杭州', deadline: '2026-11-12', status: '招聘中' }),
      makeJob(12, { province: '北京', city: '北京', deadline: '2026-11-12', status: '招聘中' }),
    ],
    { region: '浙江', deadline_soon: true },
    TODAY,
  );
  assert.deepEqual(combined.map((j) => j.id), [11]);
});

// —— 三、getJobFacets ————————————————————————————————————————

test('getJobFacets 准确统计各维度分面计数与即将截止/近30天新增数', () => {
  const catalog: Job[] = [
    makeJob(1, {
      province: '北京',
      org_type: '高校',
      job_functions: ['科研', 'AI伦理'],
      platform_disciplines: ['哲学×社会科学'],
      deadline: '2026-11-12',
      fetched_at: '2026-11-05',
      verification_level: '逐字段核验',
    }),
    makeJob(2, {
      province: '浙江省',
      city: '杭州',
      org_type: '科研院所',
      job_functions: ['项目管理', '非枚举值'],
      platform_disciplines: ['人工智能×人文社会科学'],
      deadline: '2026-11-01', // 已过期 -> applicationStatus 为 已截止
      fetched_at: '2026-09-01', // 超过 30 天
      verification_level: '来源核验',
    }),
    makeJob(3, {
      province: '四川',
      city: '成都',
      org_type: '事业单位',
      job_functions: ['编辑出版'],
      platform_disciplines: ['人文社科×学术出版'],
      deadline: '2026-11-17', // 7 天后截止
      fetched_at: '2026-10-11', // 恰在 30 天边界当天
      verification_level: '关键字段核验',
    }),
  ];

  const facets = getJobFacets(catalog, TODAY);
  assert.equal(facets.regions['北京'], 1);
  assert.equal(facets.regions['浙江'], 1);
  assert.equal(facets.regions['其他地区'], 1);
  assert.equal(facets.regions['上海'], 0);
  assert.equal(facets.orgTypes['高校'], 1);
  assert.equal(facets.orgTypes['科研院所'], 1);
  assert.equal(facets.orgTypes['事业单位'], 1);
  assert.equal(facets.orgTypes['企业'], 0);
  assert.equal(facets.jobFunctions['科研'], 1);
  assert.equal(facets.jobFunctions['AI伦理'], 1);
  assert.equal(facets.jobFunctions['项目管理'], 1);
  assert.equal(facets.jobFunctions['非枚举值'], undefined);
  assert.equal(facets.disciplines['哲学×社会科学'], 1);
  assert.equal(facets.statuses['招聘中'], 2);
  assert.equal(facets.statuses['已截止'], 1);
  assert.equal(facets.verificationLevels['逐字段核验'], 1);
  assert.equal(facets.verificationLevels['来源核验'], 1);
  assert.equal(facets.verificationLevels['关键字段核验'], 1);
  assert.equal(facets.deadlineSoonCount, 2);
  assert.equal(facets.recent30Count, 2);

  // 空目录边界
  const emptyFacets = getJobFacets([], TODAY);
  assert.equal(emptyFacets.deadlineSoonCount, 0);
  assert.equal(emptyFacets.recent30Count, 0);
  assert.equal(emptyFacets.regions['北京'], 0);

  // 缺省参数调用全量目录不抛错且返回合理计数
  const fullFacets = getJobFacets();
  const totalOrgCount = Object.values(fullFacets.orgTypes).reduce((sum, n) => sum + n, 0);
  assert.ok(totalOrgCount > 0, '全量目录分面总计应大于 0');
});

// —— 四、getRelatedJobs ——————————————————————————————————————

test('getRelatedJobs 正确区分同单位其他岗位与加权相似岗位且无重叠', () => {
  const current = makeJob(100, {
    organization: '复旦大学',
    city: '上海',
    org_type: '高校',
    platform_disciplines: ['哲学×社会科学'],
    job_functions: ['科研'],
  });

  const catalog: Job[] = [
    current,
    makeJob(101, { organization: '复旦大学', title: '同单位岗位 A', published_at: '2026-11-05' }),
    makeJob(102, { organization: '复旦大学', title: '同单位岗位 B', published_at: '2026-11-08' }),
    makeJob(201, {
      organization: '华东师范大学',
      city: '上海',
      org_type: '高校',
      platform_disciplines: ['哲学×社会科学'],
      job_functions: ['科研'],
    }),
    makeJob(202, {
      organization: '清华大学',
      city: '北京',
      org_type: '高校',
      platform_disciplines: ['哲学×社会科学'],
      job_functions: ['综合管理'],
    }),
    makeJob(203, {
      organization: '上海科技公司',
      city: '上海',
      org_type: '企业',
      platform_disciplines: ['工程×材料／能源'],
      job_functions: ['工程'],
    }),
    makeJob(204, {
      organization: '某无关单位',
      city: '深圳',
      org_type: '企业',
      platform_disciplines: ['工程×材料／能源'],
      job_functions: ['工程'],
    }),
  ];

  const { sameOrgJobs, similarJobs } = getRelatedJobs(current, 4, catalog);
  assert.deepEqual(sameOrgJobs.map((j) => j.id), [102, 101], '同单位岗位应按发布日期倒序且排除自身');
  assert.equal(similarJobs[0]?.id, 201, '学科+职能+同城+同单位类型全命中的岗位应排在首位');
  assert.equal(similarJobs[1]?.id, 202, '共享主学科+同单位类型应高于仅同城');
  assert.equal(similarJobs.some((j) => j.id === 100), false, '相似岗位不得包含当前岗位');
  assert.equal(similarJobs.some((j) => j.id === 101 || j.id === 102), false, '相似岗位不得与同单位岗位重叠');
  assert.equal(similarJobs.some((j) => j.id === 204), false, '零相关度岗位不应进入相似推荐');

  const capped = getRelatedJobs(current, 1, catalog);
  assert.equal(capped.sameOrgJobs.length, 1);
  assert.equal(capped.similarJobs.length, 1);

  const zeroLimit = getRelatedJobs(current, 0, catalog);
  assert.deepEqual(zeroLimit.sameOrgJobs, []);
  assert.deepEqual(zeroLimit.similarJobs, []);
});

// —— 五、组件与页面源码结构接线断言 ————————————————————————————

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '../..');

function readRepo(relPath: string): string {
  return readFileSync(path.join(repoRoot, relPath), 'utf8');
}

test('EmployerResearchLinks 具备锚点、四组展示、单位性质定制提示与第三方声明', () => {
  const src = readRepo('src/components/jobs/employer-research-links.tsx');
  assert.ok(src.includes('id="employer-research"'), '根节点应带 id="employer-research"');
  assert.ok(src.includes('scroll-mt-24'), '根节点应带 scroll-mt-24 偏移');
  assert.ok(src.includes('getEmployerResearchGroups'), '应调用 getEmployerResearchGroups');
  assert.ok(src.includes('target="_blank"'), '外链应新标签页打开');
  assert.ok(src.includes('rel="noopener noreferrer"'), '外链应设置安全 rel');
  assert.ok(src.includes('第三方'), '应包含第三方参考声明');
  assert.ok(src.includes('bingBackupHref'), '底部应保留搜索引擎备用入口');
});

test('CopyLinkButton 支持剪贴板复制、短时反馈与降级提示', () => {
  const src = readRepo('src/components/jobs/copy-link-button.tsx');
  assert.ok(src.includes("'use client'"), 'CopyLinkButton 应为客户端组件');
  assert.ok(src.includes('navigator.clipboard'), '应调用浏览器剪贴板接口');
  assert.ok(src.includes('已复制链接'), '复制成功后应显示「已复制链接」');
});

test('JobCard 升级薪资高亮、单位/标签可点击跳转与快捷操作区', () => {
  const src = readRepo('src/components/jobs/job-card.tsx');
  assert.ok(src.includes('/jobs?q='), '单位名应支持点击跳转同单位岗位筛选');
  assert.ok(src.includes('/jobs?discipline='), '学科标签应支持点击跳转筛选');
  assert.ok(src.includes('/jobs?function='), '职能标签应支持点击跳转筛选');
  assert.ok(src.includes('#employer-research'), '应提供直达详情页风评区块的链接');
  assert.ok(src.includes('看待遇风评'), '底部快捷区应包含「看待遇风评」入口');
  assert.ok(src.includes('查看详情'), '底部快捷区应包含「查看详情」入口');
  assert.ok(src.includes('查看原文'), '底部快捷区应包含「查看原文」入口');
  assert.equal(
    src.includes("job.verification_level === '逐字段核验' && <span className=\"flex items-center gap-1\">"),
    false,
    '所有核验层级均应展示 org_type 标识，不应仅限逐字段核验',
  );
});

test('列表页 /jobs 具备 deadline_soon、快捷场景栏、已选胶囊与分面计数', () => {
  const src = readRepo('src/app/jobs/page.tsx');
  assert.ok(src.includes('deadline_soon'), '应支持 deadline_soon URL 参数与筛选');
  assert.ok(src.includes('getJobFacets'), '侧边栏应引入 getJobFacets 实时计数');
  assert.ok(src.includes('即将截止'), '应包含即将截止快捷场景与勾选框');
  assert.ok(src.includes('高校与科研'), '快捷场景应包含「高校与科研」');
  assert.ok(src.includes('哲学与文科'), '快捷场景应包含「哲学与文科」');
  assert.ok(src.includes('清空全部'), '已选条件胶囊条应支持一键清空');
});

test('详情页 /jobs/[id] 具备锚点导航、复制链接、单位全部岗位与相关岗位区块', () => {
  const src = readRepo('src/app/jobs/[id]/page.tsx');
  assert.ok(src.includes('#condition'), '锚点导航应支持条件信息锚点');
  assert.ok(src.includes('#responsibilities'), '锚点导航应支持岗位职责锚点');
  assert.ok(src.includes('#application-window'), '锚点导航应支持报名窗口锚点');
  assert.ok(src.includes('#employer-research'), '锚点导航应支持单位待遇与风评锚点');
  assert.ok(src.includes('#evidence'), '锚点导航应支持原页核验锚点');
  assert.ok(src.includes('id="related-jobs"'), '底部应渲染相关岗位区块 id="related-jobs"');
  assert.ok(src.includes('getRelatedJobs'), '应调用 getRelatedJobs 获取同单位及相似岗位');
  assert.ok(src.includes('CopyLinkButton'), '右侧摘要卡应集成 CopyLinkButton');
  assert.ok(src.includes('查看该单位全部岗位'), '右侧摘要卡应提供「查看该单位全部岗位」按钮');
  assert.ok(src.includes('同单位其他岗位'), '相关岗位区应展示同单位其他岗位');
  assert.ok(src.includes('相似方向推荐岗位'), '相关岗位区应展示相似方向推荐岗位');
});

test('首页 / 具备热门搜索词、重点机会快选条与市场观察三方向导流卡', () => {
  const src = readRepo('src/app/page.tsx');
  assert.ok(src.includes('AI for Science'), 'Hero 热门词或导流卡应包含 AI for Science');
  assert.ok(src.includes('语言学'), 'Hero 热门词应包含语言学');
  assert.ok(src.includes('/jobs?deadline_soon=1'), '重点机会快选条应链接至即将截止筛选');
  assert.ok(src.includes('/market/roles#project-management'), '应包含项目管理市场观察导流卡');
  assert.ok(src.includes('/market/roles#product-manager'), '应包含产品经理市场观察导流卡');
  assert.ok(src.includes('/market/roles#ai-for-science'), '应包含 AI for Science 市场观察导流卡');
  assert.ok(src.includes('getJobFacets'), '重点机会计数应由 getJobFacets 实时计算');
});

// —— 汇总 ——————————————————————————————————————————————————

console.log(`\n共 ${passed + failures.length} 项断言，通过 ${passed}，失败 ${failures.length}`);
if (failures.length > 0) {
  for (const failure of failures) console.error(`  失败明细：${failure}`);
  process.exit(1);
}
