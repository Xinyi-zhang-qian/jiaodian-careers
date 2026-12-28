import Link from 'next/link';
import { ExternalLink, FileSpreadsheet, Link2, Mail, Phone, Table2 } from 'lucide-react';
import type { Job } from '@/lib/types';
import type { EmbeddedExcelTable } from '@/lib/excel-tables';
import {
  extractApplicationMethods,
  hasApplicationMethods,
  linkifyTextSegments,
} from '@/lib/extract-apply-methods';

function RenderLinkedText({ text }: { text: string }) {
  if (!text) return <span className="text-text-secondary/50">—</span>;
  const segments = linkifyTextSegments(text);
  return (
    <span className="whitespace-pre-wrap break-words">
      {segments.map((seg, idx) =>
        seg.href ? (
          <a
            key={`${idx}-${seg.href}`}
            href={seg.href}
            target={seg.type === 'url' ? '_blank' : undefined}
            rel={seg.type === 'url' ? 'noopener noreferrer' : undefined}
            className="text-brand underline decoration-brand/40 underline-offset-2 hover:text-brand-dark break-all"
          >
            {seg.value}
          </a>
        ) : (
          <span key={idx}>{seg.value}</span>
        ),
      )}
    </span>
  );
}

export default function JobPositionsTable({
  job,
  statusLabel,
  embeddedTables,
  sameOrgJobs,
}: {
  job: Job;
  statusLabel: string;
  embeddedTables: EmbeddedExcelTable[];
  sameOrgJobs: Job[];
}) {
  const methods = extractApplicationMethods(job.application_info || '');
  const hasMethods = hasApplicationMethods(methods);

  return (
    <section id="positions-table" className="scroll-mt-24 space-y-5">
      {/* 1. 本条岗位与要求一览表（所有详情页一眼可见） */}
      <div className="rounded-2xl border border-border bg-surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-3">
          <div className="flex items-center gap-2">
            <Table2 className="h-4 w-4 text-brand" />
            <h2 className="text-sm font-semibold text-text-primary">岗位与要求一览表</h2>
          </div>
          <Link
            href="/tables"
            className="text-xs font-medium text-brand hover:text-brand-dark hover:underline"
          >
            查看全站岗位表格中心 →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse text-left text-xs leading-5">
            <tbody className="divide-y divide-border">
              <tr>
                <th className="w-28 bg-muted/30 px-3 py-2.5 font-medium text-text-secondary whitespace-nowrap">
                  岗位名称
                </th>
                <td className="px-3 py-2.5 font-medium text-text-primary" colSpan={3}>
                  {job.title}
                </td>
              </tr>
              <tr>
                <th className="w-28 bg-muted/30 px-3 py-2.5 font-medium text-text-secondary whitespace-nowrap">
                  招聘单位
                </th>
                <td className="px-3 py-2.5 text-text-primary">{job.organization}</td>
                <th className="w-24 bg-muted/30 px-3 py-2.5 font-medium text-text-secondary whitespace-nowrap border-l border-border">
                  工作地点
                </th>
                <td className="px-3 py-2.5 text-text-primary">
                  {job.location || [job.province, job.city].filter(Boolean).join(' ') || '详见原公告'}
                </td>
              </tr>
              <tr>
                <th className="bg-muted/30 px-3 py-2.5 font-medium text-text-secondary whitespace-nowrap">
                  学历要求
                </th>
                <td className="px-3 py-2.5 text-text-primary">{job.education || '详见原公告'}</td>
                <th className="bg-muted/30 px-3 py-2.5 font-medium text-text-secondary whitespace-nowrap border-l border-border">
                  公开薪资
                </th>
                <td className="px-3 py-2.5 font-medium text-brand-dark">
                  {job.salary || '详见原公告'}
                </td>
              </tr>
              <tr>
                <th className="bg-muted/30 px-3 py-2.5 font-medium text-text-secondary whitespace-nowrap">
                  专业/方向要求
                </th>
                <td className="px-3 py-2.5 text-text-secondary" colSpan={3}>
                  {job.original_major_requirements || '详见原公告'}
                </td>
              </tr>
              <tr>
                <th className="bg-muted/30 px-3 py-2.5 font-medium text-text-secondary whitespace-nowrap">
                  报名截止
                </th>
                <td className="px-3 py-2.5 text-text-primary">
                  {job.deadline || '未设固定截止日（详见原公告）'}
                </td>
                <th className="bg-muted/30 px-3 py-2.5 font-medium text-text-secondary whitespace-nowrap border-l border-border">
                  当前状态
                </th>
                <td className="px-3 py-2.5 text-text-primary">{statusLabel}</td>
              </tr>
              <tr>
                <th className="bg-muted/30 px-3 py-2.5 font-medium text-text-secondary whitespace-nowrap">
                  报名方式
                </th>
                <td className="px-3 py-2.5" colSpan={3}>
                  {hasMethods ? (
                    <div className="flex flex-wrap gap-2">
                      {methods.urls.map((url) => (
                        <a
                          key={url}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex max-w-full items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-blue-700 hover:bg-blue-100"
                        >
                          <Link2 className="h-3 w-3 shrink-0" />
                          <span className="truncate max-w-[260px]">{url}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      ))}
                      {methods.emails.map((email) => (
                        <a
                          key={email}
                          href={`mailto:${email}`}
                          className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-emerald-700 hover:bg-emerald-100"
                        >
                          <Mail className="h-3 w-3 shrink-0" />
                          <span>{email}</span>
                        </a>
                      ))}
                      {methods.phones.map((phone) => (
                        <a
                          key={phone}
                          href={`tel:${phone}`}
                          className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-700 hover:bg-amber-100"
                        >
                          <Phone className="h-3 w-3 shrink-0" />
                          <span>{phone}</span>
                        </a>
                      ))}
                    </div>
                  ) : job.application_info ? (
                    <span className="text-text-secondary">
                      <RenderLinkedText text={job.application_info} />
                    </span>
                  ) : (
                    <a
                      href={job.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-brand hover:underline"
                    >
                      前往原公告查看报名入口 <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. 内嵌的原始 Excel 岗位表（匹配到该单位时直接展示） */}
      {embeddedTables.map((table) => (
        <div
          key={`${table.sourceTitle}-${table.sheetName}`}
          className="rounded-2xl border border-brand/30 bg-surface overflow-hidden"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand/20 bg-brand/5 px-4 py-3">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-brand" />
              <h3 className="text-sm font-semibold text-brand-dark">
                关联 Excel 原表：{table.sourceTitle}（{table.sheetName} · 共 {table.totalMatchedRows} 行）
              </h3>
            </div>
            <Link
              href="/tables"
              className="text-xs font-medium text-brand hover:text-brand-dark hover:underline"
            >
              在表格中心搜索全部 →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-left text-xs leading-5">
              <thead className="bg-muted text-text-primary">
                <tr>
                  <th className="border-b border-r border-border px-2.5 py-2 font-semibold whitespace-nowrap">
                    #
                  </th>
                  <th className="border-b border-r border-border px-2.5 py-2 font-semibold whitespace-nowrap">
                    报名方式
                  </th>
                  {table.headers.map((header, idx) => (
                    <th
                      key={`${header}-${idx}`}
                      className="border-b border-r border-border px-2.5 py-2 font-semibold whitespace-nowrap last:border-r-0"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {table.rows.map((row) => (
                  <tr key={row.rowIndex} className="hover:bg-muted/30 align-top">
                    <td className="border-r border-border px-2.5 py-2 text-text-secondary tabular-nums whitespace-nowrap">
                      {row.rowIndex}
                    </td>
                    <td className="border-r border-border px-2.5 py-2 min-w-[150px] max-w-[220px]">
                      {row.hasMethod ? (
                        <div className="flex flex-col gap-1">
                          {row.methods.urls.map((url) => (
                            <a
                              key={url}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-700 hover:underline break-all"
                            >
                              <Link2 className="h-3 w-3 shrink-0" />
                              <span className="line-clamp-1">{url}</span>
                            </a>
                          ))}
                          {row.methods.emails.map((email) => (
                            <a
                              key={email}
                              href={`mailto:${email}`}
                              className="inline-flex items-center gap-1 text-emerald-700 hover:underline break-all"
                            >
                              <Mail className="h-3 w-3 shrink-0" />
                              <span>{email}</span>
                            </a>
                          ))}
                          {row.methods.phones.map((phone) => (
                            <a
                              key={phone}
                              href={`tel:${phone}`}
                              className="inline-flex items-center gap-1 text-amber-700 hover:underline whitespace-nowrap"
                            >
                              <Phone className="h-3 w-3 shrink-0" />
                              <span>{phone}</span>
                            </a>
                          ))}
                        </div>
                      ) : (
                        <span className="text-text-secondary/50">—</span>
                      )}
                    </td>
                    {row.cells.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="border-r border-border px-2.5 py-2 text-text-secondary min-w-[100px] max-w-[300px] last:border-r-0"
                      >
                        <RenderLinkedText text={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {table.truncated && (
            <div className="border-t border-border bg-muted/30 px-4 py-2 text-xs text-text-secondary">
              当前内嵌展示前 {table.rows.length} 行（共 {table.totalMatchedRows} 行），完整数据请点击右上角前往「岗位表格」中心筛选查看。
            </div>
          )}
        </div>
      ))}

      {/* 3. 同单位多岗位横向对比表（存在同单位其他岗位时） */}
      {sameOrgJobs.length > 0 && (
        <div className="rounded-2xl border border-border bg-surface overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
            <h3 className="text-xs font-semibold text-text-primary">
              同单位其他招聘岗位一览（{sameOrgJobs.length} 条）
            </h3>
            <Link
              href={`/jobs?q=${encodeURIComponent(job.organization)}`}
              className="text-xs font-medium text-brand hover:underline"
            >
              筛选该单位全部 →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-left text-xs leading-5">
              <thead className="bg-muted/20 text-text-secondary">
                <tr>
                  <th className="border-b border-r border-border px-3 py-2 font-medium">岗位名称</th>
                  <th className="border-b border-r border-border px-3 py-2 font-medium whitespace-nowrap">学历</th>
                  <th className="border-b border-r border-border px-3 py-2 font-medium whitespace-nowrap">薪资</th>
                  <th className="border-b border-border px-3 py-2 font-medium whitespace-nowrap">截止日期</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sameOrgJobs.map((item) => (
                  <tr key={item.id} className="hover:bg-muted/30">
                    <td className="border-r border-border px-3 py-2">
                      <Link
                        href={`/jobs/${item.id}`}
                        className="font-medium text-text-primary hover:text-brand hover:underline"
                      >
                        {item.title}
                      </Link>
                    </td>
                    <td className="border-r border-border px-3 py-2 text-text-secondary whitespace-nowrap">
                      {item.education || '详见公告'}
                    </td>
                    <td className="border-r border-border px-3 py-2 text-brand-dark whitespace-nowrap">
                      {item.salary || '—'}
                    </td>
                    <td className="px-3 py-2 text-text-secondary whitespace-nowrap">
                      {item.deadline || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
