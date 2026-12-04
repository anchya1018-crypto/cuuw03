import { useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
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
  DEFAULT_PESTICIDE_LIMITS,
  downloadMergedXlsx,
  evaluateMergedRows,
  parseBatchMatrix,
  parseLimitsMatrix,
  summarizeMerged,
  type BatchRawRow,
  type MergeStatus,
  type PesticideLimit,
} from './calc';

const SAMPLE_BATCH_ROWS: BatchRawRow[] = [
  // 第一週格式 (Sample ID, Matrix, Analyte...)
  { id: 'ex-1', sampleId: 'V101', matrix: '小白菜', analyte: 'Carbofuran', area: '441', isArea: '159028', concRaw: '<LOQ' },
  { id: 'ex-2', sampleId: 'V101', matrix: '小白菜', analyte: 'Fipronil', area: '14230', isArea: '144918', concRaw: '<LOQ' },
  { id: 'ex-3', sampleId: 'V102', matrix: '番茄', analyte: 'Acetamiprid', area: '698791', isArea: '149133', concRaw: '0.1663' },
  { id: 'ex-4', sampleId: 'V106', matrix: '高麗菜', analyte: 'Imidacloprid', area: '2555595', isArea: '159313', concRaw: '0.6084' },
  { id: 'ex-5', sampleId: 'V106', matrix: '高麗菜', analyte: 'Chlorpyrifos', area: '171293', isArea: '150951', concRaw: '0.0407' },
  // 第二週格式 (化合物全大寫)
  { id: 'ex-6', sampleId: 'V201', matrix: '小白菜', analyte: 'CARBOFURAN', area: '59268', isArea: '171692', concRaw: '0.014' },
  { id: 'ex-7', sampleId: 'V203', matrix: '高麗菜', analyte: 'FIPRONIL', area: '51992', isArea: '152393', concRaw: '0.0123' },
  { id: 'ex-8', sampleId: 'V205', matrix: '番茄', analyte: 'CARBOFURAN', area: '97461', isArea: '152315', concRaw: '0.0231' },
  // 第三週格式
  { id: 'ex-9', sampleId: 'V302', matrix: '番茄', analyte: 'Imidacloprid', area: '3422649', isArea: '149266', concRaw: '0.8148' },
  { id: 'ex-10', sampleId: 'V305', matrix: '番茄', analyte: 'Imidacloprid', area: '4348675', isArea: '142451', concRaw: '1.0353' },
  { id: 'ex-11', sampleId: 'V305', matrix: '番茄', analyte: 'Acetamiprid', area: '1055488', isArea: '148851', concRaw: '0.2512' },
  { id: 'ex-12', sampleId: 'V305', matrix: '番茄', analyte: 'Chlorpyrifos', area: '365729', isArea: '138446', concRaw: '0.087' },
  { id: 'ex-13', sampleId: 'V306', matrix: '高麗菜', analyte: 'Carbofuran', area: '116240', isArea: '155488', concRaw: '0.0276' },
];

