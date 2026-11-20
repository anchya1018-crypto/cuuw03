import * as XLSX from 'xlsx';

export interface PesticideLimit {
  analyte: string;
  limit: number;
  loq: number;
}

export interface BatchRawRow {
  id: string;
  sampleId: string;
  matrix: string;
  analyte: string;
  area: string;
  isArea: string;
  concRaw: string;
}

export type MergeStatus = 'ok' | 'loq' | 'exceed' | 'error';

export interface MergedResultRow {
  id: string;
  sampleId: string;
  matrix: string;
  analyte: string;
  area: string;
  isArea: string;
  concRaw: string;
  concNum: number | null;
  limit: number | null;
  loq: number | null;
  exceedRatio: number | null;
  status: MergeStatus;
  statusLabel: string;
}

export const DEFAULT_PESTICIDE_LIMITS: PesticideLimit[] = [
  { analyte: 'Carbofuran', limit: 0.02, loq: 0.01 },
  { analyte: 'Imidacloprid', limit: 0.5, loq: 0.01 },
  { analyte: 'Acetamiprid', limit: 0.2, loq: 0.01 },
  { analyte: 'Chlorpyrifos', limit: 0.05, loq: 0.01 },
  { analyte: 'Fipronil', limit: 0.005, loq: 0.01 },
];

function normalizeHeaderKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/[\s._()-]/g, '');
}

const HEADER_ALIASES: Record<string, keyof Omit<BatchRawRow, 'id'>> = {
  sampleid: 'sampleId',
  樣品編號: 'sampleId',
  matrix: 'matrix',
  基質: 'matrix',
  樣品類型: 'matrix',
  analyte: 'analyte',
  化合物: 'analyte',
  農藥名稱: 'analyte',
  area: 'area',
  peakarea: 'area',
  isarea: 'isArea',
  istdarea: 'isArea',
  'calcconcmg/kg': 'concRaw',
  'concmg/kg': 'concRaw',
  calcconc: 'concRaw',
  濃度: 'concRaw',
  '濃度mg/kg': 'concRaw',
};

/**
 * 解析單個批次表格（相容不同人員匯出的表頭別名）
 */
