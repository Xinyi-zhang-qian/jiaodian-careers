// 单位聚合与多平台外部调研链接仓储适配器（docs/modules/platform-arch_interaction.md §3）。
import type { EmployerRepository, JobRepository } from '../domain/repositories';
import type {
  EmployerProfile,
  EmployerResearchGroup,
  Job,
} from '../domain/types';
import { normalizeCity } from '../domain/taxonomy';
import { defaultJobRepository } from './static-job-repository';
import { getEmployerResearchGroups } from '../lib/research-links';

export type ResearchGroupsBuilder = (
  job: Pick<Job, 'organization' | 'title' | 'org_type' | 'city'>,
) => EmployerResearchGroup[];

const BING_SEARCH = 'https://www.bing.com/search?q=';
const XIAOHONGSHU_DIRECT = 'https://www.xiaohongshu.com/search_result?keyword=';
const ZHIHU_SEARCH = 'https://www.zhihu.com/search?type=content&q=';

function bingSiteUrl(site: string, query: string): string {
  return `${BING_SEARCH}${encodeURIComponent(`site:${site} ${query}`)}`;
}

function bingUrl(query: string): string {
  return `${BING_SEARCH}${encodeURIComponent(query)}`;
}

/**
 * 默认多平台外部调研分组链接生成器：按单位性质区分高校/科研院所/事业单位与企业，
 * 输出薪酬与待遇、风评与在职体验、面试与考核、机构背景核验四个分组。
 * 全部链接使用稳定 HTTPS 地址，不抓取第三方页面。
 */
export function buildDefaultEmployerResearchGroups(
  job: Pick<Job, 'organization' | 'title' | 'org_type' | 'city'>,
): EmployerResearchGroup[] {
  const org = job.organization.trim();
  const title = job.title.trim();
  const orgAndTitle = `${org} ${title}`.trim();
  const isAcademicOrPublic =
    job.org_type === '高校' || job.org_type === '科研院所' || job.org_type === '事业单位';

  const compensationQuery = `${orgAndTitle} 待遇 薪资`;
  const reputationQuery = `${org} 工作体验 怎么样`;
  const interviewQuery = `${orgAndTitle} 面试 考核`;

  return [
    {
      id: 'compensation',
      title: '薪酬与待遇',
      subtitle: '参考公开年薪、安家费、绩效与福利讨论',
      links: [
        {
          platform: '知乎',
          label: '知乎搜待遇与薪资',
          query: compensationQuery,
          href: `${ZHIHU_SEARCH}${encodeURIComponent(compensationQuery)}`,
          badge: '问答讨论',
        },
        {
          platform: '小红书',
          label: '小红书看待遇分享',
          query: compensationQuery,
          href: bingSiteUrl('xiaohongshu.com', compensationQuery),
          directHref: `${XIAOHONGSHU_DIRECT}${encodeURIComponent(compensationQuery)}&source=web_explore_feed`,
          badge: '一线帖',
        },
        isAcademicOrPublic
          ? {
              platform: '青塔/高校资讯',
              label: '高校与科研待遇公开信息',
              query: `${org} 招聘 待遇 安家费`,
              href: bingUrl(`${org} 招聘 待遇 安家费`),
              badge: '学术科研',
            }
          : {
              platform: '职友集/看准',
              label: '职友集搜薪酬区间',
              query: `${org} 工资 待遇`,
              href: bingSiteUrl('jobui.com', `${org} 工资 待遇`),
              badge: '薪酬参考',
            },
      ],
    },
    {
      id: 'reputation',
      title: '风评与在职体验',
      subtitle: '了解团队氛围、工作强度、晋升与考核节奏',
      links: [
        {
          platform: '知乎',
          label: '知乎看单位评价',
          query: reputationQuery,
          href: `${ZHIHU_SEARCH}${encodeURIComponent(reputationQuery)}`,
        },
        {
          platform: '小红书',
          label: '小红书看工作体验',
          query: reputationQuery,
          href: bingSiteUrl('xiaohongshu.com', reputationQuery),
          directHref: `${XIAOHONGSHU_DIRECT}${encodeURIComponent(reputationQuery)}&source=web_explore_feed`,
        },
        isAcademicOrPublic
          ? {
              platform: '科学网/青椒社区',
              label: '科研氛围与考核评价',
              query: `${org} 科研 考核 氛围`,
              href: bingUrl(`${org} 科研 考核 氛围`),
            }
          : {
              platform: '脉脉',
              label: '脉脉看职言风评',
              query: `${org} 怎么样 职言`,
              href: bingSiteUrl('maimai.cn', `${org} 怎么样`),
            },
      ],
    },
    {
      id: 'interview',
      title: '面试与考核',
      subtitle: '了解试讲、笔试、业务面试与入职考核流程',
      links: [
        {
          platform: '小红书',
          label: '小红书搜面经与考核',
          query: interviewQuery,
          href: bingSiteUrl('xiaohongshu.com', interviewQuery),
          directHref: `${XIAOHONGSHU_DIRECT}${encodeURIComponent(interviewQuery)}&source=web_explore_feed`,
        },
        {
          platform: '知乎',
          label: '知乎搜面试经验',
          query: interviewQuery,
          href: `${ZHIHU_SEARCH}${encodeURIComponent(interviewQuery)}`,
        },
      ],
    },
    {
      id: 'background',
      title: '机构背景核验',
      subtitle: '核对单位官方公告、法人资质与公开机构信息',
      links: [
        {
          platform: '官方检索',
          label: isAcademicOrPublic ? '检索单位人事处/官网公告' : '检索企业官网招聘页',
          query: isAcademicOrPublic ? `${org} 人事处 招聘` : `${org} 官网 招聘`,
          href: bingUrl(isAcademicOrPublic ? `${org} 人事处 招聘` : `${org} 官网 招聘`),
        },
        {
          platform: '天眼查',
          label: '天眼查核验机构主体',
          query: org,
          href: `https://www.tianyancha.com/search?key=${encodeURIComponent(org)}`,
        },
        {
          platform: '企查查',
          label: '企查查核验工商主体',
          query: org,
          href: `https://www.qcc.com/web/search?key=${encodeURIComponent(org)}`,
        },
      ],
    },
  ];
}

