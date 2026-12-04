import * as XLSX from 'xlsx';

export interface QcRawRow {
  id: string;
  date: string;
  qcSample: string;
  element: string;
  recoveryRaw: string;
}

export interface QcEvalOptions {
  useFixedLimits: boolean;
  fixedLower: number;
  fixedUpper: number;
}

export type QcPointStatus = 'ok' | 'warning' | 'out_of_control' | 'error';

export interface QcPointResult {
  id: string;
  date: string;
  qcSample: string;
  element: string;
  recovery: number | null;
  status: QcPointStatus;
  trendWarning: boolean;
  message: string;
}

export interface QcStats {
  validCount: number;
  errorCount: number;
  mean: number | null;
  sd: number | null;
  rsdPct: number | null;
  min: number | null;
  max: number | null;
  lwl: number | null; // -2 SD
  uwl: number | null; // +2 SD
  lcl: number | null; // -3 SD
  ucl: number | null; // +3 SD
  warningCount: number;
  outOfControlCount: number;
  trendCount: number;
}

export function parseQcMatrix(matrix: string[][]): QcRawRow[] {
  if (matrix.length === 0) return [];
  const first = matrix[0].map((c) => c.trim().toLowerCase());
  const hasHeader = first.some(
    (c) =>
      c.includes('date') ||
      c.includes('日期') ||
      c.includes('recovery') ||
      c.includes('回收率')
  );
  const startIdx = hasHeader ? 1 : 0;

  const rows: QcRawRow[] = [];
  for (let i = startIdx; i < matrix.length; i++) {
    const cols = matrix[i];
    const date = (cols[0] ?? '').trim();
    const recoveryRaw = (cols[3] ?? '').trim();
    if (!date && !recoveryRaw) continue;
    rows.push({
      id: `qc-${i}-${Math.random().toString(36).slice(2, 6)}`,
      date,
      qcSample: (cols[1] ?? '').trim() || 'LCS',
      element: (cols[2] ?? '').trim() || '-',
      recoveryRaw,
    });
  }
  return rows;
}

export function evaluateQcSeries(
  rawRows: QcRawRow[],
  options: QcEvalOptions
): { stats: QcStats; points: QcPointResult[] } {
  const sorted = [...rawRows].sort((a, b) => a.date.localeCompare(b.date));

  const validValues: number[] = [];
  for (const r of sorted) {
    const val = r.recoveryRaw.trim() === '' ? NaN : Number(r.recoveryRaw.trim());
    if (r.date.trim() !== '' && Number.isFinite(val)) {
      validValues.push(val);
    }
  }

  const n = validValues.length;
  let mean: number | null = null;
  let sd: number | null = null;
  let rsdPct: number | null = null;
  let min: number | null = null;
  let max: number | null = null;
  let lwl: number | null = null;
  let uwl: number | null = null;
  let lcl: number | null = null;
  let ucl: number | null = null;

  if (n >= 1) {
    mean = validValues.reduce((acc, v) => acc + v, 0) / n;
    min = Math.min(...validValues);
    max = Math.max(...validValues);
  }

  if (n >= 2 && mean !== null) {
    const variance =
      validValues.reduce((acc, v) => acc + (v - mean!) ** 2, 0) / (n - 1);
    sd = Math.sqrt(variance);
    rsdPct = mean !== 0 ? (sd / Math.abs(mean)) * 100 : null;
    lwl = mean - 2 * sd;
    uwl = mean + 2 * sd;
    lcl = mean - 3 * sd;
    ucl = mean + 3 * sd;
  }

  let aboveRun = 0;
  let belowRun = 0;
  let errorCount = 0;
  let warningCount = 0;
  let outOfControlCount = 0;
  let trendCount = 0;

  const points: QcPointResult[] = sorted.map((r) => {
    const date = r.date.trim();
    const val = r.recoveryRaw.trim() === '' ? NaN : Number(r.recoveryRaw.trim());
    if (!date || !Number.isFinite(val)) {
      errorCount++;
      aboveRun = 0;
      belowRun = 0;
      return {
        id: r.id,
        date: date || '-',
        qcSample: r.qcSample,
        element: r.element,
        recovery: null,
        status: 'error',
        trendWarning: false,
        message: !date ? '缺少日期' : '回收率數值無效或缺漏',
      };
    }

    let trendWarning = false;
    if (mean !== null) {
      if (val > mean) {
        aboveRun++;
        belowRun = 0;
        if (aboveRun >= 7) trendWarning = true;
      } else if (val < mean) {
        belowRun++;
        aboveRun = 0;
        if (belowRun >= 7) trendWarning = true;
      } else {
        aboveRun = 0;
        belowRun = 0;
      }
    }
    if (trendWarning) trendCount++;

    const outOfStatControl =
      lcl !== null && ucl !== null && (val < lcl || val > ucl);
    const outOfFixed =
      options.useFixedLimits &&
      (val < options.fixedLower || val > options.fixedUpper);
    const inStatWarning =
      !outOfStatControl &&
      lwl !== null &&
      uwl !== null &&
      (val < lwl || val > uwl);

    if (outOfStatControl || outOfFixed) {
      outOfControlCount++;
      const reasons: string[] = [];
      if (outOfStatControl) reasons.push('超出 ±3 SD 管制線');
      if (outOfFixed) {
        reasons.push(`超出固定範圍 (${options.fixedLower}~${options.fixedUpper}%)`);
      }
      if (trendWarning) reasons.push('連續 7 點同側偏移');
      return {
        id: r.id,
        date,
        qcSample: r.qcSample,
        element: r.element,
        recovery: val,
        status: 'out_of_control',
        trendWarning,
        message: reasons.join('；'),
      };
    }

    if (inStatWarning) {
      warningCount++;
      return {
        id: r.id,
        date,
        qcSample: r.qcSample,
        element: r.element,
        recovery: val,
        status: 'warning',
        trendWarning,
        message: trendWarning
          ? '落在 ±2~3 SD 警戒區；連續 7 點同側偏移'
          : '落在 ±2~3 SD 警戒區',
      };
    }

    return {
      id: r.id,
      date,
      qcSample: r.qcSample,
      element: r.element,
      recovery: val,
      status: 'ok',
      trendWarning,
      message: trendWarning ? '連續 7 點同側偏移' : '正常',
    };
  });

  return {
    stats: {
      validCount: n,
      errorCount,
      mean,
      sd,
      rsdPct,
      min,
      max,
      lwl,
      uwl,
      lcl,
      ucl,
      warningCount,
      outOfControlCount,
      trendCount,
    },
    points,
  };
}

