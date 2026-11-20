import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PESTICIDE_LIMITS,
  evaluateMergedRows,
  parseBatchMatrix,
  parseLimitsMatrix,
  summarizeMerged,
} from './calc';

describe('Multi-Batch Result Merger', () => {
  it('parses Week 1/3 and Week 2 header aliases and normalizes analyte case', () => {
    const week1 = parseBatchMatrix(
      [
        ['Sample ID', 'Matrix', 'Analyte', 'Area', 'IS Area', 'Calc Conc (mg/kg)'],
        ['V106', '高麗菜', 'Imidacloprid', '2555595', '159313', '0.6084'],
        ['V101', '小白菜', 'Fipronil', '14230', '144918', '<LOQ'],
      ],
      'w1'
    );

    const week2 = parseBatchMatrix(
      [
        ['SampleID', '基質', '化合物', 'Peak Area', 'ISTD Area', 'Conc. mg/kg'],
        ['V205', '番茄', 'CARBOFURAN', '97461', '152315', '0.0231'],
        ['V203', '高麗菜', 'FIPRONIL', '51992', '152393', '0.0123'],
        ['V201', '小白菜', 'FIPRONIL', '8363', '153484', '<LOQ'],
      ],
      'w2'
    );

    const merged = evaluateMergedRows([...week2, ...week1], DEFAULT_PESTICIDE_LIMITS);

    // 依樣品編號排序：V101 -> V106 -> V201 -> V203 -> V205
    expect(merged.map((r) => r.sampleId)).toEqual([
      'V101',
      'V106',
      'V201',
      'V203',
      'V205',
    ]);

    // 農藥名稱標準化為首字大寫
    expect(merged.find((r) => r.sampleId === 'V205')?.analyte).toBe('Carbofuran');
    expect(merged.find((r) => r.sampleId === 'V205')?.status).toBe('exceed');
    expect(merged.find((r) => r.sampleId === 'V203')?.status).toBe('exceed');
    expect(merged.find((r) => r.sampleId === 'V106')?.status).toBe('exceed');

    // Fipronil <LOQ 不可誤判為超標（即使容許量 0.005 < LOQ 0.01）
    expect(merged.find((r) => r.sampleId === 'V101')?.status).toBe('loq');
    expect(merged.find((r) => r.sampleId === 'V201')?.status).toBe('loq');

    const summary = summarizeMerged(merged);
    expect(summary).toEqual({
      uniqueSampleCount: 5,
      totalRows: 5,
      okCount: 0,
      loqCount: 2,
      exceedCount: 3,
      errorCount: 0,
    });
  });

  it('flags missing values and unknown analytes as error without breaking batch', () => {
    const raw = parseBatchMatrix([
      ['Sample ID', 'Matrix', 'Analyte', 'Area', 'IS Area', 'Calc Conc (mg/kg)'],
      ['V999', '番茄', 'UnknownChem', '100', '1000', '0.05'],
      ['V998', '番茄', 'Carbofuran', '100', '1000', ''],
      ['V997', '番茄', 'Carbofuran', '100', '1000', '0.015'],
    ]);
    const res = evaluateMergedRows(raw, DEFAULT_PESTICIDE_LIMITS);
    expect(res.find((r) => r.sampleId === 'V999')?.status).toBe('error');
    expect(res.find((r) => r.sampleId === 'V998')?.status).toBe('error');
    expect(res.find((r) => r.sampleId === 'V997')?.status).toBe('ok');
  });

  it('parses custom limits matrix', () => {
    const limits = parseLimitsMatrix([
      ['Analyte', '示範容許量 (mg/kg)', 'LOQ (mg/kg)'],
      ['Carbofuran', '0.05', '0.01'],
    ]);
    expect(limits).toEqual([{ analyte: 'Carbofuran', limit: 0.05, loq: 0.01 }]);
  });
});
