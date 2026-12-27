// 共享领域模型与数据传输对象定义（docs/design.md §4 契约 22）。
import type { RoboticsMarketDataset, analyzeRoboticsMarket } from '../lib/robotics-market';

export interface Job {
  id: number;
  title: string;
  organization: string;
  province: string;
  city: string;
  location: string;
  org_type: '高校' | '科研院所' | '企业' | '事业单位' | '其他';
  job_type: string;
  original_major_requirements: string;
  platform_disciplines: string[];
  required_skills: string[];
  preferred_skills: string[];
  education: string;
  experience: string;
  salary: string | null;
  description: string;
  responsibilities: string;
  application_info: string;
  published_at: string;
  deadline: string | null;
  source_name: string;
  source_type: '官网' | '政府' | '其他';
  source_url: string;
  fetched_at: string;
  last_verified: string;
  status: '招聘中' | '已截止' | '状态待核实';
  is_demo: boolean;
  recruit_type?: '校招' | '社招';
  verification_level?: '待核实' | '关键字段核验' | '来源核验' | '逐字段核验';
  source_title?: string;
  source_evidence?: string[];
  /** 报名开始日期（YYYY-MM-DD）；缺省表示公告未提供报名开始时间。 */
  application_opens_at?: string;
  /** 平台职能标签，取值限定 JOB_FUNCTIONS 枚举；缺省时读取侧按空数组处理。 */
  job_functions?: string[];
}

export type ApplicationStatus = '招聘中' | '尚未开始' | '已截止' | '状态待核实';

export interface JobFilters {
  region?: string;
  city?: string;
  org_type?: string;
  job_type?: string;
  education?: string;
  primary_discipline?: string;
  secondary_discipline?: string;
  job_function?: string;
  status?: string;
  keyword?: string;
  recent_days?: string;
  /** 为 true 时仅保留当前状态为「招聘中」且截止剩余 0–7 天的记录。 */
  deadline_soon?: boolean;
  sort?: 'newest' | 'verified' | 'deadline';
}

export interface JobSearchQuery extends JobFilters {
  page?: number;
  limit?: number;
}

export interface FacetItem {
  value: string;
  count: number;
}

export interface JobFacets {
  total: number;
  regions: FacetItem[];
  orgTypes: FacetItem[];
  jobFunctions: FacetItem[];
  disciplines: FacetItem[];
  statuses: FacetItem[];
  verificationLevels: FacetItem[];
  deadlineSoonCount: number;
  recent30Count: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface JobCatalogStats {
  total: number;
  verifiedCounts: Record<string, number>;
}

export interface EmployerResearchLink {
  platform: string;
  label: string;
  query: string;
  href: string;
  directHref?: string;
  badge?: string;
}

export interface EmployerResearchGroup {
  id: 'compensation' | 'reputation' | 'interview' | 'background';
  title: string;
  subtitle: string;
  links: EmployerResearchLink[];
}

export interface EmployerProfile {
  name: string;
  orgType: Job['org_type'];
  jobCount: number;
  cities: string[];
  jobs: Job[];
  researchGroups: EmployerResearchGroup[];
}

export interface MarketRoleEmployerNeed {
  orgCategory: string;
  coreFocus: string;
  typicalTitles: string[];
  threshold: string;
  hiringPreference: string;
}

export interface MarketRoleInsight {
  id: 'project-management' | 'product-manager' | 'ai-for-science';
  name: string;
  tagline: string;
  demandSignal: string;
  salaryReference: string;
  educationThreshold: string;
  summary: string;
  trends: string[];
  employerMatrix: MarketRoleEmployerNeed[];
  competencyPillars: Array<{
    title: string;
    detail: string;
  }>;
  toolStack: string[];
  crossDisciplinaryEntry: string[];
  portfolioChecklist: string[];
  riskNotes: string[];
  jobsFilterHref: string;
  sources: Array<{
    title: string;
    publisher: string;
    url: string;
  }>;
  /** 可选站内岗位匹配规则；缺省时由服务层按角色标识应用默认规则。 */
  matcher?: {
    jobFunctions?: string[];
    keywords?: string[];
    disciplines?: string[];
  };
}

export interface MarketRoleLiveStats {
  totalMatched: number;
  openCount: number;
  topCities: FacetItem[];
  orgTypeCounts: FacetItem[];
  sampleJobs: Job[];
}

export interface MarketRoleInsightView extends MarketRoleInsight {
  liveStats: MarketRoleLiveStats;
}

export interface MarketMacroMetric {
  value: string;
  label: string;
  detail: string;
}

export interface MarketMacroReport {
  title: string;
  publisher: string;
  publishedAt: string;
  url: string;
  metrics: MarketMacroMetric[];
}

export type RoboticsMarketSummary = ReturnType<typeof analyzeRoboticsMarket>;

export interface MarketInsightsPayload {
  updatedAt: string;
  macroReport: MarketMacroReport;
  roles: MarketRoleInsightView[];
  roboticsSummary: RoboticsMarketSummary;
}

export type MarketRoboticsDataset = RoboticsMarketDataset;

export interface JobDetailBundle {
  job: Job;
  researchGroups: EmployerResearchGroup[];
  sameOrgJobs: Job[];
  similarJobs: Job[];
}

export type ApiErrorCode =
  | 'E_BAD_REQUEST'
  | 'E_NOT_FOUND'
  | 'E_METHOD_NOT_ALLOWED'
  | 'E_INTERNAL';

export interface ApiErrorBody {
  code: ApiErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

export interface ApiMeta {
  timestamp: string;
  apiVersion: 'v1';
}

export type ApiEnvelope<T> =
  | {
      ok: true;
      data: T;
      error: null;
      meta: ApiMeta;
    }
  | {
      ok: false;
      data: null;
      error: ApiErrorBody;
      meta: ApiMeta;
    };