export function parseBatchMatrix(matrix: string[][], sourceTag = 'b'): BatchRawRow[] {
  if (matrix.length === 0) return [];

  const firstRow = matrix[0].map(normalizeHeaderKey);
  const colMap: Partial<Record<keyof Omit<BatchRawRow, 'id'>, number>> = {};

  firstRow.forEach((key, idx) => {
    const mapped = HEADER_ALIASES[key];
    if (mapped && colMap[mapped] === undefined) {
      colMap[mapped] = idx;
    }
  });

  const hasHeader =
    colMap.sampleId !== undefined &&
    colMap.analyte !== undefined &&
    colMap.concRaw !== undefined;

  const startIdx = hasHeader ? 1 : 0;
  const idxSample = colMap.sampleId ?? 0;
  const idxMatrix = colMap.matrix ?? 1;
  const idxAnalyte = colMap.analyte ?? 2;
  const idxArea = colMap.area ?? 3;
  const idxIsArea = colMap.isArea ?? 4;
  const idxConc = colMap.concRaw ?? 5;

  const rows: BatchRawRow[] = [];
  for (let i = startIdx; i < matrix.length; i++) {
    const cols = matrix[i];
    const sampleId = (cols[idxSample] ?? '').trim();
    const analyte = (cols[idxAnalyte] ?? '').trim();
    if (!sampleId && !analyte) continue;

    rows.push({
      id: `${sourceTag}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      sampleId,
      matrix: (cols[idxMatrix] ?? '').trim(),
      analyte,
      area: (cols[idxArea] ?? '').trim(),
      isArea: (cols[idxIsArea] ?? '').trim(),
      concRaw: (cols[idxConc] ?? '').trim(),
    });
  }
  return rows;
}

/**
 * 解析自訂容許量對照表 (Analyte, 容許量, LOQ)
 */
export function parseLimitsMatrix(matrix: string[][]): PesticideLimit[] {
  if (matrix.length === 0) return [];
  const first = matrix[0].map((c) => c.trim().toLowerCase());
  const hasHeader =
    first.some((c) => c.includes('analyte') || c.includes('農藥') || c.includes('化合物'));
  const startIdx = hasHeader ? 1 : 0;

  const limits: PesticideLimit[] = [];
  for (let i = startIdx; i < matrix.length; i++) {
    const cols = matrix[i];
    const analyte = (cols[0] ?? '').trim();
    const limit = Number((cols[1] ?? '').trim());
    const loq = Number((cols[2] ?? '').trim());
    if (!analyte || !Number.isFinite(limit) || limit <= 0) continue;
    limits.push({
      analyte,
      limit,
      loq: Number.isFinite(loq) && loq >= 0 ? loq : 0.01,
    });
  }
  return limits;
}

/**
 * 彙整多批次資料、標準化農藥名稱、依樣品編號排序並比對容許量
 */
export function evaluateMergedRows(
  rawRows: BatchRawRow[],
  limits: PesticideLimit[]
): MergedResultRow[] {
  const limitMap = new Map<string, PesticideLimit>();
  for (const item of limits) {
    limitMap.set(item.analyte.trim().toLowerCase(), item);
  }

  const evaluated: MergedResultRow[] = rawRows.map((row) => {
    const sampleId = row.sampleId.trim() || '未命名樣品';
    const matrix = row.matrix.trim() || '-';
    const analyteKey = row.analyte.trim().toLowerCase();
    const matchedLimit = limitMap.get(analyteKey);
    const standardAnalyte = matchedLimit
      ? matchedLimit.analyte
      : row.analyte.trim() || '-';

    const concRaw = row.concRaw.trim();

    if (!matchedLimit) {
      return {
        ...row,
        sampleId,
        matrix,
        analyte: standardAnalyte,
        concRaw,
        concNum: null,
        limit: null,
        loq: null,
        exceedRatio: null,
        status: 'error',
        statusLabel: `對照表查無農藥「${standardAnalyte}」`,
      };
    }

    if (concRaw.toLowerCase() === '<loq') {
      return {
        ...row,
        sampleId,
        matrix,
        analyte: standardAnalyte,
        concRaw: '<LOQ',
        concNum: null,
        limit: matchedLimit.limit,
        loq: matchedLimit.loq,
        exceedRatio: null,
        status: 'loq',
        statusLabel: '<LOQ（未超標）',
      };
    }

    const concNum = concRaw === '' ? NaN : Number(concRaw);
    if (!Number.isFinite(concNum) || concNum < 0) {
      return {
        ...row,
        sampleId,
        matrix,
        analyte: standardAnalyte,
        concRaw: concRaw || '-',
        concNum: null,
        limit: matchedLimit.limit,
        loq: matchedLimit.loq,
        exceedRatio: null,
        status: 'error',
        statusLabel: concRaw === '' ? '缺少濃度數值' : '濃度格式無效',
      };
    }

    if (concNum > matchedLimit.limit) {
      return {
        ...row,
        sampleId,
        matrix,
        analyte: standardAnalyte,
        concRaw,
        concNum,
        limit: matchedLimit.limit,
        loq: matchedLimit.loq,
        exceedRatio: concNum / matchedLimit.limit,
        status: 'exceed',
        statusLabel: '超過容許量',
      };
    }

    return {
      ...row,
      sampleId,
      matrix,
      analyte: standardAnalyte,
      concRaw,
      concNum,
      limit: matchedLimit.limit,
      loq: matchedLimit.loq,
      exceedRatio: null,
      status: 'ok',
      statusLabel: '合格',
    };
  });

  // 依樣品編號排序（保留同一樣品內原有農藥順序）
  return evaluated.sort((a, b) =>
    a.sampleId.localeCompare(b.sampleId, 'zh-Hant', { numeric: true })
  );
}

export interface MergeSummary {
  uniqueSampleCount: number;
  totalRows: number;
  okCount: number;
  loqCount: number;
  exceedCount: number;
  errorCount: number;
}

export function summarizeMerged(rows: MergedResultRow[]): MergeSummary {
  const sampleSet = new Set<string>();
  let okCount = 0;
  let loqCount = 0;
  let exceedCount = 0;
  let errorCount = 0;

  for (const r of rows) {
    sampleSet.add(r.sampleId);
    if (r.status === 'ok') okCount++;
    else if (r.status === 'loq') loqCount++;
    else if (r.status === 'exceed') exceedCount++;
    else errorCount++;
  }

  return {
    uniqueSampleCount: sampleSet.size,
    totalRows: rows.length,
    okCount,
    loqCount,
    exceedCount,
    errorCount,
  };
}

/**
 * 匯出雙工作表 Excel (.xlsx)：工作表 1「完整總表」、工作表 2「超過容許量清單」
 */
export function downloadMergedXlsx(
  filename: string,
  allRows: MergedResultRow[],
  exceedRows: MergedResultRow[]
): void {
  const allHeaders = [
    '樣品編號',
    '基質',
    '農藥名稱',
    'Area',
    'IS Area',
    '濃度 (mg/kg)',
    '示範容許量 (mg/kg)',
    'LOQ (mg/kg)',
    '判定結果',
  ];
  const allData = allRows.map((r) => [
    r.sampleId,
    r.matrix,
    r.analyte,
    r.area || '-',
    r.isArea || '-',
    r.concRaw,
    r.limit ?? '-',
    r.loq ?? '-',
    r.statusLabel,
  ]);

  const exceedHeaders = [
    '樣品編號',
    '基質',
    '農藥名稱',
    '實測濃度 (mg/kg)',
    '示範容許量 (mg/kg)',
    '超標倍數',
    'LOQ (mg/kg)',
  ];
  const exceedData = exceedRows.map((r) => [
    r.sampleId,
    r.matrix,
    r.analyte,
    r.concRaw,
    r.limit ?? '-',
    r.exceedRatio !== null ? `${r.exceedRatio.toFixed(2)}x` : '-',
    r.loq ?? '-',
  ]);

  const wb = XLSX.utils.book_new();
  const wsAll = XLSX.utils.aoa_to_sheet([allHeaders, ...allData]);
  const wsExceed = XLSX.utils.aoa_to_sheet([exceedHeaders, ...exceedData]);
  XLSX.utils.book_append_sheet(wb, wsAll, '完整總表');
  XLSX.utils.book_append_sheet(wb, wsExceed, '超過容許量清單');
  const safeName = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  XLSX.writeFile(wb, safeName);
}
