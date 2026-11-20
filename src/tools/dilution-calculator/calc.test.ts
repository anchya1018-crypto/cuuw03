import { describe, expect, it } from 'vitest';
import { calculateDilutionRow, type DilutionInputRow } from './calc';

function makeRow(overrides: Partial<DilutionInputRow>): DilutionInputRow {
  return {
    id: '1',
    sampleName: 'Std-1',
    c1: '100',
    c1Unit: 'ppm',
    c2: '10',
    c2Unit: 'ppm',
    v2: '50',
    v2Unit: 'mL',
    ...overrides,
  };
}

describe('calculateDilutionRow', () => {
  it('calculates C1*V1 = C2*V2 with same units', () => {
    const res = calculateDilutionRow(makeRow({}));
    expect(res.status).toBe('ok');
    expect(res.v1).toBeCloseTo(5, 6);
    expect(res.vSolvent).toBeCloseTo(45, 6);
    expect(res.dilutionFactor).toBeCloseTo(10, 6);
  });

  it('converts across ppm and ppb', () => {
    const res = calculateDilutionRow(
      makeRow({ c1: '10', c1Unit: 'ppm', c2: '500', c2Unit: 'ppb', v2: '10', v2Unit: 'mL' })
    );
    expect(res.status).toBe('ok');
    expect(res.v1).toBeCloseTo(0.5, 6);
    expect(res.vSolvent).toBeCloseTo(9.5, 6);
    expect(res.dilutionFactor).toBeCloseTo(20, 6);
  });

  it('returns error when C2 > C1', () => {
    const res = calculateDilutionRow(makeRow({ c1: '10', c2: '20' }));
    expect(res.status).toBe('error');
    expect(res.v1).toBeNull();
  });

  it('returns error when units are incompatible (ppm vs mM)', () => {
    const res = calculateDilutionRow(makeRow({ c1Unit: 'ppm', c2Unit: 'mM' }));
    expect(res.status).toBe('error');
  });

  it('warns when pipetting volume is below 1 µL', () => {
    const res = calculateDilutionRow(
      makeRow({ c1: '1000', c1Unit: 'ppm', c2: '10', c2Unit: 'ppb', v2: '10', v2Unit: 'mL' })
    );
    expect(res.status).toBe('warn');
    expect(res.v1).toBeCloseTo(0.0001, 6);
  });
});
