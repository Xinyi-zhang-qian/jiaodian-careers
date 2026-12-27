import { Job } from './types';
import {
  REGIONS,
  ORG_TYPES,
  JOB_FUNCTIONS,
  DISCIPLINES,
  JOB_STATUSES,
} from './utils';
import type { ListingKind } from './utils';
import jobsCatalog from '../data/jobs';

// 前台岗位目录唯一数据入口：规范数据源聚合结果 jobsCatalog（docs/design.md §4 契约 1）。
const allJobs: Job[] = [...jobsCatalog];

export interface JobFilters {
  region?: string;
  city?: string;
  org_type?: string;
  job_type?: string;
  education?: string;
  primary_discipline?: string;
  secondary_discipline?: string;
  job_function?: string;
  status?: string;
  keyword?: string;
  recent_days?: string;
  deadline_soon?: boolean;
  sort?: 'newest' | 'verified' | 'deadline';
}

export type ApplicationStatus = '招聘中' | '尚未开始' | '已截止' | '状态待核实';

export interface JobFacets {
  regions: Record<string, number>;
  orgTypes: Record<string, number>;
  jobFunctions: Record<string, number>;
  disciplines: Record<string, number>;
  statuses: Record<string, number>;
  verificationLevels: Record<string, number>;
  deadlineSoonCount: number;
  recent30Count: number;
}

export interface RelatedJobsResult {
  sameOrgJobs: Job[];
  similarJobs: Job[];
}

const MAJOR_REGIONS = ['北京', '上海', '天津', '广东', '浙江', '江苏'] as const;
const VERIFICATION_LEVELS = ['逐字段核验', '来源核验', '关键字段核验', '待核实'] as const;

/** 搜索与匹配共用的文本归一化：忽略大小写、空白和常见全角差异。 */
export function normalizeSearchText(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase('zh-CN').replace(/\s+/g, ' ').trim();
}

/** 地区名称统一去掉“市”，避免“宁波”和“宁波市”被拆成两个城市。 */
export function normalizeCity(value: string): string {
  return normalizeSearchText(value).replace(/市$/, '');
}

const EDUCATION_RANK: Record<string, number> = { 本科: 1, 硕士: 2, 博士: 3 };

/** 将公告学历文本转换为最低要求。无法判断时返回 null，保留未知而不擅自放宽。 */
export function educationMinimum(value: string): number | null {
  const text = normalizeSearchText(value);
  if (!text) return null;
  if (/博士/.test(text)) return EDUCATION_RANK.博士;
  if (/硕士|研究生/.test(text)) return EDUCATION_RANK.硕士;
  if (/本科|学士/.test(text)) return EDUCATION_RANK.本科;
  if (/不限|不作要求/.test(text)) return 0;
  return null;
}

export function educationMatches(value: string, selected: string): boolean {
  const selectedRank = EDUCATION_RANK[selected];
  if (!selectedRank) return false;
  const minimum = educationMinimum(value);
  return minimum !== null && minimum <= selectedRank;
}

function formatCutoffDate(today: Date, days: number): string {
  const cutoff = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  cutoff.setDate(cutoff.getDate() - days);
  const mm = String(cutoff.getMonth() + 1).padStart(2, '0');
  const dd = String(cutoff.getDate()).padStart(2, '0');
  return `${cutoff.getFullYear()}-${mm}-${dd}`;
}

function isDeadlineSoon(job: Job, today: Date): boolean {
  if (applicationStatus(job, today) !== '招聘中') return false;
  const days = deadlineDaysLeft(job, today);
  return days !== null && days >= 0 && days <= 7;
}

