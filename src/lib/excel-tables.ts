import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, parse } from 'node:path';
import { read, readFile, utils } from 'xlsx';
import jobsCatalog from '../data/jobs';
import { applicationStatus } from './data';
import {
  extractApplicationMethods,
  hasApplicationMethods,
  mergeApplicationMethods,
} from './extract-apply-methods';
import type { ExtractedApplicationMethods } from './extract-apply-methods';

export interface ParsedExcelRow {
  rowIndex: number;
  cells: string[];
  methods: ExtractedApplicationMethods;
  hasMethod: boolean;
}

export interface ParsedExcelSheet {
  name: string;
  headers: string[];
  rows: ParsedExcelRow[];
  methods: ExtractedApplicationMethods;
  rowsWithMethodsCount: number;
}

export interface ParsedExcelFile {
  id: string;
  fileName: string;
  title: string;
  category?: 'excel' | 'csv' | 'catalog';
  sheets: ParsedExcelSheet[];
  totalRows: number;
  methodsSummary: {
    urlCount: number;
    emailCount: number;
    phoneCount: number;
  };
}

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\r\n/g, '\n').trim();
}

/**
 * 识别工作表中的表头行索引：
 * 跳过只有 1 个非空单元格的大标题行（如 “XX大学2026年公开招聘岗位表”），
 * 取前 5 行中非空单元格数最多且不少于 2 列的行作为表头。
 */
function detectHeaderRowIndex(rows: string[][]): number {
  let bestIndex = 0;
  let bestCount = -1;
  const limit = Math.min(5, rows.length);
  for (let i = 0; i < limit; i++) {
    const nonEmpty = rows[i].filter((c) => c.length > 0).length;
    if (nonEmpty >= 2 && nonEmpty > bestCount) {
      bestCount = nonEmpty;
      bestIndex = i;
    }
  }
  return bestIndex;
}

function inferDisplayTitle(fileName: string, rawRows: string[][], headerIdx: number): string {
  const baseName = parse(fileName).name;
  const isHashName = /^[a-f0-9]{16,}$/i.test(baseName);
  if (headerIdx > 0) {
    const titleCandidate = rawRows
      .slice(0, headerIdx)
      .flat()
      .find((c) => c.length >= 4);
    if (titleCandidate && (isHashName || titleCandidate.length > baseName.length)) {
      return titleCandidate.replace(/\s+/g, ' ').trim();
    }
  }
  return baseName;
}

function trimEmptyColumns(headers: string[], dataRows: string[][]): {
  headers: string[];
  rows: string[][];
} {
  const maxCols = Math.max(headers.length, ...dataRows.map((r) => r.length), 0);
  const keepIndices: number[] = [];
  for (let col = 0; col < maxCols; col++) {
    const hasHeader = Boolean(headers[col]?.trim());
    const hasData = dataRows.some((r) => Boolean(r[col]?.trim()));
    if (hasHeader || hasData) keepIndices.push(col);
  }
  return {
    headers: keepIndices.map((idx, pos) => headers[idx]?.trim() || `列${pos + 1}`),
    rows: dataRows.map((r) => keepIndices.map((idx) => r[idx] ?? '')),
  };
}

function buildSheetFromMatrix(sheetName: string, matrix: string[][]): ParsedExcelSheet | null {
  const nonEmptyRows = matrix.filter((row) => row.some((cell) => cell.length > 0));
  if (nonEmptyRows.length === 0) return null;

  const headerIdx = detectHeaderRowIndex(nonEmptyRows);
  const rawHeaders = nonEmptyRows[headerIdx] ?? [];
  const rawDataRows = nonEmptyRows.slice(headerIdx + 1);
  const { headers, rows } = trimEmptyColumns(rawHeaders, rawDataRows);

  const parsedRows: ParsedExcelRow[] = rows.map((cells, idx) => {
    const methods = extractApplicationMethods(cells.join(' \n '));
    return {
      rowIndex: idx + 1,
      cells,
      methods,
      hasMethod: hasApplicationMethods(methods),
    };
  });

  const sheetMethods = mergeApplicationMethods(parsedRows.map((r) => r.methods));
  return {
    name: sheetName,
    headers,
    rows: parsedRows,
    methods: sheetMethods,
    rowsWithMethodsCount: parsedRows.filter((r) => r.hasMethod).length,
  };
}

