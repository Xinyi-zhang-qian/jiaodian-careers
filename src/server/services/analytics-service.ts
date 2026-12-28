// 自建访问与使用情况统计服务：将匿名 PV/UV、今日访问与岗位浏览计数持久化到本地 JSON 文件。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export interface AnalyticsStatsSnapshot {
  totalViews: number;
  uniqueVisitors: number;
  todayDate: string;
  todayViews: number;
  jobViews: number;
  topPaths: Array<{ path: string; views: number }>;
  updatedAt: string;
}

interface AnalyticsStoreData {
  totalViews: number;
  visitors: string[];
  todayDate: string;
  todayViews: number;
  jobViews: number;
  pathCounts: Record<string, number>;
  updatedAt: string;
}

const DEFAULT_DB_PATH = join(process.cwd(), 'workspace', 'analytics', 'visit-stats.json');
const MAX_TRACKED_VISITORS = 50000;
const MAX_TRACKED_PATHS = 500;

function formatToday(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizePath(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '/';
  const clean = raw.split('?')[0].split('#')[0].trim();
  if (!clean) return '/';
  const withSlash = clean.startsWith('/') ? clean : `/${clean}`;
  return withSlash.length > 1 ? withSlash.replace(/\/+$/, '') : '/';
}

function createEmptyStore(now: Date): AnalyticsStoreData {
  return {
    totalViews: 0,
    visitors: [],
    todayDate: formatToday(now),
    todayViews: 0,
    jobViews: 0,
    pathCounts: {},
    updatedAt: now.toISOString(),
  };
}

export class AnalyticsService {
  private readonly dbPath: string;
  private cache: AnalyticsStoreData | null = null;

  constructor(dbPath?: string) {
    this.dbPath = dbPath || process.env.ANALYTICS_DB_PATH || DEFAULT_DB_PATH;
  }

  private loadStore(now: Date): AnalyticsStoreData {
    if (this.cache) return this.cache;
    try {
      if (existsSync(this.dbPath)) {
        const parsed = JSON.parse(readFileSync(this.dbPath, 'utf-8')) as Partial<AnalyticsStoreData>;
        this.cache = {
          totalViews: typeof parsed.totalViews === 'number' && parsed.totalViews >= 0 ? parsed.totalViews : 0,
          visitors: Array.isArray(parsed.visitors) ? parsed.visitors.filter((v): v is string => typeof v === 'string') : [],
          todayDate: typeof parsed.todayDate === 'string' ? parsed.todayDate : formatToday(now),
          todayViews: typeof parsed.todayViews === 'number' && parsed.todayViews >= 0 ? parsed.todayViews : 0,
          jobViews: typeof parsed.jobViews === 'number' && parsed.jobViews >= 0 ? parsed.jobViews : 0,
          pathCounts: parsed.pathCounts && typeof parsed.pathCounts === 'object' ? { ...parsed.pathCounts } : {},
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : now.toISOString(),
        };
        return this.cache;
      }
    } catch {
      // 文件损坏或无法读取时回退到空统计，避免阻断后端服务。
    }
    this.cache = createEmptyStore(now);
    return this.cache;
  }

  private persistStore(data: AnalyticsStoreData): void {
    try {
      const dir = dirname(this.dbPath);
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }
      writeFileSync(this.dbPath, JSON.stringify(data, null, 2), 'utf-8');
    } catch {
      // 持久化失败时仍保留内存计数，确保接口稳定响应。
    }
  }

  private toSnapshot(data: AnalyticsStoreData, now: Date): AnalyticsStatsSnapshot {
    const today = formatToday(now);
    const todayViews = data.todayDate === today ? data.todayViews : 0;
    const topPaths = Object.entries(data.pathCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([path, views]) => ({ path, views }));

    return {
      totalViews: data.totalViews,
      uniqueVisitors: data.visitors.length,
      todayDate: today,
      todayViews,
      jobViews: data.jobViews,
      topPaths,
      updatedAt: data.updatedAt,
    };
  }

  getStats(now: Date = new Date()): AnalyticsStatsSnapshot {
    const data = this.loadStore(now);
    return this.toSnapshot(data, now);
  }

  recordVisit(
    input: { visitorId: string; path?: string },
    now: Date = new Date(),
  ): AnalyticsStatsSnapshot {
    const data = this.loadStore(now);
    const today = formatToday(now);
    const cleanVisitor = input.visitorId.trim().slice(0, 64);
    const cleanPath = normalizePath(input.path);

    if (data.todayDate !== today) {
      data.todayDate = today;
      data.todayViews = 0;
    }

    data.totalViews += 1;
    data.todayViews += 1;

    if (cleanVisitor && !data.visitors.includes(cleanVisitor)) {
      data.visitors.push(cleanVisitor);
      if (data.visitors.length > MAX_TRACKED_VISITORS) {
        data.visitors.splice(0, data.visitors.length - MAX_TRACKED_VISITORS);
      }
    }

    if (/^\/jobs\/\d+$/.test(cleanPath)) {
      data.jobViews += 1;
    }

    if (cleanPath in data.pathCounts || Object.keys(data.pathCounts).length < MAX_TRACKED_PATHS) {
      data.pathCounts[cleanPath] = (data.pathCounts[cleanPath] ?? 0) + 1;
    }

    data.updatedAt = now.toISOString();
    this.persistStore(data);
    return this.toSnapshot(data, now);
  }
}

export const defaultAnalyticsService = new AnalyticsService();
