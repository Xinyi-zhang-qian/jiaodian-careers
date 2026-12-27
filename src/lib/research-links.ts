import type { Job } from './types';

export interface ResearchLink {
  label: string;
  query: string;
  href: string;
  directHref: string;
}

export type EmployerResearchGroupId = 'compensation' | 'reputation' | 'interview' | 'background';

export interface EmployerResearchLink {
  platform: string;
  label: string;
  query: string;
  href: string;
  directHref?: string;
  badge?: string;
}

export interface EmployerResearchGroup {
  id: EmployerResearchGroupId;
  title: string;
  subtitle: string;
  links: EmployerResearchLink[];
}

const XIAOHONGSHU_SEARCH = 'https://www.xiaohongshu.com/search_result?keyword=';
const BING_SITE_SEARCH = 'https://www.bing.com/search?q=';

function buildBingSiteHref(domain: string, query: string): string {
  return `${BING_SITE_SEARCH}${encodeURIComponent(`site:${domain} ${query}`)}`;
}

function buildBingSearchHref(query: string): string {
  return `${BING_SITE_SEARCH}${encodeURIComponent(query)}`;
}

function buildXiaohongshuDirectHref(query: string): string {
  return `${XIAOHONGSHU_SEARCH}${encodeURIComponent(query)}&source=web_explore_feed`;
}

/** 为岗位生成外部经验搜索入口（向后兼容接口）；搜索内容不属于本站核验信息。 */
export function getResearchLinks(job: Pick<Job, 'organization' | 'title'>): ResearchLink[] {
  const base = `${job.organization.trim()} ${job.title.trim()}`.trim();
  const queries = [
    { label: '看待遇分享', suffix: '待遇' },
    { label: '看考核与面试', suffix: '考核 面试' },
    { label: '看工作体验', suffix: '工作体验 怎么样' },
  ];
  return queries.map(({ label, suffix }) => {
    const query = `${base} ${suffix}`.trim();
    return {
      label,
      query,
      // 小红书网页搜索目前会把 HTTPS 直链重定向到 HTTP，主入口改用站内限定搜索，避免点击后失效。
      href: buildBingSiteHref('xiaohongshu.com', query),
      directHref: buildXiaohongshuDirectHref(query),
    };
  });
}

/**
 * 按单位性质差异化生成四组多平台外部调研入口（薪酬与待遇、风评与在职体验、面试与考核、机构背景核验）。
 * 所有外链均指向第三方公开检索页，仅作交叉调研线索，不代表本站核验结论。
 */
