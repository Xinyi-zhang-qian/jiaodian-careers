/**
 * data-acquisition-r4 模块测试
 * 运行：npx tsx scripts/tests/data-acquisition-r4.test.ts
 * 依据：docs/modules/data-acquisition-r4_design.md §1/§2/§4、
 *       docs/modules/data-acquisition-r4_interaction.md §2、
 *       scripts/audit-verified-jobs.ts 离线校验规则
 */
import assert from 'node:assert/strict';
import bjYrdHumanities202612 from '../../src/data/jobs/bj-yrd-humanities-2026-12';
import jobsCatalog from '../../src/data/jobs';
import { DISCIPLINES, JOB_FUNCTIONS, ORG_TYPES } from '../../src/lib/utils';
import type { Job } from '../../src/lib/types';

const SNAPSHOT_DATE = '2026-12-27';
const START_ID = 3481;
const ALLOWED_PROVINCES = new Set(['北京', '上海', '江苏', '浙江']);
const ALLOWED_SOURCE_TYPES = new Set(['官网', '政府', '其他']);
const ALLOWED_STATUSES = new Set(['招聘中', '已截止', '状态待核实']);
const ALLOWED_VERIFICATION_LEVELS = new Set(['待核实', '关键字段核验', '来源核验', '逐字段核验']);
const ALLOWED_DISCIPLINES = new Set(DISCIPLINES.map((d) => d.name));
const ALLOWED_JOB_FUNCTIONS = new Set<string>(JOB_FUNCTIONS);
const ALLOWED_ORG_TYPES = new Set<string>(ORG_TYPES);

const REQUIRED_FIELDS: Array<keyof Job> = [
  'title',
  'organization',
  'province',
  'city',
  'location',
  'org_type',
  'job_type',
  'source_url',
  'source_name',
  'source_type',
  'published_at',
  'fetched_at',
  'last_verified',
  'status',
  'verification_level',
  'source_title',
  'source_evidence',
];

function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function getJobSearchText(job: Job): string {
  return [
    job.title,
    job.organization,
    job.original_major_requirements,
    ...job.platform_disciplines,
    ...job.required_skills,
    ...job.preferred_skills,
    job.description,
    job.responsibilities,
  ].join(' ');
}

let passed = 0;

function runTest(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  } catch (error) {
    console.error(`FAIL: ${name}`);
    console.error(error);
    process.exitCode = 1;
  }
}

runTest('1. 新批次规模不少于 42 条且 ID 自 3481 起连续唯一', () => {
  assert.ok(
    bjYrdHumanities202612.length >= 42,
    `新批次记录数应 ≥ 42，实际为 ${bjYrdHumanities202612.length}`,
  );

  const ids = new Set<number>();
  bjYrdHumanities202612.forEach((job, index) => {
    const expectedId = START_ID + index;
    assert.equal(job.id, expectedId, `第 ${index + 1} 条记录 ID 应为 ${expectedId}，实际为 ${job.id}`);
    assert.ok(!ids.has(job.id), `新批次内存在重复 ID：${job.id}`);
    ids.add(job.id);
  });
});

runTest('2. 新批次已注册进 jobsCatalog 且与既有目录零重复', () => {
  const newIds = new Set(bjYrdHumanities202612.map((j) => j.id));
  const catalogIds = new Set<number>();
  const existingKeys = new Set<string>();

  for (const job of jobsCatalog) {
    assert.ok(!catalogIds.has(job.id), `jobsCatalog 存在重复 ID：${job.id}`);
    catalogIds.add(job.id);
    if (!newIds.has(job.id)) {
      existingKeys.add(`${job.title.trim()}||${job.organization.trim()}||${job.source_url.trim()}`);
    }
  }

  for (const job of bjYrdHumanities202612) {
    assert.ok(catalogIds.has(job.id), `新批次记录 ID ${job.id} 未注册进 jobsCatalog`);
    const key = `${job.title.trim()}||${job.organization.trim()}||${job.source_url.trim()}`;
    assert.ok(!existingKeys.has(key), `新批次记录 ID ${job.id} 与既有目录重复：${key}`);
  }

  const batchKeys = new Set<string>();
  for (const job of bjYrdHumanities202612) {
    const key = `${job.title.trim()}||${job.organization.trim()}||${job.source_url.trim()}`;
    assert.ok(!batchKeys.has(key), `新批次内部存在重复记录：${key}`);
    batchKeys.add(key);
  }
});

