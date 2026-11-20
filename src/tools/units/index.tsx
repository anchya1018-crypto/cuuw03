import { useState, type ChangeEvent } from 'react';
import { ClipboardPaste, Plus, Trash2, Upload } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import { ExportBar } from '../../components/ExportBar';
import { parseSpreadsheetFile, parseTsvText } from '../../utils/tabular';
import {
  calculateUnitRow,
  summarizeResults,
  type SigFigs,
  type SolidOutputUnit,
  type UnitInputRow,
  type WaterOutputUnit,
} from './calc';

function createEmptyRow(index: number): UnitInputRow {
  return {
    id: `u-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    sampleId: '',
    sampleType: '水樣',
    element: '',
    rawConc: '',
    rawUnit: 'ug/L',
    dilutionFactor: '1',
    finalVolumeMl: '',
    sampleWeightG: '',
  };
}

const SAMPLE_DATA: UnitInputRow[] = [
  { id: 's1', sampleId: 'W-101', sampleType: '水樣', element: 'Pb', rawConc: '3.42', rawUnit: 'ug/L', dilutionFactor: '1', finalVolumeMl: '', sampleWeightG: '' },
  { id: 's2', sampleId: 'W-102', sampleType: '水樣', element: 'Pb', rawConc: '0.0125', rawUnit: 'mg/L', dilutionFactor: '5', finalVolumeMl: '', sampleWeightG: '' },
  { id: 's3', sampleId: 'W-103', sampleType: '水樣', element: 'Cd', rawConc: '0.86', rawUnit: 'ppb', dilutionFactor: '10', finalVolumeMl: '', sampleWeightG: '' },
  { id: 's4', sampleId: 'W-104', sampleType: '水樣', element: 'As', rawConc: '12.3', rawUnit: 'µg/L', dilutionFactor: '2', finalVolumeMl: '', sampleWeightG: '' },
  { id: 's5', sampleId: 'W-105', sampleType: '水樣', element: 'Cu', rawConc: '0.215', rawUnit: 'ppm', dilutionFactor: '20', finalVolumeMl: '', sampleWeightG: '' },
  { id: 's6', sampleId: 'W-106', sampleType: '水樣', element: 'Cr', rawConc: '7.8', rawUnit: 'ng/mL', dilutionFactor: '1', finalVolumeMl: '', sampleWeightG: '' },
  { id: 's7', sampleId: 'W-107', sampleType: '水樣', element: 'Ni', rawConc: '4.05', rawUnit: 'UG/L', dilutionFactor: '50', finalVolumeMl: '', sampleWeightG: '' },
  { id: 's8', sampleId: 'S-201', sampleType: '土壤', element: 'Pb', rawConc: '25.6', rawUnit: 'ug/L', dilutionFactor: '10', finalVolumeMl: '50', sampleWeightG: '0.5012' },
  { id: 's9', sampleId: 'S-202', sampleType: '土壤', element: 'Cd', rawConc: '0.94', rawUnit: 'ug/L', dilutionFactor: '1', finalVolumeMl: '50', sampleWeightG: '0.4987' },
  { id: 's10', sampleId: 'S-203', sampleType: '土壤', element: 'Cu', rawConc: '0.0482', rawUnit: 'mg/L', dilutionFactor: '10', finalVolumeMl: '50', sampleWeightG: '0.5103' },
  { id: 's11', sampleId: 'S-204', sampleType: '土壤', element: 'Zn', rawConc: '1.37', rawUnit: 'ppm', dilutionFactor: '20', finalVolumeMl: '100', sampleWeightG: '1.0021' },
  { id: 's12', sampleId: 'S-205', sampleType: '土壤', element: 'As', rawConc: '18.9', rawUnit: 'ppb', dilutionFactor: '5', finalVolumeMl: '50', sampleWeightG: '0.4995' },
  { id: 's13', sampleId: 'F-301', sampleType: '食品', element: 'Pb', rawConc: '0.62', rawUnit: 'ug/L', dilutionFactor: '1', finalVolumeMl: '25', sampleWeightG: '0.2508' },
  { id: 's14', sampleId: 'F-302', sampleType: '食品', element: 'Cd', rawConc: '0.0011', rawUnit: 'mg/L', dilutionFactor: '2', finalVolumeMl: '25', sampleWeightG: '0.2496' },
  { id: 's15', sampleId: 'F-303', sampleType: '食品', element: 'As', rawConc: '3.7', rawUnit: 'ng/mL', dilutionFactor: '1', finalVolumeMl: '25', sampleWeightG: '0.2501' },
  { id: 's16', sampleId: 'F-304', sampleType: '食品', element: 'Hg', rawConc: '', rawUnit: 'ug/L', dilutionFactor: '1', finalVolumeMl: '25', sampleWeightG: '0.2512' },
];

export function UnitsConverterTool() {
  const [rows, setRows] = useState<UnitInputRow[]>([createEmptyRow(1)]);
  const [waterOutputUnit, setWaterOutputUnit] = useState<WaterOutputUnit>('mg/L');
  const [solidOutputUnit, setSolidOutputUnit] = useState<SolidOutputUnit>('mg/kg');
  const [sigFigs, setSigFigs] = useState<SigFigs>(3);

  const [filterMatrix, setFilterMatrix] = useState<string>('全部');
  const [filterElement, setFilterElement] = useState<string>('全部');
  const [onlyErrors, setOnlyErrors] = useState<boolean>(false);

  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  const results = rows.map((row) =>
    calculateUnitRow(row, { waterOutputUnit, solidOutputUnit, sigFigs })
  );
  const summary = summarizeResults(results);

  const uniqueElements = Array.from(
    new Set(rows.map((r) => r.element.trim()).filter(Boolean))
  );

  const visibleIndices = results
    .map((res, idx) => ({ res, idx }))
    .filter(({ res }) => {
      if (filterMatrix !== '全部' && res.sampleType !== filterMatrix) return false;
      if (filterElement !== '全部' && res.element !== filterElement) return false;
      if (onlyErrors && res.status !== 'error') return false;
      return true;
    });

  const handleFieldChange = (
    id: string,
    field: keyof UnitInputRow,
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
      const first = (r[0] ?? '').trim().toLowerCase();
      return (
        !first.includes('樣品編號') &&
        !first.includes('sample') &&
        first !== 'id'
      );
    });

    if (dataRows.length === 0) {
      setImportError('未偵測到有效數據列，請確認檔案格式與欄位順序。');
      return;
    }

    const parsed: UnitInputRow[] = dataRows.map((cols, idx) => ({
      id: `imp-${Date.now()}-${idx}`,
      sampleId: (cols[0] ?? '').trim(),
      sampleType: (cols[1] ?? '').trim(),
      element: (cols[2] ?? '').trim(),
      rawConc: (cols[3] ?? '').trim(),
      rawUnit: (cols[4] ?? '').trim(),
      dilutionFactor: (cols[5] ?? '').trim(),
      finalVolumeMl: (cols[6] ?? '').trim(),
      sampleWeightG: (cols[7] ?? '').trim(),
    }));

    setRows(parsed);
    setFilterMatrix('全部');
    setFilterElement('全部');
    setOnlyErrors(false);
    setShowPasteBox(false);
    setPasteText('');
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

  const handlePasteImport = () => {
    const matrix = parseTsvText(pasteText);
    applyImportedMatrix(matrix);
  };

  const exportHeaders = [
    '樣品編號',
    '樣品類型',
    '元素',
    '上機濃度',
    '標準化單位',
    '稀釋倍數',
    '定容體積 (mL)',
    '樣品重 (g)',
    '報告濃度',
    '報告單位',
    '狀態／備註',
  ];

  const exportRows = results.map((r) => [
    r.sampleId,
    r.sampleType,
    r.element,
    r.rawConc || '-',
    r.normalizedUnit,
    r.dilutionFactor || '-',
    r.finalVolumeMl,
    r.sampleWeightG,
    r.reportFormatted,
    r.reportUnit,
    r.message,
  ]);

  return (
    <ToolShell
      title="稀釋與單位換算"
      englishSubtitle="Dilution & Unit Converter"
      description="上傳儀器上機 CSV / Excel 或貼上表格，自動標準化濃度單位並依水樣、土壤、食品基質換算為報告濃度。"
      formulaItems={[
        {
          label: '水樣公式（液體）',
          value: '報告濃度 (mg/L) = 上機濃度 (mg/L) × 稀釋倍數',
        },
        {
          label: '土壤／食品公式（固體）',
          value: '報告濃度 (mg/kg) = 上機濃度 (mg/L) × 稀釋倍數 × 定容體積 (mL) ÷ 樣品重 (g)',
        },
        {
          label: '單位標準化與防呆',
          value: '相容 ug/L、µg/L、UG/L、ppb、ng/mL、mg/L、ppm、µg/mL、ng/L、ppt；缺漏或 ≤0 標記異常不誤算為 0',
        },
      ]}
      onBack={() => {
        window.location.hash = '';
      }}
      onLoadSample={() => {
        setImportError(null);
        setFilterMatrix('全部');
        setFilterElement('全部');
        setOnlyErrors(false);
        setRows(SAMPLE_DATA);
      }}
      onReset={() => {
        setImportError(null);
        setPasteText('');
        setShowPasteBox(false);
        setFilterMatrix('全部');
        setFilterElement('全部');
        setOnlyErrors(false);
        setRows([createEmptyRow(1)]);
      }}
    >
      {/* 統計摘要卡片 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: '0.75rem',
          marginBottom: '1rem',
        }}
      >
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>總筆數</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{summary.total}</div>
        </div>
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>換算成功</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--success)' }}>
            {summary.okCount}
          </div>
        </div>
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>異常／缺漏</div>
          <div
            style={{
              fontSize: '1.35rem',
              fontWeight: 700,
              color: summary.errorCount > 0 ? 'var(--error)' : 'var(--text-primary)',
            }}
          >
            {summary.errorCount}
          </div>
        </div>
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>基質分布</div>
          <div style={{ fontSize: '0.9rem', fontWeight: 600, marginTop: '0.2rem' }}>
            水樣 {summary.waterCount} · 土壤 {summary.soilCount} · 食品 {summary.foodCount}
          </div>
        </div>
      </div>

      <div className="card">
        {/* 輸入與設定列 */}
        <div
          className="no-print"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            marginBottom: '0.9rem',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
              <Upload size={16} />
              上傳 CSV / Excel
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
            </label>

            <button
              type="button"
              className="btn"
              onClick={() => setShowPasteBox((v) => !v)}
            >
              <ClipboardPaste size={16} />
              從 Excel 複製貼上
            </button>

            <button type="button" className="btn" onClick={handleAddRow}>
              <Plus size={16} />
              新增一列
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              水樣報：
              <select
                value={waterOutputUnit}
                onChange={(e) => setWaterOutputUnit(e.target.value as WaterOutputUnit)}
                style={{ marginLeft: '0.25rem', padding: '0.3rem 0.45rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
              >
                <option value="mg/L">mg/L</option>
                <option value="µg/L">µg/L</option>
              </select>
            </label>

            <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              固體報：
              <select
                value={solidOutputUnit}
                onChange={(e) => setSolidOutputUnit(e.target.value as SolidOutputUnit)}
                style={{ marginLeft: '0.25rem', padding: '0.3rem 0.45rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
              >
                <option value="mg/kg">mg/kg</option>
                <option value="µg/kg">µg/kg</option>
              </select>
            </label>

            <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              有效位數：
              <select
                value={sigFigs}
                onChange={(e) => setSigFigs(Number(e.target.value) as SigFigs)}
                style={{ marginLeft: '0.25rem', padding: '0.3rem 0.45rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
              >
                <option value={3}>3 位</option>
                <option value={4}>4 位</option>
              </select>
            </label>
          </div>
        </div>

        {/* 篩選列 */}
        <div
          className="no-print"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.75rem',
            alignItems: 'center',
            padding: '0.6rem 0.8rem',
            background: 'var(--bg-subtle)',
            borderRadius: 'var(--radius-md)',
            marginBottom: '0.9rem',
            fontSize: '0.88rem',
          }}
        >
          <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>篩選：</span>
          <label>
            樣品類型：
            <select
              value={filterMatrix}
              onChange={(e) => setFilterMatrix(e.target.value)}
              style={{ marginLeft: '0.25rem', padding: '0.25rem 0.45rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
            >
              <option value="全部">全部</option>
              <option value="水樣">水樣</option>
              <option value="土壤">土壤</option>
              <option value="食品">食品</option>
            </select>
          </label>

          <label>
            元素：
            <select
              value={filterElement}
              onChange={(e) => setFilterElement(e.target.value)}
              style={{ marginLeft: '0.25rem', padding: '0.25rem 0.45rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
            >
              <option value="全部">全部</option>
              {uniqueElements.map((el) => (
                <option key={el} value={el}>
                  {el}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={onlyErrors}
              onChange={(e) => setOnlyErrors(e.target.checked)}
            />
            只看異常列（{summary.errorCount}）
          </label>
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
              請從 Excel 複製貼上（欄位順序：
              <code>樣品編號 | 樣品類型 | 元素 | 上機濃度 | 單位 | 稀釋倍數 | 定容體積 (mL) | 樣品重 (g)</code>）：
            </div>
            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={'W-101\t水樣\tPb\t3.42\tug/L\t1\t\t\nS-201\t土壤\tPb\t25.6\tug/L\t10\t50\t0.5012'}
              style={{ width: '100%', padding: '0.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
            />
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <button type="button" className="btn btn-primary" onClick={handlePasteImport}>
                解析並匯入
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
                <th>樣品編號</th>
                <th>樣品類型</th>
                <th>元素</th>
                <th>上機濃度</th>
                <th>上機單位</th>
                <th>稀釋倍數</th>
                <th>定容 (mL)</th>
                <th>樣品重 (g)</th>
                <th>報告濃度</th>
                <th>報告單位</th>
                <th>狀態／異常說明</th>
                <th className="no-print">操作</th>
              </tr>
            </thead>
            <tbody>
              {visibleIndices.length === 0 ? (
                <tr>
                  <td colSpan={12} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '1.25rem' }}>
                    沒有符合篩選條件的資料列。
                  </td>
                </tr>
              ) : (
                visibleIndices.map(({ res, idx }) => {
                  const raw = rows[idx];
                  const isWater = raw.sampleType.trim() === '水樣';
                  return (
                    <tr
                      key={raw.id}
                      style={
                        res.status === 'error'
                          ? { backgroundColor: '#fff5f5' }
                          : undefined
                      }
                    >
                      <td>
                        <input
                          aria-label="樣品編號"
                          value={raw.sampleId}
                          onChange={(e) =>
                            handleFieldChange(raw.id, 'sampleId', e.target.value)
                          }
                        />
                      </td>
                      <td>
                        <select
                          aria-label="樣品類型"
                          value={raw.sampleType}
                          onChange={(e) =>
                            handleFieldChange(raw.id, 'sampleType', e.target.value)
                          }
                        >
                          <option value="水樣">水樣</option>
                          <option value="土壤">土壤</option>
                          <option value="食品">食品</option>
                          {!['水樣', '土壤', '食品'].includes(raw.sampleType) && (
                            <option value={raw.sampleType}>{raw.sampleType || '未知'}</option>
                          )}
                        </select>
                      </td>
                      <td>
                        <input
                          aria-label="元素"
                          value={raw.element}
                          style={{ minWidth: '52px' }}
                          onChange={(e) =>
                            handleFieldChange(raw.id, 'element', e.target.value)
                          }
                        />
                      </td>
                      <td>
                        <input
                          aria-label="上機濃度"
                          type="number"
                          step="any"
                          value={raw.rawConc}
                          placeholder="缺漏"
                          onChange={(e) =>
                            handleFieldChange(raw.id, 'rawConc', e.target.value)
                          }
                        />
                      </td>
                      <td>
                        <input
                          aria-label="上機單位"
                          value={raw.rawUnit}
                          onChange={(e) =>
                            handleFieldChange(raw.id, 'rawUnit', e.target.value)
                          }
                        />
                      </td>
                      <td>
                        <input
                          aria-label="稀釋倍數"
                          type="number"
                          step="any"
                          value={raw.dilutionFactor}
                          onChange={(e) =>
                            handleFieldChange(raw.id, 'dilutionFactor', e.target.value)
                          }
                        />
                      </td>
                      <td>
                        <input
                          aria-label="定容體積 (mL)"
                          type="number"
                          step="any"
                          value={raw.finalVolumeMl}
                          placeholder={isWater ? '-' : '必填'}
                          disabled={isWater}
                          onChange={(e) =>
                            handleFieldChange(raw.id, 'finalVolumeMl', e.target.value)
                          }
                        />
                      </td>
                      <td>
                        <input
                          aria-label="樣品重 (g)"
                          type="number"
                          step="any"
                          value={raw.sampleWeightG}
                          placeholder={isWater ? '-' : '必填'}
                          disabled={isWater}
                          onChange={(e) =>
                            handleFieldChange(raw.id, 'sampleWeightG', e.target.value)
                          }
                        />
                      </td>
                      <td style={{ fontWeight: 700, color: res.status === 'ok' ? 'var(--primary)' : 'var(--error)' }}>
                        {res.reportFormatted}
                      </td>
                      <td style={{ fontWeight: 600 }}>{res.reportUnit}</td>
                      <td>
                        <span
                          className={`status-pill ${
                            res.status === 'ok' ? 'status-ok' : 'status-err'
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
                          onClick={() => handleRemoveRow(raw.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <ExportBar
          filenameBase="稀釋與單位換算結果"
          headers={exportHeaders}
          rows={exportRows}
        />
      </div>
    </ToolShell>
  );
}
