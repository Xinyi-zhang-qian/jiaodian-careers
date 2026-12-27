// 个人画像匹配应用服务：按可选地区和单位类型过滤后调用匹配引擎（docs/modules/platform-arch_interaction.md §5）。
import type { JobRepository } from '../../domain/repositories';
import { filterJobs } from '../../lib/data';
import { matchProfile, type MatchResult, type Profile } from '../../lib/match';
import { defaultJobRepository } from '../../repositories/static-job-repository';

export interface MatchFilters {
  region?: string;
  org_type?: string;
}

export interface MatchResponse {
  total: number;
  results: MatchResult[];
}

export class MatchService {
  private readonly jobRepo: JobRepository;

  constructor(jobRepo: JobRepository = defaultJobRepository) {
    this.jobRepo = jobRepo;
  }

  match(profile: Profile, filters: MatchFilters = {}, today: Date = new Date()): MatchResponse {
    const candidates = filterJobs(
      this.jobRepo.findAll(),
      {
        region: filters.region,
        org_type: filters.org_type,
      },
      today,
    );
    const results = matchProfile(profile, candidates);
    return {
      total: results.length,
      results,
    };
  }
}

export const defaultMatchService = new MatchService();
