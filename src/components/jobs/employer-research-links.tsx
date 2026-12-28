import { ExternalLink, Search, ShieldCheck, MessageSquare, Briefcase, Building2 } from 'lucide-react';
import { getEmployerResearchGroups } from '@/lib/research-links';
import type { EmployerResearchGroupId } from '@/lib/research-links';
import type { Job } from '@/lib/types';

function groupIcon(id: EmployerResearchGroupId) {
  switch (id) {
    case 'compensation':
      return <Briefcase className="h-4 w-4 text-brand" />;
    case 'reputation':
      return <MessageSquare className="h-4 w-4 text-secondary" />;
    case 'interview':
      return <Search className="h-4 w-4 text-accent" />;
    case 'background':
      return <Building2 className="h-4 w-4 text-brand-dark" />;
  }
}

export default function EmployerResearchLinks({
  job,
}: {
  job: Pick<Job, 'organization' | 'title' | 'org_type' | 'city' | 'source_url'>;
}) {
  const groups = getEmployerResearchGroups(job);
  const org = job.organization.trim();
  const bingBackupHref = (query: string) =>
    `https://www.bing.com/search?q=${encodeURIComponent(query)}`;

  return (
    <section
      id="employer-research"
      className="scroll-mt-24 rounded-2xl border border-border bg-muted p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-text-primary">单位待遇、风评与背景调研</h2>
              <span className="rounded-md bg-brand/10 px-2.5 py-0.5 text-xs font-medium text-brand-dark">
                已针对「{job.org_type}」定制直达渠道
              </span>
            </div>
            <p className="mt-1 text-xs leading-5 text-text-secondary">
              点击直接打开知乎、小红书、行业薪酬或工商查询页面，快速交叉了解「{job.organization}」的待遇口碑、团队氛围与考核流程。
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {groups.map((group) => (
          <div
            key={group.id}
            className="flex flex-col rounded-xl border border-border bg-surface p-4"
          >
            <div className="flex items-center gap-2">
              {groupIcon(group.id)}
              <h3 className="text-sm font-semibold text-text-primary">{group.title}</h3>
            </div>
            <p className="mt-1 text-xs leading-5 text-text-secondary">{group.subtitle}</p>

            <div className="mt-3 flex flex-col gap-2">
              {group.links.map((link) => (
                <a
                  key={`${group.id}-${link.platform}-${link.label}`}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-text-primary transition-colors hover:border-brand hover:bg-brand/5 hover:text-brand-dark"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 rounded bg-surface px-1.5 py-0.5 text-[11px] font-medium text-brand-dark border border-border">
                      {link.platform}
                    </span>
                    <span className="truncate">{link.label}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {link.badge && (
                      <span className="hidden sm:inline text-[11px] text-text-secondary/80">
                        {link.badge}
                      </span>
                    )}
                    <ExternalLink className="h-3.5 w-3.5 text-text-secondary group-hover:text-brand" />
                  </span>
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 border-t border-border pt-3.5 text-xs text-text-secondary">
        <span>未登录平台或部分站点访问受限时，可用站外搜索引擎备用：</span>{' '}
        <a
          href={bingBackupHref(`site:zhihu.com ${org} 待遇 评价`)}
          target="_blank"
          rel="noopener noreferrer"
          className="text-brand underline-offset-2 hover:underline"
        >
          必应搜知乎
        </a>
        {' · '}
        <a
          href={bingBackupHref(`site:xiaohongshu.com ${org} 待遇 体验`)}
          target="_blank"
          rel="noopener noreferrer"
          className="text-brand underline-offset-2 hover:underline"
        >
          必应搜小红书
        </a>
      </div>

      <p className="mt-2.5 text-xs leading-5 text-text-secondary/80">
        第三方参考声明：以上链接直接打开外部平台对应页面（部分平台需自行登录后查看完整内容），相关讨论与评价由第三方用户或机构发布，不属于本站核验内容，仅作申请前交叉参考；正式薪资、编制、资格条件与报名状态请以招聘单位来源公告为准。
      </p>
    </section>
  );
}
