// 无第三方框架依赖的 REST HTTP 路由调度器（docs/interaction.md §3、§10 与 docs/modules/platform-arch_interaction.md §6）。
import type { ApiEnvelope, ApiErrorCode, JobSearchQuery } from '../../domain/types';
import type { Profile } from '../../lib/match';
import { defaultJobsService, type JobsService } from '../services/jobs-service';
import { defaultEmployersService, type EmployersService } from '../services/employers-service';
import { defaultMarketService, type MarketService } from '../services/market-service';
import { defaultMatchService, type MatchFilters, type MatchService } from '../services/match-service';
import { defaultAnalyticsService, type AnalyticsService } from '../services/analytics-service';

export interface ApiHttpRequest {
  method: string;
  url: string;
  bodyText?: string;
  today?: Date;
}

export interface ApiHttpResponse {
  status: number;
  headers: Record<string, string>;
  body: ApiEnvelope<unknown> | null;
}

export interface ApiRouterDeps {
  jobsService: JobsService;
  employersService: EmployersService;
  marketService: MarketService;
  matchService: MatchService;
  analyticsService?: AnalyticsService;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept',
};

const JSON_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  ...CORS_HEADERS,
};

function makeMeta() {
  return {
    timestamp: new Date().toISOString(),
    apiVersion: 'v1' as const,
  };
}

function okResponse<T>(data: T): ApiHttpResponse {
  return {
    status: 200,
    headers: { ...JSON_HEADERS },
    body: {
      ok: true,
      data,
      error: null,
      meta: makeMeta(),
    },
  };
}

function errorResponse(
  status: number,
  code: ApiErrorCode,
  message: string,
  details?: Record<string, unknown>,
): ApiHttpResponse {
  return {
    status,
    headers: { ...JSON_HEADERS },
    body: {
      ok: false,
      data: null,
      error: details ? { code, message, details } : { code, message },
      meta: makeMeta(),
    },
  };
}

function parseBoolFlag(value: string | null): boolean {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return normalized === '1' || normalized === 'true';
}

function parseJobQueryParams(
  params: URLSearchParams,
): { ok: true; query: JobSearchQuery; includeFacets: boolean } | { ok: false; response: ApiHttpResponse } {
  const query: JobSearchQuery = {};

  const assignStr = (targetKey: keyof JobSearchQuery, ...paramKeys: string[]) => {
    for (const key of paramKeys) {
      const val = params.get(key);
      if (val && val.trim()) {
        (query as Record<string, unknown>)[targetKey] = val.trim();
        return;
      }
    }
  };

  assignStr('keyword', 'q', 'keyword');
  assignStr('region', 'region');
  assignStr('city', 'city');
  assignStr('org_type', 'org_type');
  assignStr('job_type', 'job_type');
  assignStr('education', 'education');
  assignStr('primary_discipline', 'discipline', 'primary_discipline');
  assignStr('secondary_discipline', 'secondary_discipline');
  assignStr('job_function', 'function', 'job_function');
  assignStr('status', 'status');
  assignStr('recent_days', 'recent', 'recent_days');

  if (parseBoolFlag(params.get('deadline_soon'))) {
    query.deadline_soon = true;
  }

  const sort = params.get('sort')?.trim();
  if (sort === 'newest' || sort === 'verified' || sort === 'deadline') {
    query.sort = sort;
  }

  const pageRaw = params.get('page');
  if (pageRaw !== null && pageRaw.trim() !== '') {
    if (!/^[1-9]\d*$/.test(pageRaw.trim())) {
      return {
        ok: false,
        response: errorResponse(400, 'E_BAD_REQUEST', '参数 page 必须为正整数。', { page: pageRaw }),
      };
    }
    query.page = Number(pageRaw.trim());
  }

  const limitRaw = params.get('limit');
  if (limitRaw !== null && limitRaw.trim() !== '') {
    if (!/^[1-9]\d*$/.test(limitRaw.trim())) {
      return {
        ok: false,
        response: errorResponse(400, 'E_BAD_REQUEST', '参数 limit 必须为 1 到 100 之间的整数。', { limit: limitRaw }),
      };
    }
    const parsedLimit = Number(limitRaw.trim());
    if (parsedLimit > 100) {
      return {
        ok: false,
        response: errorResponse(400, 'E_BAD_REQUEST', '参数 limit 超出允许范围（1–100）。', { limit: parsedLimit }),
      };
    }
    query.limit = parsedLimit;
  }

  return {
    ok: true,
    query,
    includeFacets: parseBoolFlag(params.get('include_facets')),
  };
}

