// 岗位领域应用服务：检索、分面统计、详情聚合与相关岗位推荐（docs/modules/platform-arch_interaction.md §5）。
import type { EmployerRepository, JobRepository } from '../../domain/repositories';
import type {
  Job,
  JobCatalogStats,
  JobDetailBundle,
  JobFacets,
  JobSearchQuery,
  PaginatedResult,
} from '../../domain/types';
import { defaultJobRepository } from '../../repositories/static-job-repository';
import { defaultEmployerRepository } from '../../repositories/employer-repository';

export interface SearchJobsResult extends PaginatedResult<Job> {
  facets?: JobFacets;
}

export class JobsService {
  private readonly jobRepo: JobRepository;
  private readonly employerRepo: EmployerRepository;

  constructor(
    jobRepo: JobRepository = defaultJobRepository,
    employerRepo: EmployerRepository = defaultEmployerRepository,
  ) {
    this.jobRepo = jobRepo;
    this.employerRepo = employerRepo;
  }

  searchJobs(
    query: JobSearchQuery = {},
    options: { includeFacets?: boolean; today?: Date } = {},
  ): SearchJobsResult {
    const today = options.today ?? new Date();
    const paged = this.jobRepo.search(query, today);
    if (options.includeFacets) {
      return {
        ...paged,
        facets: this.jobRepo.getFacets(query, today),
      };
    }
    return paged;
  }

  getJobFacets(query: JobSearchQuery = {}, today: Date = new Date()): JobFacets {
    return this.jobRepo.getFacets(query, today);
  }

  getRelatedJobs(job: Job, limit: number = 4): { sameOrgJobs: Job[]; similarJobs: Job[] } {
    return this.jobRepo.findRelated(job, limit);
  }

  getJobDetail(id: number): JobDetailBundle | null {
    if (!Number.isInteger(id) || id <= 0) return null;
    const job = this.jobRepo.findById(id);
    if (!job) return null;

    const researchGroups = this.employerRepo.getResearchGroups({
      organization: job.organization,
      title: job.title,
      org_type: job.org_type,
      city: job.city,
    });
    const { sameOrgJobs, similarJobs } = this.jobRepo.findRelated(job, 4);

    return {
      job,
      researchGroups,
      sameOrgJobs,
      similarJobs,
    };
  }

  getCatalogStats(): JobCatalogStats {
    return this.jobRepo.getStats();
  }
}

export const defaultJobsService = new JobsService();
