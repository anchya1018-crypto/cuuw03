import type { ReactNode } from 'react';
import { Home, LogOut, Shield, ShieldCheck } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import type { LabToolDefinition } from '../types/tool';
import { LabAssistant } from './LabAssistant';
import { Mini3DViewer } from './Mini3DViewer';

interface LayoutProps {
  tools: LabToolDefinition[];
  activeToolId: string | null;
  isAdminPage?: boolean;
  onNavigateHome: () => void;
  onNavigateAdmin: () => void;
  onSelectTool: (toolId: string) => void;
  children: ReactNode;
}

export function Layout({
  tools,
  activeToolId,
  isAdminPage = false,
  onNavigateHome,
  onNavigateAdmin,
  onSelectTool,
  children,
}: LayoutProps) {
  const { user, logout } = useAuth();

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
            <div
              className="brand-icon"
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #e0f2fe 0%, #fce7f3 100%)',
                border: '1px solid #bae6fd',
                overflow: 'hidden',
              }}
            >
              <Mini3DViewer modelPath="./models/cute-flask.glb" size={44} camY={1.6} lookY={1.05} camZ={3.5} />
            </div>
            <div>
              <h1 className="brand-title">我的實驗室工具箱</h1>
              <div className="brand-subtitle">Lab Toolbox · 實驗室內部專用</div>
            </div>
          </div>

          <div className="header-actions">
            <span
              className="privacy-badge"
              title="所有實驗數據皆在瀏覽器本機計算，絕不上傳伺服器"
            >
              <ShieldCheck size={15} />
              數據純本機運算
            </span>

            {(activeToolId || isAdminPage) && (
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

            {user?.role === 'admin' && (
              <button
                type="button"
                className={`btn ${isAdminPage ? 'btn-primary' : ''}`}
                onClick={onNavigateAdmin}
              >
                <Shield size={15} />
                會員管理
              </button>
            )}

            {user && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  {user.displayName}
                </span>
                <button
                  type="button"
                  className="btn"
                  onClick={() => void logout()}
                  title="登出"
                >
                  <LogOut size={15} />
                  登出
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="container app-main">{children}</main>

      <footer className="app-footer">
        <div className="container">
          我的實驗室工具箱 · 所有實驗計算於本機瀏覽器執行，重整網頁即自動清空數據以確保實驗安全
        </div>
      </footer>

      <LabAssistant activeToolId={activeToolId} onSelectTool={onSelectTool} />
    </>
  );
}
