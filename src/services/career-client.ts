// 前端统一数据访问门面：支持静态直调（默认，兼容静态导出）与独立后端 API 异步调用双模式（docs/design.md §4 契约 24）。
import type {
  ApiEnvelope,
  EmployerProfile,
  JobDetailBundle,
  JobFacets,
  JobSearchQuery,
  MarketInsightsPayload,
} from '../domain/types';
import type { Profile } from '../lib/match';
import { defaultJobsService, type JobsService, type SearchJobsResult } from '../server/services/jobs-service';
import { defaultEmployersService, type EmployersService } from '../server/services/employers-service';
import { defaultMarketService, type MarketService } from '../server/services/market-service';
import {
  defaultMatchService,
  type MatchFilters,
  type MatchResponse,
  type MatchService,
} from '../server/services/match-service';

export interface HealthPayload {
  status: 'ok';
  catalogCount: number;
  verifiedCounts: Record<string, number>;
  apiVersion: 'v1';
}

export interface CareerClientServices {
  jobsService: JobsService;
  employersService: EmployersService;
  marketService: MarketService;
  matchService: MatchService;
}

export interface CareerClientOptions {
  apiBaseUrl?: string;
  fetchImpl?: typeof fetch;
  services?: Partial<CareerClientServices>;
}

function buildJobsQueryString(query: JobSearchQuery & { includeFacets?: boolean } = {}): string {
  const params = new URLSearchParams();
  if (query.keyword) params.set('q', query.keyword);
  if (query.region) params.set('region', query.region);
  if (query.city) params.set('city', query.city);
  if (query.org_type) params.set('org_type', query.org_type);
  if (query.job_type) params.set('job_type', query.job_type);
  if (query.education) params.set('education', query.education);
  if (query.primary_discipline) params.set('discipline', query.primary_discipline);
  if (query.secondary_discipline) params.set('secondary_discipline', query.secondary_discipline);
  if (query.job_function) params.set('function', query.job_function);
  if (query.status) params.set('status', query.status);
  if (query.recent_days) params.set('recent', query.recent_days);
  if (query.deadline_soon) params.set('deadline_soon', '1');
  if (query.sort) params.set('sort', query.sort);
  if (typeof query.page === 'number') params.set('page', String(query.page));
  if (typeof query.limit === 'number') params.set('limit', String(query.limit));
  if (query.includeFacets) params.set('include_facets', '1');
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

async function unwrapEnvelope<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok || !payload.ok) {
    const code = !payload.ok && payload.error ? payload.error.code : `HTTP_${response.status}`;
    const message = !payload.ok && payload.error ? payload.error.message : `请求失败（状态码 ${response.status}）`;
    throw new Error(`${code}: ${message}`);
  }
  return payload.data;
}

export function createCareerClient(options: CareerClientOptions = {}) {
  const baseUrl = (options.apiBaseUrl ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
  const fetchFn = options.fetchImpl ?? globalThis.fetch;

  const services: CareerClientServices = {
    jobsService: options.services?.jobsService ?? defaultJobsService,
    employersService: options.services?.employersService ?? defaultEmployersService,
    marketService: options.services?.marketService ?? defaultMarketService,
    matchService: options.services?.matchService ?? defaultMatchService,
  };

  async function requestJson<T>(endpoint: string, init?: RequestInit): Promise<T> {
    if (!fetchFn) {
      throw new Error('当前运行环境缺少 fetch 实现，无法发起远程 API 请求。');
    }
    const response = await fetchFn(`${baseUrl}${endpoint}`, init);
    return unwrapEnvelope<T>(response);
  }

  return {
    mode: baseUrl ? ('api' as const) : ('static' as const),

    // —— 同步静态方法（供静态导出与服务端预渲染直接调用） ——
    getHealthSync(): HealthPayload {
      const stats = services.jobsService.getCatalogStats();
      return {
        status: 'ok',
        catalogCount: stats.total,
        verifiedCounts: stats.verifiedCounts,
        apiVersion: 'v1',
      };
    },

    searchJobsSync(
      query: JobSearchQuery & { includeFacets?: boolean } = {},
      today?: Date,
    ): SearchJobsResult {
      return services.jobsService.searchJobs(query, {
        includeFacets: query.includeFacets,
        today,
      });
    },

    getJobFacetsSync(query: JobSearchQuery = {}, today?: Date): JobFacets {
      return services.jobsService.getJobFacets(query, today);
    },

    getJobDetailSync(id: number): JobDetailBundle | null {
      return services.jobsService.getJobDetail(id);
    },

    getEmployerProfileSync(name: string): EmployerProfile | null {
      return services.employersService.getEmployerProfile(name);
    },

    getMarketInsightsSync(today?: Date): MarketInsightsPayload {
      return services.marketService.getMarketInsights(today);
    },

    matchProfileSync(profile: Profile, filters?: MatchFilters, today?: Date): MatchResponse {
      return services.matchService.match(profile, filters, today);
    },

    // —— 异步双模式方法（配置 NEXT_PUBLIC_API_BASE_URL 时走 HTTP REST，否则本地直调） ——
    async getHealth(): Promise<HealthPayload> {
      if (baseUrl) {
        return requestJson<HealthPayload>('/api/v1/health');
      }
      return this.getHealthSync();
    },

    async searchJobs(
      query: JobSearchQuery & { includeFacets?: boolean } = {},
      today?: Date,
    ): Promise<SearchJobsResult> {
      if (baseUrl) {
        return requestJson<SearchJobsResult>(`/api/v1/jobs${buildJobsQueryString(query)}`);
      }
      return this.searchJobsSync(query, today);
    },

    async getJobFacets(query: JobSearchQuery = {}, today?: Date): Promise<JobFacets> {
      if (baseUrl) {
        return requestJson<JobFacets>(`/api/v1/jobs/facets${buildJobsQueryString(query)}`);
      }
      return this.getJobFacetsSync(query, today);
    },

    async getJobDetail(id: number): Promise<JobDetailBundle | null> {
      if (baseUrl) {
        return requestJson<JobDetailBundle>(`/api/v1/jobs/${id}`);
      }
      return this.getJobDetailSync(id);
    },

    async getEmployerProfile(name: string): Promise<EmployerProfile | null> {
      if (baseUrl) {
        return requestJson<EmployerProfile>(`/api/v1/employers/${encodeURIComponent(name)}`);
      }
      return this.getEmployerProfileSync(name);
    },

    async getMarketInsights(today?: Date): Promise<MarketInsightsPayload> {
      if (baseUrl) {
        return requestJson<MarketInsightsPayload>('/api/v1/market/insights');
      }
      return this.getMarketInsightsSync(today);
    },

    async matchProfile(profile: Profile, filters?: MatchFilters, today?: Date): Promise<MatchResponse> {
      if (baseUrl) {
        return requestJson<MatchResponse>('/api/v1/match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profile, filters }),
        });
      }
      return this.matchProfileSync(profile, filters, today);
    },
  };
}

export const careerClient = createCareerClient();
