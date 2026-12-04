import * as XLSX from 'xlsx';

export interface TefEntry {
  congener: string;
  tef: number;
}

export interface CongenerRawRow {
  id: string;
  sample: string;
  congener: string;
  concRaw: string;
  dlRaw: string;
  recoveryRaw: string;
}

export interface CongenerResultRow {
  id: string;
  sample: string;
  congener: string;
  concRaw: string;
  isNd: boolean;
  dl: number | null;
  tef: number | null;
  recovery: number | null;
  recoveryStatus: 'ok' | 'warn' | 'missing';
  teqLower: number | null;
  teqMiddle: number | null;
  teqUpper: number | null;
  status: 'ok' | 'error';
  message: string;
}

export interface SampleTeqSummary {
  sample: string;
  itemCount: number;
  detectedCount: number;
  ndCount: number;
  errorCount: number;
  qcWarnCount: number;
  teqLower: number;
  teqMiddle: number;
  teqUpper: number;
  topCongener: string;
  topSharePct: number;
}

export const WHO2005_TEF: TefEntry[] = [
  { congener: '2,3,7,8-TeCDD', tef: 1 },
  { congener: '1,2,3,7,8-PeCDD', tef: 1 },
  { congener: '1,2,3,4,7,8-HxCDD', tef: 0.1 },
  { congener: '1,2,3,6,7,8-HxCDD', tef: 0.1 },
  { congener: '1,2,3,7,8,9-HxCDD', tef: 0.1 },
  { congener: '1,2,3,4,6,7,8-HpCDD', tef: 0.01 },
  { congener: 'OCDD', tef: 0.0003 },
  { congener: '2,3,7,8-TeCDF', tef: 0.1 },
  { congener: '1,2,3,7,8-PeCDF', tef: 0.03 },
  { congener: '2,3,4,7,8-PeCDF', tef: 0.3 },
  { congener: '1,2,3,4,7,8-HxCDF', tef: 0.1 },
  { congener: '1,2,3,6,7,8-HxCDF', tef: 0.1 },
  { congener: '2,3,4,6,7,8-HxCDF', tef: 0.1 },
  { congener: '1,2,3,7,8,9-HxCDF', tef: 0.1 },
  { congener: '1,2,3,4,6,7,8-HpCDF', tef: 0.01 },
  { congener: '1,2,3,4,7,8,9-HpCDF', tef: 0.01 },
  { congener: 'OCDF', tef: 0.0003 },
];

export function parseTefMatrix(matrix: string[][]): TefEntry[] {
  if (matrix.length === 0) return [];
  const first = matrix[0].map((c) => c.trim().toLowerCase());
  const hasHeader = first.some((c) => c.includes('congener') || c.includes('tef'));
  const startIdx = hasHeader ? 1 : 0;

  const entries: TefEntry[] = [];
  for (let i = startIdx; i < matrix.length; i++) {
    const cols = matrix[i];
    const congener = (cols[0] ?? '').trim();
    const tef = Number((cols[1] ?? '').trim());
    if (!congener || !Number.isFinite(tef) || tef < 0) continue;
    entries.push({ congener, tef });
  }
  return entries;
}

export function parseCongenerMatrix(matrix: string[][]): CongenerRawRow[] {
  if (matrix.length === 0) return [];
  const first = matrix[0].map((c) => c.trim().toLowerCase());
  const hasHeader = first.some(
    (c) => c.includes('sample') || c.includes('congener') || c.includes('conc')
  );
  const startIdx = hasHeader ? 1 : 0;

  const rows: CongenerRawRow[] = [];
  for (let i = startIdx; i < matrix.length; i++) {
    const cols = matrix[i];
    const sample = (cols[0] ?? '').trim();
    const congener = (cols[1] ?? '').trim();
    if (!sample && !congener) continue;
    rows.push({
      id: `teq-${i}-${Math.random().toString(36).slice(2, 6)}`,
      sample,
      congener,
      concRaw: (cols[2] ?? '').trim(),
      dlRaw: (cols[3] ?? '').trim(),
      recoveryRaw: (cols[4] ?? '').trim(),
    });
  }
  return rows;
}

