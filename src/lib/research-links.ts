import type { EmployerResearchGroup, EmployerResearchLink, Job } from '../domain/types';

export type { EmployerResearchLink, EmployerResearchGroup };
export type EmployerResearchGroupId = EmployerResearchGroup['id'];

export interface ResearchLink {
  label: string;
  query: string;
  href: string;
  directHref: string;
}

const XIAOHONGSHU_SEARCH = 'https://www.xiaohongshu.com/search_result?keyword=';
const ZHIHU_SEARCH = 'https://www.zhihu.com/search?type=content&q=';
const MAIMAI_SEARCH = 'https://maimai.cn/web/search_center?type=feed&query=';
const JOBUI_SEARCH = 'https://www.jobui.com/cmp?area=&keyword=';
const KANZHUN_SEARCH = 'https://www.kanzhun.com/companyl/search/?q=';
const SCIENCENET_SEARCH = 'https://www.sciencenet.cn/search/index.aspx?key=';
const TIANYANCHA_SEARCH = 'https://www.tianyancha.com/search?key=';
const QCC_SEARCH = 'https://www.qcc.com/web/search?key=';
const BING_SEARCH = 'https://www.bing.com/search?q=';

function buildXiaohongshuHref(query: string): string {
  return `${XIAOHONGSHU_SEARCH}${encodeURIComponent(query)}&source=web_explore_feed`;
}

function buildZhihuHref(query: string): string {
  return `${ZHIHU_SEARCH}${encodeURIComponent(query)}`;
}

function buildMaimaiHref(query: string): string {
  return `${MAIMAI_SEARCH}${encodeURIComponent(query)}`;
}

function buildJobuiHref(org: string): string {
  return `${JOBUI_SEARCH}${encodeURIComponent(org)}`;
}

function buildKanzhunHref(org: string): string {
  return `${KANZHUN_SEARCH}${encodeURIComponent(org)}`;
}

function buildSciencenetHref(query: string): string {
  return `${SCIENCENET_SEARCH}${encodeURIComponent(query)}`;
}

function buildTianyanchaHref(org: string): string {
  return `${TIANYANCHA_SEARCH}${encodeURIComponent(org)}`;
}

function buildQccHref(org: string): string {
  return `${QCC_SEARCH}${encodeURIComponent(org)}`;
}

function buildBingSearchHref(query: string): string {
  return `${BING_SEARCH}${encodeURIComponent(query)}`;
}

/**
 * 合并单位名与岗位名用于查询：避免岗位标题已包含单位名时重复拼接（如“某研究院 某研究院2026年...”），
 * 并在标题过长时精简前缀，提高直达平台后的命中率。
 */
function buildOrgAndTitle(org: string, title: string): string {
  const cleanOrg = org.trim();
  const cleanTitle = title.trim();
  if (!cleanOrg) return cleanTitle;
  if (!cleanTitle) return cleanOrg;
  if (cleanTitle.includes(cleanOrg)) {
    const stripped = cleanTitle.replace(cleanOrg, '').replace(/^[\s\-—:：·]+/, '').trim();
    const shortTitle = stripped.length > 24 ? stripped.slice(0, 24).trim() : stripped;
    return shortTitle ? `${cleanOrg} ${shortTitle}` : cleanOrg;
  }
  const shortTitle = cleanTitle.length > 24 ? cleanTitle.slice(0, 24).trim() : cleanTitle;
  return `${cleanOrg} ${shortTitle}`.trim();
}

/** 为岗位生成外部经验直达入口（向后兼容接口）；内容不属于本站核验信息。 */
export function getResearchLinks(job: Pick<Job, 'organization' | 'title'>): ResearchLink[] {
  const base = buildOrgAndTitle(job.organization, job.title);
  const queries = [
    { label: '看待遇分享', suffix: '待遇' },
    { label: '看考核与面试', suffix: '考核 面试' },
    { label: '看工作体验', suffix: '工作体验 怎么样' },
  ];
  return queries.map(({ label, suffix }) => {
    const query = `${base} ${suffix}`.trim();
    const directHref = buildXiaohongshuHref(query);
    return {
      label,
      query,
      // 直接跳转至小红书对应结果页，不再包一层搜索引擎 site: 检索页。
      href: directHref,
      directHref,
    };
  });
}

