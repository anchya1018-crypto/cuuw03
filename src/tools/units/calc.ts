export type SampleMatrix = '水樣' | '土壤' | '食品';
export type WaterOutputUnit = 'mg/L' | 'µg/L';
export type SolidOutputUnit = 'mg/kg' | 'µg/kg';
export type SigFigs = 3 | 4;

export interface UnitInputRow {
  id: string;
  sampleId: string;
  sampleType: string;
  element: string;
  rawConc: string;
  rawUnit: string;
  dilutionFactor: string;
  finalVolumeMl: string;
  sampleWeightG: string;
}

export interface UnitCalcOptions {
  waterOutputUnit: WaterOutputUnit;
  solidOutputUnit: SolidOutputUnit;
  sigFigs: SigFigs;
}

export interface UnitResultRow {
  id: string;
  sampleId: string;
  sampleType: string;
  element: string;
  rawConc: string;
  normalizedUnit: string;
  dilutionFactor: string;
  finalVolumeMl: string;
  sampleWeightG: string;
  reportValue: number | null;
  reportFormatted: string;
  reportUnit: string;
  status: 'ok' | 'error';
  message: string;
}

export interface NormalizedUnitInfo {
  standardUnit: 'mg/L' | 'µg/L' | 'ng/L';
  toMgPerLFactor: number;
}

const VALID_MATRICES: ReadonlySet<string> = new Set(['水樣', '土壤', '食品']);

/**
 * 標準化上機濃度單位（忽略大小寫，並統一 ASCII u / Unicode µ / 希臘字母 μ）
 */
export function normalizeUnit(raw: string): NormalizedUnitInfo | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[\u00b5\u03bc]/g, 'u')
    .replace(/\s+/g, '');

  if (cleaned === 'mg/l' || cleaned === 'ppm' || cleaned === 'ug/ml') {
    return { standardUnit: 'mg/L', toMgPerLFactor: 1 };
  }
  if (cleaned === 'ug/l' || cleaned === 'ppb' || cleaned === 'ng/ml') {
    return { standardUnit: 'µg/L', toMgPerLFactor: 1e-3 };
  }
  if (cleaned === 'ng/l' || cleaned === 'ppt') {
    return { standardUnit: 'ng/L', toMgPerLFactor: 1e-6 };
  }
  return null;
}

/**
 * 依有效位數格式化數值，避免極低濃度被進位為 0
 */
export function formatSigFigs(value: number, sigFigs: SigFigs): string {
  if (!Number.isFinite(value)) return '-';
  if (value === 0) return '0';
  return Number(value.toPrecision(sigFigs)).toString();
}

function parseStrictPositiveOrZero(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

export function calculateUnitRow(
  row: UnitInputRow,
  options: UnitCalcOptions
): UnitResultRow {
  const sampleId = row.sampleId.trim() || '未命名樣品';
  const sampleType = row.sampleType.trim();
  const element = row.element.trim() || '-';
  const rawConcStr = row.rawConc.trim();
  const rawUnitStr = row.rawUnit.trim();
  const dfStr = row.dilutionFactor.trim();
  const volStr = row.finalVolumeMl.trim();
  const weightStr = row.sampleWeightG.trim();

  const unitInfo = normalizeUnit(rawUnitStr);

  const makeError = (message: string, reportUnit = '-'): UnitResultRow => ({
    id: row.id,
    sampleId,
    sampleType: sampleType || '-',
    element,
    rawConc: rawConcStr,
    normalizedUnit: unitInfo ? unitInfo.standardUnit : rawUnitStr || '-',
    dilutionFactor: dfStr,
    finalVolumeMl: volStr,
    sampleWeightG: weightStr,
    reportValue: null,
    reportFormatted: '-',
    reportUnit,
    status: 'error',
    message,
  });

  if (!VALID_MATRICES.has(sampleType)) {
    return makeError(
      sampleType
        ? `未知樣品類型「${sampleType}」（僅支援水樣、土壤、食品）`
        : '缺少樣品類型'
    );
  }

  const targetUnit =
    sampleType === '水樣' ? options.waterOutputUnit : options.solidOutputUnit;

  if (rawConcStr === '') {
    return makeError('缺少上機濃度', targetUnit);
  }
  const concNum = parseStrictPositiveOrZero(rawConcStr);
  if (concNum === null || concNum < 0) {
    return makeError('上機濃度須為大於等於 0 的有效數值', targetUnit);
  }

  if (!unitInfo) {
    return makeError(
      rawUnitStr ? `不支援的單位「${rawUnitStr}」` : '缺少濃度單位',
      targetUnit
    );
  }

  const dfNum = parseStrictPositiveOrZero(dfStr);
  if (dfNum === null || dfNum <= 0) {
    return makeError('稀釋倍數須為大於 0 的有效數值', targetUnit);
  }

  const cInstMgL = concNum * unitInfo.toMgPerLFactor;

  if (sampleType === '水樣') {
    const baseMgL = cInstMgL * dfNum;
    const reportValue =
      options.waterOutputUnit === 'µg/L' ? baseMgL * 1000 : baseMgL;
    return {
      id: row.id,
      sampleId,
      sampleType,
      element,
      rawConc: rawConcStr,
      normalizedUnit: unitInfo.standardUnit,
      dilutionFactor: dfStr,
      finalVolumeMl: volStr || '-',
      sampleWeightG: weightStr || '-',
      reportValue,
      reportFormatted: formatSigFigs(reportValue, options.sigFigs),
      reportUnit: options.waterOutputUnit,
      status: 'ok',
      message: '換算成功',
    };
  }

  // 土壤或食品（固體基質）
  const volNum = parseStrictPositiveOrZero(volStr);
  if (volNum === null || volNum <= 0) {
    return makeError('固體樣品缺少定容體積 (mL) 或數值小於等於 0', targetUnit);
  }

  const weightNum = parseStrictPositiveOrZero(weightStr);
  if (weightNum === null || weightNum <= 0) {
    return makeError('固體樣品缺少樣品重 (g) 或數值小於等於 0', targetUnit);
  }

  const baseMgKg = (cInstMgL * dfNum * volNum) / weightNum;
  const reportValue =
    options.solidOutputUnit === 'µg/kg' ? baseMgKg * 1000 : baseMgKg;

  return {
    id: row.id,
    sampleId,
    sampleType,
    element,
    rawConc: rawConcStr,
    normalizedUnit: unitInfo.standardUnit,
    dilutionFactor: dfStr,
    finalVolumeMl: volStr,
    sampleWeightG: weightStr,
    reportValue,
    reportFormatted: formatSigFigs(reportValue, options.sigFigs),
    reportUnit: options.solidOutputUnit,
    status: 'ok',
    message: '換算成功',
  };
}

export interface UnitSummary {
  total: number;
  okCount: number;
  errorCount: number;
  waterCount: number;
  soilCount: number;
  foodCount: number;
}

export function summarizeResults(results: UnitResultRow[]): UnitSummary {
  let okCount = 0;
  let errorCount = 0;
  let waterCount = 0;
  let soilCount = 0;
  let foodCount = 0;

  for (const r of results) {
    if (r.status === 'ok') okCount++;
    else errorCount++;

    if (r.sampleType === '水樣') waterCount++;
    else if (r.sampleType === '土壤') soilCount++;
    else if (r.sampleType === '食品') foodCount++;
  }

  return {
    total: results.length,
    okCount,
    errorCount,
    waterCount,
    soilCount,
    foodCount,
  };
}