export function downloadQcXlsx(
  filename: string,
  stats: QcStats,
  points: QcPointResult[]
): void {
  const sumHeaders = ['指標項目', '數值'];
  const sumRows: (string | number)[][] = [
    ['有效點數', stats.validCount],
    ['平均值 (CL, %)', stats.mean !== null ? Number(stats.mean.toFixed(3)) : '-'],
    ['標準差 (SD, %)', stats.sd !== null ? Number(stats.sd.toFixed(3)) : '-'],
    ['%RSD', stats.rsdPct !== null ? Number(stats.rsdPct.toFixed(2)) : '-'],
    ['最小值 (%)', stats.min !== null ? stats.min : '-'],
    ['最大值 (%)', stats.max !== null ? stats.max : '-'],
    ['警戒下限 (-2 SD, %)', stats.lwl !== null ? Number(stats.lwl.toFixed(2)) : '-'],
    ['警戒上限 (+2 SD, %)', stats.uwl !== null ? Number(stats.uwl.toFixed(2)) : '-'],
    ['管制下限 (-3 SD, %)', stats.lcl !== null ? Number(stats.lcl.toFixed(2)) : '-'],
    ['管制上限 (+3 SD, %)', stats.ucl !== null ? Number(stats.ucl.toFixed(2)) : '-'],
    ['失控點數', stats.outOfControlCount],
    ['警戒點數', stats.warningCount],
    ['連續 7 點同側偏移次數', stats.trendCount],
  ];

  const detHeaders = ['日期', 'QC 樣品', '元素', '回收率 (%)', '判定狀態', '趨勢提示', '說明'];
  const detRows = points.map((p) => [
    p.date,
    p.qcSample,
    p.element,
    p.recovery ?? '-',
    p.status === 'ok'
      ? '正常'
      : p.status === 'warning'
        ? '警戒'
        : p.status === 'out_of_control'
          ? '失控'
          : '資料異常',
    p.trendWarning ? '是' : '否',
    p.message,
  ]);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([sumHeaders, ...sumRows]), '統計摘要');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([detHeaders, ...detRows]), 'QC明細');
  const safeName = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  XLSX.writeFile(wb, safeName);
}