function finalizeFile(
  id: string,
  fileName: string,
  title: string,
  category: ParsedExcelFile['category'],
  sheets: ParsedExcelSheet[],
): ParsedExcelFile {
  const allMethods = mergeApplicationMethods(sheets.map((s) => s.methods));
  return {
    id,
    fileName,
    title,
    category,
    sheets,
    totalRows: sheets.reduce((sum, s) => sum + s.rows.length, 0),
    methodsSummary: {
      urlCount: allMethods.urls.length,
      emailCount: allMethods.emails.length,
      phoneCount: allMethods.phones.length,
    },
  };
}

function loadCatalogSummaryTables(): ParsedExcelFile[] {
  const sortedJobs = [...jobsCatalog].sort((a, b) =>
    (b.published_at || '').localeCompare(a.published_at || ''),
  );

  const headers = [
    '编号',
    '岗位名称',
    '招聘单位',
    '城市',
    '单位类型',
    '学历要求',
    '专业要求',
    '公开薪资',
    '状态',
    '截止日期',
    '报名方式',
    '来源链接',
  ];

  const toRow = (job: (typeof jobsCatalog)[number], idx: number): ParsedExcelRow => {
    const cells = [
      String(job.id),
      job.title,
      job.organization,
      job.city || job.province,
      job.org_type,
      job.education || '详见原公告',
      job.original_major_requirements || '详见原公告',
      job.salary || '—',
      applicationStatus(job),
      job.deadline || '—',
      job.application_info || '详见原公告',
      job.source_url,
    ];
    const methods = extractApplicationMethods(`${job.application_info || ''} ${job.source_url || ''}`);
    return {
      rowIndex: idx + 1,
      cells,
      methods,
      hasMethod: hasApplicationMethods(methods),
    };
  };

  const allRows = sortedJobs.map(toRow);
  const fullSheet: ParsedExcelSheet = {
    name: '全部岗位总表',
    headers,
    rows: allRows,
    methods: mergeApplicationMethods(allRows.map((r) => r.methods)),
    rowsWithMethodsCount: allRows.filter((r) => r.hasMethod).length,
  };

  const tableHintJobs = sortedJobs.filter((j) =>
    /岗位表|职位表|一览表|需求表|附件|名单|明细表|招聘计划表/.test(
      [j.title, j.description, j.original_major_requirements, j.application_info].join(' '),
    ),
  );
  const tableHintRows = tableHintJobs.map(toRow);
  const hintSheet: ParsedExcelSheet = {
    name: '含岗位表/附件的公告',
    headers,
    rows: tableHintRows,
    methods: mergeApplicationMethods(tableHintRows.map((r) => r.methods)),
    rowsWithMethodsCount: tableHintRows.filter((r) => r.hasMethod).length,
  };

  const ai4sPmJobs = sortedJobs.filter(
    (j) =>
      j.platform_disciplines.includes('AI4S') ||
      (j.job_functions?.includes('项目管理') ?? false) ||
      /AI\s*for\s*Science|AI4S|科学智能|科研项目|项目管理|科研管理/i.test(
        [j.title, j.description, j.responsibilities].join(' '),
      ),
  );
  const ai4sPmRows = ai4sPmJobs.map(toRow);
  const ai4sSheet: ParsedExcelSheet = {
    name: 'AI4S与科研项目管理',
    headers,
    rows: ai4sPmRows,
    methods: mergeApplicationMethods(ai4sPmRows.map((r) => r.methods)),
    rowsWithMethodsCount: ai4sPmRows.filter((r) => r.hasMethod).length,
  };

  return [
    finalizeFile(
      '__catalog_all__',
      '站内岗位库（自动生成）',
      '站内全量招聘岗位总表（含 AI4S / 科研项目管理 / 附表公告专题）',
      'catalog',
      [fullSheet, ai4sSheet, hintSheet],
    ),
  ];
}

