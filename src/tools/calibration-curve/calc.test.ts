import { describe, expect, it } from 'vitest';
import {
  calculateUnknownSample,
  fitLinearRegression,
  type StandardPointInput,
} from './calc';

const USER_STANDARDS: StandardPointInput[] = [
  { id: '1', label: 'Blank', conc: '0', signal: '0.004' },
  { id: '2', label: 'Std-1', conc: '1', signal: '0.084' },
  { id: '3', label: 'Std-2', conc: '5', signal: '0.404' },
  { id: '4', label: 'Std-3', conc: '10', signal: '0.804' },
  { id: '5', label: 'Std-4', conc: '50', signal: '4.004' },
];

describe('ICP-MS Calibration Curve calculations', () => {
  it('fits user verification dataset accurately (slope=0.08, intercept=0.004, R2=1, Sample A=30)', () => {
    const reg = fitLinearRegression(USER_STANDARDS, false);
    expect(reg.valid).toBe(true);
    expect(reg.slope).toBeCloseTo(0.08, 8);
    expect(reg.intercept).toBeCloseTo(0.004, 8);
    expect(reg.rSquared).toBeCloseTo(1, 8);

    const sampleA = calculateUnknownSample(
      { id: 'a', sampleId: '樣品 A', signal: '0.244', dilutionFactor: '10' },
      reg
    );
    expect(sampleA.status).toBe('ok');
    expect(sampleA.instrumentConc).toBeCloseTo(3, 8);
    expect(sampleA.finalConc).toBeCloseTo(30, 8);
  });

  it('supports force-through-origin regression', () => {
    const reg = fitLinearRegression(USER_STANDARDS, true);
    expect(reg.valid).toBe(true);
    expect(reg.intercept).toBe(0);
    expect(reg.slope).not.toBeNull();
  });

  it('warns when sample exceeds highest standard or is below blank intercept', () => {
    const reg = fitLinearRegression(USER_STANDARDS, false);
    const high = calculateUnknownSample(
      { id: 'h', sampleId: 'High', signal: '5.0', dilutionFactor: '1' },
      reg
    );
    expect(high.status).toBe('warn');
    expect(high.message).toContain('超出檢量線最高點');

    const low = calculateUnknownSample(
      { id: 'l', sampleId: 'Low', signal: '0.001', dilutionFactor: '1' },
      reg
    );
    expect(low.status).toBe('warn');
    expect(low.message).toContain('低於空白截距');
  });

  it('flags invalid regression (<2 points) and invalid sample inputs', () => {
    const badReg = fitLinearRegression([USER_STANDARDS[0]], false);
    expect(badReg.valid).toBe(false);

    const reg = fitLinearRegression(USER_STANDARDS, false);
    expect(
      calculateUnknownSample(
        { id: 'e1', sampleId: 'Missing', signal: '', dilutionFactor: '1' },
        reg
      ).status
    ).toBe('error');

    expect(
      calculateUnknownSample(
        { id: 'e2', sampleId: 'ZeroDF', signal: '0.244', dilutionFactor: '0' },
        reg
      ).status
    ).toBe('error');
  });
});
