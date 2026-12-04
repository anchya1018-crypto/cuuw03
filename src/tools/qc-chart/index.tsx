import { useState, type ChangeEvent } from 'react';
import {
  Check,
  ClipboardPaste,
  Copy,
  FileSpreadsheet,
  FileText,
  Printer,
  Upload,
} from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import {
  downloadCsv,
  parseSpreadsheetFile,
  parseTsvText,
  toTsvString,
} from '../../utils/tabular';
import {
  downloadQcXlsx,
  evaluateQcSeries,
  parseQcMatrix,
  type QcRawRow,
} from './calc';

const SAMPLE_QC_ROWS: QcRawRow[] = [
  { id: 'q1', date: '2026-08-01', qcSample: 'LCS', element: 'Pb', recoveryRaw: '99.7' },
  { id: 'q2', date: '2026-08-02', qcSample: 'LCS', element: 'Pb', recoveryRaw: '100' },
  { id: 'q3', date: '2026-08-03', qcSample: 'LCS', element: 'Pb', recoveryRaw: '101.6' },
  { id: 'q4', date: '2026-08-04', qcSample: 'LCS', element: 'Pb', recoveryRaw: '97' },
  { id: 'q5', date: '2026-08-05', qcSample: 'LCS', element: 'Pb', recoveryRaw: '100.3' },
  { id: 'q6', date: '2026-08-06', qcSample: 'LCS', element: 'Pb', recoveryRaw: '98.4' },
  { id: 'q7', date: '2026-08-07', qcSample: 'LCS', element: 'Pb', recoveryRaw: '100' },
  { id: 'q8', date: '2026-08-08', qcSample: 'LCS', element: 'Pb', recoveryRaw: '100.3' },
  { id: 'q9', date: '2026-08-09', qcSample: 'LCS', element: 'Pb', recoveryRaw: '102.2' },
  { id: 'q10', date: '2026-08-10', qcSample: 'LCS', element: 'Pb', recoveryRaw: '97' },
  { id: 'q11', date: '2026-08-24', qcSample: 'LCS', element: 'Pb', recoveryRaw: '104.6' },
  { id: 'q12', date: '2026-08-25', qcSample: 'LCS', element: 'Pb', recoveryRaw: '101.1' },
  { id: 'q13', date: '2026-08-26', qcSample: 'LCS', element: 'Pb', recoveryRaw: '101.3' },
  { id: 'q14', date: '2026-08-27', qcSample: 'LCS', element: 'Pb', recoveryRaw: '98.9' },
  { id: 'q15', date: '2026-08-28', qcSample: 'LCS', element: 'Pb', recoveryRaw: '109.4' },
  { id: 'q16', date: '2026-08-29', qcSample: 'LCS', element: 'Pb', recoveryRaw: '94' },
  { id: 'q17', date: '2026-09-04', qcSample: 'LCS', element: 'Pb', recoveryRaw: '105.9' },
  { id: 'q18', date: '2026-09-05', qcSample: 'LCS', element: 'Pb', recoveryRaw: '100.9' },
  { id: 'q19', date: '2026-09-07', qcSample: 'LCS', element: 'Pb', recoveryRaw: '90.5' },
  { id: 'q20', date: '2026-09-09', qcSample: 'LCS', element: 'Pb', recoveryRaw: '101' },
];

