import { useEffect, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { Layout } from './components/Layout';
import { findToolById, LAB_TOOLS } from './tools/registry';

function parseToolIdFromHash(): string | null {
  const hash = window.location.hash;
  const match = hash.match(/^#\/tool\/([^/?#]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export function App() {
  const [activeToolId, setActiveToolId] = useState<string | null>(
    parseToolIdFromHash
  );
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onHashChange = () => {
      setActiveToolId(parseToolIdFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateHome = () => {
    window.location.hash = '';
    setActiveToolId(null);
  };

  const selectTool = (toolId: string) => {
    window.location.hash = `#/tool/${encodeURIComponent(toolId)}`;
    setActiveToolId(toolId);
  };

  const activeTool = findToolById(activeToolId);
  const ActiveComponent = activeTool?.component;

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
      onNavigateHome={navigateHome}
      onSelectTool={selectTool}
    >
      {ActiveComponent ? (
        <ActiveComponent />
      ) : (
        <section>
          <div className="hero">
            <h2>實驗室常用工具總覽</h2>
            <p>
              免登入、打開即用。所有數據與 Excel / CSV 檔案皆只在您自己的瀏覽器中計算，絕不上傳伺服器。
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