function loadCsvRecruitmentTables(): ParsedExcelFile[] {
  const dir = join(process.cwd(), 'public', 'data');
  if (!existsSync(dir)) return [];

  const csvMeta: Record<string, string> = {
    '江浙沪高校招聘清单.csv': '江浙沪高校招聘清单（含哲学方向与报名条件）',
    'robotics-market.csv': '机器人与具身智能招聘市场采样表',
  };

  const files = readdirSync(dir)
    .filter((name) => name.toLowerCase().endsWith('.csv'))
    .sort((a, b) => a.localeCompare(b, 'zh-CN'));

  const result: ParsedExcelFile[] = [];
  for (const fileName of files) {
    try {
      const csvText = readFileSync(join(dir, fileName), 'utf8').replace(/^\uFEFF/, '');
      const wb = read(csvText, { type: 'string', raw: true });
      const firstSheet = wb.Sheets[wb.SheetNames[0]];
      if (!firstSheet) continue;
      const matrix = utils
        .sheet_to_json<unknown[]>(firstSheet, { header: 1, defval: '' })
        .map((row) => row.map(cellToString));
      const sheet = buildSheetFromMatrix(parse(fileName).name, matrix);
      if (!sheet) continue;
      result.push(
        finalizeFile(
          `csv:${fileName}`,
          `public/data/${fileName}`,
          csvMeta[fileName] ?? parse(fileName).name,
          'csv',
          [sheet],
        ),
      );
    } catch {
      // 跳过无法解析的 CSV 文件。
    }
  }
  return result;
}

export interface EmbeddedExcelTable {
  sourceTitle: string;
  sheetName: string;
  headers: string[];
  rows: ParsedExcelRow[];
  totalMatchedRows: number;
  truncated: boolean;
}

let cachedExcelFiles: ParsedExcelFile[] | null = null;

function getCachedRawExcelFiles(): ParsedExcelFile[] {
  if (cachedExcelFiles) return cachedExcelFiles;
  const loaded: ParsedExcelFile[] = [];
  const dir = join(process.cwd(), '招聘文件');
  if (existsSync(dir)) {
    const fileNames = readdirSync(dir)
      .filter((name) => /\.xlsx?$/i.test(name) && !name.startsWith('~$'))
      .sort((a, b) => a.localeCompare(b, 'zh-CN'));

    for (const fileName of fileNames) {
      try {
        const workbook = readFile(join(dir, fileName));
        const sheets: ParsedExcelSheet[] = [];
        let inferredTitle = parse(fileName).name;

        workbook.SheetNames.forEach((sheetName, sheetIdx) => {
          const sheet = workbook.Sheets[sheetName];
          if (!sheet) return;
          const matrix = utils
            .sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' })
            .map((row) => row.map(cellToString));
          const nonEmptyRows = matrix.filter((row) => row.some((cell) => cell.length > 0));
          if (nonEmptyRows.length === 0) return;
          if (sheetIdx === 0) {
            const headerIdx = detectHeaderRowIndex(nonEmptyRows);
            inferredTitle = inferDisplayTitle(fileName, nonEmptyRows, headerIdx);
          }
          const parsed = buildSheetFromMatrix(sheetName, nonEmptyRows);
          if (parsed) sheets.push(parsed);
        });

        if (sheets.length > 0) {
          loaded.push(finalizeFile(fileName, fileName, inferredTitle, 'excel', sheets));
        }
      } catch {
        // 跳过损坏文件
      }
    }
  }
  cachedExcelFiles = loaded;
  return loaded;
}

function getOrgMatchNeedle(org: string): string {
  const clean = org.replace(/（.*?）|\(.*?\)/g, '').trim();
  // 对于「中国科学院XX研究所」「中国农业科学院XX研究所」等，保留完整机构名，避免误匹配其他分院/所。
  if (/^中国(?:科学|农业科学|社会科学)院/.test(clean)) {
    return clean;
  }
  const baseSchool = clean.match(/^(.+?(?:大学|学院|研究院|研究所|实验室|中心|博物馆|医院))/);
  return (baseSchool ? baseSchool[1] : clean).trim();
}

function rowMatchesOrg(cellText: string, fullOrg: string, needle: string): boolean {
  const cell = cellText.trim();
  if (!cell) return false;
  if (cell.includes(fullOrg)) return true;
  if (cell === needle) return true;
  // 若单位名本身含「大学」，避免把「浙江大学」误匹配到「浙江大学医学院附属XX医院」。
  if (needle.endsWith('大学') && cell.includes('医院') && !fullOrg.includes('医院')) {
    return false;
  }
  if (needle.length >= 4 && cell.includes(needle)) {
    // 防止「浙江大学」把「浙江大学科技园」「浙江大学医学院」混进普通院系表
    if (fullOrg !== needle && /医院|科技园/.test(cell) && !/医院|科技园/.test(fullOrg)) {
      return false;
    }
    return true;
  }
  return false;
}

