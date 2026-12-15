// 定期来源复核：按北京时间识别应复核记录，生成待办清单后调用 refresh:sources。
// 该脚本只读岗位正式目录，所有报告写入 workspace/，不自动改写岗位、不自动提交。
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import jobsCatalog from '../../src/data/jobs';
import { applicationStatus, deadlineDaysLeft } from '../../src/lib/data';

const TODAY = new Date();
const TIME_ZONE = 'Asia/Shanghai';
const DEFAULT_LIMIT = 40;

function beijingDate(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function dateDistanceInDays(from: string, to: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return null;
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}

export interface DueSource {
  id: number;
  title: string;
  organization: string;
  reason: '已过期但仍标招聘中' | '7日内截止' | '长期未复核' | '状态待核实超期';
  last_verified: string;
  deadline: string | null;
}

export function selectDueSources(
  now: Date = TODAY,
  limit = DEFAULT_LIMIT,
): DueSource[] {
  const today = beijingDate(now);
  const due: DueSource[] = [];

  for (const job of jobsCatalog) {
    const daysSinceVerified = dateDistanceInDays(job.last_verified, today);
    const deadlineDays = deadlineDaysLeft(job, now);
    let reason: DueSource['reason'] | null = null;

    if (job.status === '招聘中' && applicationStatus(job, now) === '已截止') {
      reason = '已过期但仍标招聘中';
    } else if (deadlineDays !== null && deadlineDays >= 0 && deadlineDays <= 7) {
      reason = '7日内截止';
    } else if (job.status === '状态待核实' && (daysSinceVerified === null || daysSinceVerified >= 14)) {
      reason = '状态待核实超期';
    } else if (!job.deadline && (daysSinceVerified === null || daysSinceVerified >= 7)) {
      reason = '长期未复核';
    }

    if (reason) {
      due.push({
        id: job.id,
        title: job.title,
        organization: job.organization,
        reason,
        last_verified: job.last_verified,
        deadline: job.deadline,
      });
    }
  }

  return due
    .sort((a, b) => {
      const priority = (reason: DueSource['reason']) => reason === '已过期但仍标招聘中' ? 0 : reason === '7日内截止' ? 1 : 2;
      return priority(a.reason) - priority(b.reason) || a.id - b.id;
    })
    .slice(0, limit);
}

function timestamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function main() {
  const limitArg = process.argv.find((arg) => arg.startsWith('--limit='));
  const parsedLimit = limitArg ? Number(limitArg.slice('--limit='.length)) : DEFAULT_LIMIT;
  const limit = Number.isFinite(parsedLimit) ? Math.max(0, parsedLimit) : DEFAULT_LIMIT;
  const due = selectDueSources(TODAY, limit);
  const outDir = path.resolve('workspace/maintenance');
  mkdirSync(outDir, { recursive: true });
  const reportPath = path.join(outDir, `due-sources-${timestamp(TODAY)}.json`);
  writeFileSync(reportPath, `${JSON.stringify({ generated_at: TODAY.toISOString(), timezone: TIME_ZONE, due }, null, 2)}\n`, 'utf8');

  console.log(`[maintain:jobs] 北京时间 ${beijingDate(TODAY)}，发现 ${due.length} 条到期复核记录。`);
  console.log(`[maintain:jobs] 待办报告：${reportPath}`);
  if (due.length === 0) return;

  const ids = due.map((item) => item.id).join(',');
  const result = spawnSync('npm', ['run', 'refresh:sources', '--', '--ids', ids], { stdio: 'inherit' });
  if (result.status !== 0) process.exitCode = result.status ?? 1;
}

main();