export function QcChartTool() {
  const [rawRows, setRawRows] = useState<QcRawRow[]>([]);
  const [selectedQcSample, setSelectedQcSample] = useState('全部');
  const [selectedElement, setSelectedElement] = useState('全部');
  const [useFixedLimits, setUseFixedLimits] = useState(false);
  const [fixedLower, setFixedLower] = useState('85');
  const [fixedUpper, setFixedUpper] = useState('115');
  const [onlyIssues, setOnlyIssues] = useState(false);

  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const qcSampleOptions = Array.from(new Set(rawRows.map((r) => r.qcSample).filter(Boolean)));
  const elementOptions = Array.from(new Set(rawRows.map((r) => r.element).filter(Boolean)));

  const scopedRows = rawRows.filter((r) => {
    if (selectedQcSample !== '全部' && r.qcSample !== selectedQcSample) return false;
    if (selectedElement !== '全部' && r.element !== selectedElement) return false;
    return true;
  });

  const fixedLowNum = Number(fixedLower) || 85;
  const fixedHighNum = Number(fixedUpper) || 115;

  const { stats, points } = evaluateQcSeries(scopedRows, {
    useFixedLimits,
    fixedLower: fixedLowNum,
    fixedUpper: fixedHighNum,
  });

  const visiblePoints = onlyIssues
    ? points.filter((p) => p.status !== 'ok' || p.trendWarning)
    : points;

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const matrix = await parseSpreadsheetFile(file);
      const parsed = parseQcMatrix(matrix);
      if (parsed.length === 0) {
        setImportError('未偵測到有效 QC 數據列，請確認欄位格式（Date, QC Sample, Element, Recovery (%)）。');
      } else {
        setRawRows(parsed);
        setSelectedQcSample('全部');
        setSelectedElement('全部');
        setOnlyIssues(false);
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : '檔案讀取失敗');
    } finally {
      e.target.value = '';
    }
  };

  const handlePasteImport = () => {
    setImportError(null);
    const matrix = parseTsvText(pasteText);
    const parsed = parseQcMatrix(matrix);
    if (parsed.length === 0) {
      setImportError('未偵測到有效 QC 數據列，請確認貼上內容。');
      return;
    }
    setRawRows(parsed);
    setSelectedQcSample('全部');
    setSelectedElement('全部');
    setShowPasteBox(false);
    setPasteText('');
  };

  const exportHeaders = ['日期', 'QC 樣品', '元素', '回收率 (%)', '判定狀態', '連續7點偏移', '說明'];
  const exportRows: (string | number)[][] = visiblePoints.map((p) => [
    p.date,
    p.qcSample,
    p.element,
    p.recovery ?? '-',
    p.status === 'ok'
      ? '正常'
      : p.status === 'warning'
        ? '警戒'
        : p.status === 'out_of_control'
          ? '失控'
          : '資料異常',
    p.trendWarning ? '是' : '否',
    p.message,
  ]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(toTsvString(exportHeaders, exportRows));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // SVG Control Chart geometry
  const validChartPoints = points.filter((p) => p.recovery !== null);
  const svgW = 720;
  const svgH = 310;
  const pad = { top: 24, right: 86, bottom: 48, left: 56 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;

  const yCandidates = [
    ...validChartPoints.map((p) => p.recovery!),
    ...(stats.lcl !== null ? [stats.lcl, stats.ucl!] : []),
    ...(useFixedLimits ? [fixedLowNum, fixedHighNum] : []),
  ];
  const yMinRaw = yCandidates.length > 0 ? Math.min(...yCandidates) : 80;
  const yMaxRaw = yCandidates.length > 0 ? Math.max(...yCandidates) : 120;
  const yPad = Math.max(2, (yMaxRaw - yMinRaw) * 0.12);
  const yMin = yMinRaw - yPad;
  const yMax = yMaxRaw + yPad;

  const toX = (idx: number, total: number) =>
    total <= 1 ? pad.left + plotW / 2 : pad.left + (idx / (total - 1)) * plotW;
  const toY = (val: number) =>
    pad.top + plotH - ((val - yMin) / (yMax - yMin || 1)) * plotH;

  const polylinePoints = validChartPoints
    .map((p, idx) => `${toX(idx, validChartPoints.length)},${toY(p.recovery!)}`)
    .join(' ');

  return (
    <ToolShell
      title="QC 管制圖"
      englishSubtitle="QC Control Chart (Levey-Jennings)"
      description="匯入長期品管查核樣品（LCS）回收率紀錄，自動計算統計管制界線（±2 SD / ±3 SD）並標記失控、警戒與連續 7 點同側偏移。"
      formulaItems={[
        {
          label: '統計管制界線',
          value: 'CL = 平均值 (x̄) · 警戒線 = x̄ ± 2 SD · 管制線 = x̄ ± 3 SD',
        },
        {
          label: '異常與趨勢規則',
          value: '紅點：超出 ±3 SD 或固定門檻 · 黃點：落在 ±2~3 SD · 偏移：連續 7 點在 CL 同側',
        },
        {
          label: '固定門檻設定',
          value: useFixedLimits
            ? `已啟用疊加（${fixedLowNum}% ～ ${fixedHighNum}%）`
            : '未啟用（僅用統計法 ±2 SD / ±3 SD）',
        },
      ]}
      onBack={() => {
        window.location.hash = '';
      }}
      onLoadSample={() => {
        setImportError(null);
        setRawRows(SAMPLE_QC_ROWS);
        setSelectedQcSample('全部');
        setSelectedElement('全部');
        setOnlyIssues(false);
      }}
      onReset={() => {
        setImportError(null);
        setRawRows([]);
        setSelectedQcSample('全部');
        setSelectedElement('全部');
        setOnlyIssues(false);
        setPasteText('');
        setShowPasteBox(false);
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
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>有效點數</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 700 }}>{stats.validCount}</div>
        </div>
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>平均值 (CL)</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--primary)' }}>
            {stats.mean !== null ? `${stats.mean.toFixed(2)}%` : '-'}
          </div>
        </div>
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>標準差 (SD) / %RSD</div>
          <div style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: '0.15rem' }}>
            {stats.sd !== null ? `${stats.sd.toFixed(2)}%` : '-'} /{' '}
            {stats.rsdPct !== null ? `${stats.rsdPct.toFixed(2)}%` : '-'}
          </div>
        </div>
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>失控 / 警戒點</div>
          <div style={{ fontSize: '1.15rem', fontWeight: 700, marginTop: '0.1rem' }}>
            <span style={{ color: stats.outOfControlCount > 0 ? 'var(--error)' : 'var(--success)' }}>
              {stats.outOfControlCount} 失控
            </span>{' '}
            ·{' '}
            <span style={{ color: stats.warningCount > 0 ? 'var(--warn)' : 'var(--text-secondary)' }}>
              {stats.warningCount} 警戒
            </span>
          </div>
        </div>
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>連續 7 點偏移</div>
          <div
            style={{
              fontSize: '1.3rem',
              fontWeight: 700,
              color: stats.trendCount > 0 ? 'var(--warn)' : 'var(--text-primary)',
            }}
          >
            {stats.trendCount}
          </div>
        </div>
      </div>

      {/* 輸入與設定 */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div
          className="no-print"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
              <Upload size={16} />
              上傳 QC 檔案 (.csv / .xlsx)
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
              從 Excel 貼上
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center', fontSize: '0.85rem' }}>
            {qcSampleOptions.length > 0 && (
              <label>
                QC 樣品：
                <select
                  value={selectedQcSample}
                  onChange={(e) => setSelectedQcSample(e.target.value)}
                  style={{ marginLeft: '0.25rem', padding: '0.25rem 0.45rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
                >
                  <option value="全部">全部</option>
                  {qcSampleOptions.map((q) => (
                    <option key={q} value={q}>
                      {q}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {elementOptions.length > 0 && (
              <label>
                元素：
                <select
                  value={selectedElement}
                  onChange={(e) => setSelectedElement(e.target.value)}
                  style={{ marginLeft: '0.25rem', padding: '0.25rem 0.45rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
                >
                  <option value="全部">全部</option>
                  {elementOptions.map((el) => (
                    <option key={el} value={el}>
                      {el}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={useFixedLimits}
                onChange={(e) => setUseFixedLimits(e.target.checked)}
              />
              疊加固定門檻：
            </label>
            {useFixedLimits && (
              <>
                <input
                  type="number"
                  aria-label="固定下限"
                  value={fixedLower}
                  onChange={(e) => setFixedLower(e.target.value)}
                  style={{ width: '62px', padding: '0.25rem 0.4rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
                />
                <span>% ～</span>
                <input
                  type="number"
                  aria-label="固定上限"
                  value={fixedUpper}
                  onChange={(e) => setFixedUpper(e.target.value)}
                  style={{ width: '62px', padding: '0.25rem 0.4rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
                />
                <span>%</span>
              </>
            )}
          </div>
        </div>

        {showPasteBox && (
          <div
            className="no-print"
            style={{
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '0.85rem',
              marginTop: '0.9rem',
            }}
          >
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
              從 Excel 貼上（欄位順序：<code>Date | QC Sample | Element | Recovery (%)</code>）：
            </div>
            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              style={{ width: '100%', padding: '0.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
            />
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <button type="button" className="btn btn-primary" onClick={handlePasteImport}>
                解析並繪圖
              </button>
              <button type="button" className="btn" onClick={() => setShowPasteBox(false)}>
                取消
              </button>
            </div>
          </div>
        )}

        {importError && (
          <div className="alert alert-error" style={{ marginTop: '0.9rem' }}>
            {importError}
          </div>
        )}
      </div>

      {/* 管制圖 */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.05rem' }}>
          Levey-Jennings QC 管制圖
        </h3>
        {validChartPoints.length < 2 ? (
          <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)' }}>
            請上傳 QC 數據（至少 2 筆有效數值），或點擊上方「載入範例數據」繪製管制圖。
          </div>
        ) : (
          <div style={{ width: '100%', overflowX: 'auto' }}>
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              style={{ width: '100%', height: 'auto', display: 'block', minWidth: '520px' }}
              role="img"
              aria-label="QC 管制圖"
            >
              {/* Reference Lines */}
              {stats.ucl !== null && (
                <>
                  <line x1={pad.left} y1={toY(stats.ucl)} x2={svgW - pad.right} y2={toY(stats.ucl)} stroke="#dc2626" strokeDasharray="5 4" strokeWidth="1.4" />
                  <text x={svgW - pad.right + 6} y={toY(stats.ucl) + 4} fontSize="11" fill="#dc2626" fontWeight="600">
                    {`+3SD (${stats.ucl.toFixed(1)}%)`}
                  </text>
                </>
              )}
              {stats.uwl !== null && (
                <>
                  <line x1={pad.left} y1={toY(stats.uwl)} x2={svgW - pad.right} y2={toY(stats.uwl)} stroke="#d97706" strokeDasharray="4 4" strokeWidth="1.2" />
                  <text x={svgW - pad.right + 6} y={toY(stats.uwl) + 4} fontSize="11" fill="#d97706">
                    {`+2SD (${stats.uwl.toFixed(1)}%)`}
                  </text>
                </>
              )}
              {stats.mean !== null && (
                <>
                  <line x1={pad.left} y1={toY(stats.mean)} x2={svgW - pad.right} y2={toY(stats.mean)} stroke="#0284c7" strokeWidth="1.8" />
                  <text x={svgW - pad.right + 6} y={toY(stats.mean) + 4} fontSize="11" fill="#0284c7" fontWeight="700">
                    {`CL (${stats.mean.toFixed(1)}%)`}
                  </text>
                </>
              )}
              {stats.lwl !== null && (
                <>
                  <line x1={pad.left} y1={toY(stats.lwl)} x2={svgW - pad.right} y2={toY(stats.lwl)} stroke="#d97706" strokeDasharray="4 4" strokeWidth="1.2" />
                  <text x={svgW - pad.right + 6} y={toY(stats.lwl) + 4} fontSize="11" fill="#d97706">
                    {`-2SD (${stats.lwl.toFixed(1)}%)`}
                  </text>
                </>
              )}
              {stats.lcl !== null && (
                <>
                  <line x1={pad.left} y1={toY(stats.lcl)} x2={svgW - pad.right} y2={toY(stats.lcl)} stroke="#dc2626" strokeDasharray="5 4" strokeWidth="1.4" />
                  <text x={svgW - pad.right + 6} y={toY(stats.lcl) + 4} fontSize="11" fill="#dc2626" fontWeight="600">
                    {`-3SD (${stats.lcl.toFixed(1)}%)`}
                  </text>
                </>
              )}
              {useFixedLimits && (
                <>
                  <line x1={pad.left} y1={toY(fixedHighNum)} x2={svgW - pad.right} y2={toY(fixedHighNum)} stroke="#7c3aed" strokeDasharray="2 3" strokeWidth="1.4" />
                  <line x1={pad.left} y1={toY(fixedLowNum)} x2={svgW - pad.right} y2={toY(fixedLowNum)} stroke="#7c3aed" strokeDasharray="2 3" strokeWidth="1.4" />
                </>
              )}

              {/* Axes */}
              <line x1={pad.left} y1={pad.top} x2={pad.left} y2={svgH - pad.bottom} stroke="#94a3b8" strokeWidth="1.5" />
              <line x1={pad.left} y1={svgH - pad.bottom} x2={svgW - pad.right} y2={svgH - pad.bottom} stroke="#94a3b8" strokeWidth="1.5" />

              {/* Y Axis Labels */}
              {[yMin, (yMin + yMax) / 2, yMax].map((yv, idx) => (
                <text key={idx} x={pad.left - 8} y={toY(yv) + 4} textAnchor="end" fontSize="11" fill="#64748b">
                  {`${yv.toFixed(1)}%`}
                </text>
              ))}

              {/* Data Polyline */}
              <polyline fill="none" stroke="#64748b" strokeWidth="1.6" points={polylinePoints} />

              {/* Data Points + Date Labels */}
              {validChartPoints.map((pt, idx) => {
                const cx = toX(idx, validChartPoints.length);
                const cy = toY(pt.recovery!);
                const fill =
                  pt.status === 'out_of_control'
                    ? '#dc2626'
                    : pt.status === 'warning'
                      ? '#d97706'
                      : '#059669';
                const showDateLabel =
                  idx === 0 ||
                  idx === validChartPoints.length - 1 ||
                  idx % Math.max(1, Math.ceil(validChartPoints.length / 6)) === 0;

                return (
                  <g key={pt.id}>
                    {pt.trendWarning && (
                      <circle cx={cx} cy={cy} r="8" fill="none" stroke="#d97706" strokeWidth="1.5" />
                    )}
                    <circle cx={cx} cy={cy} r="4.5" fill={fill} stroke="#ffffff" strokeWidth="1.2">
                      <title>{`${pt.date}: ${pt.recovery}% (${pt.message})`}</title>
                    </circle>
                    {showDateLabel && (
                      <text
                        x={cx}
                        y={svgH - pad.bottom + 18}
                        textAnchor="middle"
                        fontSize="10.5"
                        fill="#64748b"
                      >
                        {pt.date.slice(5)}
                      </text>
                    )}
                  </g>
                );
              })}

              <text x={pad.left + plotW / 2} y={svgH - 8} textAnchor="middle" fontSize="11.5" fill="#475569" fontWeight="600">
                分析日期 · ● 正常  ● 警戒 (±2~3SD)  ● 失控 (±3SD / 超出門檻)  ◎ 連續 7 點同側
              </text>
            </svg>
          </div>
        )}
      </div>

      {/* 明細表 */}
      <div className="card">
        <div
          className="no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '0.75rem',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <h3 style={{ margin: 0, fontSize: '1.05rem' }}>QC 數據明細（{visiblePoints.length} 筆）</h3>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.88rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={onlyIssues}
              onChange={(e) => setOnlyIssues(e.target.checked)}
            />
            只看異常／趨勢偏移點
          </label>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>日期</th>
                <th>QC 樣品</th>
                <th>元素</th>
                <th>回收率 (%)</th>
                <th>判定狀態</th>
                <th>說明</th>
              </tr>
            </thead>
            <tbody>
              {visiblePoints.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-muted)' }}>
                    目前沒有符合條件的資料。
                  </td>
                </tr>
              ) : (
                visiblePoints.map((p) => (
                  <tr
                    key={p.id}
                    style={
                      p.status === 'out_of_control' || p.status === 'error'
                        ? { backgroundColor: '#fff5f5' }
                        : p.status === 'warning' || p.trendWarning
                          ? { backgroundColor: '#fffbeb' }
                          : undefined
                    }
                  >
                    <td>{p.date}</td>
                    <td>{p.qcSample}</td>
                    <td>{p.element}</td>
                    <td style={{ fontWeight: 700 }}>
                      {p.recovery !== null ? `${p.recovery}%` : '-'}
                    </td>
                    <td>
                      <span
                        className={`status-pill ${
                          p.status === 'ok'
                            ? 'status-ok'
                            : p.status === 'warning'
                              ? 'status-warn'
                              : 'status-err'
                        }`}
                      >
                        {p.status === 'ok'
                          ? '正常'
                          : p.status === 'warning'
                            ? '警戒'
                            : p.status === 'out_of_control'
                              ? '失控'
                              : '異常'}
                      </span>
                    </td>
                    <td>{p.message}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="export-bar no-print">
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            結果匯出（共 {points.length} 筆）
          </span>
          <div className="export-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={points.length === 0}
              onClick={() => downloadQcXlsx('QC管制圖統計與明細', stats, points)}
            >
              <FileSpreadsheet size={16} />
              下載 Excel 雙工作表 (.xlsx)
            </button>
            <button
              type="button"
              className="btn"
              disabled={exportRows.length === 0}
              onClick={() => downloadCsv('QC管制圖明細', exportHeaders, exportRows)}
            >
              <FileText size={16} />
              下載 CSV
            </button>
            <button
              type="button"
              className="btn"
              disabled={exportRows.length === 0}
              onClick={handleCopy}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? '已複製到剪貼簿' : '一鍵複製結果'}
            </button>
            <button type="button" className="btn" onClick={() => window.print()}>
              <Printer size={16} />
              列印 / PDF
            </button>
          </div>
        </div>
      </div>
    </ToolShell>
  );
}
