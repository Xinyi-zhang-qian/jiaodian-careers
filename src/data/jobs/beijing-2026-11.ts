// 处置记录（2026-11-28 用户指示清理过期岗位）：删除报名截止早于 2026-11-28 或状态已截止的条目；language-humanities 天津子集因源站下线/回源失配一并删除
import type { Job } from '../../lib/types';

/**
 * 北京批次（2026-11 采集）
 * 采集日期：2026-11-04
 * 来源范围：北京市人力资源和社会保障局「事业单位公开招聘」栏目（https://rsj.beijing.gov.cn/xxgk/gkzp/）、
 *          北京航空航天大学人力资源部（https://hr.buaa.edu.cn/）
 * 执行者：data-acquisition dev worker
 * 说明：记录为本轮采集的公告级条目，逐字段对照来源页原文核验；
 *       condition 类字段（专业/学历/经验/薪资）公告正文以附件为准的均留空，
 *       id 使用 2001 起手工段。
 */
export type JobWithWindow = Job & { application_opens_at?: string; job_functions?: string[] };

const records: JobWithWindow[] = [
  {
    id: 2010,
    title: '北京航空航天大学人工智能学院聘用编科研助理/F岗招聘启事【2026110207】',
    organization: '北京航空航天大学人工智能学院',
    province: '北京', city: '北京', location: '北京市',
    org_type: '高校', job_type: '科研',
    original_major_requirements: '',
    platform_disciplines: ['人工智能×人文社会科学'],
    required_skills: ['科研项目管理', '资料整理'],
    preferred_skills: ['有相关项目管理经验者优先'],
    education: '',
    experience: '',
    salary: null,
    description: '岗位级条目：人工智能学院聘用编科研助理（F岗），参与科研项目管理以及资料整理工作；年满18周岁，原则上不超过45周岁，本科及以上学历。',
    responsibilities: '原公告列明：参与科研项目管理以及资料整理工作，完成负责人交办的其他管理工作。',
    application_info: '原公告：“报名截止时间为2026年12月4日”；通过电子邮件将个人简历（PDF形式）发送至 liuhao13@buaa.edu.cn，发送邮件和附件均以“岗位名称+姓名”命名。',
    published_at: '2026-11-02', deadline: '2026-12-04',
    source_name: '北京航空航天大学人力资源部', source_type: '官网',
    source_url: 'https://hr.buaa.edu.cn/info/1049/7353.htm',
    fetched_at: '2026-11-04', last_verified: '2026-11-04', status: '招聘中', is_demo: false, recruit_type: '社招',
    verification_level: '逐字段核验',
    source_title: '北京航空航天大学人工智能学院聘用编科研助理/F岗招聘启事【2026110207】',
    source_evidence: [
      '报名截止时间为2026年12月4日',
      '参与科研项目管理以及资料整理工作',
      'liuhao13@buaa.edu.cn',
    ],
    job_functions: ['项目管理'],
  },
];

export default records;