export function evaluateTeq(
  rawRows: CongenerRawRow[],
  tefList: TefEntry[],
  qcMin = 40,
  qcMax = 130
): { details: CongenerResultRow[]; summaries: SampleTeqSummary[] } {
  const tefMap = new Map<string, TefEntry>();
  for (const item of tefList) {
    tefMap.set(item.congener.trim().toLowerCase(), item);
  }

  const details: CongenerResultRow[] = rawRows.map((row) => {
    const sample = row.sample.trim() || '未命名樣品';
    const congenerRaw = row.congener.trim();
    const matchedTef = tefMap.get(congenerRaw.toLowerCase());
    const congener = matchedTef ? matchedTef.congener : congenerRaw || '-';
    const concRaw = row.concRaw.trim();
    const isNd = concRaw.toLowerCase() === 'nd';

    const dlNum = row.dlRaw.trim() === '' ? null : Number(row.dlRaw.trim());
    const validDl = dlNum !== null && Number.isFinite(dlNum) && dlNum >= 0 ? dlNum : null;

    const recNum =
      row.recoveryRaw.trim() === '' ? null : Number(row.recoveryRaw.trim());
    const validRec =
      recNum !== null && Number.isFinite(recNum) ? recNum : null;
    const recoveryStatus: 'ok' | 'warn' | 'missing' =
      validRec === null
        ? 'missing'
        : validRec < qcMin || validRec > qcMax
          ? 'warn'
          : 'ok';

    if (!matchedTef) {
      return {
        id: row.id,
        sample,
        congener,
        concRaw: concRaw || '-',
        isNd,
        dl: validDl,
        tef: null,
        recovery: validRec,
        recoveryStatus,
        teqLower: null,
        teqMiddle: null,
        teqUpper: null,
        status: 'error',
        message: `查無「${congener}」的 TEF 值`,
      };
    }

    const tef = matchedTef.tef;

    if (isNd) {
      if (validDl === null) {
        return {
          id: row.id,
          sample,
          congener,
          concRaw: 'ND',
          isNd: true,
          dl: null,
          tef,
          recovery: validRec,
          recoveryStatus,
          teqLower: null,
          teqMiddle: null,
          teqUpper: null,
          status: 'error',
          message: '濃度為 ND 但缺少有效 DL',
        };
      }
      return {
        id: row.id,
        sample,
        congener,
        concRaw: 'ND',
        isNd: true,
        dl: validDl,
        tef,
        recovery: validRec,
        recoveryStatus,
        teqLower: 0,
        teqMiddle: 0.5 * validDl * tef,
        teqUpper: validDl * tef,
        status: 'ok',
        message: recoveryStatus === 'warn' ? `回收率超出 ${qcMin}~${qcMax}%` : 'ND（正常）',
      };
    }

    const concNum = concRaw === '' ? NaN : Number(concRaw);
    if (!Number.isFinite(concNum) || concNum < 0) {
      return {
        id: row.id,
        sample,
        congener,
        concRaw: concRaw || '-',
        isNd: false,
        dl: validDl,
        tef,
        recovery: validRec,
        recoveryStatus,
        teqLower: null,
        teqMiddle: null,
        teqUpper: null,
        status: 'error',
        message: concRaw === '' ? '缺少實測濃度' : '濃度格式無效',
      };
    }

    const teqVal = concNum * tef;
    return {
      id: row.id,
      sample,
      congener,
      concRaw,
      isNd: false,
      dl: validDl,
      tef,
      recovery: validRec,
      recoveryStatus,
      teqLower: teqVal,
      teqMiddle: teqVal,
      teqUpper: teqVal,
      status: 'ok',
      message: recoveryStatus === 'warn' ? `回收率超出 ${qcMin}~${qcMax}%` : '正常',
    };
  });

  // 依 Sample 分組彙整
  const grouped = new Map<string, CongenerResultRow[]>();
  for (const d of details) {
    const list = grouped.get(d.sample) ?? [];
    list.push(d);
    grouped.set(d.sample, list);
  }

  const summaries: SampleTeqSummary[] = [];
  for (const [sample, items] of grouped.entries()) {
    let detectedCount = 0;
    let ndCount = 0;
    let errorCount = 0;
    let qcWarnCount = 0;
    let teqLower = 0;
    let teqMiddle = 0;
    let teqUpper = 0;
    let topCongener = '-';
    let topMiddle = -1;

    for (const item of items) {
      if (item.recoveryStatus === 'warn') qcWarnCount++;
      if (item.status === 'error') {
        errorCount++;
        continue;
      }
      if (item.isNd) ndCount++;
      else detectedCount++;

      teqLower += item.teqLower ?? 0;
      teqMiddle += item.teqMiddle ?? 0;
      teqUpper += item.teqUpper ?? 0;

      if ((item.teqMiddle ?? 0) > topMiddle) {
        topMiddle = item.teqMiddle ?? 0;
        topCongener = item.congener;
      }
    }

    const topSharePct = teqMiddle > 0 && topMiddle > 0 ? (topMiddle / teqMiddle) * 100 : 0;

    summaries.push({
      sample,
      itemCount: items.length,
      detectedCount,
      ndCount,
      errorCount,
      qcWarnCount,
      teqLower,
      teqMiddle,
      teqUpper,
      topCongener,
      topSharePct,
    });
  }

  return { details, summaries };
}

export function formatTeq(val: number | null, digits = 4): string {
  if (val === null || !Number.isFinite(val)) return '-';
  if (val === 0) return '0';
  return Number(val.toPrecision(digits)).toString();
}

export function downloadTeqXlsx(
  filename: string,
  summaries: SampleTeqSummary[],
  details: CongenerResultRow[]
): void {
  const sumHeaders = [
    '樣品編號',
    '檢出項數 / 總項數',
    'ND 項數',
    'Lower-bound TEQ (pg/g)',
    'Middle-bound TEQ (pg/g)',
    'Upper-bound TEQ (pg/g)',
    '主要貢獻同源物',
    '主要貢獻佔比 (%)',
    '回收率 QC 異常數',
    '資料異常數',
  ];
  const sumData = summaries.map((s) => [
    s.sample,
    `${s.detectedCount} / ${s.itemCount}`,
    s.ndCount,
    Number(s.teqLower.toPrecision(4)),
    Number(s.teqMiddle.toPrecision(4)),
    Number(s.teqUpper.toPrecision(4)),
    s.topCongener,
    s.topSharePct.toFixed(1),
    s.qcWarnCount,
    s.errorCount,
  ]);

  const detHeaders = [
    '樣品編號',
    '同源物 (Congener)',
    '實測濃度 (pg/g)',
    'DL (pg/g)',
    'TEF',
    'Lower TEQ',
    'Middle TEQ',
    'Upper TEQ',
    '13C Recovery (%)',
    '狀態說明',
  ];
  const detData = details.map((d) => [
    d.sample,
    d.congener,
    d.concRaw,
    d.dl ?? '-',
    d.tef ?? '-',
    formatTeq(d.teqLower),
    formatTeq(d.teqMiddle),
    formatTeq(d.teqUpper),
    d.recovery ?? '-',
    d.message,
  ]);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([sumHeaders, ...sumData]),
    '樣品TEQ總表'
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([detHeaders, ...detData]),
    '同源物明細'
  );
  const safeName = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  XLSX.writeFile(wb, safeName);
}