// 对任意目录应用筛选与排序（不含分页）的纯函数；getJobs 在此之上做分页包装。
// 抽为独立纯函数，便于对混合目录（含/不含 job_functions 字段）做单元测试。
// today 仅供测试注入当前日期（「最近新增」与「即将截止」按日历日计算），缺省取系统今天。
export function filterJobs(jobs: Job[], filters: JobFilters = {}, today: Date = new Date()): Job[] {
  let result = [...jobs];

  if (filters.region && filters.region !== '其他地区') {
    result = result.filter(j => j.province.includes(filters.region!));
  } else if (filters.region === '其他地区') {
    result = result.filter(j => !MAJOR_REGIONS.some((region) => j.province.includes(region)));
  }

  if (filters.city) result = result.filter(j => normalizeCity(j.city) === normalizeCity(filters.city!));
  if (filters.org_type) result = result.filter(j => j.org_type === filters.org_type);
  if (filters.job_type) result = result.filter(j => j.job_type === filters.job_type);
  if (filters.education) result = result.filter(j => educationMatches(j.education, filters.education!));
  if (filters.primary_discipline) result = result.filter(j => j.platform_disciplines.includes(filters.primary_discipline!));
  // 职能过滤：仅接受 JOB_FUNCTIONS 枚举值，空值与非枚举值视为未选择、不做过滤
  // （与 docs/interaction.md §6「非枚举值按无筛选处理」一致）；记录缺 job_functions 字段不命中。
  const jobFunction = filters.job_function;
  if (jobFunction && (JOB_FUNCTIONS as readonly string[]).includes(jobFunction)) {
    result = result.filter(j => j.job_functions?.includes(jobFunction));
  }
  if (filters.secondary_discipline) {
    const kw = normalizeSearchText(filters.secondary_discipline);
    result = result.filter(j =>
      j.platform_disciplines.some(d => normalizeSearchText(d).includes(kw)) ||
      j.required_skills.some(s => normalizeSearchText(s).includes(kw)) ||
      j.preferred_skills.some(s => normalizeSearchText(s).includes(kw))
    );
  }
  if (filters.status) result = result.filter(j => applicationStatus(j, today) === filters.status);
  // 「即将截止」：仅保留当前状态为「招聘中」且距离截止日剩余 0 至 7 天的岗位。
  if (filters.deadline_soon) {
    result = result.filter(j => isDeadlineSoon(j, today));
  }
  // 「最近新增」：按入库日期（fetched_at，YYYY-MM-DD）过滤最近 N 天内新增的记录；
  // 非正整数按无筛选处理，与岗位职能过滤的非枚举语义一致（docs/interaction.md §6）。
  const recentDays = parseInt(filters.recent_days || '', 10);
  if (Number.isFinite(recentDays) && recentDays > 0) {
    const cutoffStr = formatCutoffDate(today, recentDays);
    result = result.filter(j => j.fetched_at >= cutoffStr);
  }
  if (filters.keyword) {
    const kw = normalizeSearchText(filters.keyword);
    result = result.filter(j =>
      [j.title, j.organization, j.province, j.city, j.location,
        j.original_major_requirements, j.description, ...j.required_skills,
        ...j.preferred_skills, ...j.platform_disciplines]
        .some(value => normalizeSearchText(value).includes(kw))
    );
  }

  // 排序
  if (filters.sort === 'verified') {
    result.sort((a, b) => b.last_verified.localeCompare(a.last_verified));
  } else if (filters.sort === 'deadline') {
    result.sort((a, b) => {
      const da = a.deadline || '9999-12-31';
      const db = b.deadline || '9999-12-31';
      return da.localeCompare(db);
    });
  } else {
    result.sort((a, b) => b.published_at.localeCompare(a.published_at));
  }

  return result;
}

export function getJobs(filters: JobFilters & { page?: number; limit?: number } = {}) {
  const result = filterJobs(allJobs, filters);

  const total = result.length;
  const limit = filters.limit || 12;
  const totalPages = Math.ceil(total / limit);
  // 非法页码（负数、越界）按第 1 页处理（docs/interaction.md §6）。
  const page = Math.max(1, Math.min(filters.page || 1, totalPages || 1));
  const start = (page - 1) * limit;
  const pagedJobs = result.slice(start, start + limit);

  return { jobs: pagedJobs, total, totalPages, page };
}

