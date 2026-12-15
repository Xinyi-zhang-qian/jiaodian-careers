import { ExternalLink, Search } from 'lucide-react';
import { getResearchLinks } from '@/lib/research-links';
import type { Job } from '@/lib/types';

export default function EmployerResearchLinks({ job }: { job: Pick<Job, 'organization' | 'title'> }) {
  const links = getResearchLinks(job);

  return (
    <section className="rounded-2xl border border-border bg-muted p-5">
      <div className="flex items-start gap-3">
        <Search className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
        <div>
          <h2 className="text-base font-semibold text-text-primary">申请前了解单位与岗位</h2>
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            可在小红书查看求职者分享的待遇、考核和工作体验。内容来自第三方用户，仅作线索参考；正式要求和报名状态请以来源公告为准。
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {links.map((link) => (
          <a
            key={link.query}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-brand hover:border-brand hover:text-brand-dark"
          >
            {link.label}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ))}
      </div>
      <div className="mt-3 border-t border-border pt-3 text-xs text-text-secondary">
        <span>如果小红书网页版打不开，可用搜索引擎查找公开内容：</span>{' '}
        {links.map((link, index) => (
          <span key={link.fallbackHref}>
            {index > 0 ? '、' : ''}
            <a
              href={link.fallbackHref}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand underline-offset-2 hover:underline"
            >
              {link.label.replace('看', '备用查')}
            </a>
          </span>
        ))}
      </div>
    </section>
  );
}
