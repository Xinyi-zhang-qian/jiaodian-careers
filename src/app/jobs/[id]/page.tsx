import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ExternalLink, MapPin, Building2, Calendar, GraduationCap, ArrowLeft, Compass, Link2, Mail, Phone } from 'lucide-react';
import {
  getJob,
  getJobIds,
  getRelatedJobs,
  applicationStatus,
  deadlineBadgeLabel,
  hasConditionInfo,
  applicationWindow,
} from '@/lib/data';
import { detailSections } from '@/lib/detail-sections';
import { extractApplicationMethods, hasApplicationMethods, linkifyTextSegments } from '@/lib/extract-apply-methods';
import { getListingKind } from '@/lib/utils';
import FavoriteButton from '@/components/jobs/favorite-button';
import CopyLinkButton from '@/components/jobs/copy-link-button';
import EmployerResearchLinks from '@/components/jobs/employer-research-links';
import JobPositionsTable from '@/components/jobs/job-positions-table';
import { findEmbeddedExcelTablesForJob } from '@/lib/excel-tables';

function verificationLabel(level: string) {
  if (level === '逐字段核验') return '已核验（逐字段）';
  if (level === '来源核验') return '已核验（来源）';
  if (level === '关键字段核验') return '已核验（关键字段）';
  return level;
}

// 本地解析 YYYY-MM-DD 日期并格式化，避免 Date 直接按 UTC 解析字符串导致的日期偏移。
function formatDateYmd(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
}

