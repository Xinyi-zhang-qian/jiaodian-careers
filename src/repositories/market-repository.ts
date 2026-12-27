// 市场洞察静态仓储适配器（docs/modules/platform-arch_interaction.md §4）。
import type { MarketRepository } from '../domain/repositories';
import type {
  MarketMacroReport,
  MarketRoboticsDataset,
  MarketRoleInsight,
} from '../domain/types';
import { marketReport } from '../data/platform-sources';
import roboticsMarketData from '../data/generated/robotics-market.json';

let registeredRoleInsights: MarketRoleInsight[] = [];

/**
 * 为 market-insights 模块预留的默认角色需求分析数据挂接点：
 * 在合并接入 src/data/market-role-insights.ts 后，可直接注册或通过构造函数注入，
 * 避免未合并分支间的硬导入耦合。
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
