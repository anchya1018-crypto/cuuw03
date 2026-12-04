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
  downloadTeqXlsx,
  evaluateTeq,
  formatTeq,
  parseCongenerMatrix,
  parseTefMatrix,
  WHO2005_TEF,
  type CongenerRawRow,
  type TefEntry,
} from './calc';

const SAMPLE_CONGENER_ROWS: CongenerRawRow[] = [
  // S01 (含 3 項 ND)
  { id: 's1-1', sample: 'S01', congener: '2,3,7,8-TeCDD', concRaw: 'ND', dlRaw: '0.16', recoveryRaw: '88.5' },
  { id: 's1-2', sample: 'S01', congener: '1,2,3,7,8-PeCDD', concRaw: 'ND', dlRaw: '0.071', recoveryRaw: '76.5' },
  { id: 's1-3', sample: 'S01', congener: '1,2,3,4,7,8-HxCDD', concRaw: 'ND', dlRaw: '0.198', recoveryRaw: '70.2' },
  { id: 's1-4', sample: 'S01', congener: '1,2,3,6,7,8-HxCDD', concRaw: '0.981', dlRaw: '0.077', recoveryRaw: '64.9' },
  { id: 's1-5', sample: 'S01', congener: '1,2,3,7,8,9-HxCDD', concRaw: '0.644', dlRaw: '0.149', recoveryRaw: '62.4' },
  { id: 's1-6', sample: 'S01', congener: '1,2,3,4,6,7,8-HpCDD', concRaw: '6.285', dlRaw: '0.171', recoveryRaw: '82.5' },
  { id: 's1-7', sample: 'S01', congener: 'OCDD', concRaw: '98.384', dlRaw: '0.166', recoveryRaw: '67.1' },
  { id: 's1-8', sample: 'S01', congener: '2,3,7,8-TeCDF', concRaw: '1.359', dlRaw: '0.098', recoveryRaw: '98.8' },
  { id: 's1-9', sample: 'S01', congener: '1,2,3,7,8-PeCDF', concRaw: '0.984', dlRaw: '0.112', recoveryRaw: '91.5' },
  { id: 's1-10', sample: 'S01', congener: '2,3,4,7,8-PeCDF', concRaw: '0.848', dlRaw: '0.151', recoveryRaw: '59.8' },
  { id: 's1-11', sample: 'S01', congener: '1,2,3,4,7,8-HxCDF', concRaw: '2.049', dlRaw: '0.197', recoveryRaw: '79.8' },
  { id: 's1-12', sample: 'S01', congener: '1,2,3,6,7,8-HxCDF', concRaw: '1.765', dlRaw: '0.183', recoveryRaw: '71.6' },
  { id: 's1-13', sample: 'S01', congener: '2,3,4,6,7,8-HxCDF', concRaw: '1.375', dlRaw: '0.193', recoveryRaw: '77.7' },
  { id: 's1-14', sample: 'S01', congener: '1,2,3,7,8,9-HxCDF', concRaw: '0.19', dlRaw: '0.173', recoveryRaw: '60.8' },
  { id: 's1-15', sample: 'S01', congener: '1,2,3,4,6,7,8-HpCDF', concRaw: '9.584', dlRaw: '0.137', recoveryRaw: '59.2' },
  { id: 's1-16', sample: 'S01', congener: '1,2,3,4,7,8,9-HpCDF', concRaw: '0.621', dlRaw: '0.18', recoveryRaw: '73' },
  { id: 's1-17', sample: 'S01', congener: 'OCDF', concRaw: '22.915', dlRaw: '0.077', recoveryRaw: '72.7' },
  // S04 (含 32.4% 回收率 QC 異常)
  { id: 's4-1', sample: 'S04', congener: '2,3,7,8-TeCDD', concRaw: '0.441', dlRaw: '0.066', recoveryRaw: '82.5' },
  { id: 's4-2', sample: 'S04', congener: '1,2,3,7,8-PeCDD', concRaw: '0.608', dlRaw: '0.188', recoveryRaw: '63.6' },
  { id: 's4-3', sample: 'S04', congener: '1,2,3,4,7,8-HxCDD', concRaw: '0.65', dlRaw: '0.083', recoveryRaw: '56.2' },
  { id: 's4-4', sample: 'S04', congener: '1,2,3,6,7,8-HxCDD', concRaw: '1.3', dlRaw: '0.065', recoveryRaw: '55.3' },
  { id: 's4-5', sample: 'S04', congener: '1,2,3,7,8,9-HxCDD', concRaw: '1.107', dlRaw: '0.061', recoveryRaw: '63.9' },
  { id: 's4-6', sample: 'S04', congener: '1,2,3,4,6,7,8-HpCDD', concRaw: '17.308', dlRaw: '0.078', recoveryRaw: '80.2' },
  { id: 's4-7', sample: 'S04', congener: 'OCDD', concRaw: '105.612', dlRaw: '0.137', recoveryRaw: '92.6' },
  { id: 's4-8', sample: 'S04', congener: '2,3,7,8-TeCDF', concRaw: '2.775', dlRaw: '0.101', recoveryRaw: '82.1' },
  { id: 's4-9', sample: 'S04', congener: '1,2,3,7,8-PeCDF', concRaw: '1.806', dlRaw: '0.081', recoveryRaw: '77.6' },
  { id: 's4-10', sample: 'S04', congener: '2,3,4,7,8-PeCDF', concRaw: '2.353', dlRaw: '0.174', recoveryRaw: '32.4' },
  { id: 's4-11', sample: 'S04', congener: '1,2,3,4,7,8-HxCDF', concRaw: '1.744', dlRaw: '0.058', recoveryRaw: '86.9' },
  { id: 's4-12', sample: 'S04', congener: '1,2,3,6,7,8-HxCDF', concRaw: '2.165', dlRaw: '0.052', recoveryRaw: '83' },
  { id: 's4-13', sample: 'S04', congener: '2,3,4,6,7,8-HxCDF', concRaw: '2.256', dlRaw: '0.152', recoveryRaw: '71' },
  { id: 's4-14', sample: 'S04', congener: '1,2,3,7,8,9-HxCDF', concRaw: '0.572', dlRaw: '0.106', recoveryRaw: '100.9' },
  { id: 's4-15', sample: 'S04', congener: '1,2,3,4,6,7,8-HpCDF', concRaw: '14.101', dlRaw: '0.121', recoveryRaw: '86.1' },
  { id: 's4-16', sample: 'S04', congener: '1,2,3,4,7,8,9-HpCDF', concRaw: '1.323', dlRaw: '0.139', recoveryRaw: '81.5' },
  { id: 's4-17', sample: 'S04', congener: 'OCDF', concRaw: '25.925', dlRaw: '0.132', recoveryRaw: '69' },
];

