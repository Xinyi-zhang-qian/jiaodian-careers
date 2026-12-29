const STORAGE_KEY = 'jiaodian:jobs-list-state';

export interface JobsListState {
  url: string;
  scrollY: number;
  restoreScroll: boolean;
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined';
}

export function buildJobsUrl(query: string): string {
  return query ? `/jobs?${query}` : '/jobs';
}

export function isJobDetailHref(href: string | null): boolean {
  if (!href) return false;
  try {
    const parsed = new URL(href, 'http://localhost');
    return /^\/jobs\/\d+(?:[/?#]|$)/.test(parsed.pathname);
  } catch {
    return false;
  }
}

export function saveJobsListState(url: string, scrollY = 0, restoreScroll = false): void {
  if (!isBrowser()) return;
  try {
    const state: JobsListState = {
      url: url.startsWith('/jobs') ? url : '/jobs',
      scrollY: Number.isFinite(scrollY) && scrollY > 0 ? Math.round(scrollY) : 0,
      restoreScroll,
    };
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // sessionStorage 不可用时静默降级，不阻塞页面浏览。
  }
}

export function getSavedJobsListState(): JobsListState | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<JobsListState>;
    if (typeof parsed.url !== 'string' || !parsed.url.startsWith('/jobs')) return null;
    return {
      url: parsed.url,
      scrollY: typeof parsed.scrollY === 'number' && Number.isFinite(parsed.scrollY) && parsed.scrollY > 0
        ? Math.round(parsed.scrollY)
        : 0,
      restoreScroll: Boolean(parsed.restoreScroll),
    };
  } catch {
    return null;
  }
}
