import { describe, expect, it } from 'vitest';
import { evaluateQcSeries, parseQcMatrix, type QcRawRow } from './calc';

describe('QC Control Chart calculations', () => {
  it('computes mean, sample SD, %RSD, ±2SD, and ±3SD accurately', () => {
    const raw = parseQcMatrix([
      ['Date', 'QC Sample', 'Element', 'Recovery (%)'],
      ['2026-08-01', 'LCS', 'Pb', '98'],
      ['2026-08-02', 'LCS', 'Pb', '100'],
      ['2026-08-03', 'LCS', 'Pb', '102'],
    ]);

    const { stats } = evaluateQcSeries(raw, {
      useFixedLimits: false,
      fixedLower: 85,
      fixedUpper: 115,
    });

    expect(stats.validCount).toBe(3);
    expect(stats.mean).toBeCloseTo(100, 6);
    expect(stats.sd).toBeCloseTo(2, 6);
    expect(stats.rsdPct).toBeCloseTo(2, 6);
    expect(stats.lwl).toBeCloseTo(96, 6);
    expect(stats.uwl).toBeCloseTo(104, 6);
    expect(stats.lcl).toBeCloseTo(94, 6);
    expect(stats.ucl).toBeCloseTo(106, 6);
  });

  it('flags out-of-control points when fixed limits are enabled', () => {
    const raw = parseQcMatrix([
      ['Date', 'QC Sample', 'Element', 'Recovery (%)'],
      ['2026-08-01', 'LCS', 'Pb', '100'],
      ['2026-08-02', 'LCS', 'Pb', '100'],
      ['2026-08-03', 'LCS', 'Pb', '118'],
    ]);

    const { stats, points } = evaluateQcSeries(raw, {
      useFixedLimits: true,
      fixedLower: 85,
      fixedUpper: 115,
    });

    expect(stats.outOfControlCount).toBe(1);
    expect(points[2].status).toBe('out_of_control');
  });

  it('detects 7 consecutive points on the same side of the center line', () => {
    const rows: QcRawRow[] = [
      { id: '1', date: '2026-08-01', qcSample: 'LCS', element: 'Pb', recoveryRaw: '80' },
      { id: '2', date: '2026-08-02', qcSample: 'LCS', element: 'Pb', recoveryRaw: '101' },
      { id: '3', date: '2026-08-03', qcSample: 'LCS', element: 'Pb', recoveryRaw: '101' },
      { id: '4', date: '2026-08-04', qcSample: 'LCS', element: 'Pb', recoveryRaw: '101' },
      { id: '5', date: '2026-08-05', qcSample: 'LCS', element: 'Pb', recoveryRaw: '101' },
      { id: '6', date: '2026-08-06', qcSample: 'LCS', element: 'Pb', recoveryRaw: '101' },
      { id: '7', date: '2026-08-07', qcSample: 'LCS', element: 'Pb', recoveryRaw: '101' },
      { id: '8', date: '2026-08-08', qcSample: 'LCS', element: 'Pb', recoveryRaw: '101' },
    ];

    const { stats, points } = evaluateQcSeries(rows, {
      useFixedLimits: false,
      fixedLower: 85,
      fixedUpper: 115,
    });

    expect(stats.trendCount).toBe(1);
    expect(points[7].trendWarning).toBe(true);
  });

  it('flags missing or invalid recovery values as error without corrupting stats', () => {
    const raw = parseQcMatrix([
      ['Date', 'QC Sample', 'Element', 'Recovery (%)'],
      ['2026-08-01', 'LCS', 'Pb', '100'],
      ['2026-08-02', 'LCS', 'Pb', ''],
      ['2026-08-03', 'LCS', 'Pb', '102'],
    ]);

    const { stats, points } = evaluateQcSeries(raw, {
      useFixedLimits: false,
      fixedLower: 85,
      fixedUpper: 115,
    });

    expect(stats.validCount).toBe(2);
    expect(stats.errorCount).toBe(1);
    expect(points[1].status).toBe('error');
  });
});
