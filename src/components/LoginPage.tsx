import { useState, type FormEvent } from 'react';
import { FlaskConical, KeyRound, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth, type AuthUser } from '../auth/AuthContext';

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
        background: 'linear-gradient(135deg, #f4f7fa 0%, #e0f2fe 100%)',
      }}
    >
      <div className="card" style={{ width: '100%', maxWidth: '420px', padding: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <div className="brand-icon">
            <FlaskConical size={22} />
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
  );
}