/**
 * 为指定岗位查找可直接内嵌到详情页的原始 Excel 岗位表：
 * 1. 若文件名/标题命中该招聘单位，返回整张原表（最多前 30 行）；
 * 2. 若 `浙江招聘.xlsx` 等汇总表中有精确匹配该单位的行，仅抽取相关行组成内嵌表。
 */
export function findEmbeddedExcelTablesForJob(
  organization: string,
  maxRowsPerTable = 30,
): EmbeddedExcelTable[] {
  const fullOrg = organization.replace(/（.*?）|\(.*?\)/g, '').trim();
  const needle = getOrgMatchNeedle(organization);
  if (needle.length < 4) return [];

  const rawFiles = getCachedRawExcelFiles();
  const results: EmbeddedExcelTable[] = [];

  for (const file of rawFiles) {
    // 1. 单位专属 Excel 文件匹配
    if (file.title.includes(needle) || file.fileName.includes(needle)) {
      const sheet = file.sheets[0];
      if (sheet && sheet.rows.length > 0) {
        results.push({
          sourceTitle: file.title,
          sheetName: sheet.name,
          headers: sheet.headers,
          rows: sheet.rows.slice(0, maxRowsPerTable),
          totalMatchedRows: sheet.rows.length,
          truncated: sheet.rows.length > maxRowsPerTable,
        });
      }
      continue;
    }

    // 2. 综合汇总 Excel（如 浙江招聘.xlsx）按单位名精确抽取匹配行
    for (const sheet of file.sheets) {
      const matched = sheet.rows.filter((row) =>
        row.cells.slice(0, 3).some((cell) => rowMatchesOrg(cell, fullOrg, needle)),
      );
      if (matched.length > 0) {
        results.push({
          sourceTitle: file.title,
          sheetName: sheet.name,
          headers: sheet.headers,
          rows: matched.slice(0, maxRowsPerTable),
          totalMatchedRows: matched.length,
          truncated: matched.length > maxRowsPerTable,
        });
      }
    }
  }

  return results;
}

/**
 * 加载全部可直接展示的招聘表格：
 * 1. `招聘文件/` 下所有原始 Excel（.xlsx / .xls）
 * 2. `public/data/` 下已整理的 CSV 清单
 * 3. 站内全量招聘岗位总表（含 AI4S/科研项目管理、含附件岗位表公告专题工作表）
 */
export function loadExcelRecruitmentTables(): ParsedExcelFile[] {
  const excelFiles: ParsedExcelFile[] = [];
  const dir = join(process.cwd(), '招聘文件');

  if (existsSync(dir)) {
    const fileNames = readdirSync(dir)
      .filter((name) => /\.xlsx?$/i.test(name) && !name.startsWith('~$'))
      .sort((a, b) => a.localeCompare(b, 'zh-CN'));

    for (const fileName of fileNames) {
      try {
        const workbook = readFile(join(dir, fileName));
        const sheets: ParsedExcelSheet[] = [];
        let inferredTitle = parse(fileName).name;

        workbook.SheetNames.forEach((sheetName, sheetIdx) => {
          const sheet = workbook.Sheets[sheetName];
          if (!sheet) return;
          const matrix = utils
            .sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' })
            .map((row) => row.map(cellToString));
          const nonEmptyRows = matrix.filter((row) => row.some((cell) => cell.length > 0));
          if (nonEmptyRows.length === 0) return;
          if (sheetIdx === 0) {
            const headerIdx = detectHeaderRowIndex(nonEmptyRows);
            inferredTitle = inferDisplayTitle(fileName, nonEmptyRows, headerIdx);
          }
          const parsed = buildSheetFromMatrix(sheetName, nonEmptyRows);
          if (parsed) sheets.push(parsed);
        });

        if (sheets.length > 0) {
          excelFiles.push(finalizeFile(fileName, fileName, inferredTitle, 'excel', sheets));
        }
      } catch {
        // 跳过损坏或无法解析的文件，不中断其余表格展示。
      }
    }
  }

  const sortedExcel = excelFiles.sort((a, b) => {
    const scoreA = a.methodsSummary.urlCount + a.methodsSummary.emailCount;
    const scoreB = b.methodsSummary.urlCount + b.methodsSummary.emailCount;
    if (scoreA !== scoreB) return scoreB - scoreA;
    return b.totalRows - a.totalRows;
  });

  const csvFiles = loadCsvRecruitmentTables();
  const catalogFiles = loadCatalogSummaryTables();

  return [...catalogFiles, ...sortedExcel, ...csvFiles];
}
