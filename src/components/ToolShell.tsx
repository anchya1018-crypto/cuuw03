import type { ReactNode } from 'react';
import { ArrowLeft, Printer, RotateCcw, Sparkles } from 'lucide-react';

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
          <h2>
            {title}{' '}
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 500 }}>
              {englishSubtitle}
            </span>
          </h2>
          <p className="tool-subtitle">{description}</p>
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
