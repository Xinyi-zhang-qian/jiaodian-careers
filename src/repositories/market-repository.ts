// 市场洞察静态仓储适配器（docs/modules/platform-arch_interaction.md §4）。
import type { MarketRepository } from '../domain/repositories';
import type {
  MarketMacroReport,
  MarketRoboticsDataset,
  MarketRoleInsight,
} from '../domain/types';
import { marketReport } from '../data/platform-sources';
import roboticsMarketData from '../data/generated/robotics-market.json';
import { MARKET_ROLE_INSIGHTS } from '../data/market-role-insights';

const DEFAULT_ADAPTED_ROLE_INSIGHTS: MarketRoleInsight[] = MARKET_ROLE_INSIGHTS.map((item) => ({
  id: item.id,
  name: item.name,
  tagline: item.tagline,
  demandSignal: item.demandSignal,
  salaryReference: item.salaryReference,
  educationThreshold: item.educationThreshold,
  summary: item.summary,
  trends: item.trends,
  employerMatrix: item.employerMatrix.map((row) => ({
    orgCategory: row.orgCategory,
    coreFocus: row.coreRequirements,
    typicalTitles: row.typicalRoles.split(/[、/]/).map((s) => s.trim()).filter(Boolean),
    threshold: row.compensationAndStability,
    hiringPreference: row.hiringPreference,
  })),
  competencyPillars: item.competencyPillars.map((pillar) => ({
    title: pillar.title,
    detail: pillar.description,
  })),
  toolStack: item.toolStack,
  crossDisciplinaryEntry: item.crossDisciplinaryEntry,
  portfolioChecklist: item.portfolioChecklist,
  riskNotes: item.riskNotes,
  jobsFilterHref: item.jobsFilterHref,
  sources: item.sources.map((src) => ({
    title: src.title,
    publisher: src.publisher,
    url: src.url,
  })),
}));

let registeredRoleInsights: MarketRoleInsight[] = [...DEFAULT_ADAPTED_ROLE_INSIGHTS];

/**
 * 允许测试或扩展模块覆盖默认角色需求分析数据。
 */
export function registerDefaultMarketRoleInsights(insights: readonly MarketRoleInsight[]): void {
  registeredRoleInsights = [...insights];
}

export interface StaticMarketRepositoryOptions {
  macroReport?: MarketMacroReport;
  roboticsDataset?: MarketRoboticsDataset;
  roleInsights?: readonly MarketRoleInsight[];
}

export class StaticMarketRepository implements MarketRepository {
  private readonly macroReport: MarketMacroReport;
  private readonly roboticsDataset: MarketRoboticsDataset;
  private readonly explicitRoleInsights?: MarketRoleInsight[];

  constructor(options: StaticMarketRepositoryOptions = {}) {
    this.macroReport = options.macroReport ?? marketReport;
    this.roboticsDataset = options.roboticsDataset ?? (roboticsMarketData as MarketRoboticsDataset);
    this.explicitRoleInsights = options.roleInsights ? [...options.roleInsights] : undefined;
  }

  getMacroReport(): MarketMacroReport {
    return this.macroReport;
  }

  getRoboticsDataset(): MarketRoboticsDataset {
    return this.roboticsDataset;
  }

  getRoleInsights(): MarketRoleInsight[] {
    return [...(this.explicitRoleInsights ?? registeredRoleInsights)];
  }
}

export const defaultMarketRepository = new StaticMarketRepository();