function isValidProfile(value: unknown): value is Profile {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  if (!Array.isArray(candidate.education) || !Array.isArray(candidate.work) || !Array.isArray(candidate.skills)) {
    return false;
  }
  const eduValid = candidate.education.every(
    (entry) =>
      entry &&
      typeof entry === 'object' &&
      typeof (entry as Record<string, unknown>).stage === 'string' &&
      typeof (entry as Record<string, unknown>).major === 'string',
  );
  const workValid = candidate.work.every(
    (entry) =>
      entry &&
      typeof entry === 'object' &&
      typeof (entry as Record<string, unknown>).title === 'string',
  );
  const skillsValid = candidate.skills.every((skill) => typeof skill === 'string');
  return eduValid && workValid && skillsValid;
}

const defaultDeps: ApiRouterDeps = {
  jobsService: defaultJobsService,
  employersService: defaultEmployersService,
  marketService: defaultMarketService,
  matchService: defaultMatchService,
  analyticsService: defaultAnalyticsService,
};

export function handleApiRequest(
  input: ApiHttpRequest,
  deps: ApiRouterDeps = defaultDeps,
): ApiHttpResponse {
  try {
    const method = (input.method || 'GET').toUpperCase();
    const parsedUrl = new URL(input.url || '/', 'http://127.0.0.1');
    const pathname = parsedUrl.pathname.replace(/\/+$/, '') || '/';
    const today = input.today ?? new Date();

    if (method === 'OPTIONS') {
      return {
        status: 204,
        headers: { ...CORS_HEADERS },
        body: null,
      };
    }

    // 1. GET /api/v1/health
    if (pathname === '/api/v1/health') {
      if (method !== 'GET') {
        return errorResponse(405, 'E_METHOD_NOT_ALLOWED', '该接口仅支持 GET 请求。', { method });
      }
      const stats = deps.jobsService.getCatalogStats();
      return okResponse({
        status: 'ok',
        catalogCount: stats.total,
        verifiedCounts: stats.verifiedCounts,
        apiVersion: 'v1',
      });
    }

    // 2. GET /api/v1/jobs/facets
    if (pathname === '/api/v1/jobs/facets') {
      if (method !== 'GET') {
        return errorResponse(405, 'E_METHOD_NOT_ALLOWED', '该接口仅支持 GET 请求。', { method });
      }
      const parsed = parseJobQueryParams(parsedUrl.searchParams);
      if (!parsed.ok) return parsed.response;
      return okResponse(deps.jobsService.getJobFacets(parsed.query, today));
    }

    // 3. GET /api/v1/jobs
    if (pathname === '/api/v1/jobs') {
      if (method !== 'GET') {
        return errorResponse(405, 'E_METHOD_NOT_ALLOWED', '该接口仅支持 GET 请求。', { method });
      }
      const parsed = parseJobQueryParams(parsedUrl.searchParams);
      if (!parsed.ok) return parsed.response;
      return okResponse(
        deps.jobsService.searchJobs(parsed.query, {
          includeFacets: parsed.includeFacets,
          today,
        }),
      );
    }

    // 4. GET /api/v1/jobs/:id
    const jobIdMatch = pathname.match(/^\/api\/v1\/jobs\/([^/]+)$/);
    if (jobIdMatch) {
      if (method !== 'GET') {
        return errorResponse(405, 'E_METHOD_NOT_ALLOWED', '该接口仅支持 GET 请求。', { method });
      }
      const rawId = jobIdMatch[1];
      if (!/^[1-9]\d*$/.test(rawId)) {
        return errorResponse(400, 'E_BAD_REQUEST', '岗位 ID 必须为正整数。', { id: rawId });
      }
      const bundle = deps.jobsService.getJobDetail(Number(rawId));
      if (!bundle) {
        return errorResponse(404, 'E_NOT_FOUND', `未找到编号为 ${rawId} 的岗位记录。`, { id: Number(rawId) });
      }
      return okResponse(bundle);
    }

    // 5. GET /api/v1/employers/:name
    const employerMatch = pathname.match(/^\/api\/v1\/employers\/([^/]+)$/);
    if (employerMatch) {
      if (method !== 'GET') {
        return errorResponse(405, 'E_METHOD_NOT_ALLOWED', '该接口仅支持 GET 请求。', { method });
      }
      let decodedName = '';
      try {
        decodedName = decodeURIComponent(employerMatch[1]).trim();
      } catch {
        return errorResponse(400, 'E_BAD_REQUEST', '单位名称的 URL 编码格式非法。');
      }
      if (!decodedName) {
        return errorResponse(400, 'E_BAD_REQUEST', '单位名称不能为空。');
      }
      const profile = deps.employersService.getEmployerProfile(decodedName);
      if (!profile) {
        return errorResponse(404, 'E_NOT_FOUND', `站内未找到单位「${decodedName}」的招聘记录。`, {
          name: decodedName,
        });
      }
      return okResponse(profile);
    }

    // 6. GET /api/v1/market/insights
    if (pathname === '/api/v1/market/insights') {
      if (method !== 'GET') {
        return errorResponse(405, 'E_METHOD_NOT_ALLOWED', '该接口仅支持 GET 请求。', { method });
      }
      return okResponse(deps.marketService.getMarketInsights(today));
    }

    // 7. POST /api/v1/match
    if (pathname === '/api/v1/match') {
      if (method !== 'POST') {
        return errorResponse(405, 'E_METHOD_NOT_ALLOWED', '该接口仅支持 POST 请求。', { method });
      }
      if (!input.bodyText || !input.bodyText.trim()) {
        return errorResponse(400, 'E_BAD_REQUEST', '请求体不能为空，请提交包含 profile 字段的 JSON 对象。');
      }
      let payload: unknown;
      try {
        payload = JSON.parse(input.bodyText);
      } catch {
        return errorResponse(400, 'E_BAD_REQUEST', '请求体不是合法的 JSON 格式。');
      }
      if (!payload || typeof payload !== 'object') {
        return errorResponse(400, 'E_BAD_REQUEST', '请求体必须为 JSON 对象。');
      }
      const bodyObj = payload as Record<string, unknown>;
      if (!isValidProfile(bodyObj.profile)) {
        return errorResponse(
          400,
          'E_BAD_REQUEST',
          'profile 字段格式非法，必须包含 education、work、skills 三个合法数组。',
        );
      }

      const rawFilters = bodyObj.filters;
      const filters: MatchFilters = {};
      if (rawFilters && typeof rawFilters === 'object') {
        const f = rawFilters as Record<string, unknown>;
        if (typeof f.region === 'string' && f.region.trim()) filters.region = f.region.trim();
        if (typeof f.org_type === 'string' && f.org_type.trim()) filters.org_type = f.org_type.trim();
      }

      return okResponse(deps.matchService.match(bodyObj.profile, filters, today));
    }

    // 8. GET /api/v1/analytics/stats
    if (pathname === '/api/v1/analytics/stats') {
      if (method !== 'GET') {
        return errorResponse(405, 'E_METHOD_NOT_ALLOWED', '该接口仅支持 GET 请求。', { method });
      }
      const analytics = deps.analyticsService ?? defaultAnalyticsService;
      return okResponse(analytics.getStats(today));
    }

    // 9. POST /api/v1/analytics/visit
    if (pathname === '/api/v1/analytics/visit') {
      if (method !== 'POST') {
        return errorResponse(405, 'E_METHOD_NOT_ALLOWED', '该接口仅支持 POST 请求。', { method });
      }
      if (!input.bodyText || !input.bodyText.trim()) {
        return errorResponse(400, 'E_BAD_REQUEST', '请求体不能为空，请提供 visitorId。');
      }
      let payload: unknown;
      try {
        payload = JSON.parse(input.bodyText);
      } catch {
        return errorResponse(400, 'E_BAD_REQUEST', '请求体不是合法的 JSON 格式。');
      }
      if (!payload || typeof payload !== 'object') {
        return errorResponse(400, 'E_BAD_REQUEST', '请求体必须为 JSON 对象。');
      }
      const bodyObj = payload as Record<string, unknown>;
      if (typeof bodyObj.visitorId !== 'string' || !bodyObj.visitorId.trim()) {
        return errorResponse(400, 'E_BAD_REQUEST', 'visitorId 必须为非空字符串。');
      }
      const visitPath = typeof bodyObj.path === 'string' ? bodyObj.path : '/';
      const analytics = deps.analyticsService ?? defaultAnalyticsService;
      return okResponse(analytics.recordVisit({ visitorId: bodyObj.visitorId, path: visitPath }, today));
    }

    return errorResponse(404, 'E_NOT_FOUND', `未找到接口路径：${pathname}`, { pathname });
  } catch {
    return errorResponse(500, 'E_INTERNAL', '服务器内部错误，请稍后重试。');
  }
}
