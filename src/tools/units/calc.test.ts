import { describe, expect, it } from 'vitest';
import {
  calculateUnitRow,
  formatSigFigs,
  normalizeUnit,
  summarizeResults,
  type UnitCalcOptions,
  type UnitInputRow,
} from './calc';

const DEFAULT_OPTS: UnitCalcOptions = {
  waterOutputUnit: 'mg/L',
  solidOutputUnit: 'mg/kg',
  sigFigs: 3,
};

function makeRow(overrides: Partial<UnitInputRow>): UnitInputRow {
  return {
    id: '1',
    sampleId: 'W-101',
    sampleType: '水樣',
    element: 'Pb',
    rawConc: '3.42',
    rawUnit: 'ug/L',
    dilutionFactor: '1',
    finalVolumeMl: '',
    sampleWeightG: '',
    ...overrides,
  };
}

describe('normalizeUnit', () => {
  it('normalizes case, ASCII u, micro sign, and Greek mu', () => {
    expect(normalizeUnit('ug/L')).toEqual({ standardUnit: 'µg/L', toMgPerLFactor: 1e-3 });
    expect(normalizeUnit('UG/L')).toEqual({ standardUnit: 'µg/L', toMgPerLFactor: 1e-3 });
    expect(normalizeUnit('µg/L')).toEqual({ standardUnit: 'µg/L', toMgPerLFactor: 1e-3 });
    expect(normalizeUnit('μg/L')).toEqual({ standardUnit: 'µg/L', toMgPerLFactor: 1e-3 });
    expect(normalizeUnit('ppb')).toEqual({ standardUnit: 'µg/L', toMgPerLFactor: 1e-3 });
    expect(normalizeUnit('ng/mL')).toEqual({ standardUnit: 'µg/L', toMgPerLFactor: 1e-3 });
    expect(normalizeUnit('mg/L')).toEqual({ standardUnit: 'mg/L', toMgPerLFactor: 1 });
    expect(normalizeUnit('ppm')).toEqual({ standardUnit: 'mg/L', toMgPerLFactor: 1 });
    expect(normalizeUnit('µg/mL')).toEqual({ standardUnit: 'mg/L', toMgPerLFactor: 1 });
    expect(normalizeUnit('ng/L')).toEqual({ standardUnit: 'ng/L', toMgPerLFactor: 1e-6 });
    expect(normalizeUnit('ppt')).toEqual({ standardUnit: 'ng/L', toMgPerLFactor: 1e-6 });
  });

  it('returns null for unsupported units', () => {
    expect(normalizeUnit('mol/L')).toBeNull();
    expect(normalizeUnit('')).toBeNull();
  });
});

describe('formatSigFigs', () => {
  it('formats significant figures without rounding low values to 0', () => {
    expect(formatSigFigs(0.00342, 3)).toBe('0.00342');
    expect(formatSigFigs(0.003426, 4)).toBe('0.003426');
    expect(formatSigFigs(25.538, 3)).toBe('25.5');
    expect(formatSigFigs(0, 3)).toBe('0');
  });
});

describe('calculateUnitRow', () => {
  it('calculates water sample in mg/L and µg/L and trims trailing spaces', () => {
    const resMg = calculateUnitRow(
      makeRow({ sampleId: 'W-107 ', rawConc: '4.05', rawUnit: 'UG/L', dilutionFactor: '50' }),
      DEFAULT_OPTS
    );
    expect(resMg.status).toBe('ok');
    expect(resMg.sampleId).toBe('W-107');
    expect(resMg.normalizedUnit).toBe('µg/L');
    expect(resMg.reportValue).toBeCloseTo(0.2025, 6);
    expect(resMg.reportFormatted).toBe('0.202');
    expect(resMg.reportUnit).toBe('mg/L');

    const resUg = calculateUnitRow(
      makeRow({ sampleId: 'W-107 ', rawConc: '4.05', rawUnit: 'UG/L', dilutionFactor: '50' }),
      { ...DEFAULT_OPTS, waterOutputUnit: 'µg/L' }
    );
    expect(resUg.reportValue).toBeCloseTo(202.5, 6);
    expect(resUg.reportUnit).toBe('µg/L');
  });

  it('calculates soil and food samples in mg/kg and µg/kg', () => {
    const soilRes = calculateUnitRow(
      makeRow({
        sampleId: 'S-201',
        sampleType: '土壤',
        rawConc: '25.6',
        rawUnit: 'ug/L',
        dilutionFactor: '10',
        finalVolumeMl: '50',
        sampleWeightG: '0.5012',
      }),
      DEFAULT_OPTS
    );
    expect(soilRes.status).toBe('ok');
    expect(soilRes.reportValue).toBeCloseTo((0.0256 * 10 * 50) / 0.5012, 6);
    expect(soilRes.reportUnit).toBe('mg/kg');

    const foodUgKg = calculateUnitRow(
      makeRow({
        sampleId: 'F-301',
        sampleType: '食品',
        rawConc: '0.62',
        rawUnit: 'ug/L',
        dilutionFactor: '1',
        finalVolumeMl: '25',
        sampleWeightG: '0.2508',
      }),
      { ...DEFAULT_OPTS, solidOutputUnit: 'µg/kg' }
    );
    expect(foodUgKg.status).toBe('ok');
    expect(foodUgKg.reportValue).toBeCloseTo(((0.00062 * 1 * 25) / 0.2508) * 1000, 6);
    expect(foodUgKg.reportUnit).toBe('µg/kg');
  });

  it('flags missing concentration (F-304) as error and never treats blank as 0', () => {
    const res = calculateUnitRow(
      makeRow({
        sampleId: 'F-304',
        sampleType: '食品',
        element: 'Hg',
        rawConc: '',
        rawUnit: 'ug/L',
        dilutionFactor: '1',
        finalVolumeMl: '25',
        sampleWeightG: '0.2512',
      }),
      DEFAULT_OPTS
    );
    expect(res.status).toBe('error');
    expect(res.reportValue).toBeNull();
    expect(res.message).toContain('缺少上機濃度');
  });

  it('flags invalid solid weight/volume, dilution factor, and unknown matrix', () => {
    expect(
      calculateUnitRow(
        makeRow({ sampleType: '土壤', finalVolumeMl: '', sampleWeightG: '0.5' }),
        DEFAULT_OPTS
      ).status
    ).toBe('error');

    expect(
      calculateUnitRow(
        makeRow({ sampleType: '土壤', finalVolumeMl: '50', sampleWeightG: '0' }),
        DEFAULT_OPTS
      ).status
    ).toBe('error');

    expect(
      calculateUnitRow(makeRow({ dilutionFactor: '0' }), DEFAULT_OPTS).status
    ).toBe('error');

    expect(
      calculateUnitRow(makeRow({ sampleType: '空氣' }), DEFAULT_OPTS).status
    ).toBe('error');
  });

  it('summarizes counts accurately', () => {
    const rows = [
      calculateUnitRow(makeRow({ sampleId: 'W-1', sampleType: '水樣' }), DEFAULT_OPTS),
      calculateUnitRow(
        makeRow({ sampleId: 'F-1', sampleType: '食品', rawConc: '' }),
        DEFAULT_OPTS
      ),
    ];
    expect(summarizeResults(rows)).toEqual({
      total: 2,
      okCount: 1,
      errorCount: 1,
      waterCount: 1,
      soilCount: 0,
      foodCount: 1,
    });
  });
});
