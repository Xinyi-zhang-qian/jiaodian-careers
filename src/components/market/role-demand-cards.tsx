import Link from 'next/link';
import { ArrowRight, Briefcase, Compass, MapPin, Sparkles } from 'lucide-react';
import type { MarketRoleId, MarketRoleInsightView } from '@/data/market-role-insights';

interface RoleDemandCardsProps {
  roles: MarketRoleInsightView[];
  compact?: boolean;
}

const ROLE_ACCENT_STYLES: Record<
  MarketRoleId,
  { badge: string; borderHover: string; signalBg: string }
> = {
  'project-management': {
    badge: 'bg-brand/10 text-brand-dark border-brand/20',
    borderHover: 'hover:border-brand/50',
    signalBg: 'bg-verified-soft text-verified',
  },
  'product-manager': {
    badge: 'bg-source-verified-soft text-source-verified border-sky-200',
    borderHover: 'hover:border-sky-300',
    signalBg: 'bg-source-verified-soft text-source-verified',
  },
  'ai-for-science': {
    badge: 'bg-key-verified-soft text-key-verified border-amber-200',
    borderHover: 'hover:border-amber-300',
    signalBg: 'bg-key-verified-soft text-key-verified',
  },
};

export default function RoleDemandCards({ roles, compact = false }: RoleDemandCardsProps) {
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {roles.map((role) => {
        const style = ROLE_ACCENT_STYLES[role.id];
        const highlightKeywords = role.competencyPillars
          .flatMap((pillar) => pillar.keywords)
          .slice(0, compact ? 4 : 6);

        return (
          <article
            key={role.id}
            className={`flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-xs transition-all sm:p-6 ${style.borderHover} hover:shadow-md`}
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.badge}`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {role.shortName}
                </span>
                <span className="text-xs font-medium text-text-secondary">
                  站内实时在招{' '}
                  <strong className="text-brand-dark">{role.liveStats.openCount}</strong> 条
                  {role.liveStats.totalMatched > role.liveStats.openCount
                    ? `（共匹配 ${role.liveStats.totalMatched} 条）`
                    : ''}
                </span>
              </div>

              <h3 className="mt-3 text-xl font-semibold tracking-tight text-text-primary">
                {role.name}
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-text-secondary">{role.tagline}</p>

              <div className={`mt-4 rounded-xl px-3.5 py-2.5 text-xs font-medium leading-5 ${style.signalBg}`}>
                趋势信号：{role.demandSignal}
              </div>

              {!compact && (
                <p className="mt-3 text-sm leading-6 text-text-secondary">{role.summary}</p>
              )}

              <dl className="mt-4 space-y-2 rounded-xl border border-border-light bg-muted/70 p-3.5 text-xs leading-5">
                <div className="flex items-start gap-2">
                  <dt className="shrink-0 font-medium text-text-primary">薪资口径：</dt>
                  <dd className="text-text-secondary">{role.salaryReference}</dd>
                </div>
                <div className="flex items-start gap-2">
                  <dt className="shrink-0 font-medium text-text-primary">学历门槛：</dt>
                  <dd className="text-text-secondary">{role.educationThreshold}</dd>
                </div>
                {role.liveStats.topCities.length > 0 && (
                  <div className="flex items-start gap-2">
                    <dt className="inline-flex shrink-0 items-center gap-1 font-medium text-text-primary">
                      <MapPin className="h-3.5 w-3.5 text-brand" />
                      热门城市：
                    </dt>
                    <dd className="text-text-secondary">
                      {role.liveStats.topCities.map((c) => `${c.city} (${c.count})`).join(' · ')}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="mt-4">
                <p className="text-xs font-medium text-text-secondary">核心能力关键词</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {highlightKeywords.map((keyword) => (
                    <span
                      key={keyword}
                      className="rounded-md border border-border bg-background px-2 py-0.5 text-xs text-text-primary"
                    >
                      {keyword}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2 border-t border-border-light pt-4 sm:flex-row">
              <Link
                href={`/market/roles#${role.id}`}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-brand-dark"
              >
                <Compass className="h-3.5 w-3.5" />
                阅读深度需求分析
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href={role.jobsFilterHref}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-medium text-text-primary transition-colors hover:border-brand/40 hover:text-brand-dark"
              >
                <Briefcase className="h-3.5 w-3.5" />
                查看站内真岗位
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}
