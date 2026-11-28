// 合并采集候选为 TS 批次文件（临时）：node npx tsx scripts/tmp-merge-acq.ts
// 读取 workspace/acq-2026-11-28/{a,b,c}.json，去重后按 id 3442 起编号，
// 生成 src/data/jobs/ai-pm-ai4s-editing-2026-11.ts 并注册进 index.ts。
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
  job_functions?: string[];
}

const DIR = 'workspace/acq-2026-11-28';
const OUT = 'src/data/jobs/ai-pm-ai4s-editing-2026-11.ts';
const ID_BASE = 3442;

const FIELD_ORDER: (keyof Candidate)[] = [
  'title', 'organization', 'province', 'city', 'location', 'org_type', 'job_type',
  'original_major_requirements', 'platform_disciplines', 'required_skills', 'preferred_skills',
  'education', 'experience', 'salary', 'description', 'responsibilities', 'application_info',
  'published_at', 'deadline', 'source_name', 'source_type', 'source_url',
  'fetched_at', 'last_verified', 'status', 'is_demo', 'recruit_type', 'verification_level',
  'source_title', 'source_evidence',
];

function q(v: string): string {
  // 字符串字面量：默认单引号；含单引号或反斜杠时回退 JSON 双引号字面量。
  if (v.includes("'") || v.includes('\\')) return JSON.stringify(v);
  return `'${v}'`;
}

function literal(field: keyof Candidate, value: unknown): string {
  if (field === 'platform_disciplines' || field === 'required_skills' || field === 'preferred_skills' || field === 'source_evidence') {
    const arr = value as string[];
    if (!arr.length) return '[]';
    return `[\n      ${arr.map((x) => q(x)).join(',\n      ')},\n    ]`;
  }
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'boolean') return String(value);
  if (typeof value === 'string') return q(value);
  return JSON.stringify(value);
}

function main() {
  const seenUrl = new Set<string>();
  const seenKey = new Set<string>();
  let id = ID_BASE;
  const perFile: Record<string, number> = {};

  // 既有目录去重：拿全部 source_url 与 标题+单位 键。
  const catalogSrc = fs.readFileSync('src/data/jobs/index.ts', 'utf8');
  const catalogImports = [...catalogSrc.matchAll(/from '\.\/([a-z0-9-]+)'/g)].map((m) => m[1]);
  for (const name of catalogImports) {
    const txt = fs.readFileSync(`src/data/jobs/${name}.ts`, 'utf8');
    for (const m of txt.matchAll(/source_url: ('.*?'|" .*?"|`.*?`),/g)) {
      seenUrl.add(m[1].slice(1, -1));
    }
  }

  for (const file of ['a.json', 'b.json', 'c.json']) {
    const p = `${DIR}/${file}`;
    if (!fs.existsSync(p)) { console.log(`跳过（不存在）: ${p}`); continue; }
    const candidates: Candidate[] = JSON.parse(fs.readFileSync(p, 'utf8'));
    let count = 0;
    for (const c of candidates) {
      const key = `${c.organization}||${c.title}`;
      // 仅按「单位+岗位」去重与既有目录的来源 URL 去重；同公告拆分的多个岗位允许共用同一 URL。
      if (seenKey.has(key) || seenUrl.has(c.source_url)) {
        console.log(`去重跳过: ${c.organization}｜${c.title.slice(0, 24)}`);
        continue;
      }
      seenKey.add(key);
      const lines = [`  {`, `    id: ${id},`];
      for (const field of FIELD_ORDER) {
        lines.push(`    ${field}: ${literal(field, c[field])},`);
      }
      if (c.application_opens_at) lines.push(`    application_opens_at: ${q(c.application_opens_at)},`);
      if (c.job_functions?.length) {
        lines.push(`    job_functions: [${c.job_functions.map((f) => q(f)).join(', ')}],`);
      }
      lines.push(`  },`);
      records.push(lines.join('\n'));
      id += 1;
      count += 1;
    }
    perFile[file] = count;
  }

  if (!records.length) {
    console.error('无可用候选，未生成文件');
    process.exit(1);
  }

  const header = `import type { Job } from '../../lib/types';

/**
 * AI／项目管理／AI4S／编辑岗位扩充批次（2026-11-28 采集）
 * 来源范围：AI（算法、工程、AI 伦理与治理）、项目管理（事业单位科研管理与国企项目岗）、
 *   AI4S（AI for Science 研究岗与博士后）、编辑出版（出版社与期刊编辑部）四类；
 *   三路采集子代理并行检索（workspace/acq-2026-11-28/{a,b,c}.json 为原始候选），
 *   每条经 scripts/tmp-verify-acq.ts（审计同款规则）自检通过后由主 Agent 复核合并。
 * 说明：报名截止日期早于 2026-11-28 的过期公告一律未采集；原文未载明截止日期的
 *   deadline 留空并把原文时间表述写进 application_info；id 使用 3442 起手工段。
 */
export type JobWithWindow = Job & { application_opens_at?: string; job_functions?: string[] };

const records: Job[] = [
__RECORDS__
];

export default records;
`;

  const out = header.replace('__RECORDS__', records.join('\n'));
  fs.writeFileSync(OUT, out, 'utf8');

  // 注册进 index.ts
  const idxPath = 'src/data/jobs/index.ts';
  let idx = fs.readFileSync(idxPath, 'utf8');
  if (!idx.includes('ai-pm-ai4s-editing')) {
    idx = idx.replace(
      "import philInter from './phil-inter-2026-11';",
      "import philInter from './phil-inter-2026-11';\nimport aiPmAi4sEditing from './ai-pm-ai4s-editing-2026-11';",
    );
    idx = idx.replace(
      '...philInter];',
      '...philInter, ...aiPmAi4sEditing];',
    );
    fs.writeFileSync(idxPath, idx, 'utf8');
  }

  console.log(`已生成 ${OUT}，各文件入库：${JSON.stringify(perFile)}，id 段 ${ID_BASE}-${id - 1}`);
}

const records: string[] = [];
main();
