import type { Job } from './types';

export interface ResearchLink {
  label: string;
  query: string;
  href: string;
  directHref: string;
}

const XIAOHONGSHU_SEARCH = 'https://www.xiaohongshu.com/search_result?keyword=';
const BING_SITE_SEARCH = 'https://www.bing.com/search?q=';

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
    const encodedQuery = encodeURIComponent(query);
    return {
      label,
      query,
      // 小红书网页搜索目前会把 HTTPS 直链重定向到 HTTP，主入口改用站内限定搜索，避免点击后失效。
      href: `${BING_SITE_SEARCH}${encodeURIComponent(`site:xiaohongshu.com ${query}`)}`,
      directHref: `${XIAOHONGSHU_SEARCH}${encodedQuery}&source=web_explore_feed`,
    };
  });
}
