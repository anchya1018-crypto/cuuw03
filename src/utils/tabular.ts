import * as XLSX from 'xlsx';

/**
 * 解析從 Excel 複製貼上的 TSV（Tab 分隔）文字
 */
export function parseTsvText(text: string): string[][] {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.split('\t').map((cell) => cell.trim()))
    .filter((row) => row.some((cell) => cell.length > 0));
}

/**
 * 在瀏覽器本機解析 .xlsx 或 .csv 檔案，不上傳至任何伺服器
 */
export async function parseSpreadsheetFile(file: File): Promise<string[][]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('檔案中找不到任何工作表。');
  }
  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(
    sheet,
    { header: 1, defval: '' }
  );

  return rawRows
    .map((row) => row.map((cell) => String(cell ?? '').trim()))
    .filter((row) => row.some((cell) => cell.length > 0));
}

/**
 * 轉換為 TSV 字串，方便一鍵複製並直接貼回 Excel
 */
export function toTsvString(
  headers: string[],
  rows: (string | number)[][]
): string {
  const lines = [
    headers.join('\t'),
    ...rows.map((row) => row.map((cell) => String(cell)).join('\t')),
  ];
  return lines.join('\n');
}

/**
 * 下載為 Excel (.xlsx) 檔案
 */
export function downloadXlsx(
  filename: string,
  headers: string[],
  rows: (string | number)[][],
  sheetName = '結果'
): void {
  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  const safeName = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  XLSX.writeFile(workbook, safeName);
}

/**
 * 下載為 CSV (.csv) 檔案（含 UTF-8 BOM，避免 Excel 開啟中文亂碼）
 */
export function downloadCsv(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const escapeCell = (value: string | number) => {
    const str = String(value);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\r\n');

  const blob = new Blob([`\uFEFF${csvContent}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
