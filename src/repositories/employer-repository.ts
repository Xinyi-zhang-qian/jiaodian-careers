// 单位聚合与多平台外部调研链接仓储适配器（docs/modules/platform-arch_interaction.md §3）。
import type { EmployerRepository, JobRepository } from '../domain/repositories';
import type {
  EmployerProfile,
  EmployerResearchGroup,
  Job,
} from '../domain/types';
import { normalizeCity } from '../domain/taxonomy';
import { getEmployerResearchGroups } from '../lib/research-links';
import { defaultJobRepository } from './static-job-repository';

export type ResearchGroupsBuilder = (
  job: Pick<Job, 'organization' | 'title' | 'org_type' | 'city'>,
) => EmployerResearchGroup[];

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
    const builder = this.researchGroupsBuilder ?? getEmployerResearchGroups;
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