runTest('3. 地域覆盖：京沪苏浙四地均覆盖且各 ≥ 10 条，苏浙各覆盖多城', () => {
  const provinceCounts = new Map<string, number>();
  const jsCities = new Set<string>();
  const zjCities = new Set<string>();

  for (const job of bjYrdHumanities202612) {
    assert.ok(
      ALLOWED_PROVINCES.has(job.province),
      `ID ${job.id}: province 必须为京沪苏浙规范简称，实际为 ${job.province}`,
    );
    provinceCounts.set(job.province, (provinceCounts.get(job.province) ?? 0) + 1);
    if (job.province === '江苏') jsCities.add(job.city);
    if (job.province === '浙江') zjCities.add(job.city);
  }

  for (const province of ALLOWED_PROVINCES) {
    const count = provinceCounts.get(province) ?? 0;
    assert.ok(count >= 10, `${province} 记录数应 ≥ 10，实际为 ${count}`);
  }
  assert.ok(jsCities.size >= 2, `江苏应覆盖至少 2 个城市，实际仅覆盖：${[...jsCities].join('、')}`);
  assert.ok(zjCities.size >= 2, `浙江应覆盖至少 2 个城市，实际仅覆盖：${[...zjCities].join('、')}`);
});

runTest('4. 单位类型覆盖：高校 ≥ 18、科研院所 ≥ 10、事业单位 ≥ 10', () => {
  const counts = new Map<string, number>();
  for (const job of bjYrdHumanities202612) {
    counts.set(job.org_type, (counts.get(job.org_type) ?? 0) + 1);
  }
  const univ = counts.get('高校') ?? 0;
  const institute = counts.get('科研院所') ?? 0;
  const publicSector = counts.get('事业单位') ?? 0;

  assert.ok(univ >= 18, `高校记录数应 ≥ 18，实际为 ${univ}`);
  assert.ok(institute >= 10, `科研院所记录数应 ≥ 10，实际为 ${institute}`);
  assert.ok(publicSector >= 10, `事业单位记录数应 ≥ 10，实际为 ${publicSector}`);
});

runTest('5. 专业方向覆盖：哲学、交叉学科、基础文科、语言学四大方向均充分覆盖', () => {
  const philPattern = /哲学|伦理|逻辑学|美学|宗教学|马克思主义/;
  const interPattern =
    /交叉|数字人文|科技伦理|AI治理|人工智能治理|计算社会|科学史|科学哲学|认知科学|语言智能|文化遗产数字化|数据科学|人工智能×人文|智能科学|AI安全|社会计算|计算传播|脑机|智能体|人机交互/;
  const humanitiesPattern =
    /中国语言文学|中文|汉语言文学|历史学|中国史|世界史|考古|文博|博物馆|图书馆|古典文献|古籍|社会学|新闻传播|编辑出版|学术出版|文献|档案|党史|马克思主义理论|文化研究/;
  const linguisticsPattern =
    /语言学|汉语言文字学|外国语言|应用语言学|计算语言学|翻译|口译|笔译|国际中文|语料库|语音学|语法学|外语|英语|日语|法语|德语|小语种/;

  let philCount = 0;
  let interCount = 0;
  let humanitiesCount = 0;
  let linguisticsCount = 0;

  for (const job of bjYrdHumanities202612) {
    const text = getJobSearchText(job);
    if (philPattern.test(text)) philCount += 1;
    if (interPattern.test(text)) interCount += 1;
    if (humanitiesPattern.test(text)) humanitiesCount += 1;
    if (linguisticsPattern.test(text)) linguisticsCount += 1;
  }

  assert.ok(philCount >= 6, `哲学方向记录应 ≥ 6，实际为 ${philCount}`);
  assert.ok(interCount >= 6, `交叉学科方向记录应 ≥ 6，实际为 ${interCount}`);
  assert.ok(humanitiesCount >= 6, `基础文科方向记录应 ≥ 6，实际为 ${humanitiesCount}`);
  assert.ok(linguisticsCount >= 6, `语言学方向记录应 ≥ 6，实际为 ${linguisticsCount}`);
});