/** 统计目录在地区、单位类型、岗位职能、主学科、当前报名状态、核验层级、即将截止与近 30 天新增维度的实时岗位数。 */
export function getJobFacets(jobs: Job[] = allJobs, today: Date = new Date()): JobFacets {
  const regions: Record<string, number> = Object.fromEntries(REGIONS.map((r) => [r, 0]));
  const orgTypes: Record<string, number> = Object.fromEntries(ORG_TYPES.map((t) => [t, 0]));
  const jobFunctions: Record<string, number> = Object.fromEntries(JOB_FUNCTIONS.map((f) => [f, 0]));
  const disciplines: Record<string, number> = Object.fromEntries(DISCIPLINES.map((d) => [d.name, 0]));
  const statuses: Record<string, number> = Object.fromEntries(JOB_STATUSES.map((s) => [s, 0]));
  const verificationLevels: Record<string, number> = Object.fromEntries(VERIFICATION_LEVELS.map((v) => [v, 0]));

  const validFunctions = new Set<string>(JOB_FUNCTIONS);
  const cutoff30 = formatCutoffDate(today, 30);
  let deadlineSoonCount = 0;
  let recent30Count = 0;

  for (const job of jobs) {
    let matchedRegion = false;
    for (const region of MAJOR_REGIONS) {
      if (job.province.includes(region)) {
        regions[region] = (regions[region] ?? 0) + 1;
        matchedRegion = true;
      }
    }
    if (!matchedRegion) {
      regions['其他地区'] = (regions['其他地区'] ?? 0) + 1;
    }

    orgTypes[job.org_type] = (orgTypes[job.org_type] ?? 0) + 1;

    if (job.job_functions) {
      for (const fn of new Set(job.job_functions)) {
        if (validFunctions.has(fn)) {
          jobFunctions[fn] = (jobFunctions[fn] ?? 0) + 1;
        }
      }
    }

    for (const d of new Set(job.platform_disciplines)) {
      disciplines[d] = (disciplines[d] ?? 0) + 1;
    }

    const currentStatus = applicationStatus(job, today);
    statuses[currentStatus] = (statuses[currentStatus] ?? 0) + 1;

    if (job.verification_level) {
      verificationLevels[job.verification_level] = (verificationLevels[job.verification_level] ?? 0) + 1;
    }

    if (isDeadlineSoon(job, today)) {
      deadlineSoonCount += 1;
    }

    if (job.fetched_at >= cutoff30) {
      recent30Count += 1;
    }
  }

  return {
    regions,
    orgTypes,
    jobFunctions,
    disciplines,
    statuses,
    verificationLevels,
    deadlineSoonCount,
    recent30Count,
  };
}

/**
 * 为岗位详情页计算同单位其他岗位与相似方向推荐岗位。
 * 两组均排除当前岗位 id 且彼此无重叠；相似岗位按共享主学科、共享职能、同城与同单位性质加权排序。
 */
export function getRelatedJobs(job: Job, limit = 4, catalog: Job[] = allJobs): RelatedJobsResult {
  const safeLimit = Math.max(0, Math.floor(limit));
  if (safeLimit === 0) {
    return { sameOrgJobs: [], similarJobs: [] };
  }

  const today = new Date();
  const isActive = (candidate: Job) => (applicationStatus(candidate, today) === '招聘中' ? 1 : 0);

  const sameOrgJobs = catalog
    .filter((candidate) => candidate.id !== job.id && candidate.organization === job.organization)
    .sort((a, b) => {
      const activeDiff = isActive(b) - isActive(a);
      if (activeDiff !== 0) return activeDiff;
      return b.published_at.localeCompare(a.published_at);
    })
    .slice(0, safeLimit);

  const excludedIds = new Set<number>([job.id, ...sameOrgJobs.map((item) => item.id)]);
  const targetDisciplines = new Set(job.platform_disciplines);
  const targetFunctions = new Set(job.job_functions ?? []);
  const targetCity = normalizeCity(job.city || '');

  const scored = catalog
    .filter((candidate) => !excludedIds.has(candidate.id))
    .map((candidate) => {
      let score = 0;
      for (const d of candidate.platform_disciplines) {
        if (targetDisciplines.has(d)) score += 4;
      }
      for (const fn of candidate.job_functions ?? []) {
        if (targetFunctions.has(fn)) score += 3;
      }
      const candidateCity = normalizeCity(candidate.city || '');
      if (targetCity && candidateCity && candidateCity === targetCity) {
        score += 2;
      }
      if (candidate.org_type === job.org_type) {
        score += 1;
      }
      return { candidate, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const activeDiff = isActive(b.candidate) - isActive(a.candidate);
      if (activeDiff !== 0) return activeDiff;
      return b.candidate.published_at.localeCompare(a.candidate.published_at);
    })
    .slice(0, safeLimit)
    .map((entry) => entry.candidate);

  return { sameOrgJobs, similarJobs: scored };
}

export function getJob(id: number): Job | null {
  return allJobs.find(j => j.id === id) || null;
}

export function getJobIds(): number[] {
  return allJobs.map((job) => job.id);
}

export function getJobCountByDiscipline(discipline: string): number {
  return allJobs.filter(j => j.platform_disciplines.includes(discipline)).length;
}

export function getAllJobs(): Job[] {
  return [...allJobs];
}

export function getDistinctCities(province: string): string[] {
  return [...new Set(allJobs.filter(j => j.province.includes(province) && j.city).map(j => normalizeCity(j.city)))].sort();
}

// —— 即将截止与报名窗口判定（纯函数，供列表页、详情页与测试复用） ——

// 计算报名截止剩余天数：按本地时区取日期部分做日历差。
// 无 deadline、status 为「已截止」或日期非法返回 null；deadline 当天为 0，过去为负数。
// today 仅供测试注入当前日期，缺省取系统今天。
export function deadlineDaysLeft(job: Job, today: Date = new Date()): number | null {
  if (!job.deadline || job.status === '已截止') return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(job.deadline)) return null;
  const [year, month, day] = job.deadline.split('-').map(Number);
  const deadlineDate = new Date(year, month - 1, day);
  // 防御不存在的日历日期（如 02-30）：Date 构造会静默进位，回读不一致即非法。
  if (deadlineDate.getFullYear() !== year || deadlineDate.getMonth() !== month - 1 || deadlineDate.getDate() !== day) {
    return null;
  }
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((deadlineDate.getTime() - todayStart.getTime()) / 86400000);
}

