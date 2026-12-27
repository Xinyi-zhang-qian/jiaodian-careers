import type { Metadata } from 'next';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  ExternalLink,
  Layers,
  MapPin,
  Wrench,
} from 'lucide-react';
import { getMarketRoleInsights } from '@/data/market-role-insights';

export const metadata: Metadata = {
  title: '重点交叉方向岗位需求分析（项目管理 · 产品经理 · AI for Science） | 交点 Careers',
  description:
    '深度分析项目管理、产品经理与 AI for Science（科学智能）三类岗位的用人趋势、四类单位需求差异、能力支柱、人文社科切入策略、作品集准备清单与站内在招岗位。',
};

export default function MarketRolesPage() {
  const roles = getMarketRoleInsights();
  const totalOpenAcrossRoles = roles.reduce((sum, role) => sum + role.liveStats.openCount, 0);
  const totalMatchedAcrossRoles = roles.reduce((sum, role) => sum + role.liveStats.totalMatched, 0);

  return (
    <div className="space-y-10">
      {/* 顶部返回与专题标题 */}
      <section className="space-y-4">
        <Link
          href="/market"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:text-brand-dark"
        >
          <ArrowLeft className="h-4 w-4" />
          返回招聘市场观察
        </Link>

        <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-brand-dark">
            <Compass className="h-4 w-4" />
            <span>专题深度研究 · 更新于 2026 年 12 月</span>
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-text-primary sm:text-4xl">
            项目管理 · 产品经理 · AI for Science 岗位需求分析
          </h1>
          <p className="mt-3 max-w-4xl text-base leading-7 text-text-secondary">
            本专题聚焦人文社科与理工科交叉背景求职者最常关注的三类方向，结合 2025–2026 年公开权威报告、四类用人单位招聘要求与本站实时岗位目录，系统梳理每一方向的趋势变化、核心能力、切入路径与作品集准备要点。
          </p>

          {/* 站内实时聚合统计条 */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border-light bg-muted/70 p-4">
              <p className="text-2xl font-semibold text-brand-dark">{totalOpenAcrossRoles}</p>
              <p className="mt-1 text-xs text-text-secondary">
                三方向站内实时在招人次（共匹配 {totalMatchedAcrossRoles} 条记录）
              </p>
            </div>
            {roles.map((role) => (
              <a
                key={role.id}
                href={`#${role.id}`}
                className="group rounded-xl border border-border bg-background p-4 transition-all hover:border-brand/50 hover:bg-surface"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-text-primary group-hover:text-brand-dark">
                    {role.shortName}
                  </span>
                  <ArrowRight className="h-4 w-4 text-text-secondary/60 group-hover:text-brand" />
                </div>
                <p className="mt-1.5 text-xs text-text-secondary">
                  在招 <strong className="text-brand-dark">{role.liveStats.openCount}</strong> 条 · 匹配{' '}
                  {role.liveStats.totalMatched} 条
                </p>
                {role.liveStats.topCities.length > 0 && (
                  <p className="mt-1 truncate text-xs text-text-secondary/80">
                    热门：{role.liveStats.topCities.map((c) => c.city).join(' / ')}
                  </p>
                )}
              </a>
            ))}
          </div>

          {/* 快捷锚点导航栏 */}
          <nav
            aria-label="方向快速跳转"
            className="mt-6 flex flex-wrap items-center gap-2 border-t border-border-light pt-5"
          >
            <span className="text-xs font-medium text-text-secondary">快速定位：</span>
            {roles.map((role) => (
              <a
                key={role.id}
                href={`#${role.id}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3.5 py-1.5 text-xs font-medium text-text-primary transition-colors hover:border-brand hover:bg-brand/10 hover:text-brand-dark"
              >
                {role.name}
                <span className="text-text-secondary">({role.liveStats.openCount})</span>
              </a>
            ))}
          </nav>
        </div>
      </section>

      {/* 逐方向深度分析区块 */}
      {roles.map((role, index) => (
        <section
          key={role.id}
          id={role.id}
          className="scroll-mt-24 space-y-8 rounded-2xl border border-border bg-surface p-6 shadow-xs sm:p-8"
        >
          {/* 方向头部摘要 */}
          <div className="border-b border-border-light pb-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white">
                  0{index + 1}
                </span>
                <span className="rounded-full bg-brand/10 px-3 py-0.5 text-xs font-medium text-brand-dark">
                  {role.demandSignal}
                </span>
              </div>
              <Link
                href={role.jobsFilterHref}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-brand-dark"
              >
                <Briefcase className="h-3.5 w-3.5" />
                {role.jobsFilterLabel}（匹配 {role.liveStats.totalMatched}）
              </Link>
            </div>

            <h2 className="mt-4 text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
              {role.name}
            </h2>
            <p className="mt-2 text-base font-medium text-brand-dark">{role.tagline}</p>
            <p className="mt-3 text-sm leading-7 text-text-secondary">{role.summary}</p>

            {/* 关键口径卡片 */}
            <div className="mt-5 grid gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-border-light bg-muted/70 p-4">
                <p className="text-xs font-medium text-text-secondary">薪酬参考区间</p>
                <p className="mt-1.5 text-sm font-semibold leading-6 text-text-primary">
                  {role.salaryReference}
                </p>
                <p className="mt-1 text-xs leading-5 text-text-secondary">{role.salaryScopeNote}</p>
              </div>
              <div className="rounded-xl border border-border-light bg-muted/70 p-4">
                <p className="text-xs font-medium text-text-secondary">学历与专业门槛</p>
                <p className="mt-1.5 text-sm font-semibold leading-6 text-text-primary">
                  {role.educationThreshold}
                </p>
              </div>
              <div className="rounded-xl border border-border-light bg-muted/70 p-4">
                <p className="text-xs font-medium text-text-secondary">站内实时目录分布</p>
                <p className="mt-1.5 text-sm font-semibold text-brand-dark">
                  当前在招 {role.liveStats.openCount} 条 · 累计匹配 {role.liveStats.totalMatched} 条
                </p>
                {role.liveStats.topCities.length > 0 && (
                  <p className="mt-1.5 flex flex-wrap items-center gap-1 text-xs text-text-secondary">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
                    {role.liveStats.topCities.map((c) => `${c.city} ${c.count}`).join(' · ')}
                  </p>
                )}
                {role.liveStats.orgTypeCounts.length > 0 && (
                  <p className="mt-1 flex flex-wrap items-center gap-1 text-xs text-text-secondary">
                    <Building2 className="h-3.5 w-3.5 shrink-0 text-secondary" />
                    {role.liveStats.orgTypeCounts
                      .map((item) => `${item.orgType} ${item.count}`)
                      .join(' · ')}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* 1. 核心趋势 */}
          <div>
            <h3 className="flex items-center gap-2 text-lg font-semibold text-text-primary">
              <Layers className="h-5 w-5 text-brand" />
              一、2025–2026 核心需求趋势
            </h3>
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {role.trends.map((trend, trendIndex) => (
                <li
                  key={trendIndex}
                  className="rounded-xl border border-border-light bg-background p-4 text-sm leading-6 text-text-secondary"
                >
                  <span className="mr-2 font-semibold text-brand-dark">0{trendIndex + 1}.</span>
                  {trend}
                </li>
              ))}
            </ul>
          </div>

          {/* 2. 四类用人单位需求对比表（表前配完整解读段落） */}
          <div>
            <h3 className="flex items-center gap-2 text-lg font-semibold text-text-primary">
              <Building2 className="h-5 w-5 text-brand" />
              二、四类用人单位需求对比
            </h3>
            <p className="mt-2.5 text-sm leading-7 text-text-secondary">
              {role.employerMatrixIntro}
            </p>
            <div className="mt-4 overflow-x-auto rounded-xl border border-border">
              <table className="min-w-full divide-y divide-border text-left text-sm">
                <thead className="bg-muted text-xs font-semibold text-text-primary">
                  <tr>
                    <th scope="col" className="px-4 py-3">用人单位类型</th>
                    <th scope="col" className="px-4 py-3">典型岗位名称</th>
                    <th scope="col" className="px-4 py-3">核心职责与门槛</th>
                    <th scope="col" className="px-4 py-3">用人偏好</th>
                    <th scope="col" className="px-4 py-3">待遇与稳定性</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-light bg-surface text-text-secondary">
                  {role.employerMatrix.map((row) => (
                    <tr key={row.orgCategory} className="align-top hover:bg-muted/30">
                      <td className="min-w-[140px] px-4 py-3.5 font-semibold text-text-primary">
                        {row.orgCategory}
                      </td>
                      <td className="min-w-[170px] px-4 py-3.5 leading-6">{row.typicalRoles}</td>
                      <td className="min-w-[230px] px-4 py-3.5 leading-6">{row.coreRequirements}</td>
                      <td className="min-w-[200px] px-4 py-3.5 leading-6">{row.hiringPreference}</td>
                      <td className="min-w-[190px] px-4 py-3.5 leading-6">
                        {row.compensationAndStability}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3. 核心能力支柱与工具栈 */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <h3 className="flex items-center gap-2 text-lg font-semibold text-text-primary">
                <CheckCircle2 className="h-5 w-5 text-brand" />
                三、核心能力支柱
              </h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {role.competencyPillars.map((pillar) => (
                  <div
                    key={pillar.title}
                    className="rounded-xl border border-border bg-muted/50 p-4"
                  >
                    <h4 className="font-semibold text-text-primary">{pillar.title}</h4>
                    <p className="mt-2 text-xs leading-6 text-text-secondary">
                      {pillar.description}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {pillar.keywords.map((kw) => (
                        <span
                          key={kw}
                          className="rounded border border-border bg-surface px-2 py-0.5 text-xs text-brand-dark"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="flex items-center gap-2 text-lg font-semibold text-text-primary">
                <Wrench className="h-5 w-5 text-brand" />
                常用工具与方法栈
              </h3>
              <ul className="mt-4 space-y-2.5 rounded-xl border border-border bg-muted/50 p-4 text-sm leading-6 text-text-secondary">
                {role.toolStack.map((tool) => (
                  <li key={tool} className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                    <span>{tool}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 4. 交叉背景切入策略与作品集准备清单 */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-brand/20 bg-brand/5 p-5">
              <h3 className="flex items-center gap-2 text-base font-semibold text-text-primary">
                <BookOpen className="h-4 w-4 text-brand-dark" />
                四、人文社科与交叉背景切入策略
              </h3>
              <ul className="mt-3.5 space-y-3 text-sm leading-6 text-text-secondary">
                {role.crossDisciplinaryEntry.map((tip, tipIndex) => (
                  <li key={tipIndex} className="flex items-start gap-2.5">
                    <span className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand/15 text-xs font-semibold text-brand-dark">
                      {tipIndex + 1}
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-border bg-muted/60 p-5">
              <h3 className="flex items-center gap-2 text-base font-semibold text-text-primary">
                <CheckCircle2 className="h-4 w-4 text-brand-dark" />
                五、作品集与面试准备清单
              </h3>
              <ul className="mt-3.5 space-y-3 text-sm leading-6 text-text-secondary">
                {role.portfolioChecklist.map((item, itemIndex) => (
                  <li key={itemIndex} className="flex items-start gap-2.5">
                    <span className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-brand/30 bg-surface text-xs font-semibold text-brand-dark">
                      ✓
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 5. 风险与避坑提示 */}
          <div className="rounded-xl border border-amber-200 bg-key-verified-soft/70 p-4 sm:p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-key-verified">
              <AlertTriangle className="h-4 w-4" />
              求职风险与核实提示
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-sm leading-6 text-text-primary/90">
              {role.riskNotes.map((note, noteIndex) => (
                <li key={noteIndex}>• {note}</li>
              ))}
            </ul>
          </div>

          {/* 6. 站内实时代表岗位直链 */}
          <div className="rounded-xl border border-border bg-background p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-semibold text-text-primary">
                  六、站内实时代表岗位（在招优先）
                </h3>
                <p className="mt-1 text-xs text-text-secondary">
                  以下岗位从本站当前已核验目录中实时筛选，点击标题可查看完整条件、来源公告与单位待遇风评入口。
                </p>
              </div>
              <Link
                href={role.jobsFilterHref}
                className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-brand hover:text-brand-dark"
              >
                查看全部该方向岗位
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {role.liveStats.sampleJobs.length > 0 ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {role.liveStats.sampleJobs.map((job) => (
                  <Link
                    key={job.id}
                    href={`/jobs/${job.id}`}
                    className="group rounded-xl border border-border bg-surface p-4 transition-all hover:border-brand/50 hover:shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-medium leading-snug text-text-primary group-hover:text-brand-dark">
                        {job.title}
                      </h4>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                          job.status === '招聘中'
                            ? 'bg-verified-soft text-verified'
                            : 'bg-muted text-text-secondary'
                        }`}
                      >
                        {job.status}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-text-secondary">{job.organization}</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-text-secondary">
                      <span className="rounded bg-muted px-2 py-0.5">{job.city}</span>
                      <span className="rounded bg-muted px-2 py-0.5">{job.org_type}</span>
                      {job.salary && (
                        <span className="rounded bg-brand/10 px-2 py-0.5 font-medium text-brand-dark">
                          {job.salary}
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-text-secondary">
                当前目录暂未匹配到该方向在招记录，可通过下方参考来源或招聘平台入口继续检索。
              </p>
            )}
          </div>

          {/* 7. 公开参考来源 */}
          <div className="border-t border-border-light pt-5">
            <h3 className="text-sm font-semibold text-text-primary">公开参考来源</h3>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {role.sources.map((source) => (
                <li
                  key={source.url + source.title}
                  className="rounded-xl border border-border-light bg-muted/40 p-3.5"
                >
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-start gap-1.5 text-sm font-medium text-brand-dark hover:underline"
                  >
                    <span>{source.title}</span>
                    <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  </a>
                  <p className="mt-1 text-xs text-text-secondary">
                    {source.publisher} · {source.publishedAt}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-text-secondary">{source.note}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}
    </div>
  );
}
