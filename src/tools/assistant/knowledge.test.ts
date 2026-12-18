import { describe, expect, it } from 'vitest';
import { searchAssistant } from './knowledge';

describe('Offline Lab Assistant knowledge search', () => {
  it('matches Dioxin TEQ for ND questions', () => {
    const reply = searchAssistant('ND 要怎麼算？', null);
    expect(reply.matched).toBe(true);
    expect(reply.relatedToolId).toBe('teq');
    expect(reply.answer).toContain('Middle-bound');
  });

  it('matches QC chart for 7-point shift or 3SD', () => {
    const reply = searchAssistant('什麼是連續 7 點偏移？', null);
    expect(reply.matched).toBe(true);
    expect(reply.relatedToolId).toBe('qc-chart');
  });

  it('matches Calibration Curve for R²', () => {
    const reply = searchAssistant('R2 門檻是多少？', null);
    expect(reply.matched).toBe(true);
    expect(reply.relatedToolId).toBe('calibration-curve');
  });

  it('matches Units Converter for ug/L and water vs soil', () => {
    const reply = searchAssistant('水樣和土壤單位差在哪？', null);
    expect(reply.matched).toBe(true);
    expect(reply.relatedToolId).toBe('units');
  });

  it('matches Forgot Password help', () => {
    const reply = searchAssistant('同事忘記密碼怎麼辦', null);
    expect(reply.matched).toBe(true);
    expect(reply.answer).toContain('會員管理');
  });

  it('returns helpful fallback when query has no match', () => {
    const reply = searchAssistant('今天天氣如何', null);
    expect(reply.matched).toBe(false);
    expect(reply.answer).toContain('找不到完全符合');
  });
});