let registeredResearchGroupsBuilder: ResearchGroupsBuilder = getEmployerResearchGroups;

/** 允许扩展模块在合并后注册定制的多平台调研链接构建器。 */
export function registerEmployerResearchGroupsBuilder(builder: ResearchGroupsBuilder): void {
  registeredResearchGroupsBuilder = builder;
}

export class StaticEmployerRepository implements EmployerRepository {
  private readonly jobRepo: JobRepository;
  private readonly researchGroupsBuilder?: ResearchGroupsBuilder;

  constructor(
    jobRepo: JobRepository = defaultJobRepository,
    researchGroupsBuilder?: ResearchGroupsBuilder,
  ) {
    this.jobRepo = jobRepo;
    this.researchGroupsBuilder = researchGroupsBuilder;
  }

  getResearchGroups(job: Pick<Job, 'organization' | 'title' | 'org_type' | 'city'>): EmployerResearchGroup[] {
    const builder = this.researchGroupsBuilder ?? registeredResearchGroupsBuilder;
    return builder(job);
  }

  findByName(name: string): EmployerProfile | null {
    const trimmed = name.trim();
    if (!trimmed) return null;

    const jobs = this.jobRepo.findByOrganization(trimmed);
    if (jobs.length === 0) return null;

    const primary = jobs[0];
    const cities = [
      ...new Set(jobs.map((job) => (job.city ? normalizeCity(job.city) : '')).filter(Boolean)),
    ].sort((a, b) => a.localeCompare(b, 'zh-CN'));

    return {
      name: primary.organization,
      orgType: primary.org_type,
      jobCount: jobs.length,
      cities,
      jobs,
      researchGroups: this.getResearchGroups({
        organization: primary.organization,
        title: primary.title,
        org_type: primary.org_type,
        city: primary.city,
      }),
    };
  }
}

export const defaultEmployerRepository = new StaticEmployerRepository();
