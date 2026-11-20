import { describe, expect, it } from 'vitest';
import { parseTsvText, toTsvString } from './tabular';

describe('tabular utilities', () => {
  it('parses Excel TSV text and trims whitespace', () => {
    const input = 'Sample A\t100\t10\r\nSample B\t50\t5\r\n\r\n';
    expect(parseTsvText(input)).toEqual([
      ['Sample A', '100', '10'],
      ['Sample B', '50', '5'],
    ]);
  });

  it('formats headers and rows into TSV string', () => {
    const tsv = toTsvString(
      ['樣品名稱', '濃度 (ppb)'],
      [
        ['Blank', 0],
        ['Std-1', 10],
      ]
    );
    expect(tsv).toBe('樣品名稱\t濃度 (ppb)\nBlank\t0\nStd-1\t10');
  });
});
