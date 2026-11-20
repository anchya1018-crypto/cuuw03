import { useState, type ChangeEvent } from 'react';
import { ClipboardPaste, Plus, Trash2, Upload } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import { ExportBar } from '../../components/ExportBar';
import { parseSpreadsheetFile, parseTsvText } from '../../utils/tabular';
import {
  calculateDilutionRow,
  formatNum,
  type ConcUnit,
  type DilutionInputRow,
  type VolUnit,
} from './calc';

const CONC_UNITS: ConcUnit[] = ['ppb', 'ppm', 'µg/L', 'mg/L', 'M', 'mM', 'µM'];
const VOL_UNITS: VolUnit[] = ['µL', 'mL', 'L'];

function createEmptyRow(index: number): DilutionInputRow {
  return {
    id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    sampleName: `Sample-${index}`,
    c1: '',
    c1Unit: 'ppm',
    c2: '',
    c2Unit: 'ppb',
    v2: '10',
    v2Unit: 'mL',
  };
}

const SAMPLE_ROWS: DilutionInputRow[] = [
  {
    id: 's1',
    sampleName: 'Std-1 (1 ppb)',
    c1: '10',
    c1Unit: 'ppm',
    c2: '1',
    c2Unit: 'ppb',
    v2: '50',
    v2Unit: 'mL',
  },
  {
    id: 's2',
    sampleName: 'Std-2 (50 ppb)',
    c1: '10',
    c1Unit: 'ppm',
    c2: '50',
    c2Unit: 'ppb',
    v2: '50',
    v2Unit: 'mL',
  },
  {
    id: 's3',
    sampleName: 'Std-3 (200 ppb)',
    c1: '10',
    c1Unit: 'ppm',
    c2: '200',
    c2Unit: 'ppb',
    v2: '50',
    v2Unit: 'mL',
  },
  {
    id: 's4',
    sampleName: 'QC-Check (100 ppb)',
    c1: '100',
    c1Unit: 'ppm',
    c2: '100',
    c2Unit: 'ppb',
    v2: '25',
    v2Unit: 'mL',
  },
];

interface DilutionCalculatorProps {
  onBack?: () => void;
}

