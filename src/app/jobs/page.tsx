'use client';

import { useState, useEffect, useRef, useMemo, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Filter, X, Clock, Sparkles } from 'lucide-react';
import { getJobs, getJobFacets, getDistinctCities, normalizeCity } from '@/lib/data';
import {
  buildJobsUrl,
  getSavedJobsListState,
  isJobDetailHref,
  saveJobsListState,
} from '@/lib/jobs-navigation';
import JobCard from '@/components/jobs/job-card';
import { REGIONS, ORG_TYPES, JOB_TYPES, EDUCATION_LEVELS, JOB_STATUSES, DISCIPLINES, JOB_FUNCTIONS } from '@/lib/utils';

interface FilterState {
  q: string;
  region: string;
  city: string;
  org_type: string;
  job_type: string;
  job_function: string;
  education: string;
  discipline: string;
  secondary_discipline: string;
  status: string;
  recent_days: string;
  deadline_soon: boolean;
  sort: 'newest' | 'verified' | 'deadline';
  page: number;
}

const EMPTY_FILTERS: FilterState = {
  q: '',
  region: '',
  city: '',
  org_type: '',
  job_type: '',
  job_function: '',
  education: '',
  discipline: '',
  secondary_discipline: '',
  status: '',
  recent_days: '',
  deadline_soon: false,
  sort: 'newest',
  page: 1,
};

function parseFiltersFromParams(searchParams: ReturnType<typeof useSearchParams>): FilterState {
  const sortParam = searchParams.get('sort');
  const sort: FilterState['sort'] =
    sortParam === 'verified' || sortParam === 'deadline' ? sortParam : 'newest';
  const parsedPage = parseInt(searchParams.get('page') || '1', 10);
  return {
    q: searchParams.get('q') || '',
    region: searchParams.get('region') || '',
    city: searchParams.get('city') || '',
    org_type: searchParams.get('org_type') || '',
    job_type: searchParams.get('job_type') || '',
    job_function: searchParams.get('function') || '',
    education: searchParams.get('education') || '',
    discipline: searchParams.get('discipline') || '',
    secondary_discipline: searchParams.get('secondary_discipline') || '',
    status: searchParams.get('status') || '',
    recent_days: searchParams.get('recent') || '',
    deadline_soon: searchParams.get('deadline_soon') === '1',
    sort,
    page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
  };
}

function buildQueryFromFilters(filters: FilterState): string {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.region) params.set('region', filters.region);
  if (filters.city) params.set('city', filters.city);
  if (filters.org_type) params.set('org_type', filters.org_type);
  if (filters.job_type) params.set('job_type', filters.job_type);
  if (filters.job_function) params.set('function', filters.job_function);
  if (filters.education) params.set('education', filters.education);
  if (filters.discipline) params.set('discipline', filters.discipline);
  if (filters.secondary_discipline) params.set('secondary_discipline', filters.secondary_discipline);
  if (filters.status) params.set('status', filters.status);
  if (filters.recent_days) params.set('recent', filters.recent_days);
  if (filters.deadline_soon) params.set('deadline_soon', '1');
  if (filters.sort !== 'newest') params.set('sort', filters.sort);
  if (filters.page > 1) params.set('page', String(filters.page));
  return params.toString();
}

function filtersEqual(a: FilterState, b: FilterState): boolean {
  return (
    a.q === b.q &&
    a.region === b.region &&
    a.city === b.city &&
    a.org_type === b.org_type &&
    a.job_type === b.job_type &&
    a.job_function === b.job_function &&
    a.education === b.education &&
    a.discipline === b.discipline &&
    a.secondary_discipline === b.secondary_discipline &&
    a.status === b.status &&
    a.recent_days === b.recent_days &&
    a.deadline_soon === b.deadline_soon &&
    a.sort === b.sort &&
    a.page === b.page
  );
}

interface QuickScenario {
  id: string;
  label: string;
  count?: number;
  patch: Partial<FilterState>;
  isActive: (f: FilterState) => boolean;
}

function JobsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [showFilters, setShowFilters] = useState(false);
  const filterToggleRef = useRef<HTMLButtonElement>(null);

  const closeFilters = () => {
    setShowFilters(false);
    requestAnimationFrame(() => filterToggleRef.current?.focus());
  };

  const [filters, setFilters] = useState<FilterState>(() => parseFiltersFromParams(searchParams));
  const searchParamsKey = searchParams.toString();
  const lastSyncedQueryRef = useRef<string>(searchParamsKey);

  // 仅当 URL 由外部变化（如浏览器前进后退或点击标签链接）时同步回本地筛选状态，避免覆盖当前页码。
  useEffect(() => {
    if (searchParamsKey === lastSyncedQueryRef.current) return;
    lastSyncedQueryRef.current = searchParamsKey;
    const incoming = parseFiltersFromParams(searchParams);
    setFilters((prev) => (filtersEqual(prev, incoming) ? prev : incoming));
  }, [searchParams, searchParamsKey]);

  const currentQuery = buildQueryFromFilters(filters);
  const currentUrl = buildJobsUrl(currentQuery);

  // 从岗位详情页返回时恢复离开前的滚动位置；否则记录当前列表 URL，供详情页返回按钮使用。
  useEffect(() => {
    const saved = getSavedJobsListState();
    if (saved?.restoreScroll && saved.url === currentUrl) {
      const targetScrollY = saved.scrollY;
      const frameId = window.requestAnimationFrame(() => {
        const latest = getSavedJobsListState();
        if (!latest?.restoreScroll || latest.url !== currentUrl) return;
        saveJobsListState(currentUrl, targetScrollY, false);
        window.scrollTo({ top: targetScrollY, behavior: 'instant' });
      });
      return () => window.cancelAnimationFrame(frameId);
    }
    saveJobsListState(currentUrl, window.scrollY, false);
  }, [currentUrl]);

  const cities = useMemo(
    () => (filters.region ? getDistinctCities(filters.region) : []),
    [filters.region],
  );
  const effectiveCity =
    filters.city && cities.includes(normalizeCity(filters.city)) ? filters.city : '';

  const commitFilters = (next: FilterState) => {
    setFilters(next);
    const nextQuery = buildQueryFromFilters(next);
    const nextUrl = buildJobsUrl(nextQuery);
    if (nextQuery !== lastSyncedQueryRef.current) {
      lastSyncedQueryRef.current = nextQuery;
      router.replace(nextUrl, { scroll: false });
    }
    saveJobsListState(nextUrl, 0, false);
  };

  const handleListClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    const target = event.target as HTMLElement | null;
    const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
    if (!anchor || anchor.target === '_blank') return;
    if (isJobDetailHref(anchor.getAttribute('href'))) {
      saveJobsListState(currentUrl, window.scrollY, true);
    }
  };

  const facets = useMemo(() => getJobFacets(), []);

  const { jobs, total, totalPages } = getJobs({
    region: filters.region,
    city: effectiveCity,
    org_type: filters.org_type,
    job_type: filters.job_type,
    job_function: filters.job_function,
    education: filters.education,
    primary_discipline: filters.discipline,
    secondary_discipline: filters.secondary_discipline,
    status: filters.status,
    recent_days: filters.recent_days,
    deadline_soon: filters.deadline_soon,
    keyword: filters.q,
    page: filters.page,
    sort: filters.sort,
  });

  const updateFilter = (key: keyof FilterState, value: string | boolean) => {
    const next = { ...filters, [key]: value, page: 1 };
    if (key === 'region') next.city = '';
    commitFilters(next);
  };

  const setPage = (page: number) => {
    commitFilters({ ...filters, page });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearFilters = () => {
    commitFilters({ ...EMPTY_FILTERS });
  };

  const hasActiveFilters = Boolean(
    filters.region ||
      filters.city ||
      filters.org_type ||
      filters.job_type ||
      filters.job_function ||
      filters.education ||
      filters.discipline ||
      filters.secondary_discipline ||
      filters.status ||
      filters.recent_days ||
      filters.deadline_soon ||
      filters.q
  );

  // 快捷场景标签栏（docs/interaction.md §6）
  const quickScenarios: QuickScenario[] = [
    {
      id: 'all',
      label: '全部',
      patch: {},
      isActive: () => !hasActiveFilters,
    },
    {
      id: 'recruiting',
      label: '正在招聘',
      count: facets.statuses['招聘中'] ?? 0,
      patch: { status: '招聘中' },
      isActive: (f) => f.status === '招聘中' && !f.deadline_soon && !f.org_type && !f.discipline && !f.q && !f.recent_days,
    },
    {
      id: 'deadline-soon',
      label: '即将截止',
      count: facets.deadlineSoonCount,
      patch: { deadline_soon: true, sort: 'deadline' },
      isActive: (f) => f.deadline_soon,
    },
    {
      id: 'recent',
      label: '最近新增',
      count: facets.recent30Count,
      patch: { recent_days: '30' },
      isActive: (f) => f.recent_days === '30' && !f.deadline_soon && !f.org_type && !f.discipline && !f.q,
    },
    {
      id: 'academia',
      label: '高校与科研',
      count: facets.orgTypes['高校'] ?? 0,
      patch: { org_type: '高校' },
      isActive: (f) => f.org_type === '高校' && !f.discipline && !f.q,
    },
    {
      id: 'public-sector',
      label: '事业单位',
      count: facets.orgTypes['事业单位'] ?? 0,
      patch: { org_type: '事业单位' },
      isActive: (f) => f.org_type === '事业单位' && !f.discipline && !f.q,
    },
    {
      id: 'philosophy',
      label: '哲学与文科',
      count: facets.disciplines['哲学×社会科学'] ?? 0,
      patch: { discipline: '哲学×社会科学' },
      isActive: (f) => f.discipline === '哲学×社会科学',
    },
    {
      id: 'linguistics',
      label: '语言学',
      patch: { q: '语言学' },
      isActive: (f) => f.q === '语言学',
    },
  ];

  const handleScenarioClick = (scenario: QuickScenario) => {
    if (scenario.id === 'all' || scenario.isActive(filters)) {
      clearFilters();
      return;
    }
    commitFilters({ ...EMPTY_FILTERS, ...scenario.patch, page: 1 });
  };

  // 已选条件胶囊清单
  const activeChips: Array<{ key: keyof FilterState; label: string; value: string }> = [];
  if (filters.q) activeChips.push({ key: 'q', label: '关键词', value: filters.q });
  if (filters.region) activeChips.push({ key: 'region', label: '地区', value: filters.region });
  if (filters.city) activeChips.push({ key: 'city', label: '城市', value: filters.city });
  if (filters.org_type) activeChips.push({ key: 'org_type', label: '单位类型', value: filters.org_type });
  if (filters.job_type) activeChips.push({ key: 'job_type', label: '岗位类型', value: filters.job_type });
  if (filters.job_function) activeChips.push({ key: 'job_function', label: '岗位职能', value: filters.job_function });
  if (filters.education) activeChips.push({ key: 'education', label: '学历', value: filters.education });
  if (filters.discipline) activeChips.push({ key: 'discipline', label: '主学科', value: filters.discipline });
  if (filters.secondary_discipline) activeChips.push({ key: 'secondary_discipline', label: '第二学科/技能', value: filters.secondary_discipline });
  if (filters.status) activeChips.push({ key: 'status', label: '招聘状态', value: filters.status });
  if (filters.recent_days) activeChips.push({ key: 'recent_days', label: '新增时间', value: `最近 ${filters.recent_days} 天` });
  if (filters.deadline_soon) activeChips.push({ key: 'deadline_soon', label: '截止提醒', value: '7 天内即将截止' });

  const removeChip = (key: keyof FilterState) => {
    if (key === 'deadline_soon') {
      updateFilter('deadline_soon', false);
    } else {
      updateFilter(key, '');
    }
  };

  return (
    <div>
      {/* Mobile filter toggle */}
      <div className="lg:hidden mb-4">
        <button
          ref={filterToggleRef}
          onClick={() => setShowFilters(!showFilters)}
          aria-expanded={showFilters}
          aria-controls="job-filters"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-surface text-text-secondary"
        >
          <Filter className="w-4 h-4" />
          筛选条件
          {hasActiveFilters && <span className="w-2 h-2 rounded-full bg-brand" />}
        </button>
      </div>

      <div className="flex gap-6">
        {/* Filter Sidebar */}
        <aside id="job-filters" className={`flex-shrink-0 ${showFilters ? 'fixed inset-0 z-30 overflow-y-auto bg-background p-4' : 'hidden'} lg:static lg:block lg:w-[270px] lg:overflow-visible lg:bg-transparent lg:p-0`}>
          <div className="min-h-full p-5 rounded-2xl border border-border bg-surface space-y-5 lg:min-h-0 lg:sticky lg:top-8">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-text-primary">筛选</h3>
              {hasActiveFilters && (
                <button onClick={clearFilters} className="text-xs text-brand hover:text-brand-dark">
                  清除
                </button>
              )}
            </div>

            <div className="flex gap-2 lg:hidden">
              <button type="button" onClick={closeFilters} className="flex-1 rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white">查看结果</button>
              <button type="button" onClick={clearFilters} className="rounded-lg border border-border px-3 py-2 text-sm text-text-secondary">重置</button>
            </div>

            {/* Keyword */}
            <FilterGroup label="关键词">
              <input
                aria-label="关键词"
                type="text"
                value={filters.q}
                onChange={(e) => updateFilter('q', e.target.value)}
                placeholder="岗位、专业、技能或单位"
                className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </FilterGroup>

            {/* 即将截止勾选框 */}
            <label className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/60 px-3 py-2.5 text-xs text-text-primary cursor-pointer hover:border-brand/50 transition-colors">
              <span className="flex items-center gap-1.5 min-w-0">
                <input
                  type="checkbox"
                  checked={filters.deadline_soon}
                  onChange={(e) => updateFilter('deadline_soon', e.target.checked)}
                  className="h-4 w-4 shrink-0 rounded border-border accent-brand"
                />
                <span className="flex items-center gap-1 font-medium whitespace-nowrap">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-red-600" />
                  仅看 7 天内即将截止
                </span>
              </span>
              <span className="shrink-0 rounded bg-surface px-1.5 py-0.5 text-xs text-text-secondary border border-border">
                {facets.deadlineSoonCount}
              </span>
            </label>

            {/* Region */}
            <FilterGroup label="地区">
              <select
                aria-label="地区"
                value={filters.region}
                onChange={(e) => updateFilter('region', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand bg-surface"
              >
                <option value="">全部</option>
                {REGIONS.map((r) => (
                  <option key={r} value={r}>{r}（{facets.regions[r] ?? 0}）</option>
                ))}
              </select>
            </FilterGroup>

            {/* City */}
            {cities.length > 0 && (
              <FilterGroup label="城市">
                <select
                  aria-label="城市"
                  value={filters.city}
                  onChange={(e) => updateFilter('city', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand bg-surface"
                >
                  <option value="">全部</option>
                  {cities.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </FilterGroup>
            )}

            {/* Org Type */}
            <FilterGroup label="单位类型">
              <select
                aria-label="单位类型"
                value={filters.org_type}
                onChange={(e) => updateFilter('org_type', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand bg-surface"
              >
                <option value="">全部</option>
                {ORG_TYPES.map((t) => (
                  <option key={t} value={t}>{t}（{facets.orgTypes[t] ?? 0}）</option>
                ))}
              </select>
            </FilterGroup>

            {/* Job Type */}
            <FilterGroup label="岗位类型">
              <select
                aria-label="岗位类型"
                value={filters.job_type}
                onChange={(e) => updateFilter('job_type', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand bg-surface"
              >
                <option value="">全部</option>
                {JOB_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </FilterGroup>

            {/* Job Function */}
            <FilterGroup label="岗位职能">
              <select
                aria-label="岗位职能"
                value={filters.job_function}
                onChange={(e) => updateFilter('job_function', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand bg-surface"
              >
                <option value="">全部</option>
                {JOB_FUNCTIONS.map((f) => (
                  <option key={f} value={f}>{f}（{facets.jobFunctions[f] ?? 0}）</option>
                ))}
              </select>
            </FilterGroup>

            {/* Education */}
            <FilterGroup label="学历要求">
              <select
                aria-label="学历要求"
                value={filters.education}
                onChange={(e) => updateFilter('education', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand bg-surface"
              >
                <option value="">全部</option>
                {EDUCATION_LEVELS.map((e) => <option key={e} value={e}>{e}</option>)}
              </select>
            </FilterGroup>

            {/* Primary Discipline */}
            <FilterGroup label="主学科">
              <select
                aria-label="主学科"
                value={filters.discipline}
                onChange={(e) => updateFilter('discipline', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand bg-surface"
              >
                <option value="">全部</option>
                {DISCIPLINES.map((d) => (
                  <option key={d.id} value={d.name}>{d.name}（{facets.disciplines[d.name] ?? 0}）</option>
                ))}
              </select>
            </FilterGroup>

            {/* Secondary Discipline */}
            <FilterGroup label="第二学科／技能">
              <input
                aria-label="第二学科或技能"
                type="text"
                value={filters.secondary_discipline}
                onChange={(e) => updateFilter('secondary_discipline', e.target.value)}
                placeholder="如：Python、伦理学"
                className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </FilterGroup>

            {/* Status */}
            <FilterGroup label="招聘状态">
              <select
                aria-label="招聘状态"
                value={filters.status}
                onChange={(e) => updateFilter('status', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand bg-surface"
              >
                <option value="">全部</option>
                {JOB_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}（{facets.statuses[s] ?? 0}）</option>
                ))}
              </select>
            </FilterGroup>

            {/* Recently Added */}
            <FilterGroup label="新增时间">
              <select
                aria-label="新增时间"
                value={filters.recent_days}
                onChange={(e) => updateFilter('recent_days', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand bg-surface"
              >
                <option value="">全部</option>
                <option value="7">最近新增（7 天内上架）</option>
                <option value="30">最近新增（30 天内上架，{facets.recent30Count}）</option>
              </select>
            </FilterGroup>
          </div>
        </aside>

        {/* Job List */}
        <div className="flex-1 min-w-0">
          {/* 快捷场景标签栏 */}
          <div className="mb-4 rounded-2xl border border-border bg-surface p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-text-secondary mb-2.5">
              <Sparkles className="h-3.5 w-3.5 text-brand" />
              快捷场景筛选
            </div>
            <div className="flex flex-wrap gap-2">
              {quickScenarios.map((scenario) => {
                const active = scenario.isActive(filters);
                return (
                  <button
                    key={scenario.id}
                    type="button"
                    onClick={() => handleScenarioClick(scenario)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium border transition-colors ${
                      active
                        ? 'bg-brand text-white border-brand'
                        : 'bg-muted/50 text-text-secondary border-border hover:border-brand hover:text-brand'
                    }`}
                  >
                    <span>{scenario.label}</span>
                    {typeof scenario.count === 'number' && (
                      <span
                        className={`rounded px-1.5 py-0.5 text-[11px] ${
                          active ? 'bg-white/20 text-white' : 'bg-surface text-text-secondary'
                        }`}
                      >
                        {scenario.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 已选条件胶囊条 */}
          {activeChips.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-brand/20 bg-brand/5 px-3.5 py-2.5 text-xs">
              <span className="font-medium text-brand-dark">已选条件：</span>
              {activeChips.map((chip) => (
                <span
                  key={chip.key}
                  className="inline-flex items-center gap-1 rounded-full border border-brand/25 bg-surface px-2.5 py-1 text-text-primary"
                >
                  <span className="text-text-secondary">{chip.label}：</span>
                  <span className="font-medium">{chip.value}</span>
                  <button
                    type="button"
                    onClick={() => removeChip(chip.key)}
                    aria-label={`移除${chip.label}筛选`}
                    className="ml-0.5 rounded-full p-0.5 text-text-secondary hover:bg-muted hover:text-brand-dark"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={clearFilters}
                className="ml-auto font-medium text-brand hover:text-brand-dark underline-offset-2 hover:underline"
              >
                清空全部
              </button>
            </div>
          )}

          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-sm font-medium text-text-primary">{total} 个岗位</span>
              {filters.q && <span className="ml-2 text-sm text-brand">搜索：{filters.q}</span>}
            </div>
            <select
              aria-label="排序方式"
              value={filters.sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              className="px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand bg-surface"
            >
              <option value="newest">最新发布</option>
              <option value="verified">最近核验</option>
              <option value="deadline">截止日期</option>
            </select>
          </div>

          <div className="mb-4 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm leading-6 text-yellow-900">
            当前列表公开检索结果，并把“核验层级”和“报名状态”分开显示。报名状态会按报名开始日、截止日和维护者复核结果实时判断；已截止、尚未开始或状态待核实的记录仍保留原文入口，但不代表当前可以投递。核验层级中，“已核验（逐字段）”表示岗位信息已逐项对照原文；“已核验（来源）”表示已确认原公告中的单位与岗位名称；“已核验（关键字段）”表示岗位名称、单位、地区和来源链接已纳入核验索引，其他条件请以原页面为准。
          </div>

          {jobs.length === 0 ? (
            <div className="py-16 text-center text-text-secondary">
              <p className="text-lg">没有找到匹配的岗位</p>
              <p className="mt-2 text-sm">请尝试调整筛选条件或搜索关键词</p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 rounded-xl border border-brand px-4 py-2 text-sm font-medium text-brand hover:bg-brand hover:text-white transition-colors"
                >
                  清空全部筛选
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4" onClickCapture={handleListClickCapture}>
              {jobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <button
                disabled={filters.page === 1}
                onClick={() => setPage(filters.page - 1)}
                className="px-4 py-2 rounded-lg border border-border text-sm disabled:opacity-40 hover:border-brand hover:text-brand transition-colors"
              >
                上一页
              </button>
              {paginationItems(filters.page, totalPages).map((item, index) => item === '…' ? (
                <span key={`${item}-${index}`} className="px-1 text-sm text-text-secondary">…</span>
              ) : (
                <button
                  key={item}
                  onClick={() => setPage(item)}
                  className={`w-9 h-9 rounded-lg text-sm transition-colors ${
                    item === filters.page ? 'bg-brand text-white' : 'border border-border hover:border-brand hover:text-brand'
                  }`}
                >
                  {item}
                </button>
              ))}
              <button
                disabled={filters.page === totalPages}
                onClick={() => setPage(filters.page + 1)}
                className="px-4 py-2 rounded-lg border border-border text-sm disabled:opacity-40 hover:border-brand hover:text-brand transition-colors"
              >
                下一页
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-text-secondary mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function paginationItems(page: number, totalPages: number): Array<number | '…'> {
  if (totalPages <= 5) return Array.from({ length: totalPages }, (_, index) => index + 1);
  const items: Array<number | '…'> = [1];
  if (page > 3) items.push('…');
  for (let current = Math.max(2, page - 1); current <= Math.min(totalPages - 1, page + 1); current += 1) items.push(current);
  if (page < totalPages - 2) items.push('…');
  items.push(totalPages);
  return items;
}

export default function JobsPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-text-secondary">加载中...</div>}>
      <JobsContent />
    </Suspense>
  );
}