/** 所有页面使用的报名状态。原始核验层级与当前报名状态保持独立。 */
export function applicationStatus(job: Job, today: Date = new Date()): ApplicationStatus {
  if (job.status === '已截止') return '已截止';
  if (job.status === '状态待核实') return '状态待核实';
  if (job.application_opens_at && /^\d{4}-\d{2}-\d{2}$/.test(job.application_opens_at)) {
    const [year, month, day] = job.application_opens_at.split('-').map(Number);
    const opens = new Date(year, month - 1, day);
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (opens > todayStart) return '尚未开始';
  }
  const days = deadlineDaysLeft(job, today);
  return days !== null && days < 0 ? '已截止' : '招聘中';
}

// 「即将截止／报名已截止」徽标文案：仅 status 为「招聘中」时展示。
// 剩余 0–7 天为红色「x 天后截止／今天截止」（docs/interaction.md §3 色彩协议）；
// deadline 早于当日（负数）返回「报名已截止」，由界面以中性灰徽标渲染（docs/design.md §4 契约 19）；
// status「已截止」已有独立状态徽标、无 deadline 均返回 null，避免重复标识。
export function deadlineBadgeLabel(job: Job, today: Date = new Date()): string | null {
  if (job.status !== '招聘中') return null;
  const days = deadlineDaysLeft(job, today);
  if (days === null || days > 7) return null;
  if (days < 0) return '报名已截止';
  return days === 0 ? '今天截止' : `${days} 天后截止`;
}

// 条件字段存在性判定（docs/design.md §4 契约 19）：原公告资格条件、学历、薪资、职责、报名方式
// 任一非空即视为有条件信息；全空时界面显示统一提示条「条件信息请见来源公告」（卡片与详情页各一处）。
export function hasConditionInfo(job: Job): boolean {
  return Boolean(
    job.original_major_requirements ||
      job.education ||
      job.salary ||
      job.responsibilities ||
      job.application_info
  );
}

export interface ApplicationWindowView {
  visible: boolean;
  publicRecruitNotice: boolean;
}

// 报名窗口区块渲染判定：有报名开始、报名截止、报名方式之一，或条目为公告/项目级时展示；
// 事业单位的公告/项目级条目在区块标题旁突出标注「事业单位公开招聘」。
export function applicationWindow(job: Job, listingKind: ListingKind): ApplicationWindowView {
  const visible = Boolean(job.application_opens_at || job.deadline || job.application_info) || listingKind !== '具体岗位';
  const publicRecruitNotice = visible && listingKind !== '具体岗位' && job.org_type === '事业单位';
  return { visible, publicRecruitNotice };
}
