import { useEffect, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { Layout } from './components/Layout';
import { findToolById, LAB_TOOLS } from './tools/registry';

function parseToolIdFromHash(): string | null {
  const hash = window.location.hash;
  const match = hash.match(/^#\/tool\/([^/?#]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

const CATEGORY_COLORS: Record<string, { bg: string; fg: string }> = {
  品管追蹤: { bg: '#fef3c7', fg: '#b45309' },
  毒性當量換算: { bg: '#fce7f3', fg: '#be185d' },
  數據彙整: { bg: '#ede9fe', fg: '#6d28d9' },
  儀器分析: { bg: '#e0f2fe', fg: '#0369a1' },
  數據換算: { bg: '#dcfce7', fg: '#15803d' },
  溶液配製: { bg: '#cffafe', fg: '#0e7490' },
};

export function App() {
  const [activeToolId, setActiveToolId] = useState<string | null>(
    parseToolIdFromHash
  );
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('全部');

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
      onNavigateHome={navigateHome}
      onSelectTool={selectTool}
    >
      {ActiveComponent ? (
        <ActiveComponent />
      ) : (
        <section>
          <div className="hero">
            <div className="hero-top">
              <div>
                <h2>實驗室常用工具總覽</h2>
                <p>
                  免登入、打開即用。所有數據與 Excel / CSV 檔案皆只在您自己的瀏覽器中計算，絕不上傳伺服器。
                </p>
              </div>
              <div className="hero-stats">
                <span className="hero-stat-pill">共 {LAB_TOOLS.length} 個可用工具</span>
                <span className="hero-stat-pill">支援 Excel / CSV / PDF</span>
              </div>
            </div>

            <div className="workflow-strip" aria-label="工具箱使用流程">
              <div className="workflow-step">
                <span className="workflow-num">1</span>
                <div>
                  <strong>選擇工具與匯入</strong>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    上傳 CSV / Excel 或複製貼上
                  </div>
                </div>
              </div>
              <div className="workflow-step">
                <span className="workflow-num">2</span>
                <div>
                  <strong>本機自動計算</strong>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    單位標準化與公式驗算
                  </div>
                </div>
              </div>
              <div className="workflow-step">
                <span className="workflow-num">3</span>
                <div>
                  <strong>視覺化與異常警示</strong>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    圖表判讀與超標／QC 標記
                  </div>
                </div>
              </div>
              <div className="workflow-step">
                <span className="workflow-num">4</span>
                <div>
                  <strong>一鍵匯出紀錄</strong>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    下載 Excel / CSV 或列印 PDF
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between' }}>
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

              <div className="search-bar" style={{ minWidth: '240px', flex: '1 1 260px' }}>
                <Search size={17} color="var(--text-muted)" />
                <input
                  type="search"
                  aria-label="搜尋工具"
                  placeholder="搜尋工具名稱或關鍵字（例如：TEQ、QC、檢量線）…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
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
                const colors = CATEGORY_COLORS[tool.category] ?? {
                  bg: 'var(--bg-accent-soft)',
                  fg: 'var(--primary)',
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
                        style={{ backgroundColor: colors.bg, color: colors.fg }}
                      >
                        <Icon size={22} />
                      </div>
                      <span
                        className="category-tag"
                        style={{ backgroundColor: colors.bg, color: colors.fg, borderColor: 'transparent', fontWeight: 600 }}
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
