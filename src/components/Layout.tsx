import type { ReactNode } from 'react';
import { FlaskConical, Home, ShieldCheck } from 'lucide-react';
import type { LabToolDefinition } from '../types/tool';

interface LayoutProps {
  tools: LabToolDefinition[];
  activeToolId: string | null;
  onNavigateHome: () => void;
  onSelectTool: (toolId: string) => void;
  children: ReactNode;
}

export function Layout({
  tools,
  activeToolId,
  onNavigateHome,
  onSelectTool,
  children,
}: LayoutProps) {
  return (
    <>
      <header className="app-header">
        <div className="container app-header-inner">
          <div
            className="brand"
            role="button"
            tabIndex={0}
            onClick={onNavigateHome}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onNavigateHome();
            }}
          >
            <div className="brand-icon">
              <FlaskConical size={22} />
            </div>
            <div>
              <h1 className="brand-title">我的實驗室工具箱</h1>
              <div className="brand-subtitle">Lab Toolbox · 實驗室內部專用</div>
            </div>
          </div>

          <div className="header-actions">
            <span
              className="privacy-badge"
              title="所有數據皆在瀏覽器本機處理，絕不上傳伺服器"
            >
              <ShieldCheck size={15} />
              純本機運算・資料不上傳
            </span>

            {activeToolId && (
              <button
                type="button"
                className="btn"
                onClick={onNavigateHome}
              >
                <Home size={16} />
                回首頁
              </button>
            )}

            <select
              aria-label="快速切換工具"
              className="tool-select"
              value={activeToolId ?? ''}
              onChange={(e) => {
                if (e.target.value) {
                  onSelectTool(e.target.value);
                } else {
                  onNavigateHome();
                }
              }}
            >
              <option value="">選擇小工具…</option>
              {tools.map((tool) => (
                <option key={tool.id} value={tool.id}>
                  {tool.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <main className="container app-main">{children}</main>

      <footer className="app-footer">
        <div className="container">
          我的實驗室工具箱 · 所有計算於本機瀏覽器執行，重整網頁即自動清空數據以確保實驗安全
        </div>
      </footer>
    </>
  );
}
