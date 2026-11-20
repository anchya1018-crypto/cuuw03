export type CalibrationConcUnit = 'µg/L' | 'mg/L' | 'ng/L';

export interface StandardPointInput {
  id: string;
  label: string;
  conc: string;
  signal: string;
}

export interface UnknownSampleInput {
  id: string;
  sampleId: string;
  signal: string;
  dilutionFactor: string;
}

export interface LinearRegressionResult {
  valid: boolean;
  error?: string;
  slope: number | null;
  intercept: number | null;
  rSquared: number | null;
  pointCount: number;
  minConc: number | null;
  maxConc: number | null;
  points: { conc: number; signal: number; label: string }[];
}

export interface UnknownSampleResult {
  id: string;
  sampleId: string;
  signal: string;
  dilutionFactor: string;
  instrumentConc: number | null;
  finalConc: number | null;
  status: 'ok' | 'warn' | 'error';
  message: string;
}

export function fitLinearRegression(
  inputs: StandardPointInput[],
  forceOrigin = false
): LinearRegressionResult {
  const validPoints: { conc: number; signal: number; label: string }[] = [];

  for (const item of inputs) {
    const concStr = item.conc.trim();
    const sigStr = item.signal.trim();
    if (concStr === '' && sigStr === '') continue;
    const conc = Number(concStr);
    const signal = Number(sigStr);
    if (
      concStr === '' ||
      sigStr === '' ||
      !Number.isFinite(conc) ||
      !Number.isFinite(signal)
    ) {
      return {
        valid: false,
        error: `標準品「${item.label || '未命名'}」含有無效或空白數值`,
        slope: null,
        intercept: null,
        rSquared: null,
        pointCount: 0,
        minConc: null,
        maxConc: null,
        points: [],
      };
    }
    if (conc < 0) {
      return {
        valid: false,
        error: `標準品「${item.label || '未命名'}」濃度不可為負數`,
        slope: null,
        intercept: null,
        rSquared: null,
        pointCount: 0,
        minConc: null,
        maxConc: null,
        points: [],
      };
    }
    validPoints.push({ conc, signal, label: item.label.trim() || `Std` });
  }

  if (validPoints.length < 2) {
    return {
      valid: false,
      error: '至少需要 2 個有效標準品點位才能建立檢量線',
      slope: null,
      intercept: null,
      rSquared: null,
      pointCount: validPoints.length,
      minConc: null,
      maxConc: null,
      points: validPoints,
    };
  }

  const concs = validPoints.map((p) => p.conc);
  const minConc = Math.min(...concs);
  const maxConc = Math.max(...concs);

  if (forceOrigin) {
    const sumXX = validPoints.reduce((acc, p) => acc + p.conc * p.conc, 0);
    if (sumXX === 0) {
      return {
        valid: false,
        error: '標準品濃度不可全為 0',
        slope: null,
        intercept: null,
        rSquared: null,
        pointCount: validPoints.length,
        minConc,
        maxConc,
        points: validPoints,
      };
    }
    const sumXY = validPoints.reduce((acc, p) => acc + p.conc * p.signal, 0);
    const slope = sumXY / sumXX;
    const intercept = 0;
    const sumYY = validPoints.reduce((acc, p) => acc + p.signal * p.signal, 0);
    const sse = validPoints.reduce((acc, p) => {
      const pred = slope * p.conc;
      return acc + (p.signal - pred) ** 2;
    }, 0);
    const rSquared =
      sumYY === 0 ? 1 : Math.max(0, Math.min(1, 1 - sse / sumYY));

    return {
      valid: true,
      slope,
      intercept,
      rSquared,
      pointCount: validPoints.length,
      minConc,
      maxConc,
      points: validPoints,
    };
  }

  const n = validPoints.length;
  const meanX = validPoints.reduce((acc, p) => acc + p.conc, 0) / n;
  const meanY = validPoints.reduce((acc, p) => acc + p.signal, 0) / n;

  const sxx = validPoints.reduce((acc, p) => acc + (p.conc - meanX) ** 2, 0);
  if (sxx === 0) {
    return {
      valid: false,
      error: '標準品濃度不可全部相同，無法計算斜率',
      slope: null,
      intercept: null,
      rSquared: null,
      pointCount: n,
      minConc,
      maxConc,
      points: validPoints,
    };
  }

  const sxy = validPoints.reduce(
    (acc, p) => acc + (p.conc - meanX) * (p.signal - meanY),
    0
  );
  const syy = validPoints.reduce((acc, p) => acc + (p.signal - meanY) ** 2, 0);

  const slope = sxy / sxx;
  const intercept = meanY - slope * meanX;
  const sse = validPoints.reduce((acc, p) => {
    const pred = slope * p.conc + intercept;
    return acc + (p.signal - pred) ** 2;
  }, 0);
  const rSquared =
    syy === 0 ? 1 : Math.max(0, Math.min(1, 1 - sse / syy));

  return {
    valid: true,
    slope,
    intercept,
    rSquared,
    pointCount: n,
    minConc,
    maxConc,
    points: validPoints,
  };
}

export function calculateUnknownSample(
  sample: UnknownSampleInput,
  regression: LinearRegressionResult
): UnknownSampleResult {
  const sampleId = sample.sampleId.trim() || '未命名樣品';
  const sigStr = sample.signal.trim();
  const dfStr = sample.dilutionFactor.trim();

  const makeErr = (message: string): UnknownSampleResult => ({
    id: sample.id,
    sampleId,
    signal: sigStr,
    dilutionFactor: dfStr,
    instrumentConc: null,
    finalConc: null,
    status: 'error',
    message,
  });

  if (!regression.valid || regression.slope === null || regression.intercept === null) {
    return makeErr('檢量線尚未建立完成');
  }

  if (regression.slope === 0) {
    return makeErr('檢量線斜率為 0，無法反推濃度');
  }

  if (sigStr === '') {
    return makeErr('缺少樣品訊號');
  }
  const signal = Number(sigStr);
  if (!Number.isFinite(signal)) {
    return makeErr('樣品訊號須為有效數值');
  }

  const df = Number(dfStr);
  if (dfStr === '' || !Number.isFinite(df) || df <= 0) {
    return makeErr('稀釋倍數須為大於 0 的有效數值');
  }

  const instrumentConc = (signal - regression.intercept) / regression.slope;
  const finalConc = instrumentConc * df;

  if (instrumentConc < 0) {
    return {
      id: sample.id,
      sampleId,
      signal: sigStr,
      dilutionFactor: dfStr,
      instrumentConc,
      finalConc,
      status: 'warn',
      message: '低於空白截距（負值）',
    };
  }

  if (regression.maxConc !== null && instrumentConc > regression.maxConc) {
    return {
      id: sample.id,
      sampleId,
      signal: sigStr,
      dilutionFactor: dfStr,
      instrumentConc,
      finalConc,
      status: 'warn',
      message: '超出檢量線最高點，建議稀釋重測',
    };
  }

  return {
    id: sample.id,
    sampleId,
    signal: sigStr,
    dilutionFactor: dfStr,
    instrumentConc,
    finalConc,
    status: 'ok',
    message: '在線性範圍內',
  };
}

export function formatCalcNum(val: number | null, digits = 4): string {
  if (val === null || !Number.isFinite(val)) return '-';
  if (val === 0) return '0';
  return Number(val.toPrecision(digits)).toString();
}