export function generateStaticParams() {
  return getJobIds().map((id) => ({ id: String(id) }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = getJob(parseInt(id));
  return {
    title: job ? `${job.title} - ${job.organization} | 交点 Careers` : '岗位详情',
  };
}

export default async function JobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = getJob(parseInt(id));
  if (!job) notFound();
  const listingKind = getListingKind(job.title);
  const deadlineBadge = deadlineBadgeLabel(job);
  const currentStatus = applicationStatus(job);
  // 「报名已截止」用中性灰徽标（docs/design.md §4 契约 19），与红色「即将截止」、
  // 既有状态徽标（bg-text-secondary/10）在视觉上区分。
  const isExpiredBadge = deadlineBadge === '报名已截止';
  const deadlineBadgeClass = isExpiredBadge
    ? 'rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-medium text-text-secondary'
    : 'rounded-md bg-red-600 px-2 py-0.5 text-xs font-medium text-white';
  // 五个条件字段（原公告资格条件、学历、薪资、职责、报名方式）全空时在正文顶部显示统一提示条。
  const showConditionNotice = !hasConditionInfo(job);
  const appWindow = applicationWindow(job, listingKind);
  const appMethods = extractApplicationMethods(job.application_info || '');
  const showAppMethods = hasApplicationMethods(appMethods);
  // 详情页各区块渲染判定（docs/interaction.md §7 第 3 轮改版）：区块是否渲染与标题口径
  // 统一由 detailSections 纯函数给出，页面按 visible 逐区渲染、按字段存在性逐行渲染。
  const sectionMap = new Map(detailSections(job).map((section) => [section.key, section]));
  const conditionSection = sectionMap.get('condition');
  const tagsSection = sectionMap.get('tags');
  const responsibilitiesSection = sectionMap.get('responsibilities');
  const preferredSection = sectionMap.get('preferred');
  const descriptionSection = sectionMap.get('description');
  const evidenceSection = sectionMap.get('evidence');
  // 条件信息区首行标签按层级口径：逐字段核验记录为公告原文，其余层级为平台核验转述。
  const majorLabel = job.verification_level === '逐字段核验' ? '原公告原文' : '专业要求';

  const { sameOrgJobs, similarJobs } = getRelatedJobs(job, 4);
  const hasRelatedJobs = sameOrgJobs.length > 0 || similarJobs.length > 0;
  const embeddedTables = findEmbeddedExcelTablesForJob(job.organization);

  // 页内快捷锚点导航条：仅渲染当前岗位实际存在的区块。
  const anchorItems: Array<{ href: string; label: string }> = [
    { href: '#positions-table', label: embeddedTables.length > 0 ? '岗位表与要求' : '岗位一览表' },
  ];
  if (conditionSection?.visible) anchorItems.push({ href: '#condition', label: '条件信息' });
  if (responsibilitiesSection?.visible) anchorItems.push({ href: '#responsibilities', label: '岗位职责' });
  if (appWindow.visible) anchorItems.push({ href: '#application-window', label: '报名窗口' });
  anchorItems.push({ href: '#employer-research', label: '单位待遇与风评' });
  if (evidenceSection?.visible) anchorItems.push({ href: '#evidence', label: '原页核验' });
  if (hasRelatedJobs) anchorItems.push({ href: '#related-jobs', label: '相关岗位' });

  return (
    <div>
      <Link href="/jobs" className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-brand transition-colors mb-6">
        <ArrowLeft className="w-4 h-4" />
        返回岗位列表
      </Link>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Left: Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <div>
            {listingKind !== '具体岗位' && (
              <div className="mb-3 inline-flex rounded-md bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent">{listingKind}</div>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl lg:text-[32px] font-semibold text-text-primary">{job.title}</h1>
              {job.recruit_type && (
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                  job.recruit_type === '校招' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                }`}>
                  {job.recruit_type}
                </span>
              )}
              {deadlineBadge && (
                <span className={deadlineBadgeClass}>{deadlineBadge}</span>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-text-secondary">
              <Link
                href={`/jobs?q=${encodeURIComponent(job.organization)}`}
                className="flex items-center gap-1.5 font-medium text-text-primary hover:text-brand hover:underline underline-offset-2 transition-colors"
              >
                <Building2 className="w-4 h-4 text-text-secondary" />
                {job.organization}
              </Link>
              {(job.location || job.province || job.city) && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" />
                  {job.location || `${job.province} ${job.city}`}
                </span>
              )}
              <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-text-secondary">
                {job.org_type}
              </span>
              <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                currentStatus === '招聘中' ? 'bg-brand/10 text-brand-dark' :
                currentStatus === '已截止' ? 'bg-text-secondary/10 text-text-secondary' :
                currentStatus === '尚未开始' ? 'bg-blue-50 text-blue-700' :
                'bg-yellow-100 text-yellow-700'
              }`}>
                {currentStatus === '状态待核实' ? '状态以原文为准' : currentStatus}
              </span>
            </div>
          </div>

          {/* 页内快捷锚点导航条 */}
          <nav
            aria-label="岗位详情页内导航"
            className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface px-4 py-3 text-xs sm:text-sm"
          >
            <span className="inline-flex items-center gap-1 font-medium text-text-secondary mr-1">
              <Compass className="h-3.5 w-3.5 text-brand" />
              快速跳转
            </span>
            {anchorItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-lg border border-border bg-muted/50 px-2.5 py-1 text-text-secondary hover:border-brand hover:bg-brand/5 hover:text-brand-dark transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* 五个条件字段全空时的统一提示条（契约 19）：正文顶部唯一兜底文案 */}
          {showConditionNotice && (
            <section className="rounded-2xl border border-border bg-muted p-4 text-sm leading-6 text-text-secondary">
              条件信息请见来源公告
            </section>
          )}

          {listingKind !== '具体岗位' && (
            <section className="rounded-2xl border border-accent/20 bg-accent/5 p-4 text-sm leading-6 text-text-secondary">
              本条是{listingKind}级线索，不代表一个单独职位。具体岗位名称、名额和申请条件请以来源页的职位表或投递系统为准。
            </section>
          )}

          {/* 岗位与要求一览表 + 关联 Excel 原表 + 同单位多岗位对比表（进入详情页一眼可见） */}
          <JobPositionsTable
            job={job}
            statusLabel={currentStatus === '状态待核实' ? '状态以原文为准' : currentStatus}
            embeddedTables={embeddedTables}
            sameOrgJobs={sameOrgJobs}
          />

          {/* 核验层级提示条按记录性质成组置于条件区块之前（docs/interaction.md §3 色彩协议） */}
          {job.verification_level === '逐字段核验' && (
            <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-900">
              本条已按来源全文逐字段核验，标注为“原公告”的内容来自源页；平台标签仅用于检索和归类，不代表招聘单位原文。
            </section>
          )}
          {job.verification_level === '来源核验' && <section className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6 text-sky-900">本条已核对来源页面中的岗位名称与单位，标注为“已核验（来源）”；薪资、学历、专业、职责和招聘状态请以原公告为准。</section>}
          {job.verification_level === '关键字段核验' && <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">本条已公开岗位名称、单位、地区和来源链接等关键字段，标注为“已核验（关键字段）”；薪资、学历、专业、职责和当前招聘状态未在本站作完整转述，请以原公告为准。</section>}
          {job.verification_level === '待核实' && <section className="rounded-2xl border border-yellow-200 bg-yellow-50 p-4 text-sm leading-6 text-yellow-900">历史招聘线索，尚未核对来源页面。岗位名称、单位及链接也可能有误；本页不展示未经核实的条件信息，请打开来源自行确认。</section>}

          {/* 条件信息分区：按 detailSections 判定渲染（字段存在性），区块标题按层级口径；
              原公告原文/学历/经验/薪资各行按字段存在性渲染，字段缺失不渲染行、不编造 */}
          {conditionSection?.visible && (
            <section id="condition" className="scroll-mt-24 p-5 rounded-2xl border border-brand/20 bg-brand/5">
              <h2 className="text-lg font-semibold text-brand-dark mb-3">{conditionSection.title}</h2>
              <div className="space-y-3 text-sm">
                {job.original_major_requirements && (
                  <div>
                    <p className="font-medium text-text-primary">{majorLabel}</p>
                    <p className="mt-1 text-text-secondary leading-relaxed">{job.original_major_requirements}</p>
                  </div>
                )}
                {job.education && (
                  <div>
                    <p className="font-medium text-text-primary">学历要求</p>
                    <p className="mt-1 text-text-secondary">{job.education}</p>
                  </div>
                )}
                {job.experience && job.experience !== '不限' && (
                  <div>
                    <p className="font-medium text-text-primary">经验要求</p>
                    <p className="mt-1 text-text-secondary">{job.experience}</p>
                  </div>
                )}
                {job.salary && (
                  <div>
                    <p className="font-medium text-text-primary">薪资待遇</p>
                    <p className="mt-1 text-text-secondary">{job.salary}</p>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* 方向、职能与技能标签合并为一个分区，子组标题区分来源与性质；
              方向与职能标签均可点击跳转对应筛选列表 */}
          {tagsSection?.visible && (
            <section>
              <h2 className="text-lg font-semibold text-text-primary mb-3">{tagsSection.title}</h2>
              <div className="space-y-3">
                {job.platform_disciplines.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-medium text-text-secondary/70">方向标签（平台归类，点击查看同方向岗位）</p>
                    <div className="flex flex-wrap gap-2">
                      {job.platform_disciplines.map((d) => (
                        <Link
                          key={d}
                          href={`/jobs?discipline=${encodeURIComponent(d)}`}
                          className="px-3 py-1.5 rounded-lg text-sm bg-brand/10 text-brand-dark font-medium hover:bg-brand hover:text-white transition-colors"
                        >
                          {d}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
                {(job.job_functions?.length ?? 0) > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-medium text-text-secondary/70">职能标签（平台归类，点击查看同职能岗位）</p>
                    <div className="flex flex-wrap gap-2">
                      {job.job_functions?.map((f) => (
                        <Link
                          key={f}
                          href={`/jobs?function=${encodeURIComponent(f)}`}
                          className="px-3 py-1.5 rounded-lg text-sm bg-secondary/10 text-secondary font-medium hover:bg-secondary hover:text-white transition-colors"
                        >
                          {f}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
                {job.required_skills.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-medium text-text-secondary/70">技能标签</p>
                    <div className="flex flex-wrap gap-2">
                      {job.required_skills.map((s) => (
                        <span key={s} className="px-3 py-1.5 rounded-lg text-sm bg-secondary/10 text-secondary font-medium">{s}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* 原公告岗位职责：按原文列项，长文本完整渲染不截断 */}
          {responsibilitiesSection?.visible && (
            <section id="responsibilities" className="scroll-mt-24">
              <h2 className="text-lg font-semibold text-text-primary mb-3">{responsibilitiesSection.title}</h2>
              <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-wrap">{job.responsibilities}</p>
            </section>
          )}

          {/* 优先条件：独立分区渲染 */}
          {preferredSection?.visible && (
            <section>
              <h2 className="text-lg font-semibold text-text-primary mb-3">{preferredSection.title}</h2>
              <div className="flex flex-wrap gap-2">
                {job.preferred_skills.map((s) => (
                  <span key={s} className="px-3 py-1.5 rounded-lg text-sm bg-accent/10 text-accent font-medium">{s}</span>
                ))}
              </div>
            </section>
          )}

          {/* 本站说明（非公告原文）：长文本完整渲染不截断 */}
          {descriptionSection?.visible && (
            <section>
              <h2 className="text-lg font-semibold text-text-primary mb-3">{descriptionSection.title}</h2>
              <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-wrap">{job.description}</p>
            </section>
          )}

          {appWindow.visible && (
            <section id="application-window" className="scroll-mt-24 p-5 rounded-2xl border border-accent/20 bg-accent/5">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <h2 className="text-lg font-semibold text-accent">报名窗口</h2>
                {appWindow.publicRecruitNotice && (
                  <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-medium text-white">事业单位公开招聘</span>
                )}
              </div>
              <div className="space-y-3 text-sm">
                {job.application_opens_at && (
                  <div>
                    <p className="font-medium text-text-primary">报名开始</p>
                    <p className="mt-0.5 text-text-secondary">{formatDateYmd(job.application_opens_at)}</p>
                  </div>
                )}
                {job.deadline && (
                  <div>
                    <p className="font-medium text-text-primary">报名截止</p>
                    <p className="mt-0.5 text-text-secondary">{formatDateYmd(job.deadline)}</p>
                  </div>
                )}
                {job.application_info && (
                  <div className="space-y-2.5">
                    <p className="font-medium text-text-primary">报名方式</p>
                    {showAppMethods && (
                      <div className="flex flex-wrap gap-2">
                        {appMethods.urls.map((url) => (
                          <a
                            key={url}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50"
                          >
                            <Link2 className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate max-w-[280px]">报名链接：{url}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        ))}
                        {appMethods.emails.map((email) => (
                          <a
                            key={email}
                            href={`mailto:${email}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                          >
                            <Mail className="h-3.5 w-3.5 shrink-0" />
                            <span>投递邮箱：{email}</span>
                          </a>
                        ))}
                        {appMethods.phones.map((phone) => (
                          <a
                            key={phone}
                            href={`tel:${phone}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-xs font-medium text-amber-700 hover:bg-amber-50"
                          >
                            <Phone className="h-3.5 w-3.5 shrink-0" />
                            <span>联系电话：{phone}</span>
                          </a>
                        ))}
                      </div>
                    )}
                    <p className="mt-1 text-text-secondary leading-relaxed whitespace-pre-wrap">
                      {linkifyTextSegments(job.application_info).map((seg, idx) =>
                        seg.href ? (
                          <a
                            key={`${idx}-${seg.href}`}
                            href={seg.href}
                            target={seg.type === 'url' ? '_blank' : undefined}
                            rel={seg.type === 'url' ? 'noopener noreferrer' : undefined}
                            className="text-brand underline decoration-brand/40 underline-offset-2 hover:text-brand-dark break-all"
                          >
                            {seg.value}
                          </a>
                        ) : (
                          <span key={idx}>{seg.value}</span>
                        ),
                      )}
                    </p>
                  </div>
                )}
                {!job.application_opens_at && !job.deadline && !job.application_info && (
                  <p className="text-text-secondary">报名安排详见来源公告。</p>
                )}
              </div>
            </section>
          )}

          <EmployerResearchLinks job={job} />

          {/* 原页核验锚点：source_evidence 逐条引号展示，供回源核对 */}
          {evidenceSection?.visible && (
            <section id="evidence" className="scroll-mt-24">
              <h2 className="text-lg font-semibold text-text-primary mb-3">{evidenceSection.title}</h2>
              <p className="mb-3 text-xs leading-5 text-text-secondary">以下是校验脚本必须能在来源页找到的原文片段；任一片段缺失，构建将失败。</p>
              <ul className="space-y-2 text-sm leading-6 text-text-secondary">
                {job.source_evidence?.map((evidence) => (
                  <li key={evidence} className="rounded-xl border border-border bg-muted px-4 py-3">“{evidence}”</li>
                ))}
              </ul>
            </section>
          )}

          {/* 相关岗位：同单位其他岗位与相似方向推荐岗位 */}
          {hasRelatedJobs && (
            <section id="related-jobs" className="scroll-mt-24 space-y-6 pt-4 border-t border-border">
              {sameOrgJobs.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-lg font-semibold text-text-primary">同单位其他岗位</h2>
                    <Link
                      href={`/jobs?q=${encodeURIComponent(job.organization)}`}
                      className="text-xs font-medium text-brand hover:text-brand-dark"
                    >
                      查看全部 →
                    </Link>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {sameOrgJobs.map((item) => (
                      <Link
                        key={item.id}
                        href={`/jobs/${item.id}`}
                        className="rounded-xl border border-border bg-surface p-4 hover:border-brand/50 hover:shadow-sm transition-all"
                      >
                        <p className="text-sm font-semibold text-text-primary line-clamp-2">{item.title}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-text-secondary">
                          <span>{item.city || item.province}</span>
                          {item.education && <span>· {item.education}</span>}
                          {item.salary && <span className="font-medium text-brand-dark">· {item.salary}</span>}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {similarJobs.length > 0 && (
                <div>
                  <h2 className="text-lg font-semibold text-text-primary mb-3">相似方向推荐岗位</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {similarJobs.map((item) => (
                      <Link
                        key={item.id}
                        href={`/jobs/${item.id}`}
                        className="rounded-xl border border-border bg-surface p-4 hover:border-brand/50 hover:shadow-sm transition-all"
                      >
                        <p className="text-sm font-semibold text-text-primary line-clamp-2">{item.title}</p>
                        <p className="mt-1 text-xs text-text-secondary">{item.organization}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-text-secondary">
                          <span className="rounded bg-muted px-1.5 py-0.5">{item.org_type}</span>
                          <span>{item.city || item.province}</span>
                          {item.salary && <span className="font-medium text-brand-dark">· {item.salary}</span>}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          <section className="pt-4 border-t border-border">
            <h2 className="text-sm font-medium text-text-secondary mb-2">信息来源与核验</h2>
            <div className="text-sm text-text-secondary space-y-1">
              <p>来源：{job.source_name}（{job.source_type}）</p>
              {job.verification_level !== '待核实' && <><p>获取时间：{new Date(job.fetched_at).toLocaleDateString('zh-CN')}</p><p>最后核验：{new Date(job.last_verified).toLocaleDateString('zh-CN')}</p></>}
              {job.source_title && <p>来源页标题：{job.source_title}</p>}
              {job.verification_level && <p>核验：{verificationLabel(job.verification_level)}</p>}
              <a href={job.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 mt-2 text-brand hover:text-brand-dark transition-colors">
                前往来源页面 <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </section>
        </div>

        {/* Right: Summary Card */}
        <div className="lg:col-span-1">
          <div className="sticky top-8 p-5 rounded-2xl border border-border bg-surface space-y-4">
            {/* 薪资与倒计时醒目摘要 */}
            {(job.salary || deadlineBadge) && (
              <div className="rounded-xl border border-brand/20 bg-brand/5 p-3.5 space-y-2">
                {job.salary && (
                  <div>
                    <p className="text-xs text-text-secondary">公开薪资</p>
                    <p className="mt-0.5 text-lg font-semibold text-brand-dark">{job.salary}</p>
                  </div>
                )}
                {deadlineBadge && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-text-secondary">报名倒计时</span>
                    <span className={deadlineBadgeClass}>{deadlineBadge}</span>
                  </div>
                )}
              </div>
            )}

            <a href={job.source_url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-brand text-white font-medium hover:bg-brand-dark transition-colors">
              前往来源页面 <ExternalLink className="w-4 h-4" />
            </a>

            <FavoriteButton jobId={job.id} />

            <CopyLinkButton />

            <Link
              href={`/jobs?q=${encodeURIComponent(job.organization)}`}
              className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl border border-border bg-muted/50 text-sm font-medium text-text-primary hover:border-brand hover:text-brand transition-colors"
            >
              <Building2 className="w-4 h-4" />
              查看该单位全部岗位
            </Link>

            <div className="pt-2 space-y-3 text-sm border-t border-border-light">
              {job.education && <InfoRow icon={<GraduationCap className="w-4 h-4" />} label="学历" value={job.education} />}
              {(job.city || job.province) && <InfoRow icon={<MapPin className="w-4 h-4" />} label="地点" value={job.city || job.province} />}
              <InfoRow icon={<Building2 className="w-4 h-4" />} label="类型" value={job.org_type} />
              {job.published_at && <InfoRow icon={<Calendar className="w-4 h-4" />} label="发布" value={new Date(job.published_at).toLocaleDateString('zh-CN')} />}
              {job.deadline && <InfoRow icon={<Calendar className="w-4 h-4" />} label="截止" value={new Date(job.deadline).toLocaleDateString('zh-CN')} />}
              {job.salary && <InfoRow label="薪资" value={job.salary} highlight />}
            </div>

            {job.verification_level === '逐字段核验' && <div className="pt-4 border-t border-border">
              <h3 className="text-sm font-medium text-text-primary mb-2">为什么与你的背景相关</h3>
              <div className="text-xs text-text-secondary leading-relaxed space-y-1">
                {job.original_major_requirements.includes('哲学') && <p>• 公告明确要求哲学或相关人文社科背景</p>}
                {job.required_skills.some((s) => ['Python', '数据分析', '机器学习', '统计'].some((k) => s.includes(k))) && (
                  <p>• 同时要求数据分析或编程能力，适合具有技术交叉背景的申请者</p>
                )}
                {job.platform_disciplines.some((d) => d.includes('×')) && (
                  <p>• 该岗位属于{job.platform_disciplines[0]}交叉方向</p>
                )}
                <p className="text-text-secondary/60 mt-2">注：相关性仅基于公告内容与已选学科，不构成录用资格保证</p>
              </div>
            </div>}

            {job.is_demo && (
              <div className="pt-3 border-t border-border text-xs text-demo font-medium text-center">※ 本条为演示数据</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon, label, value, highlight }: { icon?: React.ReactNode; label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-start gap-2.5">
      {icon && <span className="mt-0.5 text-text-secondary/60">{icon}</span>}
      <div>
        <span className="text-text-secondary/70">{label}：</span>
        <span className={highlight ? 'text-brand-dark font-medium' : 'text-text-primary'}>{value}</span>
      </div>
    </div>
  );
}
