import Link from 'next/link';
import { ExternalLink, Heart, MapPin, Building2, Calendar, Building, ShieldCheck, ArrowRight } from 'lucide-react';
import { Job } from '@/lib/types';
import { useFavorites } from '@/lib/use-favorites';
import { getListingKind } from '@/lib/utils';
import { applicationStatus, deadlineBadgeLabel, hasConditionInfo } from '@/lib/data';

function verificationLabel(level?: string) {
  if (level === '逐字段核验') return '已核验（逐字段）';
  if (level === '来源核验') return '已核验（来源）';
  if (level === '关键字段核验') return '已核验（关键字段）';
  if (level === '待核实') return '未发布';
  return level;
}

// 核验徽标按层级分色（docs/interaction.md §3 色彩协议：逐字段绿、来源蓝、关键字段琥珀、待核实黄）。
function verificationBadgeClass(level?: string) {
  if (level === '来源核验') return 'bg-sky-50 text-sky-700';
  if (level === '关键字段核验') return 'bg-amber-50 text-amber-700';
  if (level === '待核实') return 'bg-yellow-100 text-yellow-800';
  return 'bg-emerald-50 text-emerald-700';
}

export default function JobCard({ job }: { job: Job }) {
  const { isFavorited, toggleFavorite } = useFavorites();
  const favorited = isFavorited(job.id);
  const listingKind = getListingKind(job.title);
  const deadlineBadge = deadlineBadgeLabel(job);
  const currentStatus = applicationStatus(job);
  // 「报名已截止」用中性灰徽标（docs/design.md §4 契约 19），与红色「即将截止」、
  // 既有灰色「已截止」状态徽标（bg-text-secondary/10）在视觉上区分。
  const isExpiredBadge = deadlineBadge === '报名已截止';
  const deadlineBadgeClass = isExpiredBadge
    ? 'rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-medium text-text-secondary'
    : 'rounded-md bg-red-600 px-2 py-0.5 text-xs font-medium text-white';
  // 条件字段存在性（契约 19）：五字段全空时显示统一提示条，逐字段零散兜底一律不再出现。
  const showConditionNotice = !hasConditionInfo(job);
  const experienceLabel = job.experience && job.experience !== '不限' ? job.experience : '';
  const educationLine = [job.education, experienceLabel].filter(Boolean).join(' · ');
  const hasTagBox = Boolean(
    job.original_major_requirements ||
      job.platform_disciplines.length ||
      (job.job_functions?.length ?? 0) ||
      job.required_skills.length
  );

  return (
    <article className="p-5 rounded-2xl border border-border bg-surface hover:shadow-lg hover:border-brand/30 transition-all group">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          {/* 标题、薪资高亮与截止徽标 */}
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/jobs/${job.id}`} className="text-lg font-semibold text-text-primary hover:text-brand transition-colors">
              {job.title}
            </Link>
            {job.salary && (
              <span className="rounded-lg border border-brand/25 bg-brand/10 px-2.5 py-0.5 text-sm font-semibold text-brand-dark">
                {job.salary}
              </span>
            )}
            {deadlineBadge && (
              <span className={deadlineBadgeClass}>{deadlineBadge}</span>
            )}
          </div>

          {/* 核验层级、招聘类型与条目性质 */}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {listingKind !== '具体岗位' && (
              <span className="rounded-md bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">{listingKind}</span>
            )}
            {job.verification_level && (
              <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${verificationBadgeClass(job.verification_level)}`}>
                {verificationLabel(job.verification_level)}
              </span>
            )}
            {job.recruit_type && (
              <span className={`px-2 py-0.5 rounded-md text-xs font-medium ${
                job.recruit_type === '校招' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
              }`}>
                {job.recruit_type}
              </span>
            )}
            {currentStatus === '已截止' && (
              <span className="px-2 py-0.5 rounded-md text-xs bg-text-secondary/10 text-text-secondary">已截止</span>
            )}
            {currentStatus === '尚未开始' && (
              <span className="px-2 py-0.5 rounded-md text-xs bg-blue-50 text-blue-700">尚未开始</span>
            )}
            {currentStatus === '状态待核实' && (
              <span className="px-2 py-0.5 rounded-md text-xs bg-amber-50 text-amber-700">状态以原文为准</span>
            )}
          </div>

          {/* 单位（可点查全部岗位）、地点与单位性质（所有核验层级均展示） */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-text-secondary">
            <Link
              href={`/jobs?q=${encodeURIComponent(job.organization)}`}
              title={`查看「${job.organization}」全部岗位`}
              className="flex items-center gap-1 font-medium text-text-primary hover:text-brand hover:underline underline-offset-2 transition-colors"
            >
              <Building2 className="w-3.5 h-3.5 text-text-secondary" />
              {job.organization}
            </Link>
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              {job.city || job.province || '地区待核实'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-text-secondary">
              <Building className="w-3 h-3" />
              {job.org_type}
            </span>
          </div>
        </div>

        <button
          onClick={() => toggleFavorite(job.id)}
          className={`p-2 rounded-lg transition-colors shrink-0 ${
            favorited ? 'text-accent bg-accent/10' : 'text-text-secondary/50 hover:text-accent hover:bg-accent/5'
          }`}
          aria-label={favorited ? '取消收藏' : '收藏'}
        >
          <Heart className="w-5 h-5" fill={favorited ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* 无任何条件字段时的统一提示条（契约 19）：卡片内唯一的兜底文案 */}
      {showConditionNotice && (
        <div className="mt-4 rounded-xl border border-border bg-muted px-3 py-2 text-xs text-text-secondary">
          条件信息请见来源公告
        </div>
      )}

      {/* 资格条件与可点击学科/职能/技能标签 */}
      {hasTagBox && (
        <div className="mt-4 p-3 rounded-xl bg-brand/5 border border-brand/20">
          {job.original_major_requirements && (
            <p className="text-sm text-text-primary leading-relaxed">
              <span className="font-medium text-brand-dark">原公告资格条件：</span>
              {job.original_major_requirements}
            </p>
          )}
          <div className={`${job.original_major_requirements ? 'mt-2' : ''} flex flex-wrap gap-1.5`}>
            {job.platform_disciplines.map((d) => (
              <Link
                key={d}
                href={`/jobs?discipline=${encodeURIComponent(d)}`}
                className="px-2 py-0.5 rounded text-xs bg-brand/10 text-brand-dark font-medium hover:bg-brand hover:text-white transition-colors"
              >
                {d}
              </Link>
            ))}
            {job.job_functions?.map((fn) => (
              <Link
                key={fn}
                href={`/jobs?function=${encodeURIComponent(fn)}`}
                className="px-2 py-0.5 rounded text-xs bg-secondary/15 text-secondary font-medium hover:bg-secondary hover:text-white transition-colors"
              >
                {fn}
              </Link>
            ))}
            {job.required_skills.slice(0, 3).map((s) => (
              <span key={s} className="px-2 py-0.5 rounded text-xs bg-surface border border-border text-text-secondary font-medium">
                {s}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 底部元信息与快捷操作区 */}
      <div className="mt-4 pt-3 border-t border-border-light flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-text-secondary">
          {/* 学历与经验按字段存在性渲染（契约 19），全空时不显示 */}
          {educationLine && (
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {educationLine}
            </span>
          )}
          {/* 薪资说明仅在确有其他条件字段且无公开薪资时保留；全空记录由统一提示条承接，避免第二个兜底 */}
          {!job.salary && !showConditionNotice && (
            <span className="text-text-secondary/70">
              {job.verification_level === '逐字段核验' ? '薪资未公开' : '薪资以原文为准'}
            </span>
          )}
          {job.published_at && (
            <span className="text-xs text-text-secondary">
              发布 {new Date(job.published_at).toLocaleDateString('zh-CN')}
            </span>
          )}
          {job.deadline && (
            <span className="text-xs font-medium text-accent">
              截止 {new Date(job.deadline).toLocaleDateString('zh-CN')}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link
            href={`/jobs/${job.id}`}
            className="inline-flex items-center gap-1 rounded-lg bg-brand/10 px-2.5 py-1.5 font-medium text-brand-dark hover:bg-brand hover:text-white transition-colors"
          >
            查看详情
            <ArrowRight className="w-3 h-3" />
          </Link>
          <Link
            href={`/jobs/${job.id}#employer-research`}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 font-medium text-text-secondary hover:border-brand hover:text-brand transition-colors"
          >
            <ShieldCheck className="w-3 h-3" />
            看待遇风评
          </Link>
          <a
            href={job.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 font-medium text-brand hover:border-brand hover:text-brand-dark transition-colors"
          >
            查看原文
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {job.is_demo && (
        <div className="mt-3 text-xs text-demo font-medium">※ 演示数据</div>
      )}
    </article>
  );
}
