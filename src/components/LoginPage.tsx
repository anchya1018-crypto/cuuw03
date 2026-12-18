import { useState, type FormEvent } from 'react';
import { KeyRound, LogIn, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';
import { useAuth, type AuthUser } from '../auth/AuthContext';
import { Assistant3DAvatar } from './Assistant3DAvatar';
import { Lab3DViewer } from './Lab3DViewer';

export function LoginPage() {
  const { setUser } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ email, password }),
        });
        const data = (await res.json()) as { user?: AuthUser; error?: string };
        if (!res.ok || !data.user) {
          setError(data.error ?? '登入失敗');
          return;
        }
        setUser(data.user);
      } else if (mode === 'register') {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ email, displayName, password }),
        });
        const data = (await res.json()) as {
          user?: AuthUser;
          autoLoggedIn?: boolean;
          message?: string;
          error?: string;
        };
        if (!res.ok) {
          setError(data.error ?? '註冊失敗');
          return;
        }
        if (data.autoLoggedIn && data.user) {
          setUser(data.user);
        } else {
          setSuccessMsg(
            data.message ??
              '註冊申請已送出！請等待管理員核准後再登入。'
          );
          setPassword('');
          setMode('login');
        }
      } else {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = (await res.json()) as { message?: string; error?: string };
        if (!res.ok) {
          setError(data.error ?? '送出申請失敗');
          return;
        }
        setSuccessMsg(
          data.message ??
            '已記錄您的重設密碼申請，請通知實驗室管理員為您重設密碼。'
        );
        setMode('login');
      }
    } catch {
      setError('無法連線至驗證伺服器，請確認網路或稍後再試');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: '1.5rem 1rem',
        background:
          'radial-gradient(circle at 15% 20%, #e0f2fe 0%, transparent 45%), radial-gradient(circle at 85% 80%, #fce7f3 0%, transparent 45%), linear-gradient(135deg, #f4f7fa 0%, #eff6ff 100%)',
      }}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: '820px',
          padding: '1.75rem',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1.75rem',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '20px',
          boxShadow: '0 14px 36px rgba(15, 23, 42, 0.08)',
        }}
      >
        {/* 左側：可愛 Blender 3D 實驗室小夥伴展示區 */}
        <div
          style={{
            flex: '1 1 280px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '0.75rem',
            padding: '0.5rem',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.25rem 0.75rem',
              borderRadius: '999px',
              background: '#fdf2f8',
              border: '1px solid #fbcfe8',
              color: '#be185d',
              fontSize: '0.78rem',
              fontWeight: 700,
            }}
          >
            <Sparkles size={14} />
            Lab Toolbox · 可愛 3D 實驗室
          </span>

          <Lab3DViewer />

          <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', maxWidth: '280px' }}>
            歡迎來到實驗室工具箱！登入後即可使用檢量線、單位換算、多批次彙整、TEQ 與 QC 管制圖。
          </div>
        </div>

        {/* 右側：登入 / 註冊表單 */}
        <div style={{ flex: '1 1 320px', maxWidth: '380px', width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1rem' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #e0f2fe 0%, #fce7f3 100%)',
                border: '1px solid #bae6fd',
                display: 'grid',
                placeItems: 'center',
                overflow: 'hidden',
                flexShrink: 0,
              }}
            >
              <Assistant3DAvatar size={46} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.25rem' }}>我的實驗室工具箱</h1>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                僅限授權之實驗室同仁登入使用
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.5rem',
              marginBottom: '1.1rem',
            }}
          >
            <button
              type="button"
              className={`btn ${mode === 'login' ? 'btn-primary' : ''}`}
              onClick={() => {
                setMode('login');
                setError(null);
              }}
            >
              <LogIn size={16} />
              登入
            </button>
            <button
              type="button"
              className={`btn ${mode === 'register' ? 'btn-primary' : ''}`}
              onClick={() => {
                setMode('register');
                setError(null);
                setSuccessMsg(null);
              }}
            >
              <UserPlus size={16} />
              註冊帳號
            </button>
          </div>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: '0.9rem' }}>
              {error}
            </div>
          )}

          {successMsg && (
            <div className="alert alert-success" style={{ marginBottom: '0.9rem' }}>
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {mode === 'forgot' && (
              <div
                style={{
                  fontSize: '0.86rem',
                  color: 'var(--text-secondary)',
                  background: 'var(--bg-subtle)',
                  padding: '0.65rem 0.8rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-color)',
                }}
              >
                請輸入您註冊時使用的 Email，送出後管理員會在「會員管理」看到提醒並協助為您重設密碼。
              </div>
            )}

            <div className="field">
              <label htmlFor="auth-email">Email 信箱</label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                placeholder="name@lab.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {mode === 'register' && (
              <div className="field">
                <label htmlFor="auth-name">姓名 / 顯示名稱</label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  placeholder="例如：王小明"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
            )}

            {mode !== 'forgot' && (
              <div className="field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label htmlFor="auth-password">密碼（至少 6 碼）</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setError(null);
                        setSuccessMsg(null);
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: 'var(--primary)',
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      忘記密碼？
                    </button>
                  )}
                </div>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="請輸入密碼"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
              style={{ marginTop: '0.25rem', width: '100%' }}
            >
              {mode === 'forgot' && <KeyRound size={16} />}
              {submitting
                ? '處理中…'
                : mode === 'login'
                  ? '登入工具箱'
                  : mode === 'register'
                    ? '送出註冊申請'
                    : '送出重設密碼申請'}
            </button>

            {mode === 'forgot' && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
              >
                返回登入
              </button>
            )}
          </form>

          <div
            style={{
              marginTop: '1.1rem',
              paddingTop: '0.85rem',
              borderTop: '1px solid var(--border-color)',
              fontSize: '0.8rem',
              color: 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <ShieldCheck size={15} color="var(--success)" />
            <span>第一位註冊者將自動成為管理員；後續註冊須待管理員核准。</span>
          </div>
        </div>
      </div>
    </div>
  );
}
