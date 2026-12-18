import { useEffect, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { useAuth } from './auth/AuthContext';
import { AdminUsersPage } from './components/AdminUsersPage';
import { Lab3DViewer } from './components/Lab3DViewer';
import { Layout } from './components/Layout';
import { LoginPage } from './components/LoginPage';
import { findToolById, LAB_TOOLS } from './tools/registry';

type RouteState =
  | { type: 'home' }
  | { type: 'admin' }
  | { type: 'tool'; toolId: string };

function parseRouteFromHash(): RouteState {
  const hash = window.location.hash;
  if (hash === '#/admin') {
    return { type: 'admin' };
  }
  const match = hash.match(/^#\/tool\/([^/?#]+)/);
  if (match) {
    return { type: 'tool', toolId: decodeURIComponent(match[1]) };
  }
  return { type: 'home' };
}

export function App() {
  const { user, loading } = useAuth();
  const [route, setRoute] = useState<RouteState>(parseRouteFromHash);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRouteFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          color: 'var(--text-muted)',
        }}
      >
        驗證登入狀態中…
      </div>
    );
  }

  // 全站皆須登入才能使用
  if (!user) {
    return <LoginPage />;
  }

  const navigateHome = () => {
    window.location.hash = '';
    setRoute({ type: 'home' });
  };

  const navigateAdmin = () => {
    window.location.hash = '#/admin';
    setRoute({ type: 'admin' });
  };

  const selectTool = (toolId: string) => {
    window.location.hash = `#/tool/${encodeURIComponent(toolId)}`;
    setRoute({ type: 'tool', toolId });
  };

  const activeTool =
    route.type === 'tool' ? findToolById(route.toolId) : undefined;
  const ActiveComponent = activeTool?.component;
  const isAdminPage = route.type === 'admin' && user.role === 'admin';

  const filteredTools = LAB_TOOLS.filter((tool) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      tool.name.toLowerCase().includes(q) ||
      tool.englishSubtitle.toLowerCase().includes(q) ||
      tool.category.toLowerCase().includes(q) ||
      tool.description.toLowerCase().includes(q)
    );
  });

  return (
    <Layout
      tools={LAB_TOOLS}
      activeToolId={activeTool?.id ?? null}
      isAdminPage={isAdminPage}
      onNavigateHome={navigateHome}
      onNavigateAdmin={navigateAdmin}
      onSelectTool={selectTool}
    >
      {isAdminPage ? (
        <AdminUsersPage onBack={navigateHome} />
      ) : ActiveComponent ? (
        <ActiveComponent />
      ) : (
        <section>
          <div
            className="hero"
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1.25rem',
            }}
          >
            <div style={{ flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <h2>實驗室常用工具總覽</h2>
              <p>
                歡迎回來，{user.displayName}！所有數據與 Excel / CSV 檔案皆只在您自己的瀏覽器中計算，絕不上傳伺服器。
              </p>
              <div className="search-bar">
                <Search size={17} color="var(--text-muted)" />
                <input
                  type="search"
                  aria-label="搜尋工具"
                  placeholder="搜尋工具名稱或關鍵字（例如：稀釋、ICP-MS）…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>

            <Lab3DViewer />
          </div>

          {filteredTools.length === 0 ? (
            <div className="card" style={{ color: 'var(--text-muted)' }}>
              找不到符合「{query}」的小工具。
            </div>
          ) : (
            <div className="tool-grid">
              {filteredTools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    className="card tool-card"
                    onClick={() => selectTool(tool.id)}
                  >
                    <div className="tool-card-top">
                      <div className="tool-card-icon">
                        <Icon size={22} />
                      </div>
                      <span className="category-tag">{tool.category}</span>
                    </div>
                    <h3>{tool.name}</h3>
                    <div className="tool-card-en">{tool.englishSubtitle}</div>
                    <p>{tool.description}</p>
                    <span className="tool-card-cta">
                      開啟工具 <ArrowRight size={15} />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}
    </Layout>
  );
}

export default App;
