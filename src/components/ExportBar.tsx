import { useState } from 'react';
import { Check, Copy, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { downloadCsv, downloadXlsx, toTsvString } from '../utils/tabular';

interface ExportBarProps {
  filenameBase: string;
  headers: string[];
  rows: (string | number)[][];
  disabled?: boolean;
}

export function ExportBar({
  filenameBase,
  headers,
  rows,
  disabled = false,
}: ExportBarProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const tsv = toTsvString(headers, rows);
    await navigator.clipboard.writeText(tsv);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="export-bar no-print">
      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
        結果匯出（共 {rows.length} 筆）
      </span>
      <div className="export-actions">
        <button
          type="button"
          className="btn"
          disabled={disabled || rows.length === 0}
          onClick={() => downloadXlsx(filenameBase, headers, rows)}
        >
          <FileSpreadsheet size={16} />
          下載 Excel (.xlsx)
        </button>
        <button
          type="button"
          className="btn"
          disabled={disabled || rows.length === 0}
          onClick={() => downloadCsv(filenameBase, headers, rows)}
        >
          <FileText size={16} />
          下載 CSV
        </button>
        <button
          type="button"
          className="btn"
          disabled={disabled || rows.length === 0}
          onClick={handleCopy}
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? '已複製到剪貼簿' : '一鍵複製結果'}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => window.print()}
        >
          <Printer size={16} />
          列印 / PDF
        </button>
      </div>
    </div>
  );
}