export function getEmployerResearchGroups(
  job: Pick<Job, 'organization' | 'title' | 'org_type' | 'city'>,
): EmployerResearchGroup[] {
  const org = job.organization.trim();
  const title = job.title.trim();
  const city = (job.city || '').trim();
  const orgAndTitle = [org, title].filter(Boolean).join(' ');
  const orgWithCity = [org, city].filter(Boolean).join(' ');

  const isUniversity = job.org_type === '高校';
  const isPublicInstitution = job.org_type === '事业单位';
  const isResearchInstitute = job.org_type === '科研院所';
  const isAcademicOrPublic = isUniversity || isPublicInstitution;

  // 一、薪酬与待遇
  const zhihuCompQuery = `${orgAndTitle} 待遇 薪资`.trim();
  const xhsCompQuery = `${orgAndTitle} 待遇`.trim();
  const compensationLinks: EmployerResearchLink[] = [
    {
      platform: '知乎',
      label: '知乎待遇与薪资讨论',
      query: zhihuCompQuery,
      href: buildBingSiteHref('zhihu.com', zhihuCompQuery),
      badge: '薪酬口碑',
    },
    {
      platform: '小红书',
      label: '小红书待遇与福利分享',
      query: xhsCompQuery,
      href: buildBingSiteHref('xiaohongshu.com', xhsCompQuery),
      directHref: buildXiaohongshuDirectHref(xhsCompQuery),
      badge: '实测分享',
    },
  ];

  if (isAcademicOrPublic) {
    const academicCompQuery = isUniversity
      ? `${org} 青塔 安家费 科研启动费 待遇`.trim()
      : `${org} 事业编 待遇 绩效 年终`.trim();
    compensationLinks.push({
      platform: isUniversity ? '青塔 / 知乎' : '知乎 / 体制内',
      label: isUniversity ? '青塔与高校青椒安家费待遇参考' : '事业单位编制与绩效待遇参考',
      query: academicCompQuery,
      href: isUniversity
        ? buildBingSearchHref(`${org} 青塔 OR site:zhihu.com 安家费 待遇`)
        : buildBingSiteHref('zhihu.com', academicCompQuery),
      badge: isUniversity ? '高校专项' : '编制专项',
    });
  } else {
    const jobuiQuery = `${org} 工资 待遇`.trim();
    const kanzhunQuery = `${org} 薪资 年终奖`.trim();
    compensationLinks.push(
      {
        platform: '职友集',
        label: '职友集薪酬水平参考',
        query: jobuiQuery,
        href: buildBingSiteHref('jobui.com', jobuiQuery),
        badge: '薪资统计',
      },
      {
        platform: '看准网',
        label: '看准网薪资与年终参考',
        query: kanzhunQuery,
        href: buildBingSiteHref('kanzhun.com', kanzhunQuery),
        badge: '薪酬参考',
      },
    );
  }

  // 二、风评与在职体验
  const zhihuRepQuery = `${org} 怎么样 评价 在职体验`.trim();
  const xhsRepQuery = `${orgAndTitle} 工作体验 怎么样`.trim();
  const reputationLinks: EmployerResearchLink[] = [
    {
      platform: '知乎',
      label: '知乎单位评价与在职体验',
      query: zhihuRepQuery,
      href: buildBingSiteHref('zhihu.com', zhihuRepQuery),
      badge: '深度评价',
    },
    {
      platform: '小红书',
      label: '小红书工作体验与团队氛围',
      query: xhsRepQuery,
      href: buildBingSiteHref('xiaohongshu.com', xhsRepQuery),
      directHref: buildXiaohongshuDirectHref(xhsRepQuery),
      badge: '一线体验',
    },
  ];

  if (isResearchInstitute) {
    const sciQuery = `${org} 科研 课题组 评价`.trim();
    const maimaiQuery = `${org} 怎么样 团队 氛围`.trim();
    reputationLinks.push(
      {
        platform: '科学网',
        label: '科学网科研院所评价与学术氛围',
        query: sciQuery,
        href: buildBingSiteHref('sciencenet.cn', sciQuery),
        badge: '科研圈',
      },
      {
        platform: '脉脉',
        label: '脉脉公开职言与在职评价',
        query: maimaiQuery,
        href: buildBingSiteHref('maimai.cn', maimaiQuery),
        badge: '职场社区',
      },
    );
  } else if (isAcademicOrPublic) {
    const sciQuery = isUniversity
      ? `${org} 师资 考核 非升即走 评价`.trim()
      : `${org} 考核 职称 评价`.trim();
    reputationLinks.push({
      platform: '科学网',
      label: isUniversity ? '科学网高校师资与考核风评' : '科学网与高校科研考核风评',
      query: sciQuery,
      href: buildBingSiteHref('sciencenet.cn', sciQuery),
      badge: '学术考核',
    });
  } else {
    const maimaiQuery = `${org} 怎么样 团队 氛围 加班`.trim();
    reputationLinks.push({
      platform: '脉脉',
      label: '脉脉公开职言与团队风评',
      query: maimaiQuery,
      href: buildBingSiteHref('maimai.cn', maimaiQuery),
      badge: '职场社区',
    });
  }

  // 三、面试与考核
  const xhsInterviewQuery = `${orgAndTitle} 考核 面试`.trim();
  const zhihuInterviewQuery =
    isUniversity || isResearchInstitute
      ? `${orgAndTitle} 面试 试讲 学术答辩`.trim()
      : isPublicInstitution
        ? `${orgAndTitle} 笔试 面试 经验`.trim()
        : `${orgAndTitle} 面试 笔试 流程`.trim();

  const interviewLinks: EmployerResearchLink[] = [
    {
      platform: '小红书',
      label: '小红书考核与面试经验',
      query: xhsInterviewQuery,
      href: buildBingSiteHref('xiaohongshu.com', xhsInterviewQuery),
      directHref: buildXiaohongshuDirectHref(xhsInterviewQuery),
      badge: '面经汇总',
    },
    {
      platform: '知乎',
      label:
        isUniversity || isResearchInstitute
          ? '知乎试讲、学术答辩与面试经验'
          : isPublicInstitution
            ? '知乎笔试与结构化面试经验'
            : '知乎面试流程与笔试经验',
      query: zhihuInterviewQuery,
      href: buildBingSiteHref('zhihu.com', zhihuInterviewQuery),
      badge: '流程复盘',
    },
  ];

  // 四、机构背景与官网核验
  const officialQuery =
    isAcademicOrPublic || isResearchInstitute
      ? `${orgWithCity} 人才招聘 人事处 官网`.trim()
      : `${orgWithCity} 官方招聘 官网`.trim();

  const backgroundLinks: EmployerResearchLink[] = [
    {
      platform: '官网检索',
      label:
        isAcademicOrPublic || isResearchInstitute
          ? '官方人事处与人才招聘网检索'
          : '官方招聘门户与公告核验',
      query: officialQuery,
      href: buildBingSearchHref(officialQuery),
      badge: '官网直达',
    },
  ];

  if (isAcademicOrPublic) {
    const profileQuery = isUniversity
      ? `${org} 官网 院系设置 师资队伍`.trim()
      : `${org} 官网 单位概况 公开招聘`.trim();
    backgroundLinks.push({
      platform: '单位概况',
      label: isUniversity ? '高校官方概况与院系师资检索' : '单位官方概况与公开招聘检索',
      query: profileQuery,
      href: buildBingSearchHref(profileQuery),
      badge: '权威背景',
    });
  } else {
    const tianyanchaQuery = `${org} 工商信息`.trim();
    const qccQuery = `${org} 企业背景`.trim();
    backgroundLinks.push(
      {
        platform: '天眼查',
        label: '天眼查公开工商主体查询',
        query: tianyanchaQuery,
        href: buildBingSiteHref('tianyancha.com', tianyanchaQuery),
        badge: '工商核验',
      },
      {
        platform: '企查查',
        label: '企查查机构背景与风险检索',
        query: qccQuery,
        href: buildBingSiteHref('qcc.com', qccQuery),
        badge: '主体信用',
      },
    );
  }

  return [
    {
      id: 'compensation',
      title: '薪酬与待遇',
      subtitle: '交叉核对薪资构成、年终绩效、安家费或福利补贴讨论',
      links: compensationLinks,
    },
    {
      id: 'reputation',
      title: '风评与在职体验',
      subtitle: '了解团队氛围、工作强度、考核压力与长期成长空间',
      links: reputationLinks,
    },
    {
      id: 'interview',
      title: '面试与考核',
      subtitle: '查看笔试、试讲、学术汇报或面试轮次复盘经验',
      links: interviewLinks,
    },
    {
      id: 'background',
      title: '机构背景与官网核验',
      subtitle: '直达官方人事处、师资架构或公开工商主体信息',
      links: backgroundLinks,
    },
  ];
}
