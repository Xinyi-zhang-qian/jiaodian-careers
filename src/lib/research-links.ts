import type { Job } from './types';

export interface ResearchLink {
  label: string;
  query: string;
  href: string;
}

const XIAOHONGSHU_SEARCH = 'https://www.xiaohongshu.com/search_result?keyword=';

/** 为岗位生成外部经验搜索入口；搜索内容不属于本站核验信息。 */
export function getResearchLinks(job: Pick<Job, 'organization' | 'title'>): ResearchLink[] {
  const base = `${job.organization} ${job.title}`.trim();
  const queries = [
    { label: '看待遇分享', suffix: '待遇' },
    { label: '看考核与面试', suffix: '考核 面试' },
    { label: '看工作体验', suffix: '工作体验 怎么样' },
  ];
  return queries.map(({ label, suffix }) => {
    const query = `${base} ${suffix}`;
    return { label, query, href: `${XIAOHONGSHU_SEARCH}${encodeURIComponent(query)}` };
  });
}