export function MultiBatchMergeTool() {
  const [rawRows, setRawRows] = useState<BatchRawRow[]>([]);
  const [loadedFiles, setLoadedFiles] = useState<string[]>([]);
  const [limits, setLimits] = useState<PesticideLimit[]>(DEFAULT_PESTICIDE_LIMITS);
  const [limitsLabel, setLimitsLabel] = useState<string>('內建示範容許量（5 種農藥）');

  const [activeTab, setActiveTab] = useState<'all' | 'exceed'>('all');
  const [searchSample, setSearchSample] = useState('');
  const [filterMatrix, setFilterMatrix] = useState('全部');
  const [filterAnalyte, setFilterAnalyte] = useState('全部');
  const [filterStatus, setFilterStatus] = useState<'全部' | MergeStatus>('全部');

  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const mergedRows = evaluateMergedRows(rawRows, limits);
  const exceedRows = mergedRows.filter((r) => r.status === 'exceed');
  const summary = summarizeMerged(mergedRows);

  const uniqueMatrices = Array.from(
    new Set(mergedRows.map((r) => r.matrix).filter((m) => m && m !== '-'))
  );
  const uniqueAnalytes = Array.from(
    new Set(mergedRows.map((r) => r.analyte).filter((a) => a && a !== '-'))
  );

  const filteredAllRows = mergedRows.filter((r) => {
    if (
      searchSample.trim() &&
      !r.sampleId.toLowerCase().includes(searchSample.trim().toLowerCase())
    ) {
      return false;
    }
    if (filterMatrix !== '全部' && r.matrix !== filterMatrix) return false;
    if (filterAnalyte !== '全部' && r.analyte !== filterAnalyte) return false;
    if (filterStatus !== '全部' && r.status !== filterStatus) return false;
    return true;
  });

  const handleBatchFilesUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setImportError(null);
    try {
      const addedRows: BatchRawRow[] = [];
      const fileNames: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const matrix = await parseSpreadsheetFile(file);
        const parsed = parseBatchMatrix(matrix, `f${Date.now()}-${i}`);
        addedRows.push(...parsed);
        fileNames.push(file.name);
      }
      if (addedRows.length === 0) {
        setImportError('上傳的檔案中未偵測到有效樣品列。');
      } else {
        setRawRows((prev) => [...prev, ...addedRows]);
        setLoadedFiles((prev) => [...prev, ...fileNames]);
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : '批次檔案讀取失敗');
    } finally {
      e.target.value = '';
    }
  };

  const handleLimitsUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const matrix = await parseSpreadsheetFile(file);
      const parsed = parseLimitsMatrix(matrix);
      if (parsed.length === 0) {
        setImportError('容許量對照表格式不符，請確認包含「農藥名稱、容許量、LOQ」欄位。');
      } else {
        setLimits(parsed);
        setLimitsLabel(`${file.name}（${parsed.length} 種農藥）`);
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : '容許量檔案讀取失敗');
    } finally {
      e.target.value = '';
    }
  };

  const handlePasteImport = () => {
    setImportError(null);
    const matrix = parseTsvText(pasteText);
    const parsed = parseBatchMatrix(matrix, `paste-${Date.now()}`);
    if (parsed.length === 0) {
      setImportError('未偵測到有效數據列，請確認貼上內容。');
      return;
    }
    setRawRows((prev) => [...prev, ...parsed]);
    setLoadedFiles((prev) => [...prev, 'Excel 貼上資料']);
    setPasteText('');
    setShowPasteBox(false);
  };

  const currentHeaders =
    activeTab === 'all'
      ? ['樣品編號', '基質', '農藥名稱', 'Area', 'IS Area', '濃度 (mg/kg)', '示範容許量 (mg/kg)', 'LOQ (mg/kg)', '判定結果']
      : ['樣品編號', '基質', '農藥名稱', '實測濃度 (mg/kg)', '示範容許量 (mg/kg)', '超標倍數', 'LOQ (mg/kg)'];

  const currentExportRows: (string | number)[][] =
    activeTab === 'all'
      ? filteredAllRows.map((r) => [
          r.sampleId,
          r.matrix,
          r.analyte,
          r.area || '-',
          r.isArea || '-',
          r.concRaw,
          r.limit ?? '-',
          r.loq ?? '-',
          r.statusLabel,
        ])
      : exceedRows.map((r) => [
          r.sampleId,
          r.matrix,
          r.analyte,
          r.concRaw,
          r.limit ?? '-',
          r.exceedRatio !== null ? `${r.exceedRatio.toFixed(2)}x` : '-',
          r.loq ?? '-',
        ]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(toTsvString(currentHeaders, currentExportRows));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <ToolShell
      title="多批次結果彙整"
      englishSubtitle="Multi-Batch Result Merger"
      description="一次匯入多個批次檢測檔（相容不同欄位命名與農藥大小寫），依樣品編號彙整總表並自動篩出超過容許量清單。"
      formulaItems={[
        {
          label: '欄位與名稱標準化',
          value: '自動對應 Sample ID / SampleID、Matrix / 基質、Analyte / 化合物等別名，並統一農藥大小寫',
        },
        {
          label: '超標判定規則',
          value: '<LOQ 視為未超標；有效數值 > 容許量 列為「超過容許量」；≤ 容許量 列為「合格」',
        },
        {
          label: '目前套用容許量標準',
          value: limitsLabel,
        },
      ]}
      onBack={() => {
        window.location.hash = '';
      }}
      onLoadSample={() => {
        setImportError(null);
        setRawRows(SAMPLE_BATCH_ROWS);
        setLoadedFiles(['三週示範批次資料（含第 2 週不同表頭寫法）']);
        setActiveTab('all');
      }}
      onReset={() => {
        setImportError(null);
        setRawRows([]);
        setLoadedFiles([]);
        setSearchSample('');
        setFilterMatrix('全部');
        setFilterAnalyte('全部');
        setFilterStatus('全部');
        setPasteText('');
        setShowPasteBox(false);
      }}
    >
      {/* 統計摘要 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))',
          gap: '0.75rem',
          marginBottom: '1rem',
        }}
      >
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>總樣品數</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{summary.uniqueSampleCount}</div>
        </div>
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>總檢測筆數</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{summary.totalRows}</div>
        </div>
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>合格</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--success)' }}>
            {summary.okCount}
          </div>
        </div>
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>&lt;LOQ</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
            {summary.loqCount}
          </div>
        </div>
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>超過容許量</div>
          <div
            style={{
              fontSize: '1.35rem',
              fontWeight: 700,
              color: summary.exceedCount > 0 ? 'var(--error)' : 'var(--text-primary)',
            }}
          >
            {summary.exceedCount}
          </div>
        </div>
      </div>

      {/* 視覺化分布圖 */}
      {mergedRows.length > 0 && (
        <div
          className="card"
          style={{
            marginBottom: '1rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1rem',
          }}
        >
          <div>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              檢測結果比例分布
            </div>
            <div
              style={{
                display: 'flex',
                height: '18px',
                borderRadius: '999px',
                overflow: 'hidden',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-color)',
              }}
            >
              {summary.okCount > 0 && (
                <div
                  title={`合格: ${summary.okCount}`}
                  style={{
                    width: `${(summary.okCount / summary.totalRows) * 100}%`,
                    background: 'var(--success)',
                  }}
                />
              )}
              {summary.loqCount > 0 && (
                <div
                  title={`<LOQ: ${summary.loqCount}`}
                  style={{
                    width: `${(summary.loqCount / summary.totalRows) * 100}%`,
                    background: '#94a3b8',
                  }}
                />
              )}
              {summary.exceedCount > 0 && (
                <div
                  title={`超過容許量: ${summary.exceedCount}`}
                  style={{
                    width: `${(summary.exceedCount / summary.totalRows) * 100}%`,
                    background: 'var(--error)',
                  }}
                />
              )}
              {summary.errorCount > 0 && (
                <div
                  title={`待確認: ${summary.errorCount}`}
                  style={{
                    width: `${(summary.errorCount / summary.totalRows) * 100}%`,
                    background: 'var(--warn)',
                  }}
                />
              )}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
              <span>● <span style={{ color: 'var(--success)', fontWeight: 600 }}>合格 {summary.okCount}</span></span>
              <span>● <span style={{ color: '#64748b', fontWeight: 600 }}>&lt;LOQ {summary.loqCount}</span></span>
              <span>● <span style={{ color: 'var(--error)', fontWeight: 600 }}>超標 {summary.exceedCount}</span></span>
              {summary.errorCount > 0 && (
                <span>● <span style={{ color: 'var(--warn)', fontWeight: 600 }}>異常 {summary.errorCount}</span></span>
              )}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              各農藥超標次數統計
            </div>
            {exceedRows.length === 0 ? (
              <div style={{ fontSize: '0.85rem', color: 'var(--success)' }}>
                所有農藥皆未超過容許量
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {uniqueAnalytes
                  .map((a) => ({
                    analyte: a,
                    count: exceedRows.filter((r) => r.analyte === a).length,
                  }))
                  .filter((x) => x.count > 0)
                  .sort((a, b) => b.count - a.count)
                  .map((item) => (
                    <div key={item.analyte} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem' }}>
                      <span style={{ width: '92px', fontWeight: 600 }}>{item.analyte}</span>
                      <div style={{ flex: 1, height: '10px', background: 'var(--bg-subtle)', borderRadius: '999px', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${(item.count / Math.max(1, exceedRows.length)) * 100}%`,
                            height: '100%',
                            background: 'var(--error)',
                          }}
                        />
                      </div>
                      <span style={{ width: '36px', textAlign: 'right', fontWeight: 700, color: 'var(--error)' }}>
                        {item.count} 筆
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="card">
        {/* 上傳與輸入列 */}
        <div
          className="no-print"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.6rem',
            marginBottom: '0.9rem',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
              <Upload size={16} />
              上傳多批次檔案 (.csv / .xlsx)
              <input
                type="file"
                multiple
                accept=".csv,.xlsx,.xls"
                onChange={handleBatchFilesUpload}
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

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <label className="btn" style={{ cursor: 'pointer' }}>
              <Upload size={16} />
              更新容許量對照表
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleLimitsUpload}
                style={{ display: 'none' }}
              />
            </label>
            {limits !== DEFAULT_PESTICIDE_LIMITS && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setLimits(DEFAULT_PESTICIDE_LIMITS);
                  setLimitsLabel('內建示範容許量（5 種農藥）');
                }}
              >
                恢復預設容許量
              </button>
            )}
          </div>
        </div>

        {loadedFiles.length > 0 && (
          <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '0.85rem' }}>
            已匯入來源：{loadedFiles.join('、')}
          </div>
        )}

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
              請從 Excel 複製貼上（可含表頭，支援 <code>Sample ID / SampleID | 基質 | 農藥 | Area | IS Area | 濃度</code>）：
            </div>
            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              style={{ width: '100%', padding: '0.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
            />
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <button type="button" className="btn btn-primary" onClick={handlePasteImport}>
                加入彙整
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

        {/* 雙檢視分頁切換 */}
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
            className={`btn ${activeTab === 'all' ? 'btn-primary' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            完整總表（{mergedRows.length}）
          </button>
          <button
            type="button"
            className={`btn ${activeTab === 'exceed' ? 'btn-primary' : ''}`}
            onClick={() => setActiveTab('exceed')}
          >
            <AlertTriangle size={16} />
            超過容許量清單（{exceedRows.length}）
          </button>
        </div>

        {/* 篩選列（完整總表模式） */}
        {activeTab === 'all' && mergedRows.length > 0 && (
          <div
            className="no-print"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.65rem',
              alignItems: 'center',
              padding: '0.6rem 0.8rem',
              background: 'var(--bg-subtle)',
              borderRadius: 'var(--radius-md)',
              marginBottom: '0.9rem',
              fontSize: '0.88rem',
            }}
          >
            <input
              type="search"
              placeholder="搜尋樣品編號…"
              value={searchSample}
              onChange={(e) => setSearchSample(e.target.value)}
              style={{ padding: '0.3rem 0.55rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
            />
            <label>
              基質：
              <select
                value={filterMatrix}
                onChange={(e) => setFilterMatrix(e.target.value)}
                style={{ marginLeft: '0.25rem', padding: '0.25rem 0.45rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
              >
                <option value="全部">全部</option>
                {uniqueMatrices.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
            <label>
              農藥：
              <select
                value={filterAnalyte}
                onChange={(e) => setFilterAnalyte(e.target.value)}
                style={{ marginLeft: '0.25rem', padding: '0.25rem 0.45rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
              >
                <option value="全部">全部</option>
                {uniqueAnalytes.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
            <label>
              狀態：
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as '全部' | MergeStatus)}
                style={{ marginLeft: '0.25rem', padding: '0.25rem 0.45rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-strong)' }}
              >
                <option value="全部">全部</option>
                <option value="exceed">超過容許量</option>
                <option value="ok">合格</option>
                <option value="loq">&lt;LOQ</option>
                <option value="error">待確認／異常</option>
              </select>
            </label>
          </div>
        )}

        {/* 資料表格 */}
        {mergedRows.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)' }}>
            尚未匯入批次檔案。請點擊上方「上傳多批次檔案」（可一次選取多個 CSV / Excel），或按「載入範例數據」試用。
          </div>
        ) : activeTab === 'all' ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>樣品編號</th>
                  <th>基質</th>
                  <th>農藥名稱</th>
                  <th>Area</th>
                  <th>IS Area</th>
                  <th>濃度 (mg/kg)</th>
                  <th>示範容許量 (mg/kg)</th>
                  <th>LOQ (mg/kg)</th>
                  <th>判定結果</th>
                </tr>
              </thead>
              <tbody>
                {filteredAllRows.map((r) => (
                  <tr
                    key={r.id}
                    style={r.status === 'exceed' ? { backgroundColor: '#fff5f5' } : undefined}
                  >
                    <td style={{ fontWeight: 600 }}>{r.sampleId}</td>
                    <td>{r.matrix}</td>
                    <td>{r.analyte}</td>
                    <td>{r.area || '-'}</td>
                    <td>{r.isArea || '-'}</td>
                    <td
                      style={{
                        fontWeight: r.status === 'exceed' ? 700 : 500,
                        color: r.status === 'exceed' ? 'var(--error)' : undefined,
                      }}
                    >
                      {r.concRaw}
                    </td>
                    <td>{r.limit ?? '-'}</td>
                    <td>{r.loq ?? '-'}</td>
                    <td>
                      <span
                        className={`status-pill ${
                          r.status === 'ok'
                            ? 'status-ok'
                            : r.status === 'loq'
                              ? ''
                              : r.status === 'exceed'
                                ? 'status-err'
                                : 'status-warn'
                        }`}
                        style={
                          r.status === 'loq'
                            ? { background: 'var(--bg-subtle)', color: 'var(--text-secondary)' }
                            : undefined
                        }
                      >
                        {r.statusLabel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : exceedRows.length === 0 ? (
          <div className="alert alert-success">目前沒有超過容許量的樣品！</div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>樣品編號</th>
                  <th>基質</th>
                  <th>農藥名稱</th>
                  <th>實測濃度 (mg/kg)</th>
                  <th>示範容許量 (mg/kg)</th>
                  <th>超標倍數</th>
                  <th>LOQ (mg/kg)</th>
                </tr>
              </thead>
              <tbody>
                {exceedRows.map((r) => (
                  <tr key={r.id} style={{ backgroundColor: '#fff5f5' }}>
                    <td style={{ fontWeight: 700 }}>{r.sampleId}</td>
                    <td>{r.matrix}</td>
                    <td>{r.analyte}</td>
                    <td style={{ fontWeight: 700, color: 'var(--error)' }}>{r.concRaw}</td>
                    <td>{r.limit ?? '-'}</td>
                    <td>
                      <span className="status-pill status-err">
                        {r.exceedRatio !== null ? `${r.exceedRatio.toFixed(2)}x` : '-'}
                      </span>
                    </td>
                    <td>{r.loq ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 匯出列（支援雙工作表 Excel） */}
        <div className="export-bar no-print">
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            彙整匯出（總表 {mergedRows.length} 筆 · 超標 {exceedRows.length} 筆）
          </span>
          <div className="export-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={mergedRows.length === 0}
              onClick={() =>
                downloadMergedXlsx('多批次農藥殘留彙整結果', mergedRows, exceedRows)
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
                  activeTab === 'all' ? '完整總表' : '超過容許量清單',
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
