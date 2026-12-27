'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Clock, Sparkles, Building2, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { getJobs, getJobFacets, getJobCountByDiscipline } from '@/lib/data';
import { getJobFunctionEntries } from '@/lib/job-function-stats';
import JobCard from '@/components/jobs/job-card';
import { REGIONS, DISCIPLINES, ZHEJIANG_CITIES, JIANGSU_CITIES } from '@/lib/utils';

const regions = REGIONS;
const disciplines = DISCIPLINES;

const HOT_SEARCH_TERMS = [
  { label: '哲学', href: `/jobs?q=${encodeURIComponent('哲学')}` },
  { label: '语言学', href: `/jobs?q=${encodeURIComponent('语言学')}` },
  { label: 'AI for Science', href: `/jobs?q=${encodeURIComponent('AI for Science')}` },
  { label: '项目管理', href: `/jobs?function=${encodeURIComponent('项目管理')}` },
  { label: '产品经理', href: `/jobs?function=${encodeURIComponent('产品经理')}` },
  { label: '博士后', href: `/jobs?q=${encodeURIComponent('博士后')}` },
  { label: '高校教师', href: `/jobs?org_type=${encodeURIComponent('高校')}` },
  { label: '事业单位', href: `/jobs?org_type=${encodeURIComponent('事业单位')}` },
];

function getCitiesForRegion(region: string): string[] {
  if (region === '浙江') return ZHEJIANG_CITIES;
  if (region === '江苏') return JIANGSU_CITIES;
  return [];
}

