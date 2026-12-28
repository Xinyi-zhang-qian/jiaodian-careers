'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Activity, Eye, Users, Clock, Bookmark } from 'lucide-react';

interface RemoteStats {
  totalViews: number;
  uniqueVisitors: number;
  todayViews: number;
  jobViews: number;
  updatedAt: string;
}

interface LocalStats {
  visits: number;
  viewedJobs: string[];
  lastVisitAt: string;
}

const VISITOR_ID_KEY = 'jiaodian_visitor_id';
const LOCAL_STATS_KEY = 'jiaodian_local_usage_stats';

function getOrCreateVisitorId(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_ID_KEY);
    if (existing && existing.length >= 6) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(VISITOR_ID_KEY, generated);
    return generated;
  } catch {
    return 'anonymous';
  }
}

function readFavoritesCount(): number {
  try {
    const raw = window.localStorage.getItem('jiaodian_favorites');
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

function updateLocalStats(pathname: string): LocalStats {
  const nowIso = new Date().toISOString();
  try {
    const raw = window.localStorage.getItem(LOCAL_STATS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<LocalStats>) : {};
    const visits = typeof parsed.visits === 'number' && parsed.visits >= 0 ? parsed.visits + 1 : 1;
    const viewedSet = new Set<string>(
      Array.isArray(parsed.viewedJobs) ? parsed.viewedJobs.filter((x): x is string => typeof x === 'string') : [],
    );
    const jobMatch = pathname.match(/^\/jobs\/(\d+)\/?$/);
    if (jobMatch) viewedSet.add(jobMatch[1]);
    const next: LocalStats = {
      visits,
      viewedJobs: Array.from(viewedSet).slice(-500),
      lastVisitAt: nowIso,
    };
    window.localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return { visits: 1, viewedJobs: [], lastVisitAt: nowIso };
  }
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function VisitCounter() {
  const pathname = usePathname() || '/';
  const [remoteStats, setRemoteStats] = useState<RemoteStats | null>(null);
  const [localStats, setLocalStats] = useState<LocalStats | null>(null);
  const [favCount, setFavCount] = useState<number>(0);

  useEffect(() => {
    const nextLocal = updateLocalStats(pathname);
    setLocalStats(nextLocal);
    setFavCount(readFavoritesCount());

    const apiBase = (process.env.NEXT_PUBLIC_API_BASE_URL || '').trim().replace(/\/+$/, '');
    if (!apiBase) return;

    const controller = new AbortController();
    const visitorId = getOrCreateVisitorId();

    fetch(`${apiBase}/api/v1/analytics/visit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitorId, path: pathname }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((envelope) => {
        if (envelope?.ok && envelope.data) {
          setRemoteStats(envelope.data as RemoteStats);
        }
      })
      .catch(() => {
        // 后端不可达时静默回退至本机使用记录，不影响页面浏览。
      });

    return () => controller.abort();
  }, [pathname]);

  if (!remoteStats && !localStats) {
    return null;
  }

  return (
    <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 rounded-xl border border-border bg-muted/60 px-4 py-2 text-xs text-text-secondary">
      {remoteStats ? (
        <>
          <span className="inline-flex items-center gap-1 font-medium text-brand-dark">
            <Activity className="h-3.5 w-3.5" />
            全站统计
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Eye className="h-3.5 w-3.5 text-text-secondary/70" />
            总访问 {remoteStats.totalViews}
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Users className="h-3.5 w-3.5 text-text-secondary/70" />
            访客 {remoteStats.uniqueVisitors}
          </span>
          <span className="tabular-nums">今日 {remoteStats.todayViews}</span>
          <span className="tabular-nums">岗位浏览 {remoteStats.jobViews}</span>
          <span className="inline-flex items-center gap-1 text-text-secondary/70">
            <Clock className="h-3 w-3" />
            更新 {formatTime(remoteStats.updatedAt)}
          </span>
        </>
      ) : (
        <>
          <span className="inline-flex items-center gap-1 font-medium text-text-primary">
            <Activity className="h-3.5 w-3.5 text-brand" />
            本机记录
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Eye className="h-3.5 w-3.5 text-text-secondary/70" />
            本机访问 {localStats?.visits ?? 0} 次
          </span>
          <span className="tabular-nums">
            已看岗位 {localStats?.viewedJobs.length ?? 0} 个
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Bookmark className="h-3 w-3 text-text-secondary/70" />
            收藏 {favCount} 个
          </span>
          {localStats?.lastVisitAt && (
            <span className="inline-flex items-center gap-1 text-text-secondary/70">
              <Clock className="h-3 w-3" />
              最近 {formatTime(localStats.lastVisitAt)}
            </span>
          )}
        </>
      )}
    </div>
  );
}