export function DioxinTeqTool() {
  const [rawRows, setRawRows] = useState<CongenerRawRow[]>([]);
  const [tefList, setTefList] = useState<TefEntry[]>(WHO2005_TEF);
  const [tefLabel, setTefLabel] = useState('WHO2005-TEF（內建 17 項）');
  const [qcMin, setQcMin] = useState('40');
  const [qcMax, setQcMax] = useState('130');

  const [activeTab, setActiveTab] = useState<'summary' | 'detail'>('summary');
  const [filterSample, setFilterSample] = useState('全部');
  const [onlyIssuesOrNd, setOnlyIssuesOrNd] = useState(false);

  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const minRec = Number(qcMin) || 40;
  const maxRec = Number(qcMax) || 130;

  const { details, summaries } = evaluateTeq(rawRows, tefList, minRec, maxRec);

  const totalQcWarn = details.filter((d) => d.recoveryStatus === 'warn').length;
  const totalErrors = details.filter((d) => d.status === 'error').length;

  const filteredDetails = details.filter((d) => {
    if (filterSample !== '全部' && d.sample !== filterSample) return false;
    if (
      onlyIssuesOrNd &&
      !d.isNd &&
      d.recoveryStatus !== 'warn' &&
      d.status !== 'error'
    ) {
      return false;
    }
    return true;
  });

  const handleDataUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const matrix = await parseSpreadsheetFile(file);
      const parsed = parseCongenerMatrix(matrix);
      if (parsed.length === 0) {
        setImportError('未偵測到有效同源物數據列，請確認檔案格式。');
      } else {
        setRawRows(parsed);
        setFilterSample('全部');
        setOnlyIssuesOrNd(false);
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : '檔案讀取失敗');
    } finally {
      e.target.value = '';
    }
  };

  const handleTefUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const matrix = await parseSpreadsheetFile(file);
      const parsed = parseTefMatrix(matrix);
      if (parsed.length === 0) {
        setImportError('TEF 對照表格式不符，請確認包含 Congener 與 TEF 欄位。');
      } else {
        setTefList(parsed);
        setTefLabel(`${file.name}（${parsed.length} 項）`);
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'TEF 檔案讀取失敗');
    } finally {
      e.target.value = '';
    }
  };

  const handlePasteImport = () => {
    setImportError(null);
    const matrix = parseTsvText(pasteText);
    const parsed = parseCongenerMatrix(matrix);
    if (parsed.length === 0) {
      setImportError('未偵測到有效數據列，請確認貼上內容。');
      return;
    }
    setRawRows(parsed);
    setFilterSample('全部');
    setShowPasteBox(false);
    setPasteText('');
  };

  const currentHeaders =
    activeTab === 'summary'
      ? [
          '樣品編號',
          '檢出 / 總項數',
          'ND 項數',
          'Lower-bound TEQ (pg/g)',
          'Middle-bound TEQ (pg/g)',
          'Upper-bound TEQ (pg/g)',
          '主要貢獻同源物',
          '回收率 QC 異常',
        ]
      : [
          '樣品編號',
          '同源物',
          '實測濃度 (pg/g)',
          'DL (pg/g)',
          'TEF',
          'Lower TEQ',
          'Middle TEQ',
          'Upper TEQ',
          '13C Recovery (%)',
          '狀態說明',
        ];

  const currentExportRows: (string | number)[][] =
    activeTab === 'summary'
      ? summaries.map((s) => [
          s.sample,
          `${s.detectedCount} / ${s.itemCount}`,
          s.ndCount,
          formatTeq(s.teqLower),
          formatTeq(s.teqMiddle),
          formatTeq(s.teqUpper),
          `${s.topCongener} (${s.topSharePct.toFixed(1)}%)`,
          s.qcWarnCount,
        ])
      : filteredDetails.map((d) => [
          d.sample,
          d.congener,
          d.concRaw,
          d.dl ?? '-',
          d.tef ?? '-',
          formatTeq(d.teqLower),
          formatTeq(d.teqMiddle),
          formatTeq(d.teqUpper),
          d.recovery ?? '-',
          d.message,
        ]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(toTsvString(currentHeaders, currentExportRows));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <ToolShell
      title="戴奧辛 TEQ 計算機"
      englishSubtitle="Dioxin TEQ Calculator (WHO2005-TEF)"
      description="匯入 17 種戴奧辛／呋喃同源物檢測結果，同步計算 Lower / Middle / Upper-bound 總毒性當量 (TEQ) 並檢查 ¹³C 回收率 QC。"
      formulaItems={[
        {
          label: '總毒性當量公式',
          value: 'TEQ (pg-TEQ/g) = Σ (同源物濃度 × TEF)',
        },
        {
          label: 'ND（未檢出）三種基準',
          value: 'Lower: ND = 0 · Middle: ND = 0.5 × DL · Upper: ND = 1 × DL',
        },
        {
          label: '目前 TEF 與 QC 標準',
          value: `${tefLabel}；¹³C 回收率正常範圍 ${minRec}% ～ ${maxRec}%`,
        },
      ]}
      onBack={() => {
        window.location.hash = '';
      }}
      onLoadSample={() => {
        setImportError(null);
        setRawRows(SAMPLE_CONGENER_ROWS);
        setFilterSample('全部');
        setOnlyIssuesOrNd(false);
        setActiveTab('summary');
      }}
      onReset={() => {
        setImportError(null);
        setRawRows([]);
        setFilterSample('全部');
        setOnlyIssuesOrNd(false);
        setPasteText('');
        setShowPasteBox(false);
      }}
    >
      {/* 統計摘要 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: '0.75rem',
          marginBottom: '1rem',
        }}
      >
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>樣品數</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{summaries.length}</div>
        </div>
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>同源物筆數</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{details.length}</div>
        </div>
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>回收率 QC 異常</div>
          <div
            style={{
              fontSize: '1.35rem',
              fontWeight: 700,
              color: totalQcWarn > 0 ? 'var(--warn)' : 'var(--success)',
            }}
          >
            {totalQcWarn}
          </div>
        </div>
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>資料異常筆數</div>
          <div
            style={{
              fontSize: '1.35rem',
              fontWeight: 700,
              color: totalErrors > 0 ? 'var(--error)' : 'var(--text-primary)',
            }}
          >
            {totalErrors}
          </div>
        </div>
      </div>

      {/* 各樣品 TEQ 三基準視覺化長條圖 */}
      {summaries.length > 0 && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <h3 style={{ margin: 0, fontSize: '1rem' }}>
              各樣品總 TEQ 視覺比較（pg-TEQ/g）
            </h3>
            <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              <span>■ <span style={{ color: '#38bdf8', fontWeight: 600 }}>Lower-bound</span></span>
              <span>■ <span style={{ color: '#0284c7', fontWeight: 600 }}>Middle-bound</span></span>
              <span>■ <span style={{ color: '#1e3a8a', fontWeight: 600 }}>Upper-bound</span></span>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {(() => {
              const maxTeq = Math.max(
                0.0001,
                ...summaries.map((s) => s.teqUpper)
              );
              return summaries.map((s) => (
                <div key={s.sample} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 110px', gap: '0.65rem', alignItems: 'center', fontSize: '0.85rem' }}>
                  <div style={{ fontWeight: 700 }}>{s.sample}</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <div style={{ height: '7px', background: 'var(--bg-subtle)', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: `${(s.teqLower / maxTeq) * 100}%`, height: '100%', background: '#38bdf8' }} />
                    </div>
                    <div style={{ height: '7px', background: 'var(--bg-subtle)', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: `${(s.teqMiddle / maxTeq) * 100}%`, height: '100%', background: '#0284c7' }} />
                    </div>
                    <div style={{ height: '7px', background: 'var(--bg-subtle)', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: `${(s.teqUpper / maxTeq) * 100}%`, height: '100%', background: '#1e3a8a' }} />
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', fontWeight: 700, color: 'var(--primary)' }}>
                    {formatTeq(s.teqMiddle)} pg/g
                  </div>
                </div>
              ));
            })()}
          </div>
        </div>
      )}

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
              上傳同源物結果 (.csv / .xlsx)
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleDataUpload}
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

            <label className="btn" style={{ cursor: 'pointer' }}>
              <Upload size={16} />
              自訂 TEF 表
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleTefUpload}
                style={{ display: 'none' }}
              />
            </label>

            {tefList !== WHO2005_TEF && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setTefList(WHO2005_TEF);
                  setTefLabel('WHO2005-TEF（內建 17 項）');
                }}
              >
                恢復 WHO2005
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', fontSize: '0.85rem' }}>
            <span>¹³C 回收率範圍：</span>
            <input
              type="number"
              aria-label="回收率下限"
              value={qcMin}
              onChange={(e) => setQcMin(e.target.value)}
              style={{ width: '64px', padding: '0.3rem 0.4rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
            />
            <span>% ～</span>
            <input
              type="number"
              aria-label="回收率上限"
              value={qcMax}
              onChange={(e) => setQcMax(e.target.value)}
              style={{ width: '64px', padding: '0.3rem 0.4rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
            />
            <span>%</span>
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
              marginBottom: '1rem',
            }}
          >
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
              從 Excel 貼上（欄位順序：<code>Sample | Congener | Conc (pg/g) | DL (pg/g) | 13C Recovery (%)</code>）：
            </div>
            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              style={{ width: '100%', padding: '0.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
            />
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <button type="button" className="btn btn-primary" onClick={handlePasteImport}>
                解析並計算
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

        {/* 雙檢視分頁 */}
        <div
          className="no-print"
          style={{
            display: 'flex',
            gap: '0.5rem',
            borderBottom: '1px solid var(--border-color)',
            paddingBottom: '0.75rem',
            marginBottom: '0.9rem',
          }}
        >
          <button
            type="button"
            className={`btn ${activeTab === 'summary' ? 'btn-primary' : ''}`}
            onClick={() => setActiveTab('summary')}
          >
            樣品 TEQ 總表（{summaries.length}）
          </button>
          <button
            type="button"
            className={`btn ${activeTab === 'detail' ? 'btn-primary' : ''}`}
            onClick={() => setActiveTab('detail')}
          >
            同源物明細（{details.length}）
          </button>
        </div>

        {/* 明細表篩選 */}
        {activeTab === 'detail' && details.length > 0 && (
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
            <label>
              樣品編號：
              <select
                value={filterSample}
                onChange={(e) => setFilterSample(e.target.value)}
                style={{ marginLeft: '0.25rem', padding: '0.25rem 0.45rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
              >
                <option value="全部">全部</option>
                {summaries.map((s) => (
                  <option key={s.sample} value={s.sample}>
                    {s.sample}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={onlyIssuesOrNd}
                onChange={(e) => setOnlyIssuesOrNd(e.target.checked)}
              />
              只看 ND / QC 異常 / 資料異常
            </label>
          </div>
        )}

        {rawRows.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)' }}>
            尚未匯入戴奧辛同源物資料。請點擊上方「上傳同源物結果」，或按「載入範例數據」試用。
          </div>
        ) : activeTab === 'summary' ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>樣品編號</th>
                  <th>檢出 / 總項數</th>
                  <th>ND 項數</th>
                  <th>Lower-bound TEQ (pg/g)</th>
                  <th>Middle-bound TEQ (pg/g)</th>
                  <th>Upper-bound TEQ (pg/g)</th>
                  <th>主要貢獻同源物</th>
                  <th>回收率 QC 狀態</th>
                </tr>
              </thead>
              <tbody>
                {summaries.map((s) => (
                  <tr key={s.sample}>
                    <td style={{ fontWeight: 700 }}>{s.sample}</td>
                    <td>
                      {s.detectedCount} / {s.itemCount}
                    </td>
                    <td>{s.ndCount}</td>
                    <td>{formatTeq(s.teqLower)}</td>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>
                      {formatTeq(s.teqMiddle)}
                    </td>
                    <td>{formatTeq(s.teqUpper)}</td>
                    <td>
                      {s.topCongener}（{s.topSharePct.toFixed(1)}%）
                    </td>
                    <td>
                      <span
                        className={`status-pill ${
                          s.qcWarnCount > 0 ? 'status-warn' : 'status-ok'
                        }`}
                      >
                        {s.qcWarnCount > 0
                          ? `${s.qcWarnCount} 項回收率異常`
                          : 'QC 正常'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>樣品</th>
                  <th>同源物 (Congener)</th>
                  <th>濃度 (pg/g)</th>
                  <th>DL (pg/g)</th>
                  <th>TEF</th>
                  <th>Lower TEQ</th>
                  <th>Middle TEQ</th>
                  <th>Upper TEQ</th>
                  <th>¹³C 回收率 (%)</th>
                  <th>狀態</th>
                </tr>
              </thead>
              <tbody>
                {filteredDetails.map((d) => (
                  <tr
                    key={d.id}
                    style={
                      d.status === 'error'
                        ? { backgroundColor: '#fff5f5' }
                        : d.recoveryStatus === 'warn'
                          ? { backgroundColor: '#fffbeb' }
                          : undefined
                    }
                  >
                    <td style={{ fontWeight: 600 }}>{d.sample}</td>
                    <td>{d.congener}</td>
                    <td>{d.concRaw}</td>
                    <td>{d.dl ?? '-'}</td>
                    <td>{d.tef ?? '-'}</td>
                    <td>{formatTeq(d.teqLower)}</td>
                    <td style={{ fontWeight: 600 }}>{formatTeq(d.teqMiddle)}</td>
                    <td>{formatTeq(d.teqUpper)}</td>
                    <td
                      style={{
                        fontWeight: d.recoveryStatus === 'warn' ? 700 : 400,
                        color: d.recoveryStatus === 'warn' ? 'var(--warn)' : undefined,
                      }}
                    >
                      {d.recovery !== null ? `${d.recovery}%` : '-'}
                    </td>
                    <td>
                      <span
                        className={`status-pill ${
                          d.status === 'error'
                            ? 'status-err'
                            : d.recoveryStatus === 'warn'
                              ? 'status-warn'
                              : 'status-ok'
                        }`}
                      >
                        {d.message}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="export-bar no-print">
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            結果匯出（共 {summaries.length} 個樣品 · {details.length} 筆明細）
          </span>
          <div className="export-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={summaries.length === 0}
              onClick={() =>
                downloadTeqXlsx('戴奧辛TEQ計算結果', summaries, details)
              }
            >
              <FileSpreadsheet size={16} />
              下載 Excel 雙工作表 (.xlsx)
            </button>
            <button
              type="button"
              className="btn"
              disabled={currentExportRows.length === 0}
              onClick={() =>
                downloadCsv(
                  activeTab === 'summary' ? '樣品TEQ總表' : '同源物明細',
                  currentHeaders,
                  currentExportRows
                )
              }
            >
              <FileText size={16} />
              下載當前 CSV
            </button>
            <button
              type="button"
              className="btn"
              disabled={currentExportRows.length === 0}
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
