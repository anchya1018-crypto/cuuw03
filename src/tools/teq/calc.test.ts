import { describe, expect, it } from 'vitest';
import {
  evaluateTeq,
  parseCongenerMatrix,
  parseTefMatrix,
  WHO2005_TEF,
} from './calc';

describe('Dioxin TEQ Calculator', () => {
  it('contains all 17 WHO2005 PCDD/F congeners', () => {
    expect(WHO2005_TEF).toHaveLength(17);
  });

  it('computes Lower, Middle, and Upper-bound TEQ accurately for ND and detected congeners', () => {
    const raw = parseCongenerMatrix([
      ['Sample', 'Congener', 'Conc (pg/g)', 'DL (pg/g)', '13C Recovery (%)'],
      ['S01', '2,3,7,8-TeCDD', 'ND', '0.16', '88.5'],
      ['S01', '1,2,3,6,7,8-HxCDD', '0.981', '0.077', '64.9'],
      ['S01', 'OCDD', '98.384', '0.166', '67.1'],
    ]);

    const { details, summaries } = evaluateTeq(raw, WHO2005_TEF, 40, 130);
    expect(details).toHaveLength(3);
    expect(summaries).toHaveLength(1);

    // 2,3,7,8-TeCDD (TEF=1, ND, DL=0.16): Lower=0, Middle=0.08, Upper=0.16
    // 1,2,3,6,7,8-HxCDD (TEF=0.1, 0.981): 0.0981
    // OCDD (TEF=0.0003, 98.384): 0.0295152
    const s = summaries[0];
    expect(s.detectedCount).toBe(2);
    expect(s.ndCount).toBe(1);
    expect(s.teqLower).toBeCloseTo(0.0981 + 0.0295152, 6);
    expect(s.teqMiddle).toBeCloseTo(0.08 + 0.0981 + 0.0295152, 6);
    expect(s.teqUpper).toBeCloseTo(0.16 + 0.0981 + 0.0295152, 6);
    expect(s.topCongener).toBe('1,2,3,6,7,8-HxCDD');
  });

  it('flags 13C recovery outside QC range (40-130%)', () => {
    const raw = parseCongenerMatrix([
      ['Sample', 'Congener', 'Conc (pg/g)', 'DL (pg/g)', '13C Recovery (%)'],
      ['S04', '2,3,4,7,8-PeCDF', '2.353', '0.174', '32.4'],
    ]);
    const { details, summaries } = evaluateTeq(raw, WHO2005_TEF, 40, 130);
    expect(details[0].recoveryStatus).toBe('warn');
    expect(summaries[0].qcWarnCount).toBe(1);
  });

  it('flags unknown congeners and ND without DL as errors', () => {
    const raw = parseCongenerMatrix([
      ['Sample', 'Congener', 'Conc (pg/g)', 'DL (pg/g)', '13C Recovery (%)'],
      ['S99', 'Unknown-Dioxin', '1.0', '0.1', '80'],
      ['S99', '2,3,7,8-TeCDD', 'ND', '', '80'],
    ]);
    const { details, summaries } = evaluateTeq(raw, WHO2005_TEF);
    expect(details[0].status).toBe('error');
    expect(details[1].status).toBe('error');
    expect(summaries[0].errorCount).toBe(2);
  });

  it('parses custom TEF matrix', () => {
    const custom = parseTefMatrix([
      ['Congener', 'TEF'],
      ['2,3,7,8-TeCDD', '1'],
      ['2,3,4,7,8-PeCDF', '0.5'],
    ]);
    expect(custom).toHaveLength(2);
    expect(custom[1].tef).toBe(0.5);
  });
});
