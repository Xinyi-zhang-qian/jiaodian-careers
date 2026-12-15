'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Filter } from 'lucide-react';
import { getJobs, getDistinctCities, normalizeCity } from '@/lib/data';
import JobCard from '@/components/jobs/job-card';
import { REGIONS, ORG_TYPES, JOB_TYPES, EDUCATION_LEVELS, JOB_STATUSES, DISCIPLINES, JOB_FUNCTIONS } from '@/lib/utils';

function JobsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [showFilters, setShowFilters] = useState(false);
  const filterToggleRef = useRef<HTMLButtonElement>(null);

  const closeFilters = () => {
    setShowFilters(false);
    requestAnimationFrame(() => filterToggleRef.current?.focus());
  };

  const [filters, setFilters] = useState({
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
    sort: (searchParams.get('sort') as 'newest' | 'verified' | 'deadline') || 'newest',
    page: parseInt(searchParams.get('page') || '1', 10),
  });

  const [cities, setCities] = useState<string[]>([]);

  useEffect(() => {
    const nextCities = filters.region ? getDistinctCities(filters.region) : [];
    setCities(nextCities);
    if (filters.city && !nextCities.includes(normalizeCity(filters.city))) {
      setFilters((prev) => ({ ...prev, city: '', page: 1 }));
    }
  }, [filters.region]);

  useEffect(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      // 状态键 job_function 对应 URL 参数 function、recent_days 对应 recent，其余键与 URL 参数同名；空值不写入。
      const urlKey = key === 'job_function' ? 'function' : key === 'recent_days' ? 'recent' : key;
      if (value && value !== 'newest' && value !== 1) {
        params.set(urlKey, String(value));
      }
    });
    router.replace(`/jobs?${params.toString()}`, { scroll: false });
  }, [filters]);

  const { jobs, total, totalPages } = getJobs({
    region: filters.region,
    city: filters.city,
    org_type: filters.org_type,
    job_type: filters.job_type,
    job_function: filters.job_function,
    education: filters.education,
    primary_discipline: filters.discipline,
    secondary_discipline: filters.secondary_discipline,
    status: filters.status,
    recent_days: filters.recent_days,
    keyword: filters.q,
    page: filters.page,
    sort: filters.sort,
  });

  const updateFilter = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const setPage = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  };

  const clearFilters = () => {
    setFilters({
      q: '', region: '', city: '', org_type: '', job_type: '', job_function: '',
      education: '', discipline: '', secondary_discipline: '', status: '', recent_days: '',
      sort: 'newest', page: 1,
    });
  };

  const hasActiveFilters = filters.region || filters.city || filters.org_type || filters.job_type || filters.job_function || filters.education || filters.discipline || filters.secondary_discipline || filters.status || filters.recent_days || filters.q;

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
        <aside id="job-filters" className={`flex-shrink-0 ${showFilters ? 'fixed inset-0 z-30 overflow-y-auto bg-background p-4' : 'hidden'} lg:static lg:block lg:w-[260px] lg:overflow-visible lg:bg-transparent lg:p-0`}>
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
                  <option key={r} value={r}>{r}</option>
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
                {ORG_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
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
                {JOB_FUNCTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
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
                {DISCIPLINES.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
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
                {JOB_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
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
                <option value="30">最近新增（30 天内上架）</option>
              </select>
            </FilterGroup>
          </div>
        </aside>

        {/* Job List */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-sm text-text-secondary">{total} 个岗位</span>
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
            </div>
          ) : (
            <div className="space-y-4">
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