export function DilutionCalculatorTool({ onBack }: DilutionCalculatorProps) {
  const [rows, setRows] = useState<DilutionInputRow[]>([createEmptyRow(1)]);
  const [pasteText, setPasteText] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const results = rows.map(calculateDilutionRow);

  const handleFieldChange = (
    id: string,
    field: keyof DilutionInputRow,
    value: string
  ) => {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const handleAddRow = () => {
    setRows((prev) => [...prev, createEmptyRow(prev.length + 1)]);
  };

  const handleRemoveRow = (id: string) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  };

  const applyImportedMatrix = (matrix: string[][]) => {
    setImportError(null);
    const dataRows = matrix.filter((r) => {
      // 若第一列是表頭（例如包含 C1 或 樣品），自動略過
      const first = (r[0] ?? '').toLowerCase();
      return !first.includes('樣品') && !first.includes('sample') && first !== 'name';
    });

    if (dataRows.length === 0) {
      setImportError('未偵測到有效數據列，請確認格式。');
      return;
    }

    const parsed: DilutionInputRow[] = dataRows.map((cols, idx) => {
      const c1Unit = CONC_UNITS.includes(cols[2] as ConcUnit)
        ? (cols[2] as ConcUnit)
        : 'ppm';
      const c2Unit = CONC_UNITS.includes(cols[4] as ConcUnit)
        ? (cols[4] as ConcUnit)
        : 'ppb';
      const v2Unit = VOL_UNITS.includes(cols[6] as VolUnit)
        ? (cols[6] as VolUnit)
        : 'mL';

      return {
        id: `imp-${Date.now()}-${idx}`,
        sampleName: cols[0] || `Sample-${idx + 1}`,
        c1: cols[1] ?? '',
        c1Unit,
        c2: cols[3] ?? '',
        c2Unit,
        v2: cols[5] ?? '10',
        v2Unit,
      };
    });

    setRows(parsed);
    setShowPasteBox(false);
    setPasteText('');
  };

  const handlePasteImport = () => {
    const matrix = parseTsvText(pasteText);
    applyImportedMatrix(matrix);
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const matrix = await parseSpreadsheetFile(file);
      applyImportedMatrix(matrix);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : '檔案讀取失敗');
    } finally {
      e.target.value = '';
    }
  };

  const exportHeaders = [
    '樣品名稱',
    '母液濃度 C1',
    '目標濃度 C2',
    '定容體積 V2',
    '應取母液 V1',
    '應補溶劑體積',
    '稀釋倍數 (DF)',
    '判定狀態',
  ];

  const exportRows = results.map((r) => [
    r.sampleName,
    r.c1Display,
    r.c2Display,
    r.v2Display,
    r.v1 !== null ? `${formatNum(r.v1)} ${r.vUnit}` : '-',
    r.vSolvent !== null ? `${formatNum(r.vSolvent)} ${r.vUnit}` : '-',
    r.dilutionFactor !== null && Number.isFinite(r.dilutionFactor)
      ? `${formatNum(r.dilutionFactor, 2)}x`
      : '-',
    r.message,
  ]);

  return (
    <ToolShell
      title="溶液稀釋計算機"
      englishSubtitle="Dilution Calculator (C1V1 = C2V2)"
      description="支援跨單位（ppm / ppb / M / mM）單筆或批次溶液配製換算，自動檢查取樣量是否過低。"
      formulaItems={[
        { label: '核心公式', value: 'C₁ × V₁ = C₂ × V₂，溶劑體積 = V₂ − V₁' },
        { label: '支援單位', value: '質量濃度 (ppb, ppm, µg/L, mg/L) · 莫耳濃度 (M, mM, µM)' },
        { label: '判定標準', value: 'C₂ ≤ C₁；若 V₁ < 1 µL 提示改用二階序列稀釋' },
      ]}
      onBack={onBack ?? (() => { window.location.hash = ''; })}
      onLoadSample={() => {
        setImportError(null);
        setRows(SAMPLE_ROWS);
      }}
      onReset={() => {
        setImportError(null);
        setPasteText('');
        setShowPasteBox(false);
        setRows([createEmptyRow(1)]);
      }}
    >
      <div className="card">
        <div
          className="no-print"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '0.9rem',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn"
              onClick={() => setShowPasteBox((v) => !v)}
            >
              <ClipboardPaste size={16} />
              從 Excel 複製貼上
            </button>

            <label className="btn" style={{ cursor: 'pointer' }}>
              <Upload size={16} />
              上傳 Excel / CSV
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          <button type="button" className="btn btn-primary" onClick={handleAddRow}>
            <Plus size={16} />
            新增一列
          </button>
        </div>

        {showPasteBox && (
          <div
            className="no-print"
            style={{
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '0.85rem',
              marginBottom: '1rem',
            }}
          >
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
              請從 Excel 複製欄位並貼上（欄位順序：
              <code>樣品名稱 | C1 | C1單位 | C2 | C2單位 | V2 | V2單位</code>）：
            </div>
            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={'Std-1\t10\tppm\t50\tppb\t50\tmL\nStd-2\t10\tppm\t100\tppb\t50\tmL'}
              style={{ width: '100%', padding: '0.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
            />
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <button type="button" className="btn btn-primary" onClick={handlePasteImport}>
                解析並匯入表格
              </button>
              <button type="button" className="btn" onClick={() => setShowPasteBox(false)}>
                取消
              </button>
            </div>
          </div>
        )}

        {importError && (
          <div className="alert alert-error" style={{ marginBottom: '0.9rem' }}>
            {importError}
          </div>
        )}

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>樣品名稱</th>
                <th>母液 C₁</th>
                <th>C₁ 單位</th>
                <th>目標 C₂</th>
                <th>C₂ 單位</th>
                <th>定容 V₂</th>
                <th>V₂ 單位</th>
                <th>應取母液 V₁</th>
                <th>應補溶劑</th>
                <th>稀釋倍數</th>
                <th>狀態說明</th>
                <th className="no-print">操作</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => {
                const res = results[idx];
                return (
                  <tr key={row.id}>
                    <td>
                      <input
                        aria-label="樣品名稱"
                        value={row.sampleName}
                        onChange={(e) =>
                          handleFieldChange(row.id, 'sampleName', e.target.value)
                        }
                      />
                    </td>
                    <td>
                      <input
                        aria-label="母液濃度 C1"
                        type="number"
                        step="any"
                        value={row.c1}
                        placeholder="例: 10"
                        onChange={(e) =>
                          handleFieldChange(row.id, 'c1', e.target.value)
                        }
                      />
                    </td>
                    <td>
                      <select
                        aria-label="C1 單位"
                        value={row.c1Unit}
                        onChange={(e) =>
                          handleFieldChange(row.id, 'c1Unit', e.target.value)
                        }
                      >
                        {CONC_UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        aria-label="目標濃度 C2"
                        type="number"
                        step="any"
                        value={row.c2}
                        placeholder="例: 50"
                        onChange={(e) =>
                          handleFieldChange(row.id, 'c2', e.target.value)
                        }
                      />
                    </td>
                    <td>
                      <select
                        aria-label="C2 單位"
                        value={row.c2Unit}
                        onChange={(e) =>
                          handleFieldChange(row.id, 'c2Unit', e.target.value)
                        }
                      >
                        {CONC_UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        aria-label="定容體積 V2"
                        type="number"
                        step="any"
                        value={row.v2}
                        onChange={(e) =>
                          handleFieldChange(row.id, 'v2', e.target.value)
                        }
                      />
                    </td>
                    <td>
                      <select
                        aria-label="V2 單位"
                        value={row.v2Unit}
                        onChange={(e) =>
                          handleFieldChange(row.id, 'v2Unit', e.target.value)
                        }
                      >
                        {VOL_UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>
                      {res.v1 !== null ? `${formatNum(res.v1)} ${res.vUnit}` : '-'}
                    </td>
                    <td>
                      {res.vSolvent !== null
                        ? `${formatNum(res.vSolvent)} ${res.vUnit}`
                        : '-'}
                    </td>
                    <td>
                      {res.dilutionFactor !== null &&
                      Number.isFinite(res.dilutionFactor)
                        ? `${formatNum(res.dilutionFactor, 2)}x`
                        : '-'}
                    </td>
                    <td>
                      <span
                        className={`status-pill ${
                          res.status === 'ok'
                            ? 'status-ok'
                            : res.status === 'warn'
                              ? 'status-warn'
                              : 'status-err'
                        }`}
                      >
                        {res.message}
                      </span>
                    </td>
                    <td className="no-print">
                      <button
                        type="button"
                        className="btn btn-ghost"
                        aria-label="刪除此列"
                        disabled={rows.length === 1}
                        onClick={() => handleRemoveRow(row.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <ExportBar
          filenameBase="溶液稀釋配製表"
          headers={exportHeaders}
          rows={exportRows}
        />
      </div>
    </ToolShell>
  );
}
