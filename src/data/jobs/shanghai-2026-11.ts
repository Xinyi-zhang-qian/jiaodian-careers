// 处置记录（2026-11-28 用户指示清理过期岗位）：删除报名截止早于 2026-11-28 或状态已截止的条目；language-humanities 天津子集因源站下线/回源失配一并删除
import type { Job } from '../../lib/types';

/**
 * 上海批次（2026-11 采集）
 * 采集日期：2026-11-04
 * 来源范围：上海市人力资源和社会保障局「事业单位招聘」「公示公告」栏目（https://rsj.sh.gov.cn/）、
 *          上海交通大学人力资源处（https://hr.sjtu.edu.cn/）
 * 执行者：data-acquisition dev worker
 * 说明：记录为本轮采集的公告级条目，逐字段对照来源页原文核验；
 *       原文只写「招满即止」或未写明截止的公告不擅自补 deadline，报名方式原文写入 application_info；
 *       condition 类字段以附件为准的均留空，id 使用 2001 起手工段（本批次 2011-2020）。
 * 处置记录（2026-11-05 data-refresh 第 2 轮）：2016（上海市同济口腔医院）报名截止 2026-11-04 已过且原文确认报名窗口结束，状态改「已截止」；
 *   其余 9 条经在线复核锚点命中、截止未过，保持「招聘中」，last_verified 更新为 2026-11-05。
 */
export type JobWithWindow = Job & { application_opens_at?: string; job_functions?: string[] };

const records: JobWithWindow[] = [
  {
    id: 2015,
    title: '上海科技大学公开招聘公告（2026秋季）',
    organization: '上海科技大学',
    province: '上海', city: '上海', location: '上海市',
    org_type: '高校', job_type: '教学科研',
    original_major_requirements: '',
    platform_disciplines: [],
    required_skills: [],
    preferred_skills: [],
    education: '',
    experience: '',
    salary: null,
    description: '公告级条目：上海科技大学2026年秋季公开招聘，教授岗、科研岗等岗位详见附表《上海科技大学公开招聘岗位需求简章（2026年秋季）》；教授岗和科研岗可发送简历、推荐信（不少于3封）、研究计划等材料至官方招聘邮箱。',
    responsibilities: '',
    application_info: '原公告：“报名时间：即日起至2026年12月31日，招满即止。”应聘者可登录上海科技大学人才招聘网进行报名；教授岗和科研岗可发送材料至官方招聘邮箱。',
    application_opens_at: '2026-10-27',
    published_at: '2026-10-27', deadline: '2026-12-31',
    source_name: '上海市人力资源和社会保障局', source_type: '政府',
    source_url: 'https://rsj.sh.gov.cn/tzpgg_17408/20261026/t0035_1444316.html',
    fetched_at: '2026-11-04', last_verified: '2026-11-04', status: '招聘中', is_demo: false, recruit_type: '社招',
    verification_level: '逐字段核验',
    source_title: '上海科技大学公开招聘公告（2026秋季）',
    source_evidence: [
      '报名时间：即日起至2026年12月31日，招满即止',
      '应聘者可登录上海科技大学人才招聘网进行报名',
      '详见附表《上海科技大学公开招聘岗位需求简章（2026年秋季）》',
    ],
  },
  {
    id: 2018,
    title: '上海市医疗保险事业管理中心招聘辅助人员的公告',
    organization: '上海市医疗保险事业管理中心',
    province: '上海', city: '上海', location: '上海市静安区康定路807号',
    org_type: '事业单位', job_type: '其他',
    original_major_requirements: '',
    platform_disciplines: [],
    required_skills: [],
    preferred_skills: [],
    education: '',
    experience: '',
    salary: null,
    description: '公告级条目：上海市医疗保险事业管理中心招聘异地就医管理科辅助人员1名，职责包括辅助跨省异地就医费用清算、资金清算收拨对接及日常运维值班等。公告未写明报名起止日期，仅要求材料于15天内寄至。',
    responsibilities: '',
    application_info: '原公告未写明报名起止日期，仅要求“于15天内寄至”：将简历、身份证、最高学历学位证书及职业资格证书等复印件及一寸彩色近照寄至上海市静安区康定路807号组织科收（邮编2000040，信封注明应聘岗位），或将电子版发送至 sybzx_zzk@shanghai.gov.cn。',
    published_at: '2026-10-30', deadline: null,
    source_name: '上海市人力资源和社会保障局', source_type: '政府',
    source_url: 'https://rsj.sh.gov.cn/tgsgg_17341/20261030/f2e113e1ca9647929a08e176ea81482a.html',
    fetched_at: '2026-11-04', last_verified: '2026-11-04', status: '招聘中', is_demo: false, recruit_type: '社招',
    verification_level: '逐字段核验',
    source_title: '上海市医疗保险事业管理中心招聘辅助人员的公告',
    source_evidence: [
      '异地就医管理科辅助人员1名',
      '于15天内寄至',
      'sybzx_zzk@shanghai.gov.cn',
    ],
  },
  {
    id: 2019,
    title: '上海交通大学诚聘全球英才',
    organization: '上海交通大学',
    province: '上海', city: '上海', location: '上海市',
    org_type: '高校', job_type: '教学科研',
    original_major_requirements: '',
    platform_disciplines: [],
    required_skills: [],
    preferred_skills: [],
    education: '',
    experience: '',
    salary: null,
    description: '公告级条目：上海交通大学面向全球招聘荣誉岗位（讲席教授、特聘教授）、教职岗位（长聘教授、长聘副教授）、教轨岗位（教轨副教授、助理教授）及博士后岗位，并设有“思源学者”“思源博士后”激励计划。公告未设报名截止时间。',
    responsibilities: '',
    application_info: '原公告未写明报名起止时间：“意向应聘荣誉、教职、教轨岗位者可咨询相关院系（单位）联系人，并发送个人材料至联系邮箱”；意向应聘博士后岗位者详见招聘需求链接 https://postd.sjtu.edu.cn/bshzp.htm；联系咨询：秦老师 +86-21-34206732，faculty@sjtu.edu.cn。',
    published_at: '2026-10-06', deadline: null,
    source_name: '上海交通大学人力资源处', source_type: '官网',
    source_url: 'https://hr.sjtu.edu.cn/post/2353',
    fetched_at: '2026-11-04', last_verified: '2026-11-04', status: '招聘中', is_demo: false, recruit_type: '社招',
    verification_level: '逐字段核验',
    source_title: '上海交通大学诚聘全球英才',
    source_evidence: [
      '意向应聘荣誉、教职、教轨岗位者可咨询相关院系（单位）联系人，并发送个人材料至联系邮箱',
      '秦老师 联系方式：+86-21-34206732，faculty@sjtu.edu.cn',
      '意向应聘博士后岗位者详见招聘需求链接',
    ],
  },
];

export default records;
