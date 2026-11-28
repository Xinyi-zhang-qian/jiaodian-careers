// 采集候选自检脚本（临时）：用法 npx tsx scripts/tmp-verify-acq.ts <候选JSON路径>
// 按审计脚本同款规则逐条回源核验：HTTPS、schema、标题/发布日期变体/证据片段逐字命中。
// 全部通过输出 PASS <条数>；失败逐条打印原因。供采集子代理自检与主 Agent 终检复用。
import fs from 'fs';

interface Candidate {
  title: string;
  organization: string;
  province: string;
  city: string;
  location: string;
  org_type: string;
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
  source_type: string;
  source_url: string;
  fetched_at: string;
  last_verified: string;
  status: string;
  is_demo: boolean;
  recruit_type: string;
  verification_level: string;
  source_title: string;
  source_evidence: string[];
  application_opens_at?: string;
}

function normalize(value: string) {
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;|&#160;/gi, '')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/[\s\u00a0]+/g, '')
    .replace(/[\u2013\u2014]/g, '-')
    .trim();
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ORG_TYPES = ['高校', '科研院所', '企业', '事业单位', '其他'];
const SOURCE_TYPES = ['官网', '政府', '其他'];
const LEVELS = ['待核实', '关键字段核验', '来源核验', '逐字段核验'];
const STATUS = ['招聘中', '已截止', '状态待核实'];
const RECRUIT = ['校招', '社招'];

async function main() {
  const path = process.argv[2];
  if (!path) { console.error('用法: npx tsx scripts/tmp-verify-acq.ts <候选JSON路径>'); process.exit(2); }
  const candidates: Candidate[] = JSON.parse(fs.readFileSync(path, 'utf8'));
  const errors: string[] = [];
  let pass = 0;
  for (const job of candidates) {
    const tag = `${job.title.slice(0, 24)}`;
    const schemaFail = (msg: string) => { errors.push(`[${tag}] schema: ${msg}`); };
    if (!job.title?.trim()) schemaFail('缺 title');
    if (!job.organization?.trim()) schemaFail('缺 organization');
    if (!ORG_TYPES.includes(job.org_type)) schemaFail(`org_type 非法: ${job.org_type}`);
    if (!SOURCE_TYPES.includes(job.source_type)) schemaFail(`source_type 非法: ${job.source_type}`);
    if (!LEVELS.includes(job.verification_level)) schemaFail(`verification_level 非法: ${job.verification_level}`);
    if (!STATUS.includes(job.status)) schemaFail(`status 非法: ${job.status}`);
    if (!RECRUIT.includes(job.recruit_type)) schemaFail(`recruit_type 非法: ${job.recruit_type}`);
    if (job.is_demo !== false) schemaFail('is_demo 必须为 false');
    if (!DATE_PATTERN.test(job.published_at)) schemaFail(`published_at 格式非法: ${job.published_at}`);
    if (job.deadline && !DATE_PATTERN.test(job.deadline)) schemaFail(`deadline 格式非法: ${job.deadline}`);
    if (job.application_opens_at && !DATE_PATTERN.test(job.application_opens_at)) schemaFail(`application_opens_at 格式非法: ${job.application_opens_at}`);
    if (job.application_opens_at && job.deadline && job.application_opens_at > job.deadline) schemaFail('application_opens_at 晚于 deadline');
    if (!Array.isArray(job.source_evidence) || job.source_evidence.length < 3) schemaFail('source_evidence 少于 3 段');
    if (job.verification_level !== '待核实' && !job.source_title?.trim()) schemaFail('缺 source_title');
    if (job.verification_level === '逐字段核验' && !job.source_url.startsWith('https://')) schemaFail('逐字段核验要求 HTTPS 来源');
    if (errors.some((e) => e.startsWith(`[${tag}] schema:`))) continue;

    if (job.verification_level === '关键字段核验') { pass += 1; console.log(`PASS(仅schema) [${tag}]`); continue; }
    try {
      const res = await fetch(job.source_url, { headers: { 'user-agent': 'JiaodianCareersSourceAudit/1.0' } });
      if (!res.ok) { errors.push(`[${tag}] HTTP ${res.status}: ${job.source_url.slice(0, 70)}`); continue; }
      const source = normalize(await res.text());
      if (job.verification_level === '逐字段核验' && job.source_title && !source.includes(normalize(job.source_title))) {
        errors.push(`[${tag}] source_title 未命中: ${job.source_title}`);
      }
      const [y, m, d] = job.published_at.split('-').map(Number);
      const variants = [job.published_at, `${y}年${m}月${d}日`, `${y}年${String(m).padStart(2, '0')}月${String(d).padStart(2, '0')}日`];
      if (job.verification_level === '逐字段核验' && !variants.some((v) => source.includes(normalize(v)))) {
        errors.push(`[${tag}] published_at 未命中: ${job.published_at}`);
      }
      for (const f of job.source_evidence) {
        if (!source.includes(normalize(f))) errors.push(`[${tag}] 证据未命中: ${f.slice(0, 30)}`);
      }
      if (!errors.some((e) => e.startsWith(`[${tag}]`))) { pass += 1; console.log(`PASS [${tag}]（HTTP ${res.status}，证据 ${job.source_evidence.length} 段命中）`); }
    } catch (e) {
      errors.push(`[${tag}] 抓取失败: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  console.log(`\n结果: ${pass}/${candidates.length} 通过`);
  if (errors.length) { console.log(`\n失败清单:\n${errors.join('\n')}`); process.exit(1); }
}

main();
