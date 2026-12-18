import type { ReactNode } from 'react';
import { ArrowLeft, Printer, RotateCcw, Sparkles } from 'lucide-react';
import { Mini3DViewer } from './Mini3DViewer';

interface FormulaItem {
  label: string;
  value: string;
}

interface ToolShellProps {
  title: string;
  englishSubtitle: string;
  description: string;
  formulaItems: FormulaItem[];
  onBack: () => void;
  onLoadSample: () => void;
  onReset: () => void;
  children: ReactNode;
}

function pickCuteModelForTool(title: string): { path: string; bg: string; border: string } {
  if (title.includes('管制圖') || title.includes('檢量線')) {
    return {
      path: './models/cute-microscope.glb',
      bg: 'linear-gradient(135deg, #ede9fe 0%, #fce7f3 100%)',
      border: '#ddd6fe',
    };
  }
  if (title.includes('稀釋') || title.includes('單位')) {
    return {
      path: './models/cute-pipette.glb',
      bg: 'linear-gradient(135deg, #d1fae5 0%, #e0f2fe 100%)',
      border: '#a7f3d0',
    };
  }
  return {
    path: './models/cute-flask.glb',
    bg: 'linear-gradient(135deg, #e0f2fe 0%, #fce7f3 100%)',
    border: '#bae6fd',
  };
}

export function ToolShell({
  title,
  englishSubtitle,
  description,
  formulaItems,
  onBack,
  onLoadSample,
  onReset,
  children,
}: ToolShellProps) {
  const handlePrint = () => {
    window.print();
  };

  const mascot = pickCuteModelForTool(title);

  return (
    <section>
      <div className="print-only">
        我的實驗室工具箱 — 實驗紀錄列印時間：{new Date().toLocaleString('zh-TW')}
      </div>

      <div className="tool-header">
        <div className="tool-title-block">
          <button
            type="button"
            className="btn btn-ghost no-print"
            onClick={onBack}
            style={{ paddingLeft: 0, minHeight: 'auto' }}
          >
            <ArrowLeft size={16} />
            返回工具總覽
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.25rem' }}>
            <div
              className="no-print"
              style={{
                width: '54px',
                height: '54px',
                borderRadius: '16px',
                background: mascot.bg,
                border: `1px solid ${mascot.border}`,
                display: 'grid',
                placeItems: 'center',
                overflow: 'hidden',
                flexShrink: 0,
              }}
            >
              <Mini3DViewer modelPath={mascot.path} size={54} camY={1.55} lookY={1.05} camZ={3.6} />
            </div>
            <div>
              <h2 style={{ margin: 0 }}>
                {title}{' '}
                <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                  {englishSubtitle}
                </span>
              </h2>
              <p className="tool-subtitle">{description}</p>
            </div>
          </div>
        </div>

        <div className="tool-toolbar no-print">
          <button type="button" className="btn" onClick={onLoadSample}>
            <Sparkles size={16} />
            載入範例數據
          </button>
          <button type="button" className="btn" onClick={onReset}>
            <RotateCcw size={16} />
            清空重置
          </button>
          <button type="button" className="btn" onClick={handlePrint}>
            <Printer size={16} />
            列印 / 匯出 PDF
          </button>
        </div>
      </div>

      <div className="formula-box">
        <strong>計算公式、單位與判定標準（供核對驗算）</strong>
        <div className="formula-grid">
          {formulaItems.map((item) => (
            <div key={item.label}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {item.label}
              </div>
              <div style={{ fontWeight: 600 }}>{item.value}</div>
            </div>
          ))}
        </div>
      </div>

      {children}
    </section>
  );
}
