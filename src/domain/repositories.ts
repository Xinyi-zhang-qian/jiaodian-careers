// 仓储端口接口定义（docs/design.md §4 契约 22），用于解耦业务服务与底层存储介质。
import type {
  EmployerProfile,
  EmployerResearchGroup,
  Job,
  JobCatalogStats,
  JobFacets,
  JobSearchQuery,
  MarketMacroReport,
  MarketRoboticsDataset,
  MarketRoleInsight,
  PaginatedResult,
} from './types';

export interface JobRepository {
  findAll(): Job[];
  findById(id: number): Job | null;
  search(query?: JobSearchQuery, today?: Date): PaginatedResult<Job>;
  getFacets(query?: JobSearchQuery, today?: Date): JobFacets;
  findByOrganization(organization: string): Job[];
  findRelated(job: Job, limit?: number): { sameOrgJobs: Job[]; similarJobs: Job[] };
  getStats(): JobCatalogStats;
}

export interface EmployerRepository {
  findByName(name: string): EmployerProfile | null;
  getResearchGroups(job: Pick<Job, 'organization' | 'title' | 'org_type' | 'city'>): EmployerResearchGroup[];
}

export interface MarketRepository {
  getMacroReport(): MarketMacroReport;
  getRoboticsDataset(): MarketRoboticsDataset;
  getRoleInsights(): MarketRoleInsight[];
}
