import { useState, type ChangeEvent } from 'react';
import { ClipboardPaste, Plus, Trash2, Upload } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import { ExportBar } from '../../components/ExportBar';
import { parseSpreadsheetFile, parseTsvText } from '../../utils/tabular';
import {
  calculateUnknownSample,
  fitLinearRegression,
  formatCalcNum,
  type CalibrationConcUnit,
  type StandardPointInput,
  type UnknownSampleInput,
} from './calc';

function createEmptyStd(index: number): StandardPointInput {
  return {
    id: `std-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    label: `Std-${index}`,
    conc: '',
    signal: '',
  };
}

function createEmptySample(index: number): UnknownSampleInput {
  return {
    id: `unk-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    sampleId: `Sample-${index}`,
    signal: '',
    dilutionFactor: '1',
  };
}

const SAMPLE_STANDARDS: StandardPointInput[] = [
  { id: 's0', label: 'Blank', conc: '0', signal: '0.004' },
  { id: 's1', label: 'Std-1', conc: '1', signal: '0.084' },
  { id: 's2', label: 'Std-2', conc: '5', signal: '0.404' },
  { id: 's3', label: 'Std-3', conc: '10', signal: '0.804' },
  { id: 's4', label: 'Std-4', conc: '50', signal: '4.004' },
];

const SAMPLE_UNKNOWNS: UnknownSampleInput[] = [
  { id: 'u1', sampleId: '樣品 A', signal: '0.244', dilutionFactor: '10' },
  { id: 'u2', sampleId: '樣品 B (高濃度示範)', signal: '4.500', dilutionFactor: '1' },
];