/**
 * 按单位性质差异化生成四组多平台外部调研直达入口（薪酬与待遇、风评与在职体验、面试与考核、机构背景核验）。
 * 各社区与企业查询入口均直接打开目标平台页面；不经过第三方搜索引擎 site: 跳转。
 * 所有外链均仅作交叉调研线索，不代表本站核验结论。
 */
export function getEmployerResearchGroups(
  job: Pick<Job, 'organization' | 'title' | 'org_type' | 'city'> & { source_url?: string },
): EmployerResearchGroup[] {
  const org = job.organization.trim();
  const title = job.title.trim();
  const city = job.city.trim();
  const orgAndTitle = buildOrgAndTitle(org, title);
  const orgWithCity = [org, city].filter(Boolean).join(' ');

  const isUniversity = job.org_type === '高校';
  const isPublicInstitution = job.org_type === '事业单位';
  const isResearchInstitute = job.org_type === '科研院所';
  const isAcademicOrPublic = isUniversity || isPublicInstitution;

  // 一、薪酬与待遇
  const zhihuCompQuery = `${org} 待遇 薪资`.trim();
  const xhsCompQuery = `${org} 待遇`.trim();
  const compensationLinks: EmployerResearchLink[] = [
    {
      platform: '知乎',
      label: '知乎待遇与薪资讨论',
      query: zhihuCompQuery,
      href: buildZhihuHref(zhihuCompQuery),
      badge: '平台直达',
    },
    {
      platform: '小红书',
      label: '小红书待遇与福利分享',
      query: xhsCompQuery,
      href: buildXiaohongshuHref(xhsCompQuery),
      directHref: buildXiaohongshuHref(xhsCompQuery),
      badge: '平台直达',
    },
  ];

  if (isAcademicOrPublic) {
    const academicCompQuery = isUniversity
      ? `${org} 青塔 安家费 科研启动费 待遇`.trim()
      : `${org} 事业编 待遇 绩效 年终`.trim();
    compensationLinks.push({
      platform: isUniversity ? '知乎 / 青塔' : '知乎',
      label: isUniversity ? '安家费与科研启动费待遇讨论' : '事业单位编制与绩效待遇讨论',
      query: academicCompQuery,
      href: buildZhihuHref(academicCompQuery),
      badge: isUniversity ? '高校专项' : '编制专项',
    });
  } else {
    compensationLinks.push(
      {
        platform: '职友集',
        label: '职友集薪酬水平页',
        query: `${org} 工资 待遇`.trim(),
        href: buildJobuiHref(org),
        badge: '薪资统计',
      },
      {
        platform: '看准网',
        label: '看准网薪资与年终页',
        query: `${org} 薪资 年终奖`.trim(),
        href: buildKanzhunHref(org),
        badge: '薪酬参考',
      },
    );
  }

  // 二、风评与在职体验
  const zhihuRepQuery = `${org} 怎么样 评价 在职体验`.trim();
  const xhsRepQuery = `${org} 工作体验 怎么样`.trim();
  const reputationLinks: EmployerResearchLink[] = [
    {
      platform: '知乎',
      label: '知乎单位评价与在职体验',
      query: zhihuRepQuery,
      href: buildZhihuHref(zhihuRepQuery),
      badge: '平台直达',
    },
    {
      platform: '小红书',
      label: '小红书工作体验与团队氛围',
      query: xhsRepQuery,
      href: buildXiaohongshuHref(xhsRepQuery),
      directHref: buildXiaohongshuHref(xhsRepQuery),
      badge: '平台直达',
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
        href: buildSciencenetHref(sciQuery),
        badge: '科研圈',
      },
      {
        platform: '脉脉',
        label: '脉脉公开职言与在职评价',
        query: maimaiQuery,
        href: buildMaimaiHref(maimaiQuery),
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
      href: buildSciencenetHref(sciQuery),
      badge: '学术考核',
    });
  } else {
    const maimaiQuery = `${org} 怎么样 团队 氛围 加班`.trim();
    reputationLinks.push({
      platform: '脉脉',
      label: '脉脉公开职言与团队风评',
      query: maimaiQuery,
      href: buildMaimaiHref(maimaiQuery),
      badge: '职场社区',
    });
  }

  // 三、面试与考核
  const xhsInterviewQuery = `${orgAndTitle} 面试 考核`.trim();
  const zhihuInterviewQuery =
    isUniversity || isResearchInstitute
      ? `${org} 面试 试讲 学术答辩`.trim()
      : isPublicInstitution
        ? `${org} 笔试 面试 经验`.trim()
        : `${org} 面试 笔试 流程`.trim();

  const interviewLinks: EmployerResearchLink[] = [
    {
      platform: '小红书',
      label: '小红书面经与考核经验',
      query: xhsInterviewQuery,
      href: buildXiaohongshuHref(xhsInterviewQuery),
      directHref: buildXiaohongshuHref(xhsInterviewQuery),
      badge: '平台直达',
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
      href: buildZhihuHref(zhihuInterviewQuery),
      badge: '平台直达',
    },
  ];

  // 四、机构背景与官网核验
  const officialQuery =
    isAcademicOrPublic || isResearchInstitute
      ? `${orgWithCity} 人才招聘 人事处 官网`.trim()
      : `${orgWithCity} 官方招聘 官网`.trim();

  const backgroundLinks: EmployerResearchLink[] = [];
  if (job.source_url && /^https?:\/\//.test(job.source_url)) {
    backgroundLinks.push({
      platform: '原公告官网',
      label: '直达本条招聘公告来源页面',
      query: `${org} 原公告`.trim(),
      href: job.source_url,
      badge: '来源直达',
    });
  }
  backgroundLinks.push({
    platform: '必应搜索',
    label:
      isAcademicOrPublic || isResearchInstitute
        ? '人事处与人才招聘网搜索'
        : '官方招聘门户与公告搜索',
    query: officialQuery,
    href: buildBingSearchHref(officialQuery),
    badge: '官网搜索',
  });

  if (isAcademicOrPublic) {
    const profileQuery = isUniversity
      ? `${org} 官网 院系设置 师资队伍`.trim()
      : `${org} 官网 单位概况 公开招聘`.trim();
    backgroundLinks.push({
      platform: '必应搜索',
      label: isUniversity ? '高校院系设置与师资概况搜索' : '单位官方概况与公开招聘搜索',
      query: profileQuery,
      href: buildBingSearchHref(profileQuery),
      badge: '权威背景',
    });
  } else {
    backgroundLinks.push(
      {
        platform: '天眼查',
        label: '天眼查工商主体页面',
        query: `${org} 工商信息`.trim(),
        href: buildTianyanchaHref(org),
        badge: '工商核验',
      },
      {
        platform: '企查查',
        label: '企查查机构背景页面',
        query: `${org} 企业背景`.trim(),
        href: buildQccHref(org),
        badge: '主体信用',
      },
    );
  }

  return [
    {
      id: 'compensation',
      title: '薪酬与待遇',
      subtitle: '直达各平台查看薪资构成、年终绩效、安家费或福利补贴讨论',
      links: compensationLinks,
    },
    {
      id: 'reputation',
      title: '风评与在职体验',
      subtitle: '直达各平台了解团队氛围、工作强度、考核压力与成长空间',
      links: reputationLinks,
    },
    {
      id: 'interview',
      title: '面试与考核',
      subtitle: '直达各平台查看笔试、试讲、学术汇报或面试轮次复盘经验',
      links: interviewLinks,
    },
    {
      id: 'background',
      title: '机构背景与官网核验',
      subtitle: '直达原招聘公告、官方人事处、师资架构或工商主体信息',
      links: backgroundLinks,
    },
  ];
}
