import ExcelTableViewer from '@/components/tables/excel-table-viewer';
import { loadExcelRecruitmentTables } from '@/lib/excel-tables';

export const metadata = {
  title: '招聘岗位表格 | 交点 Careers',
  description: '直接在线浏览招聘 Excel 岗位表、CSV 清单与全量岗位总表，并自动提取报名链接、投递邮箱与联系电话。',
};

export default function RecruitmentTablesPage() {
  const files = loadExcelRecruitmentTables();
  const totalRows = files.reduce((sum, f) => sum + f.totalRows, 0);
  const totalEmails = files.reduce((sum, f) => sum + f.methodsSummary.emailCount, 0);
  const totalUrls = files.reduce((sum, f) => sum + f.methodsSummary.urlCount, 0);

  return (
    <article className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-semibold text-text-primary">招聘岗位表格</h1>
        <p className="text-sm leading-6 text-text-secondary">
          汇总展示站内全量岗位总表（含「AI4S 与科研项目管理」「含岗位表/附件的公告」专题工作表）、原始招聘 Excel 表格与 CSV 清单，无需下载打开即可直接浏览与检索。系统已自动提取表格中的{' '}
          <strong className="font-medium text-text-primary">{totalUrls}</strong> 个报名/公告链接与{' '}
          <strong className="font-medium text-text-primary">{totalEmails}</strong> 个投递邮箱（当前共收录{' '}
          <strong className="font-medium text-text-primary">{files.length}</strong> 份表格、{' '}
          <strong className="font-medium text-text-primary">{totalRows}</strong> 行记录）。
        </p>
      </header>

      <ExcelTableViewer files={files} />
    </article>
  );
}
