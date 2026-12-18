import { useEffect, useState } from 'react';
import { ArrowRight, Search, Sparkles } from 'lucide-react';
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

const CATEGORY_COLORS: Record<string, { bg: string; fg: string; border: string }> = {
  品管追蹤: { bg: '#fef3c7', fg: '#b45309', border: '#fde68a' },
  毒性當量換算: { bg: '#fce7f3', fg: '#be185d', border: '#fbcfe8' },
  數據彙整: { bg: '#ede9fe', fg: '#6d28d9', border: '#ddd6fe' },
  儀器分析: { bg: '#e0f2fe', fg: '#0369a1', border: '#bae6fd' },
  數據換算: { bg: '#d1fae5', fg: '#047857', border: '#a7f3d0' },
  溶液配製: { bg: '#cffafe', fg: '#0e7490', border: '#a5f3fc' },
};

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
  const [selectedCategory, setSelectedCategory] = useState<string>('全部');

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

  const categories = ['全部', ...Array.from(new Set(LAB_TOOLS.map((t) => t.category)))];

  const filteredTools = LAB_TOOLS.filter((tool) => {
    if (selectedCategory !== '全部' && tool.category !== selectedCategory) {
      return false;
    }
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.2rem 0.65rem',
                    borderRadius: '999px',
                    background: '#fdf2f8',
                    border: '1px solid #fbcfe8',
                    color: '#be185d',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                  }}
                >
                  <Sparkles size={13} />
                  可愛清新科研風 · 共 {LAB_TOOLS.length} 個工具
                </span>
              </div>

              <h2>實驗室常用工具總覽</h2>
              <p>
                歡迎回來，{user.displayName}！所有數據與 Excel / CSV 檔案皆只在您自己的瀏覽器中計算，絕不上傳伺服器。
              </p>

              <div className="filter-pills">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`filter-pill ${selectedCategory === cat ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="search-bar">
                <Search size={17} color="var(--text-muted)" />
                <input
                  type="search"
                  aria-label="搜尋工具"
                  placeholder="搜尋工具名稱或關鍵字（例如：稀釋、TEQ、QC）…"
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
                const colors = CATEGORY_COLORS[tool.category] ?? {
                  bg: 'var(--bg-accent-soft)',
                  fg: 'var(--primary)',
                  border: '#bae6fd',
                };
                return (
                  <button
                    key={tool.id}
                    type="button"
                    className="card tool-card"
                    onClick={() => selectTool(tool.id)}
                  >
                    <div className="tool-card-top">
                      <div
                        className="tool-card-icon"
                        style={{
                          backgroundColor: colors.bg,
                          color: colors.fg,
                          border: `1px solid ${colors.border}`,
                        }}
                      >
                        <Icon size={22} />
                      </div>
                      <span
                        className="category-tag"
                        style={{
                          backgroundColor: colors.bg,
                          color: colors.fg,
                          borderColor: colors.border,
                          fontWeight: 600,
                        }}
                      >
                        {tool.category}
                      </span>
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