export function CalibrationCurveTool() {
  const [standards, setStandards] = useState<StandardPointInput[]>([
    createEmptyStd(1),
    createEmptyStd(2),
  ]);
  const [unknowns, setUnknowns] = useState<UnknownSampleInput[]>([
    createEmptySample(1),
  ]);
  const [concUnit, setConcUnit] = useState<CalibrationConcUnit>('µg/L');
  const [r2Threshold, setR2Threshold] = useState<string>('0.999');
  const [forceOrigin, setForceOrigin] = useState<boolean>(false);

  const [pasteTarget, setPasteTarget] = useState<'std' | 'unk' | null>(null);
  const [pasteText, setPasteText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  const regression = fitLinearRegression(standards, forceOrigin);
  const unknownResults = unknowns.map((u) =>
    calculateUnknownSample(u, regression)
  );

  const thresholdNum = Number(r2Threshold);
  const r2Pass =
    regression.valid &&
    regression.rSquared !== null &&
    Number.isFinite(thresholdNum) &&
    regression.rSquared >= thresholdNum;

  const handleStdChange = (
    id: string,
    field: keyof StandardPointInput,
    value: string
  ) => {
    setStandards((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const handleUnkChange = (
    id: string,
    field: keyof UnknownSampleInput,
    value: string
  ) => {
    setUnknowns((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const applyImportedStd = (matrix: string[][]) => {
    setImportError(null);
    const dataRows = matrix.filter((r) => {
      const first = (r[0] ?? '').toLowerCase();
      return !first.includes('濃度') && !first.includes('名稱') && !first.includes('label');
    });
    if (dataRows.length === 0) {
      setImportError('未偵測到有效標準品數據列');
      return;
    }
    const parsed: StandardPointInput[] = dataRows.map((cols, idx) => {
      // 支援 2 欄 (濃度, 訊號) 或 3 欄 (名稱, 濃度, 訊號)
      const hasLabel = cols.length >= 3 && Number.isNaN(Number(cols[0]));
      return {
        id: `imp-std-${Date.now()}-${idx}`,
        label: hasLabel ? cols[0] : `Std-${idx + 1}`,
        conc: hasLabel ? (cols[1] ?? '') : (cols[0] ?? ''),
        signal: hasLabel ? (cols[2] ?? '') : (cols[1] ?? ''),
      };
    });
    setStandards(parsed);
    setPasteTarget(null);
    setPasteText('');
  };

  const applyImportedUnk = (matrix: string[][]) => {
    setImportError(null);
    const dataRows = matrix.filter((r) => {
      const first = (r[0] ?? '').toLowerCase();
      return !first.includes('樣品') && !first.includes('sample') && first !== 'id';
    });
    if (dataRows.length === 0) {
      setImportError('未偵測到有效未知樣品數據列');
      return;
    }
    const parsed: UnknownSampleInput[] = dataRows.map((cols, idx) => ({
      id: `imp-unk-${Date.now()}-${idx}`,
      sampleId: cols[0] || `Sample-${idx + 1}`,
      signal: cols[1] ?? '',
      dilutionFactor: cols[2] || '1',
    }));
    setUnknowns(parsed);
    setPasteTarget(null);
    setPasteText('');
  };

  const handleFileUpload = async (
    target: 'std' | 'unk',
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const matrix = await parseSpreadsheetFile(file);
      if (target === 'std') applyImportedStd(matrix);
      else applyImportedUnk(matrix);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : '檔案讀取失敗');
    } finally {
      e.target.value = '';
    }
  };

  const exportHeaders = [
    '樣品編號',
    '儀器訊號',
    '稀釋倍數 (DF)',
    `上機濃度 (${concUnit})`,
    `樣品原始濃度 (${concUnit})`,
    '判定狀態',
    '檢量線斜率 (m)',
    '檢量線截距 (b)',
    'R²',
  ];

  const exportRows = unknownResults.map((r) => [
    r.sampleId,
    r.signal || '-',
    r.dilutionFactor || '-',
    formatCalcNum(r.instrumentConc, 4),
    formatCalcNum(r.finalConc, 4),
    r.message,
    formatCalcNum(regression.slope, 6),
    formatCalcNum(regression.intercept, 6),
    regression.rSquared !== null ? regression.rSquared.toFixed(6) : '-',
  ]);

  // SVG Chart geometry
  const svgWidth = 640;
  const svgHeight = 320;
  const pad = { top: 24, right: 28, bottom: 44, left: 60 };
  const plotW = svgWidth - pad.left - pad.right;
  const plotH = svgHeight - pad.top - pad.bottom;

  const validSamplesForChart = unknownResults.filter(
    (r) =>
      r.instrumentConc !== null &&
      Number.isFinite(r.instrumentConc) &&
      Number.isFinite(Number(r.signal))
  );

  const allX = [
    0,
    ...regression.points.map((p) => p.conc),
    ...validSamplesForChart.map((s) => Math.max(0, s.instrumentConc ?? 0)),
  ];
  const allY = [
    0,
    ...regression.points.map((p) => p.signal),
    ...validSamplesForChart.map((s) => Number(s.signal)),
  ];
  const xMax = Math.max(1, ...allX) * 1.1;
  const yMax = Math.max(0.1, ...allY) * 1.1;

  const toSvgX = (x: number) => pad.left + (x / xMax) * plotW;
  const toSvgY = (y: number) => pad.top + plotH - (y / yMax) * plotH;

  return (
    <ToolShell
      title="ICP-MS 檢量線計算機"
      englishSubtitle="ICP-MS Calibration Curve Calculator"
      description="建立標準品線性回歸檢量線（斜率、截距、R²），繪製檢量線圖表並自動換算未知樣品原始濃度。"
      formulaItems={[
        {
          label: '線性回歸公式',
          value: forceOrigin
            ? 'y = m × x（強制過原點 b = 0）'
            : 'y = m × x + b（一般最小平方法）',
        },
        {
          label: '未知樣品換算',
          value: `上機濃度 = (y − b) / m；原始濃度 (${concUnit}) = 上機濃度 × DF`,
        },
        {
          label: '判定標準',
          value: `R² ≥ ${r2Threshold || '0.999'}；超出最高標準點或低於空白截距時顯示警示`,
        },
      ]}
      onBack={() => {
        window.location.hash = '';
      }}
      onLoadSample={() => {
        setImportError(null);
        setStandards(SAMPLE_STANDARDS);
        setUnknowns(SAMPLE_UNKNOWNS);
      }}
      onReset={() => {
        setImportError(null);
        setPasteTarget(null);
        setPasteText('');
        setStandards([createEmptyStd(1), createEmptyStd(2)]);
        setUnknowns([createEmptySample(1)]);
      }}
    >
      {/* 參數設定與回歸結果摘要 */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div
          className="no-print"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '1rem',
            alignItems: 'center',
            marginBottom: '1rem',
          }}
        >
          <label style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            濃度單位：
            <select
              value={concUnit}
              onChange={(e) => setConcUnit(e.target.value as CalibrationConcUnit)}
              style={{ marginLeft: '0.3rem', padding: '0.3rem 0.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
            >
              <option value="µg/L">µg/L (ppb)</option>
              <option value="mg/L">mg/L (ppm)</option>
              <option value="ng/L">ng/L (ppt)</option>
            </select>
          </label>

          <label style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            R² 合格門檻：
            <input
              type="number"
              step="0.0001"
              min="0"
              max="1"
              value={r2Threshold}
              onChange={(e) => setR2Threshold(e.target.value)}
              style={{ width: '90px', marginLeft: '0.3rem', padding: '0.3rem 0.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
            />
          </label>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.88rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={forceOrigin}
              onChange={(e) => setForceOrigin(e.target.checked)}
            />
            強制過原點 (b = 0)
          </label>
        </div>

        {!regression.valid ? (
          <div className="alert alert-error">{regression.error}</div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '0.75rem',
            }}
          >
            <div style={{ background: 'var(--bg-subtle)', padding: '0.75rem', borderRadius: 'var(--radius-md)' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>斜率 (Slope, m)</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                {formatCalcNum(regression.slope, 6)}
              </div>
            </div>
            <div style={{ background: 'var(--bg-subtle)', padding: '0.75rem', borderRadius: 'var(--radius-md)' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>截距 (Intercept, b)</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                {formatCalcNum(regression.intercept, 6)}
              </div>
            </div>
            <div style={{ background: 'var(--bg-subtle)', padding: '0.75rem', borderRadius: 'var(--radius-md)' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>決定係數 (R²)</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                {regression.rSquared !== null ? regression.rSquared.toFixed(6) : '-'}
              </div>
            </div>
            <div style={{ background: 'var(--bg-subtle)', padding: '0.75rem', borderRadius: 'var(--radius-md)' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>檢量線判定</div>
              <div style={{ marginTop: '0.25rem' }}>
                <span className={`status-pill ${r2Pass ? 'status-ok' : 'status-err'}`}>
                  {r2Pass
                    ? `合格 (R² ≥ ${r2Threshold})`
                    : `未達標準 (R² < ${r2Threshold})`}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 標準品輸入 + 檢量線圖表 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '1rem',
          marginBottom: '1rem',
        }}
      >
        {/* 標準品表格 */}
        <div className="card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.5rem',
              marginBottom: '0.75rem',
            }}
          >
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>1. 標準品數據 (Standards)</h3>
            <div className="no-print" style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn"
                onClick={() => setPasteTarget(pasteTarget === 'std' ? null : 'std')}
              >
                <ClipboardPaste size={15} />
                貼上
              </button>
              <label className="btn" style={{ cursor: 'pointer' }}>
                <Upload size={15} />
                上傳
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={(e) => handleFileUpload('std', e)}
                  style={{ display: 'none' }}
                />
              </label>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  setStandards((prev) => [...prev, createEmptyStd(prev.length + 1)])
                }
              >
                <Plus size={15} />
                加一點
              </button>
            </div>
          </div>

          {pasteTarget === 'std' && (
            <div className="no-print" style={{ marginBottom: '0.75rem', background: 'var(--bg-subtle)', padding: '0.7rem', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                從 Excel 貼上（2 欄：<code>濃度 | 訊號</code>，或 3 欄：<code>名稱 | 濃度 | 訊號</code>）：
              </div>
              <textarea
                rows={3}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                style={{ width: '100%', padding: '0.4rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
              />
              <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.4rem' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => applyImportedStd(parseTsvText(pasteText))}
                >
                  匯入標準品
                </button>
                <button type="button" className="btn" onClick={() => setPasteTarget(null)}>
                  取消
                </button>
              </div>
            </div>
          )}

          <div className="table-scroll">
            <table className="data-table" style={{ minWidth: '340px' }}>
              <thead>
                <tr>
                  <th>點位名稱</th>
                  <th>濃度 ({concUnit})</th>
                  <th>訊號 (Signal)</th>
                  <th className="no-print">刪除</th>
                </tr>
              </thead>
              <tbody>
                {standards.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <input
                        aria-label="標準品名稱"
                        value={row.label}
                        onChange={(e) => handleStdChange(row.id, 'label', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        aria-label="標準品濃度"
                        type="number"
                        step="any"
                        value={row.conc}
                        placeholder="例: 10"
                        onChange={(e) => handleStdChange(row.id, 'conc', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        aria-label="標準品訊號"
                        type="number"
                        step="any"
                        value={row.signal}
                        placeholder="例: 0.804"
                        onChange={(e) => handleStdChange(row.id, 'signal', e.target.value)}
                      />
                    </td>
                    <td className="no-print">
                      <button
                        type="button"
                        className="btn btn-ghost"
                        aria-label="刪除標準點"
                        disabled={standards.length <= 2}
                        onClick={() =>
                          setStandards((prev) =>
                            prev.length > 2 ? prev.filter((r) => r.id !== row.id) : prev
                          )
                        }
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 檢量線圖表 */}
        <div className="card">
          <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.05rem' }}>
            2. 檢量線圖表 (Calibration Curve)
          </h3>
          {!regression.valid || regression.slope === null || regression.intercept === null ? (
            <div style={{ color: 'var(--text-muted)', padding: '2rem 0', textAlign: 'center' }}>
              請輸入至少 2 個有效標準點以繪製檢量線。
            </div>
          ) : (
            <div style={{ width: '100%', overflowX: 'auto' }}>
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                style={{ width: '100%', height: 'auto', display: 'block', minWidth: '300px' }}
                role="img"
                aria-label="ICP-MS 檢量線圖表"
              >
                {/* Gridlines */}
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const yVal = yMax * t;
                  const yPos = toSvgY(yVal);
                  const xVal = xMax * t;
                  const xPos = toSvgX(xVal);
                  return (
                    <g key={t}>
                      <line
                        x1={pad.left}
                        y1={yPos}
                        x2={svgWidth - pad.right}
                        y2={yPos}
                        stroke="#e2e8f0"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={pad.left - 8}
                        y={yPos + 4}
                        textAnchor="end"
                        fontSize="11"
                        fill="#64748b"
                      >
                        {formatCalcNum(yVal, 3)}
                      </text>
                      <line
                        x1={xPos}
                        y1={pad.top}
                        x2={xPos}
                        y2={svgHeight - pad.bottom}
                        stroke="#e2e8f0"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={xPos}
                        y={svgHeight - pad.bottom + 16}
                        textAnchor="middle"
                        fontSize="11"
                        fill="#64748b"
                      >
                        {formatCalcNum(xVal, 3)}
                      </text>
                    </g>
                  );
                })}

                {/* Axes */}
                <line
                  x1={pad.left}
                  y1={pad.top}
                  x2={pad.left}
                  y2={svgHeight - pad.bottom}
                  stroke="#94a3b8"
                  strokeWidth="1.5"
                />
                <line
                  x1={pad.left}
                  y1={svgHeight - pad.bottom}
                  x2={svgWidth - pad.right}
                  y2={svgHeight - pad.bottom}
                  stroke="#94a3b8"
                  strokeWidth="1.5"
                />

                {/* Axis Titles */}
                <text
                  x={pad.left + plotW / 2}
                  y={svgHeight - 8}
                  textAnchor="middle"
                  fontSize="12"
                  fill="#475569"
                  fontWeight="600"
                >
                  濃度 ({concUnit})
                </text>
                <text
                  x={16}
                  y={pad.top + plotH / 2}
                  textAnchor="middle"
                  fontSize="12"
                  fill="#475569"
                  fontWeight="600"
                  transform={`rotate(-90 16 ${pad.top + plotH / 2})`}
                >
                  訊號 (Signal)
                </text>

                {/* Regression Line */}
                <line
                  x1={toSvgX(0)}
                  y1={toSvgY(regression.intercept)}
                  x2={toSvgX(xMax)}
                  y2={toSvgY(regression.slope * xMax + regression.intercept)}
                  stroke="#0284c7"
                  strokeWidth="2"
                />

                {/* Standard Points */}
                {regression.points.map((pt, i) => (
                  <circle
                    key={`std-pt-${i}`}
                    cx={toSvgX(pt.conc)}
                    cy={toSvgY(pt.signal)}
                    r="5"
                    fill="#0284c7"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  >
                    <title>{`${pt.label}: (${pt.conc}, ${pt.signal})`}</title>
                  </circle>
                ))}

                {/* Unknown Samples */}
                {validSamplesForChart.map((s) => {
                  const cx = toSvgX(Math.max(0, s.instrumentConc ?? 0));
                  const cy = toSvgY(Number(s.signal));
                  return (
                    <g key={`unk-pt-${s.id}`}>
                      <polygon
                        points={`${cx},${cy - 6} ${cx + 6},${cy} ${cx},${cy + 6} ${cx - 6},${cy}`}
                        fill={s.status === 'ok' ? '#059669' : '#d97706'}
                        stroke="#ffffff"
                        strokeWidth="1.2"
                      >
                        <title>{`${s.sampleId}: 上機 ${formatCalcNum(s.instrumentConc, 4)} ${concUnit}`}</title>
                      </polygon>
                    </g>
                  );
                })}

                {/* Equation Legend Box */}
                <g transform={`translate(${pad.left + 12}, ${pad.top + 8})`}>
                  <rect
                    width="225"
                    height="46"
                    rx="6"
                    fill="rgba(255,255,255,0.9)"
                    stroke="#cbd5e1"
                  />
                  <text x="10" y="18" fontSize="11.5" fontWeight="600" fill="#0f172a">
                    {`y = ${formatCalcNum(regression.slope, 5)} x ${
                      regression.intercept >= 0 ? '+' : '−'
                    } ${formatCalcNum(Math.abs(regression.intercept), 5)}`}
                  </text>
                  <text x="10" y="35" fontSize="11.5" fill="#475569">
                    {`R² = ${regression.rSquared?.toFixed(6) ?? '-'}`} · ● 標準品 ◆ 未知樣品
                  </text>
                </g>
              </svg>
            </div>
          )}
        </div>
      </div>

      {/* 未知樣品換算表 */}
      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.5rem',
            marginBottom: '0.75rem',
          }}
        >
          <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
            3. 未知樣品換算 (Unknown Samples)
          </h3>
          <div className="no-print" style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn"
              onClick={() => setPasteTarget(pasteTarget === 'unk' ? null : 'unk')}
            >
              <ClipboardPaste size={15} />
              貼上樣品
            </button>
            <label className="btn" style={{ cursor: 'pointer' }}>
              <Upload size={15} />
              上傳樣品
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(e) => handleFileUpload('unk', e)}
                style={{ display: 'none' }}
              />
            </label>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                setUnknowns((prev) => [...prev, createEmptySample(prev.length + 1)])
              }
            >
              <Plus size={15} />
              新增樣品
            </button>
          </div>
        </div>

        {pasteTarget === 'unk' && (
          <div className="no-print" style={{ marginBottom: '0.75rem', background: 'var(--bg-subtle)', padding: '0.7rem', borderRadius: 'var(--radius-sm)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              從 Excel 貼上（欄位順序：<code>樣品編號 | 訊號 | 稀釋倍數</code>）：
            </div>
            <textarea
              rows={3}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              style={{ width: '100%', padding: '0.4rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
            />
            <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.4rem' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => applyImportedUnk(parseTsvText(pasteText))}
              >
                匯入樣品
              </button>
              <button type="button" className="btn" onClick={() => setPasteTarget(null)}>
                取消
              </button>
            </div>
          </div>
        )}

        {importError && (
          <div className="alert alert-error" style={{ marginBottom: '0.75rem' }}>
            {importError}
          </div>
        )}

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>樣品編號</th>
                <th>儀器訊號 (Signal)</th>
                <th>稀釋倍數 (DF)</th>
                <th>上機濃度 ({concUnit})</th>
                <th>樣品原始濃度 ({concUnit})</th>
                <th>判定狀態</th>
                <th className="no-print">操作</th>
              </tr>
            </thead>
            <tbody>
              {unknowns.map((row, idx) => {
                const res = unknownResults[idx];
                return (
                  <tr key={row.id}>
                    <td>
                      <input
                        aria-label="未知樣品編號"
                        value={row.sampleId}
                        onChange={(e) =>
                          handleUnkChange(row.id, 'sampleId', e.target.value)
                        }
                      />
                    </td>
                    <td>
                      <input
                        aria-label="未知樣品訊號"
                        type="number"
                        step="any"
                        value={row.signal}
                        placeholder="例: 0.244"
                        onChange={(e) =>
                          handleUnkChange(row.id, 'signal', e.target.value)
                        }
                      />
                    </td>
                    <td>
                      <input
                        aria-label="稀釋倍數"
                        type="number"
                        step="any"
                        value={row.dilutionFactor}
                        onChange={(e) =>
                          handleUnkChange(row.id, 'dilutionFactor', e.target.value)
                        }
                      />
                    </td>
                    <td>{formatCalcNum(res.instrumentConc, 4)}</td>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>
                      {formatCalcNum(res.finalConc, 4)} {res.finalConc !== null ? concUnit : ''}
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
                        aria-label="刪除樣品"
                        disabled={unknowns.length === 1}
                        onClick={() =>
                          setUnknowns((prev) =>
                            prev.length > 1
                              ? prev.filter((r) => r.id !== row.id)
                              : prev
                          )
                        }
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
          filenameBase="ICP-MS檢量線換算結果"
          headers={exportHeaders}
          rows={exportRows}
        />
      </div>
    </ToolShell>
  );
}
