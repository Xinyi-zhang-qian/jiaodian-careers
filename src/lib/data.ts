import type { ApplicationStatus, Job, JobFilters } from '../domain/types';
import {
  JOB_FUNCTIONS,
  educationMatches,
  educationMinimum,
  normalizeCity,
  normalizeSearchText,
} from '../domain/taxonomy';
import type { ListingKind } from '../domain/taxonomy';
import jobsCatalog from '../data/jobs';

export type { ApplicationStatus, JobFilters };
export { normalizeSearchText, normalizeCity, educationMinimum, educationMatches };

// 前台岗位目录唯一数据入口：规范数据源聚合结果 jobsCatalog（docs/design.md §4 契约 1）。
const allJobs: Job[] = [...jobsCatalog];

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

/** 判断岗位是否属于 7 天内即将截止且当前正在招聘的记录。 */
export function isDeadlineSoon(job: Job, today: Date = new Date()): boolean {
  if (applicationStatus(job, today) !== '招聘中') return false;
  const days = deadlineDaysLeft(job, today);
  return days !== null && days >= 0 && days <= 7;
}

// 对任意目录应用筛选与排序（不含分页）的纯函数；getJobs 与 StaticJobRepository 复用本逻辑。
// today 仅供测试注入当前日期（「最近新增」与「即将截止」按本地日历日计算），缺省取系统今天。
export function filterJobs(jobs: readonly Job[], filters: JobFilters = {}, today: Date = new Date()): Job[] {
  let result = [...jobs];

  if (filters.region && filters.region !== '其他地区') {
    result = result.filter((j) => j.province.includes(filters.region!));
  } else if (filters.region === '其他地区') {
    result = result.filter(
      (j) => !['北京', '上海', '天津', '广东', '浙江', '江苏'].some((region) => j.province.includes(region)),
    );
  }

  if (filters.city) result = result.filter((j) => normalizeCity(j.city) === normalizeCity(filters.city!));
  if (filters.org_type) result = result.filter((j) => j.org_type === filters.org_type);
  if (filters.job_type) result = result.filter((j) => j.job_type === filters.job_type);
  if (filters.education) result = result.filter((j) => educationMatches(j.education, filters.education!));
  if (filters.primary_discipline) result = result.filter((j) => j.platform_disciplines.includes(filters.primary_discipline!));

  // 职能过滤：仅接受 JOB_FUNCTIONS 枚举值，空值与非枚举值视为未选择、不做过滤。
  const jobFunction = filters.job_function;
  if (jobFunction && (JOB_FUNCTIONS as readonly string[]).includes(jobFunction)) {
    result = result.filter((j) => j.job_functions?.includes(jobFunction));
  }

  if (filters.secondary_discipline) {
    const kw = normalizeSearchText(filters.secondary_discipline);
    result = result.filter(
      (j) =>
        j.platform_disciplines.some((d) => normalizeSearchText(d).includes(kw)) ||
        j.required_skills.some((s) => normalizeSearchText(s).includes(kw)) ||
        j.preferred_skills.some((s) => normalizeSearchText(s).includes(kw)),
    );
  }

  if (filters.status) result = result.filter((j) => applicationStatus(j, today) === filters.status);

  if (filters.deadline_soon) {
    result = result.filter((j) => isDeadlineSoon(j, today));
  }

  // 「最近新增」：按入库日期（fetched_at，YYYY-MM-DD）过滤最近 N 天内新增的记录；非正整数忽略。
  const recentDays = parseInt(filters.recent_days || '', 10);
  if (Number.isFinite(recentDays) && recentDays > 0) {
    const cutoff = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    cutoff.setDate(cutoff.getDate() - recentDays);
    const mm = String(cutoff.getMonth() + 1).padStart(2, '0');
    const dd = String(cutoff.getDate()).padStart(2, '0');
    const cutoffStr = `${cutoff.getFullYear()}-${mm}-${dd}`;
    result = result.filter((j) => j.fetched_at >= cutoffStr);
  }

  if (filters.keyword) {
    const kw = normalizeSearchText(filters.keyword);
    result = result.filter((j) =>
      [
        j.title,
        j.organization,
        j.province,
        j.city,
        j.location,
        j.original_major_requirements,
        j.description,
        ...j.required_skills,
        ...j.preferred_skills,
        ...j.platform_disciplines,
      ].some((value) => normalizeSearchText(value).includes(kw)),
    );
  }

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
  const limit = filters.limit && filters.limit > 0 ? filters.limit : 12;
  const totalPages = Math.ceil(total / limit);
  const page = Math.max(1, Math.min(filters.page || 1, totalPages || 1));
  const start = (page - 1) * limit;
  const pagedJobs = result.slice(start, start + limit);

  return { jobs: pagedJobs, total, totalPages, page };
}

export function getJob(id: number): Job | null {
  return allJobs.find((j) => j.id === id) || null;
}

export function getJobIds(): number[] {
  return allJobs.map((job) => job.id);
}

export function getJobCountByDiscipline(discipline: string): number {
  return allJobs.filter((j) => j.platform_disciplines.includes(discipline)).length;
}

export function getAllJobs(): Job[] {
  return [...allJobs];
}

export function getDistinctCities(province: string): string[] {
  return [
    ...new Set(allJobs.filter((j) => j.province.includes(province) && j.city).map((j) => normalizeCity(j.city))),
  ].sort();
}

// 「即将截止／报名已截止」徽标文案：仅 status 为「招聘中」时展示。
export function deadlineBadgeLabel(job: Job, today: Date = new Date()): string | null {
  if (job.status !== '招聘中') return null;
  const days = deadlineDaysLeft(job, today);
  if (days === null || days > 7) return null;
  if (days < 0) return '报名已截止';
  return days === 0 ? '今天截止' : `${days} 天后截止`;
}

// 条件字段存在性判定（docs/design.md §4 契约 19）。
export function hasConditionInfo(job: Job): boolean {
  return Boolean(
    job.original_major_requirements ||
      job.education ||
      job.salary ||
      job.responsibilities ||
      job.application_info,
  );
}

export interface ApplicationWindowView {
  visible: boolean;
  publicRecruitNotice: boolean;
}

// 报名窗口区块渲染判定。
export function applicationWindow(job: Job, listingKind: ListingKind): ApplicationWindowView {
  const visible =
    Boolean(job.application_opens_at || job.deadline || job.application_info) || listingKind !== '具体岗位';
  const publicRecruitNotice = visible && listingKind !== '具体岗位' && job.org_type === '事业单位';
  return { visible, publicRecruitNotice };
}
