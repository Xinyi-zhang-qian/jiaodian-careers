// 基于规范静态岗位目录 jobsCatalog 的岗位仓储适配器（docs/modules/platform-arch_interaction.md §2）。
import type { JobRepository } from '../domain/repositories';
import type {
  FacetItem,
  Job,
  JobCatalogStats,
  JobFacets,
  JobSearchQuery,
  PaginatedResult,
} from '../domain/types';
import { JOB_FUNCTIONS, normalizeCity, normalizeSearchText } from '../domain/taxonomy';
import jobsCatalog from '../data/jobs';
import { applicationStatus, filterJobs, isDeadlineSoon } from '../lib/data';

const CORE_REGIONS = ['北京', '上海', '天津', '广东', '浙江', '江苏'] as const;

function mapRegionBucket(province: string): string {
  for (const region of CORE_REGIONS) {
    if (province.includes(region)) return region;
  }
  return '其他地区';
}

function toSortedFacets(counter: Map<string, number>): FacetItem[] {
  return [...counter.entries()]
    .filter(([, count]) => count > 0)
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'zh-CN'));
}

function formatCutoffDate(today: Date, days: number): string {
  const cutoff = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  cutoff.setDate(cutoff.getDate() - days);
  const mm = String(cutoff.getMonth() + 1).padStart(2, '0');
  const dd = String(cutoff.getDate()).padStart(2, '0');
  return `${cutoff.getFullYear()}-${mm}-${dd}`;
}

export class StaticJobRepository implements JobRepository {
  private readonly jobs: Job[];

  constructor(jobs: readonly Job[] = jobsCatalog) {
    this.jobs = [...jobs];
  }

  findAll(): Job[] {
    return [...this.jobs];
  }

  findById(id: number): Job | null {
    return this.jobs.find((job) => job.id === id) ?? null;
  }

  search(query: JobSearchQuery = {}, today: Date = new Date()): PaginatedResult<Job> {
    const filtered = filterJobs(this.jobs, query, today);
    const total = filtered.length;
    const limit = typeof query.limit === 'number' && Number.isFinite(query.limit) && query.limit > 0
      ? Math.floor(query.limit)
      : 12;
    const totalPages = Math.ceil(total / limit);
    const requestedPage = typeof query.page === 'number' && Number.isFinite(query.page)
      ? Math.floor(query.page)
      : 1;
    const page = Math.max(1, Math.min(requestedPage, totalPages || 1));
    const start = (page - 1) * limit;
    const items = filtered.slice(start, start + limit);

    return { items, total, page, limit, totalPages };
  }

  getFacets(query: JobSearchQuery = {}, today: Date = new Date()): JobFacets {
    const matched = filterJobs(this.jobs, query, today);

    const regions = new Map<string, number>();
    const orgTypes = new Map<string, number>();
    const jobFunctions = new Map<string, number>();
    const disciplines = new Map<string, number>();
    const statuses = new Map<string, number>();
    const verificationLevels = new Map<string, number>();

    let deadlineSoonCount = 0;
    let recent30Count = 0;
    const cutoff30 = formatCutoffDate(today, 30);

    for (const job of matched) {
      const regionBucket = mapRegionBucket(job.province);
      regions.set(regionBucket, (regions.get(regionBucket) ?? 0) + 1);
      orgTypes.set(job.org_type, (orgTypes.get(job.org_type) ?? 0) + 1);

      for (const fn of job.job_functions ?? []) {
        if ((JOB_FUNCTIONS as readonly string[]).includes(fn)) {
          jobFunctions.set(fn, (jobFunctions.get(fn) ?? 0) + 1);
        }
      }

      for (const discipline of job.platform_disciplines) {
        if (discipline) {
          disciplines.set(discipline, (disciplines.get(discipline) ?? 0) + 1);
        }
      }

      const currentStatus = applicationStatus(job, today);
      statuses.set(currentStatus, (statuses.get(currentStatus) ?? 0) + 1);

      const level = job.verification_level ?? '待核实';
      verificationLevels.set(level, (verificationLevels.get(level) ?? 0) + 1);

      if (isDeadlineSoon(job, today)) {
        deadlineSoonCount += 1;
      }

      if (job.fetched_at >= cutoff30) {
        recent30Count += 1;
      }
    }

    return {
      total: matched.length,
      regions: toSortedFacets(regions),
      orgTypes: toSortedFacets(orgTypes),
      jobFunctions: toSortedFacets(jobFunctions),
      disciplines: toSortedFacets(disciplines),
      statuses: toSortedFacets(statuses),
      verificationLevels: toSortedFacets(verificationLevels),
      deadlineSoonCount,
      recent30Count,
    };
  }

  findByOrganization(organization: string): Job[] {
    const target = normalizeSearchText(organization);
    if (!target) return [];
    return this.jobs
      .filter((job) => normalizeSearchText(job.organization) === target)
      .sort((a, b) => b.published_at.localeCompare(a.published_at) || a.id - b.id);
  }

  findRelated(job: Job, limit: number = 4): { sameOrgJobs: Job[]; similarJobs: Job[] } {
    const safeLimit = Math.max(0, Math.floor(limit));
    if (safeLimit === 0) {
      return { sameOrgJobs: [], similarJobs: [] };
    }

    const orgKey = normalizeSearchText(job.organization);
    const sameOrgJobs = this.jobs
      .filter((item) => item.id !== job.id && normalizeSearchText(item.organization) === orgKey)
      .sort((a, b) => {
        const openDiff = Number(b.status === '招聘中') - Number(a.status === '招聘中');
        if (openDiff !== 0) return openDiff;
        return b.published_at.localeCompare(a.published_at) || a.id - b.id;
      })
      .slice(0, safeLimit);

    const excludedIds = new Set<number>([job.id, ...sameOrgJobs.map((item) => item.id)]);
    const targetDisciplines = new Set(job.platform_disciplines);
    const targetFunctions = new Set(job.job_functions ?? []);
    const targetCity = normalizeCity(job.city);

    const scoredSimilar = this.jobs
      .filter((item) => !excludedIds.has(item.id))
      .map((item) => {
        let score = 0;
        for (const discipline of item.platform_disciplines) {
          if (targetDisciplines.has(discipline)) score += 3;
        }
        for (const fn of item.job_functions ?? []) {
          if (targetFunctions.has(fn)) score += 3;
        }
        if (targetCity && normalizeCity(item.city) === targetCity) score += 2;
        if (item.org_type === job.org_type) score += 1;
        if (score > 0 && item.status === '招聘中') score += 1;
        return { item, score };
      })
      .filter((entry) => entry.score > 0)
      .sort(
        (a, b) =>
          b.score - a.score ||
          b.item.published_at.localeCompare(a.item.published_at) ||
          a.item.id - b.item.id,
      )
      .slice(0, safeLimit)
      .map((entry) => entry.item);

    return {
      sameOrgJobs,
      similarJobs: scoredSimilar,
    };
  }

  getStats(): JobCatalogStats {
    const verifiedCounts: Record<string, number> = {
      逐字段核验: 0,
      来源核验: 0,
      关键字段核验: 0,
      待核实: 0,
    };

    for (const job of this.jobs) {
      const level = job.verification_level ?? '待核实';
      verifiedCounts[level] = (verifiedCounts[level] ?? 0) + 1;
    }

    return {
      total: this.jobs.length,
      verifiedCounts,
    };
  }
}

export const defaultJobRepository = new StaticJobRepository();
