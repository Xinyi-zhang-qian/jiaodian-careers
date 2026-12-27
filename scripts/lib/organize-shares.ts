import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import jobs from '../../src/data/jobs';
import { names, parseFields, parsePage, parseShares } from './parse-shares';

type Parsed = ReturnType<typeof parseFields>;
type Source = { url: string; related: number[]; page?: ReturnType<typeof parsePage>; note?: string };
const allowed = new Set(['mp.weixin.qq.com', ...jobs.map(job => new URL(job.source_url).hostname)]);

async function fetchPage(url: string) {
  const { protocol, hostname, port } = new URL(url);
  if (protocol !== 'https:' || port || !allowed.has(hostname)) throw new Error('链接不在允许抓取的范围内');
  const response = await fetch(url, {
    redirect: 'manual', signal: AbortSignal.timeout(10000),
    headers: { 'User-Agent': 'JiaodianCareersShareParser/1.0' },
  });
  const type = response.headers.get('content-type') || '';
  if (!response.ok || !response.body || !/^text\/html\b/i.test(type)) {
    await response.body?.cancel();
    throw new Error(response.ok ? '请手动查看非网页附件' : `网页返回 HTTP ${response.status}，请手动查看`);
  }
  const chunks: Buffer[] = [];
  let size = 0;
  const reader = response.body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 2_000_000) {
      await reader.cancel();
      throw new Error('网页超过 2 MB，请手动查看');
    }
    chunks.push(Buffer.from(value));
  }
  const bytes = Buffer.concat(chunks);
  const charset = /charset=["']?([\w-]+)/i.exec(type + ' ' + bytes.toString('ascii', 0, 1024))?.[1];
  return parsePage(new TextDecoder(charset || 'utf-8', { fatal: true }).decode(bytes));
}

function describe(data: Parsed) {
  return [
    ...Object.entries(data.fields).map(([key,value]) => `${names[key as keyof typeof names]}　${value}`),
    ...data.issues.map(issue => '提醒　' + issue),
  ];
}

export class NoJobInput extends Error {}

export async function organizeShares(input: string, fetchSources = false) {
  const shares = parseShares(input);
  if (!shares.length) throw new NoJobInput('没有识别到招聘信息，请复制岗位文字或公告网址。');
  const cache = new Map<string, Source>();
  const report = ['交点 Careers · 招聘线索（待核验）', '请逐条核对公告。群消息中的条件仅供参考。'];
  const drafts = [];
  for (const [index, {message, urls}] of shares.entries()) {
    report.push('', `【线索 ${index + 1} · 群消息】`);
    if (message.headline) report.push('分享标题　' + message.headline);
    report.push(...describe(message));
    const sources: Source[] = [];
    const issues: string[] = [];
    for (const url of urls) {
      let source = cache.get(url);
      if (!source) {
        source = { url, related: jobs.filter(job => new URL(job.source_url).href === url).map(job => job.id) };
        if (fetchSources) {
          try {
            source.page = await fetchPage(url);
          } catch (error) {
            source.note = error instanceof Error ? error.message : '网页读取失败';
          }
        } else source.note = '本次只解析消息，未访问网页';
        cache.set(url, source);
      }
      sources.push(source);
      report.push('原文链接　' + url);
      if (source.related.length) report.push('站内使用同一链接的岗位编号　' + source.related.join('、'));
      if (source.note) report.push('提醒　' + source.note);
      if (source.page) {
        report.push('网页标题　' + source.page.source_title, ...describe(source.page));
        for (const key of Object.keys(names) as (keyof typeof names)[]) {
          const value = source.page.fields[key];
          if (value && message.fields[key] && message.fields[key] !== value) {
            issues.push(`网页与群消息的${names[key]}不同，请核对（${url}）`);
          }
        }
      }
    }
    report.push(...issues.map(issue => '提醒　' + issue));
    drafts.push({message, sources, issues});
  }
  const summary = report.join('\n').replace(/[\x00-\x09\x0b-\x1f\x7f]/g, '');
  return { drafts, summary };
}

export function saveShares({ drafts, summary }: Awaited<ReturnType<typeof organizeShares>>, root = 'workspace/shares') {
  mkdirSync(root, {recursive: true});
  const dir = mkdtempSync(`${root}/${new Date().toISOString().replaceAll(':','-')}-`);
  writeFileSync(dir + '/drafts.json', JSON.stringify(drafts, null, 2) + '\n');
  writeFileSync(dir + '/线索.txt', summary + '\n');
  return dir;
}
