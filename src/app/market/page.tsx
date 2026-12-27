import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BarChart3, Compass, ExternalLink, TrendingUp } from 'lucide-react';
import RoleDemandCards from '@/components/market/role-demand-cards';
import { getMarketRoleInsights } from '@/data/market-role-insights';
import { marketReport, platformChannels } from '@/data/platform-sources';
import roboticsMarketData from '@/data/generated/robotics-market.json';
import { analyzeRoboticsMarket, type RoboticsMarketDataset } from '@/lib/robotics-market';

export const metadata: Metadata = {
  title: '招聘市场观察 | 交点 Careers',
  description:
    '汇总项目管理、产品经理与 AI for Science 三大重点交叉方向岗位需求分析、宏观人工智能人才报告、机器人正式岗位样本与公开招聘通道。',
};

const roboticsDataset = roboticsMarketData as RoboticsMarketDataset;
const roboticsSummary = analyzeRoboticsMarket(roboticsDataset.jobs);

export default function MarketPage() {
  const roleInsights = getMarketRoleInsights();
  const simulationDemand = roboticsSummary.directions.find((direction) => direction.id === 'simulation');
  const vlaDemand = roboticsSummary.directions.find((direction) => direction.id === 'vla');

  return (
    <div className="space-y-12">
      <section>
        <div className="flex items-center gap-2 text-sm font-medium text-brand">
          <TrendingUp className="h-4 w-4" />
          <span>平台公开信息与岗位需求分析 · 更新于 2026 年 12 月</span>
        </div>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-text-primary sm:text-4xl">
          招聘市场观察
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-text-secondary">
          将重点交叉方向的岗位需求分析、宏观人才报告与站内真实核验岗位放在一起对照，帮助人文社科与交叉背景求职者看清市场趋势、能力要求和可落地的切入路径。
        </p>
      </section>

      {/* 核心板块：三大重点交叉方向岗位需求分析 */}
      <section className="space-y-6 rounded-2xl border border-brand/25 bg-surface p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-brand-dark">
              <Compass className="h-4 w-4" />
              <span>重点交叉方向岗位需求分析</span>
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-text-primary">
              项目管理 · 产品经理 · AI for Science
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-text-secondary">
              结合 2025–2026 年公开行业报告、用人单位招聘标准与本站真实岗位目录的实时统计，拆解三个高关注交叉方向的用人分化、能力支柱、交叉背景切入策略与作品集准备清单。
            </p>
          </div>
          <Link
            href="/market/roles"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-dark"
          >
            进入三方向深度专题页
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* 横向对比速览表（表前配完整解读段） */}
        <div className="rounded-xl border border-border bg-muted/60 p-4 sm:p-5">
          <h3 className="text-base font-semibold text-text-primary">三方向横向对比速览</h3>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            下表从需求趋势、学历与薪资参考口径、站内实时在招规模以及交叉背景典型切入点四个维度横向比较项目管理、产品经理和 AI for Science（科学智能）三个方向。表中的「薪资与学历参考口径」来自公开行业报告与机构招聘公告区间，反映行业一般水平；「站内实时在招」由系统基于本站当前已核验岗位目录实时计算，点击每张卡片的「查看站内真岗位」即可直达对应筛选结果。
          </p>
          <div className="mt-4 overflow-x-auto rounded-lg border border-border bg-surface">
            <table className="min-w-full divide-y divide-border text-left text-sm">
              <thead className="bg-muted/80 text-xs font-semibold text-text-primary">
                <tr>
                  <th scope="col" className="px-4 py-3">方向</th>
                  <th scope="col" className="px-4 py-3">核心需求信号</th>
                  <th scope="col" className="px-4 py-3">薪资参考口径</th>
                  <th scope="col" className="px-4 py-3">学历门槛特征</th>
                  <th scope="col" className="px-4 py-3">站内实时在招</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-light text-text-secondary">
                {roleInsights.map((role) => (
                  <tr key={role.id} className="align-top hover:bg-muted/40">
                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-text-primary">
                      <Link href={`/market/roles#${role.id}`} className="text-brand-dark hover:underline">
                        {role.name}
                      </Link>
                    </td>
                    <td className="min-w-[200px] px-4 py-3.5 leading-6">{role.demandSignal}</td>
                    <td className="min-w-[180px] px-4 py-3.5 leading-6">{role.salaryReference}</td>
                    <td className="min-w-[180px] px-4 py-3.5 leading-6">{role.educationThreshold}</td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="inline-flex items-center rounded-full bg-verified-soft px-2.5 py-0.5 text-xs font-medium text-verified">
                        在招 {role.liveStats.openCount} / 匹配 {role.liveStats.totalMatched}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 三方向联动概览卡 */}
        <RoleDemandCards roles={roleInsights} />
      </section>

      {/* 既有：宏观人才需求数据 */}
      <section className="rounded-2xl border border-brand/20 bg-brand/5 p-6 sm:p-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-brand-dark">人才需求数据</p>
            <h2 className="mt-1 text-xl font-semibold text-text-primary">{marketReport.title}</h2>
          </div>
          <p className="text-sm text-text-secondary">
            {marketReport.publisher} · {marketReport.publishedAt}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {marketReport.metrics.map((metric) => (
            <div key={metric.label} className="rounded-xl border border-border bg-surface p-4">
              <p className="text-2xl font-semibold text-brand-dark">{metric.value}</p>
              <p className="mt-2 text-sm font-medium text-text-primary">{metric.label}</p>
              <p className="mt-1 text-xs text-text-secondary">{metric.detail}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-4 text-sm leading-6 text-text-secondary md:grid-cols-2">
          <p>
            报告还显示，数据标注 / AI 训练师职位数同比增长 30.3%。岗位需求不只出现在算法研发，也出现在产品设计、内容、销售和行业落地环节。
          </p>
          <p>
            报告列出的应用行业包括制造、汽车、医药和航空航天等。对跨专业求职者来说，行业知识、用户研究、数据分析和与技术团队协作的能力可以成为进入这些团队的切入点。
          </p>
        </div>
        <a
          href={marketReport.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:text-brand-dark"
        >
          查看报告报道 <ExternalLink className="h-4 w-4" />
        </a>
        <p className="mt-3 text-xs leading-5 text-text-secondary/70">
          数据口径为智联招聘平台 2026 年上半年发布的职位与企业数据同比变化，不代表全行业的唯一统计口径。上面的行业机会解读是基于报告与岗位样例的归纳。
        </p>
      </section>

      {/* 既有：全国机器人正式岗位样本分析 */}
      <section className="overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-teal-50 via-surface to-blue-50 p-6 sm:p-8">
        <div className="flex items-center gap-2 text-sm font-medium text-brand-dark">
          <BarChart3 className="h-4 w-4" />
          <span>专项市场分析</span>
        </div>
        <div className="mt-3 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-text-primary">全国机器人正式岗位样本分析</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-text-secondary">
              由采集脚本汇总 BOSS 直聘、猎聘和单位官网的公开职位线索，比较 VLA、仿真、规划控制、感知、数据评测及系统硬件方向。未逐字段核验的记录仅展示线索与平台分析标签；本专题不含实习。
            </p>
          </div>
          <p className="shrink-0 text-xs text-text-secondary">数据生成于 {roboticsDataset.generatedAt}</p>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-white/70 bg-white/80 p-4">
            <p className="text-2xl font-semibold text-text-primary">{roboticsSummary.total}</p>
            <p className="mt-1 text-sm text-text-secondary">去重正式岗位样本</p>
          </div>
          <div className="rounded-xl border border-white/70 bg-white/80 p-4">
            <p className="text-2xl font-semibold text-[#db2777]">
              {vlaDemand?.count ?? 0} 条 · {vlaDemand?.share ?? 0}%
            </p>
            <p className="mt-1 text-sm text-text-secondary">VLA / 具身大模型</p>
          </div>
          <div className="rounded-xl border border-white/70 bg-white/80 p-4">
            <p className="text-2xl font-semibold text-[#0f766e]">
              {simulationDemand?.count ?? 0} 条 · {simulationDemand?.share ?? 0}%
            </p>
            <p className="mt-1 text-sm text-text-secondary">仿真与合成数据</p>
          </div>
          <div className="rounded-xl border border-white/70 bg-white/80 p-4">
            <p className="text-2xl font-semibold text-brand-dark">
              {roboticsSummary.salaryDisclosureRate}%
            </p>
            <p className="mt-1 text-sm text-text-secondary">已核验薪资公开率</p>
          </div>
        </div>
        <Link
          href="/market/robotics"
          className="mt-6 inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-dark"
        >
          查看完整分析与岗位明细 <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      {/* 既有：招聘平台通道 */}
      <section>
        <h2 className="text-2xl font-semibold text-text-primary">继续查看平台实时职位</h2>
        <p className="mt-2 text-sm text-text-secondary">
          点击进入平台后，可以再按城市、学历、经验或岗位方向筛选。
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {platformChannels.map((channel) => (
            <a
              key={channel.name}
              href={channel.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-xl border border-border bg-surface p-4 transition-all hover:border-brand/40 hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-medium text-text-primary group-hover:text-brand">{channel.name}</h3>
                <ExternalLink className="h-4 w-4 shrink-0 text-text-secondary/60 group-hover:text-brand" />
              </div>
              <p className="mt-2 text-sm leading-5 text-text-secondary">{channel.description}</p>
              <p className="mt-3 text-xs font-medium text-brand">建议检索：{channel.query}</p>
            </a>
          ))}
        </div>
      </section>

      {/* 既有：交叉背景求职提示 */}
      <section className="rounded-2xl border border-border bg-muted p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-text-primary">对交叉背景求职者的提示</h2>
        <div className="mt-3 grid gap-3 text-sm leading-6 text-text-secondary md:grid-cols-3">
          <p>
            <span className="font-medium text-text-primary">从行业场景切入：</span>
            医疗、金融、人力资源和知识服务团队会把 AI 用进已有流程，领域理解能帮助你找到具体问题。
          </p>
          <p>
            <span className="font-medium text-text-primary">把能力写成证据：</span>
            用作品集展示需求访谈、数据分析、提示词评测、原型或内容策划结果，比只写“了解 AI”更清楚。
          </p>
          <p>
            <span className="font-medium text-text-primary">逐条核对岗位：</span>
            学科要求、经验、薪酬和职位状态会因团队和招聘批次而变，投递前请以招聘页面为准。
          </p>
        </div>
      </section>
    </div>
  );
}
