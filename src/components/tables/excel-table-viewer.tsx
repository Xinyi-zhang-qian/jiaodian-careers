'use client';

import { useMemo, useState } from 'react';
import { ExternalLink, FileSpreadsheet, Mail, Phone, Search, Link2, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ParsedExcelFile } from '@/lib/excel-tables';
import { linkifyTextSegments } from '@/lib/extract-apply-methods';

const PAGE_SIZE = 40;

function CellContent({ value }: { value: string }) {
  if (!value) return <span className="text-text-secondary/40">—</span>;
  const segments = linkifyTextSegments(value);
  return (
    <span className="whitespace-pre-wrap break-words">
      {segments.map((seg, idx) => {
        if (seg.type === 'url' && seg.href) {
          return (
            <a
              key={`${idx}-${seg.href}`}
              href={seg.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand underline decoration-brand/40 underline-offset-2 hover:text-brand-dark"
            >
              {seg.value}
            </a>
          );
        }
        if (seg.type === 'email' && seg.href) {
          return (
            <a
              key={`${idx}-${seg.href}`}
              href={seg.href}
              className="text-brand underline decoration-brand/40 underline-offset-2 hover:text-brand-dark"
            >
              {seg.value}
            </a>
          );
        }
        return <span key={idx}>{seg.value}</span>;
      })}
    </span>
  );
}

export default function ExcelTableViewer({ files }: { files: ParsedExcelFile[] }) {
  const [activeFileId, setActiveFileId] = useState<string>(files[0]?.id ?? '');
  const activeFile = files.find((f) => f.id === activeFileId) ?? files[0];

  const [activeSheetName, setActiveSheetName] = useState<string>(
    activeFile?.sheets[0]?.name ?? '',
  );
  const activeSheet =
    activeFile?.sheets.find((s) => s.name === activeSheetName) ?? activeFile?.sheets[0];

  const [query, setQuery] = useState('');
  const [onlyWithMethods, setOnlyWithMethods] = useState(false);
  const [showAllMethods, setShowAllMethods] = useState(false);
  const [page, setPage] = useState(1);

  const handleSelectFile = (file: ParsedExcelFile) => {
    setActiveFileId(file.id);
    setActiveSheetName(file.sheets[0]?.name ?? '');
    setQuery('');
    setOnlyWithMethods(false);
    setShowAllMethods(false);
    setPage(1);
  };

  const handleSelectSheet = (sheetName: string) => {
    setActiveSheetName(sheetName);
    setShowAllMethods(false);
    setPage(1);
  };

  const filteredRows = useMemo(() => {
    if (!activeSheet) return [];
    const q = query.trim().toLowerCase();
    return activeSheet.rows.filter((row) => {
      if (onlyWithMethods && !row.hasMethod) return false;
      if (!q) return true;
      return row.cells.some((c) => c.toLowerCase().includes(q));
    });
  }, [activeSheet, query, onlyWithMethods]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleRows = filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  if (!activeFile || !activeSheet) {
    return (
      <div className="rounded-2xl border border-border bg-muted p-8 text-center text-sm text-text-secondary">
        当前 `招聘文件/` 目录下暂无可解析的 Excel 岗位表。
      </div>
    );
  }

  const maxPreview = 12;
  const previewUrls = showAllMethods ? activeSheet.methods.urls : activeSheet.methods.urls.slice(0, maxPreview);
  const previewEmails = showAllMethods ? activeSheet.methods.emails : activeSheet.methods.emails.slice(0, maxPreview);
  const previewPhones = showAllMethods ? activeSheet.methods.phones : activeSheet.methods.phones.slice(0, maxPreview);
  const hasHiddenMethods =
    activeSheet.methods.urls.length > maxPreview ||
    activeSheet.methods.emails.length > maxPreview ||
    activeSheet.methods.phones.length > maxPreview;

  return (
    <div className="space-y-6">
      {/* 文件选择列表 */}
      <section aria-label="选择招聘 Excel 表格" className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {files.map((file) => {
          const isActive = file.id === activeFile.id;
          return (
            <button
              key={file.id}
              type="button"
              onClick={() => handleSelectFile(file)}
              className={`text-left rounded-xl border p-4 transition-colors ${
                isActive
                  ? 'border-brand bg-brand/5 ring-1 ring-brand/30'
                  : 'border-border bg-surface hover:border-brand/60'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <FileSpreadsheet
                  className={`mt-0.5 h-5 w-5 shrink-0 ${isActive ? 'text-brand' : 'text-text-secondary'}`}
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text-primary line-clamp-2">
                    {file.title}
                  </p>
                  <p className="mt-1.5 text-xs text-text-secondary">
                    {file.sheets.length} 个工作表 · {file.totalRows} 行记录
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                    {file.methodsSummary.urlCount > 0 && (
                      <span className="rounded bg-blue-50 px-1.5 py-0.5 text-blue-700 border border-blue-200">
                        {file.methodsSummary.urlCount} 个链接
                      </span>
                    )}
                    {file.methodsSummary.emailCount > 0 && (
                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700 border border-emerald-200">
                        {file.methodsSummary.emailCount} 个邮箱
                      </span>
                    )}
                    {file.methodsSummary.phoneCount > 0 && (
                      <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-700 border border-amber-200">
                        {file.methodsSummary.phoneCount} 个电话
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* 当前文件工作表切换与提取出的报名方式汇总 */}
      <section className="rounded-2xl border border-border bg-surface p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-text-primary">{activeFile.title}</h2>
            <p className="mt-1 text-xs text-text-secondary">
              来源文件：{activeFile.fileName}（共 {activeSheet.rows.length} 行，其中 {activeSheet.rowsWithMethodsCount} 行含自动提取的报名方式）
            </p>
          </div>
        </div>

        {activeFile.sheets.length > 1 && (
          <div className="flex flex-wrap gap-2 border-b border-border pb-3">
            {activeFile.sheets.map((sheet) => {
              const selected = sheet.name === activeSheet.name;
              return (
                <button
                  key={sheet.name}
                  type="button"
                  onClick={() => handleSelectSheet(sheet.name)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    selected
                      ? 'border-brand bg-brand text-white'
                      : 'border-border bg-muted/40 text-text-secondary hover:border-brand hover:text-text-primary'
                  }`}
                >
                  {sheet.name} · {sheet.rows.length}
                </button>
              );
            })}
          </div>
        )}

        {/* 自动抓取的报名方式汇总 */}
        {(activeSheet.methods.urls.length > 0 ||
          activeSheet.methods.emails.length > 0 ||
          activeSheet.methods.phones.length > 0) && (
          <div className="rounded-xl border border-brand/20 bg-brand/5 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-brand-dark">
                本工作表自动抓取的报名方式（链接 / 邮箱 / 电话）
              </p>
              {hasHiddenMethods && (
                <button
                  type="button"
                  onClick={() => setShowAllMethods((prev) => !prev)}
                  className="text-xs font-medium text-brand hover:underline"
                >
                  {showAllMethods ? '收起部分' : '展开全部'}
                </button>
              )}
            </div>

            {previewUrls.length > 0 && (
              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
                  <Link2 className="h-3.5 w-3.5 text-blue-600" />
                  报名 / 公告网址（{activeSheet.methods.urls.length}）
                </p>
                <div className="flex flex-wrap gap-2">
                  {previewUrls.map((url) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-full items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs text-blue-700 hover:bg-blue-50"
                    >
                      <span className="truncate max-w-[320px]">{url}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {previewEmails.length > 0 && (
              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
                  <Mail className="h-3.5 w-3.5 text-emerald-600" />
                  投递邮箱（{activeSheet.methods.emails.length}）
                </p>
                <div className="flex flex-wrap gap-2">
                  {previewEmails.map((email) => (
                    <a
                      key={email}
                      href={`mailto:${email}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs text-emerald-700 hover:bg-emerald-50"
                    >
                      {email}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {previewPhones.length > 0 && (
              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
                  <Phone className="h-3.5 w-3.5 text-amber-600" />
                  联系电话（{activeSheet.methods.phones.length}）
                </p>
                <div className="flex flex-wrap gap-2">
                  {previewPhones.map((phone) => (
                    <a
                      key={phone}
                      href={`tel:${phone}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-xs text-amber-700 hover:bg-amber-50"
                    >
                      {phone}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 检索与筛选工具栏 */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="搜索岗位名称、专业、学院、邮箱或要求..."
              className="w-full rounded-lg border border-border bg-muted/30 py-2 pl-9 pr-3 text-sm text-text-primary placeholder:text-text-secondary/60 focus:border-brand focus:bg-surface focus:outline-none"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-text-secondary select-none">
            <input
              type="checkbox"
              checked={onlyWithMethods}
              onChange={(e) => {
                setOnlyWithMethods(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 rounded border-border accent-brand"
            />
            仅显示含报名方式（链接/邮箱/电话）的行
          </label>

          <span className="text-xs text-text-secondary">
            当前匹配 {filteredRows.length} 行
          </span>
        </div>

        {/* 可见 Excel 数据表格 */}
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="min-w-full border-collapse text-left text-xs leading-5">
            <thead className="bg-muted text-text-primary">
              <tr>
                <th className="sticky left-0 z-10 border-b border-r border-border bg-muted px-3 py-2.5 font-semibold whitespace-nowrap">
                  #
                </th>
                <th className="border-b border-r border-border px-3 py-2.5 font-semibold whitespace-nowrap">
                  提取的报名方式
                </th>
                {activeSheet.headers.map((header, idx) => (
                  <th
                    key={`${header}-${idx}`}
                    className="border-b border-r border-border px-3 py-2.5 font-semibold whitespace-nowrap last:border-r-0"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-surface">
              {visibleRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={activeSheet.headers.length + 2}
                    className="px-4 py-8 text-center text-sm text-text-secondary"
                  >
                    未找到符合筛选条件的表格记录。
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => (
                  <tr key={row.rowIndex} className="hover:bg-muted/30 align-top">
                    <td className="sticky left-0 z-10 border-r border-border bg-surface px-3 py-2.5 text-text-secondary tabular-nums whitespace-nowrap">
                      {row.rowIndex}
                    </td>
                    <td className="border-r border-border px-3 py-2.5 min-w-[180px] max-w-[260px]">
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
                        <span className="text-text-secondary/50">未检测到</span>
                      )}
                    </td>
                    {row.cells.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="border-r border-border px-3 py-2.5 text-text-secondary min-w-[120px] max-w-[360px] last:border-r-0"
                      >
                        <CellContent value={cell} />
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 分页控件 */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between gap-3 pt-1 text-xs text-text-secondary">
            <span>
              第 {safePage} / {totalPages} 页（每页 {PAGE_SIZE} 行）
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 hover:border-brand disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                上一页
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 hover:border-brand disabled:opacity-40"
              >
                下一页
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
