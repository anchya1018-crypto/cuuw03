export type ConcUnit = 'ppb' | 'ppm' | 'µg/L' | 'mg/L' | 'M' | 'mM' | 'µM';
export type VolUnit = 'µL' | 'mL' | 'L';

export interface DilutionInputRow {
  id: string;
  sampleName: string;
  c1: string;
  c1Unit: ConcUnit;
  c2: string;
  c2Unit: ConcUnit;
  v2: string;
  v2Unit: VolUnit;
}

export interface DilutionResultRow {
  id: string;
  sampleName: string;
  c1Display: string;
  c2Display: string;
  v2Display: string;
  v1: number | null;
  vSolvent: number | null;
  vUnit: VolUnit;
  dilutionFactor: number | null;
  status: 'ok' | 'warn' | 'error';
  message: string;
}

// 濃度單位分類：質量濃度統一換算為 ppb (µg/L)，莫耳濃度統一換算為 µM
const MASS_CONC_TO_PPB: Record<'ppb' | 'ppm' | 'µg/L' | 'mg/L', number> = {
  ppb: 1,
  'µg/L': 1,
  ppm: 1000,
  'mg/L': 1000,
};

const MOLAR_CONC_TO_UM: Record<'M' | 'mM' | 'µM', number> = {
  µM: 1,
  mM: 1000,
  M: 1_000_000,
};

const VOL_TO_UL: Record<VolUnit, number> = {
  µL: 1,
  mL: 1000,
  L: 1_000_000,
};

function isMassUnit(unit: ConcUnit): unit is 'ppb' | 'ppm' | 'µg/L' | 'mg/L' {
  return unit in MASS_CONC_TO_PPB;
}

function isMolarUnit(unit: ConcUnit): unit is 'M' | 'mM' | 'µM' {
  return unit in MOLAR_CONC_TO_UM;
}

export function convertConcentrationPair(
  c1: number,
  c1Unit: ConcUnit,
  c2: number,
  c2Unit: ConcUnit
): { c1Normalized: number; c2Normalized: number } | { error: string } {
  if (isMassUnit(c1Unit) && isMassUnit(c2Unit)) {
    return {
      c1Normalized: c1 * MASS_CONC_TO_PPB[c1Unit],
      c2Normalized: c2 * MASS_CONC_TO_PPB[c2Unit],
    };
  }
  if (isMolarUnit(c1Unit) && isMolarUnit(c2Unit)) {
    return {
      c1Normalized: c1 * MOLAR_CONC_TO_UM[c1Unit],
      c2Normalized: c2 * MOLAR_CONC_TO_UM[c2Unit],
    };
  }
  return {
    error: `濃度單位不相容（${c1Unit} 與 ${c2Unit} 無法直接換算）`,
  };
}

export function calculateDilutionRow(row: DilutionInputRow): DilutionResultRow {
  const name = row.sampleName.trim() || '未命名樣品';
  const c1 = Number(row.c1);
  const c2 = Number(row.c2);
  const v2 = Number(row.v2);

  const baseDisplay = {
    id: row.id,
    sampleName: name,
    c1Display: `${row.c1 || '-'} ${row.c1Unit}`,
    c2Display: `${row.c2 || '-'} ${row.c2Unit}`,
    v2Display: `${row.v2 || '-'} ${row.v2Unit}`,
    vUnit: row.v2Unit,
  };

  if (
    row.c1.trim() === '' ||
    row.c2.trim() === '' ||
    row.v2.trim() === '' ||
    Number.isNaN(c1) ||
    Number.isNaN(c2) ||
    Number.isNaN(v2)
  ) {
    return {
      ...baseDisplay,
      v1: null,
      vSolvent: null,
      dilutionFactor: null,
      status: 'error',
      message: '請輸入有效的數值',
    };
  }

  if (c1 <= 0 || c2 < 0 || v2 <= 0) {
    return {
      ...baseDisplay,
      v1: null,
      vSolvent: null,
      dilutionFactor: null,
      status: 'error',
      message: 'C1 與 V2 必須大於 0，且 C2 不可為負數',
    };
  }

  const converted = convertConcentrationPair(c1, row.c1Unit, c2, row.c2Unit);
  if ('error' in converted) {
    return {
      ...baseDisplay,
      v1: null,
      vSolvent: null,
      dilutionFactor: null,
      status: 'error',
      message: converted.error,
    };
  }

  const { c1Normalized, c2Normalized } = converted;

  if (c2Normalized > c1Normalized) {
    return {
      ...baseDisplay,
      v1: null,
      vSolvent: null,
      dilutionFactor: null,
      status: 'error',
      message: '目標濃度 C2 不可大於母液濃度 C1',
    };
  }

  const v1 = (c2Normalized * v2) / c1Normalized;
  const vSolvent = v2 - v1;
  const dilutionFactor = c2Normalized === 0 ? Infinity : c1Normalized / c2Normalized;
  const v1InUl = v1 * VOL_TO_UL[row.v2Unit];

  if (v1InUl > 0 && v1InUl < 1) {
    return {
      ...baseDisplay,
      v1,
      vSolvent,
      dilutionFactor,
      status: 'warn',
      message: `取樣體積僅 ${v1InUl.toFixed(3)} µL（< 1 µL），建議改採二階序列稀釋`,
    };
  }

  return {
    ...baseDisplay,
    v1,
    vSolvent,
    dilutionFactor,
    status: 'ok',
    message: '符合配製條件',
  };
}

export function formatNum(val: number | null, digits = 3): string {
  if (val === null || !Number.isFinite(val)) return '-';
  if (val === 0) return '0';
  if (Math.abs(val) < 0.001) return val.toExponential(2);
  return Number(val.toFixed(digits)).toString();
}