runTest('6. Schema、枚举、真实来源 URL、时效与核验层级校验', () => {
  const errors: string[] = [];
  let verifiableOnlineCount = 0;

  for (const job of bjYrdHumanities202612) {
    for (const field of REQUIRED_FIELDS) {
      const value = job[field];
      const isEmpty =
        value === undefined ||
        value === null ||
        (typeof value === 'string' && value.trim() === '') ||
        (Array.isArray(value) && value.length === 0);
      if (isEmpty) errors.push(`ID ${job.id}: 缺少必填字段 ${field}`);
    }

    if (!ALLOWED_ORG_TYPES.has(job.org_type)) errors.push(`ID ${job.id}: org_type 非法 ${job.org_type}`);
    if (!ALLOWED_SOURCE_TYPES.has(job.source_type)) errors.push(`ID ${job.id}: source_type 非法 ${job.source_type}`);
    if (!ALLOWED_STATUSES.has(job.status)) errors.push(`ID ${job.id}: status 非法 ${job.status}`);
    if (!job.verification_level || !ALLOWED_VERIFICATION_LEVELS.has(job.verification_level)) {
      errors.push(`ID ${job.id}: verification_level 非法 ${job.verification_level}`);
    }
    if (job.verification_level === '待核实') {
      errors.push(`ID ${job.id}: 新采集核验批次不应包含未核实记录`);
    }

    for (const d of job.platform_disciplines) {
      if (!ALLOWED_DISCIPLINES.has(d)) errors.push(`ID ${job.id}: platform_disciplines 含非法值 ${d}`);
    }
    if (!job.job_functions || job.job_functions.length === 0) {
      errors.push(`ID ${job.id}: job_functions 不能为空`);
    } else {
      for (const fn of job.job_functions) {
        if (!ALLOWED_JOB_FUNCTIONS.has(fn)) errors.push(`ID ${job.id}: job_functions 含非法值 ${fn}`);
      }
    }

    if (!/^https?:\/\//.test(job.source_url)) {
      errors.push(`ID ${job.id}: source_url 非法 ${job.source_url}`);
    }
    if (job.source_url.includes('vertexaisearch.cloud.google.com')) {
      errors.push(`ID ${job.id}: source_url 禁止使用重定向链接`);
    }
    if (job.verification_level === '逐字段核验') {
      if (!job.source_url.startsWith('https://')) {
        errors.push(`ID ${job.id}: 逐字段核验必须使用 https:// 链接`);
      }
      if (!job.source_evidence || job.source_evidence.length < 3) {
        errors.push(`ID ${job.id}: 逐字段核验必须提供至少 3 段 source_evidence`);
      }
    }
    if (job.verification_level === '逐字段核验' || job.verification_level === '来源核验') {
      verifiableOnlineCount += 1;
    }

    if (!isValidDate(job.published_at)) errors.push(`ID ${job.id}: published_at 非法 ${job.published_at}`);
    if (job.fetched_at !== SNAPSHOT_DATE) errors.push(`ID ${job.id}: fetched_at 应为 ${SNAPSHOT_DATE}`);
    if (job.last_verified !== SNAPSHOT_DATE) errors.push(`ID ${job.id}: last_verified 应为 ${SNAPSHOT_DATE}`);

    if (job.application_opens_at !== undefined && !isValidDate(job.application_opens_at)) {
      errors.push(`ID ${job.id}: application_opens_at 非法 ${job.application_opens_at}`);
    }
    if (job.deadline !== null && !isValidDate(job.deadline)) {
      errors.push(`ID ${job.id}: deadline 非法 ${job.deadline}`);
    }
    if (
      job.application_opens_at &&
      job.deadline &&
      isValidDate(job.application_opens_at) &&
      isValidDate(job.deadline) &&
      job.application_opens_at > job.deadline
    ) {
      errors.push(`ID ${job.id}: application_opens_at 晚于 deadline`);
    }
    if (job.status === '招聘中' && job.deadline && job.deadline < SNAPSHOT_DATE) {
      errors.push(`ID ${job.id}: 招聘中记录 deadline(${job.deadline}) 早于 ${SNAPSHOT_DATE}`);
    }
    if (job.deadline === null && !job.application_info.trim()) {
      errors.push(`ID ${job.id}: deadline 为 null 时 application_info 不能为空`);
    }
    if (job.is_demo !== false) {
      errors.push(`ID ${job.id}: is_demo 必须为 false`);
    }
  }

  assert.equal(errors.length, 0, `Schema 与核验规则校验失败：\n${errors.join('\n')}`);
  assert.ok(
    verifiableOnlineCount >= 30,
    `逐字段核验与来源核验合计应 ≥ 30 条，实际为 ${verifiableOnlineCount}`,
  );
});

if (process.exitCode && process.exitCode !== 0) {
  console.error(`\ndata-acquisition-r4 测试存在失败，通过 ${passed}/6 组断言。`);
} else {
  console.log(`\ndata-acquisition-r4 测试全部通过：${passed}/6 组断言，共校验 ${bjYrdHumanities202612.length} 条记录。`);
}