export default function HomePage() {
  const router = useRouter();
  const [region, setRegion] = useState('');
  const [city, setCity] = useState('');
  const [keyword, setKeyword] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword) params.set('q', keyword);
    if (region) params.set('region', region);
    if (city) params.set('city', city);
    router.push(`/jobs?${params.toString()}`);
  };

  const handleRegionChange = (newRegion: string) => {
    setRegion(newRegion);
    setCity('');
  };

  const { jobs } = getJobs({ limit: 6, sort: 'newest' });
  const publishedJobs = getJobs({ limit: 1000 }).jobs;
  const facets = getJobFacets(publishedJobs);
  const fieldVerifiedCount = publishedJobs.filter((job) => job.verification_level === '逐字段核验').length;
  const sourceVerifiedCount = publishedJobs.filter((job) => job.verification_level === '来源核验').length;
  const keyFieldVerifiedCount = publishedJobs.filter((job) => job.verification_level === '关键字段核验').length;

  // 跨学科职能入口：取全量记录后按平台职能标签本地统计（与 /jobs 的职能筛选同一语义）
  const functionEntries = getJobFunctionEntries(publishedJobs);

  const disciplinesWithCount = disciplines.map((d) => ({
    ...d,
    count: getJobCountByDiscipline(d.name),
  })).filter((d) => d.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const ai4sCount = publishedJobs.filter((job) =>
    [job.title, job.description, job.original_major_requirements, ...job.required_skills, ...job.platform_disciplines]
      .some((text) => /ai4s|ai for science|科学计算|科学智能/i.test(text))
  ).length;

  const quickOpportunities = [
    {
      label: '即将截止（7天内）',
      href: '/jobs?deadline_soon=1',
      count: facets.deadlineSoonCount,
      accent: true,
    },
    {
      label: '最近新增（30天）',
      href: '/jobs?recent=30',
      count: facets.recent30Count,
    },
    {
      label: '高校岗位',
      href: `/jobs?org_type=${encodeURIComponent('高校')}`,
      count: facets.orgTypes['高校'] ?? 0,
    },
    {
      label: '科研院所',
      href: `/jobs?org_type=${encodeURIComponent('科研院所')}`,
      count: facets.orgTypes['科研院所'] ?? 0,
    },
    {
      label: '事业单位',
      href: `/jobs?org_type=${encodeURIComponent('事业单位')}`,
      count: facets.orgTypes['事业单位'] ?? 0,
    },
  ];

  const marketRoleCards = [
    {
      id: 'project-management',
      title: '项目管理（PMO / 研发项目）',
      summary: '拆解科研项目推进、AI 交付与跨部门协调的真实用人门槛，梳理人文社科背景的切入路径。',
      href: '/market/roles#project-management',
      countLabel: `站内 ${facets.jobFunctions['项目管理'] ?? 0} 个岗位`,
    },
    {
      id: 'product-manager',
      title: '产品经理（AI 与政企产品）',
      summary: '比较科技企业、新型研究机构与政企平台的评测指标、需求定义能力及作品集准备清单。',
      href: '/market/roles#product-manager',
      countLabel: `站内 ${facets.jobFunctions['产品经理'] ?? 0} 个岗位`,
    },
    {
      id: 'ai-for-science',
      title: 'AI for Science（科学智能）',
      summary: '观察高校实验室与新型研究机构的科学计算、科研工程与跨学科协作岗位需求变化。',
      href: '/market/roles#ai-for-science',
      countLabel: `站内 ${ai4sCount} 个相关岗位`,
    },
  ];

  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="grid lg:grid-cols-2 gap-8 items-center">
        <div>
          <h1 className="text-3xl sm:text-4xl lg:text-[48px] font-semibold leading-[1.15] tracking-tight text-text-primary">
            让交叉背景，<br />找到适合的位置。
          </h1>
          <p className="mt-4 text-base lg:text-lg text-text-secondary max-w-lg">
            面向人文、社会科学与理工科交叉人才，发现重点城市的科研与产业机会。
          </p>

          <form onSubmit={handleSearch} className="mt-8">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-text-secondary/50" />
                <input
                  type="text"
                  placeholder="搜索岗位、专业、技能或单位"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-border bg-surface text-text-primary text-[15px] placeholder:text-text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition-all"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3.5 rounded-xl bg-brand text-white font-medium text-[15px] hover:bg-brand-dark transition-colors"
              >
                搜索
              </button>
            </div>

            {/* 热门搜索快选词 */}
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-text-secondary">热门搜索：</span>
              {HOT_SEARCH_TERMS.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="rounded-full border border-border bg-surface px-2.5 py-1 text-text-secondary hover:border-brand hover:text-brand transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {regions.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleRegionChange(r === region ? '' : r)}
                  className={`px-3.5 py-2 rounded-lg text-sm border transition-all ${
                    region === r
                      ? 'bg-brand text-white border-brand'
                      : 'bg-surface border-border text-text-secondary hover:border-brand hover:text-brand'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            {region && getCitiesForRegion(region).length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {getCitiesForRegion(region).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCity(city === c ? '' : c)}
                    className={`px-3 py-1.5 rounded-md text-xs border transition-all ${
                      city === c
                        ? 'bg-secondary text-white border-secondary'
                        : 'bg-muted border-border text-text-secondary hover:border-secondary'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </form>
        </div>

        {/* Right side: preview cards */}
        <div className="hidden lg:flex flex-col gap-4">
          {jobs.slice(0, 2).map((job) => (
            <Link key={job.id} href={`/jobs/${job.id}`} className="block">
              <div className="p-5 rounded-2xl border border-border bg-surface hover:shadow-md hover:border-brand/30 transition-all">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[17px] font-medium text-text-primary">{job.title}</h3>
                    <p className="mt-1.5 text-sm text-text-secondary">{job.organization}</p>
                  </div>
                  <span className="shrink-0 px-2.5 py-1 rounded-lg text-xs bg-brand/10 text-brand-dark font-medium">
                    {job.org_type}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-text-secondary">
                  <span>{job.city || job.province}</span>
                  {job.education && (
                    <>
                      <span>·</span>
                      <span>{job.education}</span>
                    </>
                  )}
                  {job.salary && (
                    <span className="ml-auto font-semibold text-brand-dark">{job.salary}</span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 重点机会快选条 */}
      <section aria-labelledby="quick-opportunities-heading" className="rounded-2xl border border-border bg-surface p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 id="quick-opportunities-heading" className="flex items-center gap-2 text-base font-semibold text-text-primary">
            <Sparkles className="h-4 w-4 text-brand" />
            重点机会快选
          </h2>
          <Link href="/jobs" className="text-xs font-medium text-brand hover:text-brand-dark">
            进入完整筛选 →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {quickOpportunities.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/50 px-3.5 py-3 hover:border-brand hover:bg-brand/5 transition-colors group"
            >
              <span className="flex items-center gap-1.5 text-sm font-medium text-text-primary group-hover:text-brand-dark">
                {item.accent ? (
                  <Clock className="h-4 w-4 text-red-600 shrink-0" />
                ) : (
                  <Building2 className="h-4 w-4 text-brand shrink-0" />
                )}
                <span className="truncate">{item.label}</span>
              </span>
              <span className="shrink-0 rounded-md bg-surface px-2 py-0.5 text-xs font-semibold text-brand-dark border border-border">
                {item.count}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 市场观察核心方向导流卡 */}
      <section aria-labelledby="market-roles-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5" />
              市场观察专题
            </p>
            <h2 id="market-roles-heading" className="mt-1 text-2xl font-semibold text-text-primary">
              核心岗位需求分析：项目管理、产品经理与 AI for Science
            </h2>
          </div>
          <Link href="/market/roles" className="text-sm text-brand hover:text-brand-dark transition-colors shrink-0">
            查看深度报告 →
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {marketRoleCards.map((card) => (
            <Link
              key={card.id}
              href={card.href}
              className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 hover:border-brand/50 hover:shadow-md transition-all group"
            >
              <div>
                <h3 className="text-base font-semibold text-text-primary group-hover:text-brand transition-colors">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-text-secondary">
                  {card.summary}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-border-light flex items-center justify-between text-xs">
                <span className="font-medium text-brand-dark">{card.countLabel}</span>
                <span className="text-brand group-hover:translate-x-0.5 transition-transform">深度拆解 →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="college-heading" className="space-y-4">
        <h2 id="college-heading" className="text-2xl font-semibold">江浙沪院校招聘</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link href="/colleges/vocational/" className="rounded-2xl border border-border bg-surface p-5 hover:border-brand">
            <h3 className="text-lg font-semibold text-brand">大专（高职） →</h3>
            <p className="mt-1 text-sm text-text-secondary">查找高职教师岗，可筛选国家双高院校。</p>
          </Link>
          <Link href="/colleges/undergraduate/" className="rounded-2xl border border-border bg-surface p-5 hover:border-brand">
            <h3 className="text-lg font-semibold text-brand">普通本科 →</h3>
            <p className="mt-1 text-sm text-text-secondary">按历史一本、二本批次查找院校及哲学相关岗位。</p>
          </Link>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-brand/20 bg-brand/5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <p className="text-sm font-medium text-brand">新增方向分析</p>
          <h2 className="mt-1 text-xl font-semibold text-text-primary">机器人与 AI：仿真、VLA、大模型等岗位怎么选</h2>
          <p className="mt-2 text-sm text-text-secondary">比较各类机器人与 AI 岗位的工作对象、能力要求和作品集证据；具体岗位只在完成原文核验后展示。</p>
        </div>
        <Link href="/analysis" className="shrink-0 rounded-xl bg-brand px-4 py-2.5 text-center text-sm font-medium text-white transition-colors hover:bg-brand-dark">
          查看方向分析 →
        </Link>
      </section>

      <section className="rounded-3xl border border-border bg-surface p-6 shadow-sm sm:p-8">
        <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-brand">核验摘要</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-muted p-5">
            <p className="text-3xl font-semibold text-text-primary">{publishedJobs.length}</p>
            <p className="mt-1 text-sm text-text-secondary">当前公开岗位</p>
          </div>
          <div className="rounded-2xl bg-verified-soft p-5">
            <p className="text-3xl font-semibold text-verified">{fieldVerifiedCount}</p>
            <p className="mt-1 text-sm text-verified">已核验（逐字段）</p>
          </div>
          <div className="rounded-2xl bg-source-verified-soft p-5">
            <p className="text-3xl font-semibold text-source-verified">{sourceVerifiedCount}</p>
            <p className="mt-1 text-sm text-source-verified">已核验（来源）</p>
          </div>
          <div className="rounded-2xl bg-key-verified-soft p-5">
            <p className="text-3xl font-semibold text-key-verified">{keyFieldVerifiedCount}</p>
            <p className="mt-1 text-sm text-key-verified">已核验（关键字段）</p>
          </div>
        </div>
        <p className="mt-6 text-sm leading-7 text-text-secondary">
          数据来源与核验方式：岗位记录统一存放于规范数据源并按批次组织，录入时依据来源页原文证据划定核验层级——逐字段核验要求至少 3 段原文证据，核对不到的字段留空、禁止补写；发布前经审计脚本回源复核。
        </p>
        <p className="mt-3 text-sm leading-7 text-text-secondary">
          当前岗位覆盖北京、上海、天津、江浙沪、广东等地区，方向包括哲学与科技伦理、数字治理、AI4S、具身智能、机器人仿真、大模型、算法、编辑出版、人事与项目管理。所有当前有效记录均公开展示，并在详情页标明可确认的信息范围。
        </p>
      </section>

      {/* Cross-Discipline Directions */}
      {disciplinesWithCount.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-[28px] font-semibold text-text-primary">交叉方向</h2>
            <Link href="/directions" className="text-sm text-brand hover:text-brand-dark transition-colors">全部方向 →</Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {disciplinesWithCount.map((d) => (
              <Link
                key={d.id}
                href={`/jobs?discipline=${encodeURIComponent(d.name)}`}
                className="p-5 rounded-2xl border border-border bg-surface hover:border-brand/40 hover:shadow-md transition-all group"
              >
                <h3 className="text-[15px] font-medium text-text-primary group-hover:text-brand transition-colors">
                  {d.primary} × {d.secondary}
                </h3>
                <p className="mt-2 text-sm text-text-secondary leading-relaxed">
                  {d.roles.join('、')}
                </p>
                <div className="mt-3 text-xs text-text-secondary/70">
                  {d.keywords.join(' · ')}
                </div>
                <div className="mt-3 text-xs text-brand font-medium">
                  {d.count} 个岗位 →
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 跨学科职能入口：按 JOB_FUNCTIONS 枚举本地统计，只渲染有岗位的职能（计数 >0） */}
      {functionEntries.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-[28px] font-semibold text-text-primary">跨学科职能入口</h2>
            <Link href="/jobs" className="text-sm text-brand hover:text-brand-dark transition-colors">查看全部岗位 →</Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {functionEntries.map((entry) => (
              <Link
                key={entry.name}
                href={`/jobs?function=${encodeURIComponent(entry.name)}`}
                className="flex items-center justify-between gap-2 px-4 py-3.5 rounded-xl border border-border bg-surface hover:border-brand/40 hover:shadow-sm transition-all group"
              >
                <span className="text-sm font-medium text-text-primary group-hover:text-brand transition-colors">
                  {entry.name}
                </span>
                <span className="text-xs text-text-secondary/70 shrink-0">{entry.count} 个岗位</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Jobs */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-[28px] font-semibold text-text-primary">精选岗位</h2>
          <Link href="/jobs" className="text-sm text-brand hover:text-brand-dark transition-colors">
            查看全部 →
          </Link>
        </div>
        <div className="space-y-4">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      </section>

      {/* Source Explanation */}
      <section className="p-6 rounded-2xl border border-border bg-muted">
        <h2 className="text-lg font-medium text-text-primary mb-4">信息来源与核验</h2>
        <div className="grid sm:grid-cols-2 gap-6 text-sm text-text-secondary">
          <div>
            <p className="font-medium text-text-primary mb-2">来源优先级</p>
            <ol className="space-y-1.5 list-decimal list-inside">
              <li>招聘单位官方网站、官方招聘系统及正式招聘公告</li>
              <li>政府部门或公共就业服务机构发布的正式招聘信息</li>
              <li>BOSS直聘、猎聘等公开招聘平台（标注第三方来源）</li>
            </ol>
          </div>
          <div>
            <p className="font-medium text-text-primary mb-2">核验规则</p>
            <ul className="space-y-1.5 list-disc list-inside">
              <li>岗位详情保留来源页标题、原文证据、核验日期和原始链接</li>
              <li>来源核验仅确认标题与单位；完整条件以原公告为准</li>
              <li>平台标签与招聘单位原文分开标注</li>
              <li>招聘公告可能变更或截止，申请前请回到来源页面确认</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
