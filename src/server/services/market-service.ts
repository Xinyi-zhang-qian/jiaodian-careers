// 市场洞察应用服务：汇总宏观报告、机器人样本分析与核心角色站内实时统计（docs/modules/platform-arch_interaction.md §4）。
import type { JobRepository, MarketRepository } from '../../domain/repositories';
import type {
  FacetItem,
  Job,
  MarketInsightsPayload,
  MarketRoleInsight,
  MarketRoleInsightView,
} from '../../domain/types';
import { normalizeCity, normalizeSearchText } from '../../domain/taxonomy';
import { applicationStatus } from '../../lib/data';
import { analyzeRoboticsMarket } from '../../lib/robotics-market';
import { defaultJobRepository } from '../../repositories/static-job-repository';
import { defaultMarketRepository } from '../../repositories/market-repository';

const DEFAULT_ROLE_MATCHERS: Record<
  MarketRoleInsight['id'],
  { jobFunctions: string[]; keywords: string[]; disciplines?: string[] }
> = {
  'project-management': {
    jobFunctions: ['项目管理'],
    keywords: ['项目经理', '项目管理', '科研项目', 'pmo'],
  },
  'product-manager': {
    jobFunctions: ['产品经理'],
    keywords: ['产品经理', 'ai产品', '策略产品', '数据产品'],
  },
  'ai-for-science': {
    jobFunctions: [],
    keywords: ['ai for science', 'ai4s', '科学智能', '科学计算', '计算生物', '生物信息', '材料计算'],
    disciplines: ['医学／生命科学×计算机', '工程×材料／能源'],
  },
};

function countFacets(values: string[], maxItems?: number): FacetItem[] {
  const counter = new Map<string, number>();
  for (const val of values) {
    if (!val) continue;
    counter.set(val, (counter.get(val) ?? 0) + 1);
  }
  const sorted = [...counter.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'zh-CN'));
  return typeof maxItems === 'number' ? sorted.slice(0, maxItems) : sorted;
}

function jobMatchesRole(job: Job, insight: MarketRoleInsight): boolean {
  const rule = insight.matcher ?? DEFAULT_ROLE_MATCHERS[insight.id];
  if (!rule) return false;

  if (rule.jobFunctions?.length && job.job_functions?.some((fn) => rule.jobFunctions!.includes(fn))) {
    return true;
  }

  if (rule.disciplines?.length && job.platform_disciplines.some((d) => rule.disciplines!.includes(d))) {
    return true;
  }

  if (rule.keywords?.length) {
    const haystack = normalizeSearchText(
      [
        job.title,
        job.original_major_requirements,
        job.description,
        job.responsibilities,
        ...job.required_skills,
        ...job.preferred_skills,
        ...job.platform_disciplines,
      ].join(' '),
    );
    if (rule.keywords.some((kw) => haystack.includes(normalizeSearchText(kw)))) {
      return true;
    }
  }

  return false;
}

export class MarketService {
  private readonly marketRepo: MarketRepository;
  private readonly jobRepo: JobRepository;

  constructor(
    marketRepo: MarketRepository = defaultMarketRepository,
    jobRepo: JobRepository = defaultJobRepository,
  ) {
    this.marketRepo = marketRepo;
    this.jobRepo = jobRepo;
  }

  getRoleInsights(today: Date = new Date()): MarketRoleInsightView[] {
    const allJobs = this.jobRepo.findAll();
    const roleInsights = this.marketRepo.getRoleInsights();

    return roleInsights.map((insight) => {
      const matched = allJobs.filter((job) => jobMatchesRole(job, insight));
      const openJobs = matched.filter((job) => applicationStatus(job, today) === '招聘中');
      const sortedSamples = [...matched].sort((a, b) => {
        const openDiff =
          Number(applicationStatus(b, today) === '招聘中') - Number(applicationStatus(a, today) === '招聘中');
        if (openDiff !== 0) return openDiff;
        return b.published_at.localeCompare(a.published_at) || a.id - b.id;
      });

      const citySource = openJobs.length > 0 ? openJobs : matched;

      return {
        ...insight,
        liveStats: {
          totalMatched: matched.length,
          openCount: openJobs.length,
          topCities: countFacets(
            citySource.map((job) => (job.city ? normalizeCity(job.city) : '')),
            6,
          ),
          orgTypeCounts: countFacets(matched.map((job) => job.org_type)),
          sampleJobs: sortedSamples.slice(0, 4),
        },
      };
    });
  }

  getMarketInsights(today: Date = new Date()): MarketInsightsPayload {
    const macroReport = this.marketRepo.getMacroReport();
    const roboticsDataset = this.marketRepo.getRoboticsDataset();
    const roboticsSummary = analyzeRoboticsMarket(roboticsDataset.jobs);
    const roles = this.getRoleInsights(today);

    return {
      updatedAt: roboticsDataset.generatedAt || macroReport.publishedAt,
      macroReport,
      roles,
      roboticsSummary,
    };
  }
}

export const defaultMarketService = new MarketService();
