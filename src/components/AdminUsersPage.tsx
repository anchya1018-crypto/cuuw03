import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Ban, CheckCircle2, KeyRound, RefreshCw, Shield } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

interface MemberRow {
  id: number;
  email: string;
  displayName: string;
  role: string;
  status: 'pending' | 'approved' | 'disabled';
  resetRequested?: boolean;
  createdAt: string;
}

interface AdminUsersPageProps {
  onBack: () => void;
}

export function AdminUsersPage({ onBack }: AdminUsersPageProps) {
  const { user: currentUser } = useAuth();
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [resetTargetId, setResetTargetId] = useState<number | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/users', { credentials: 'include' });
      const data = (await res.json()) as { users?: MemberRow[]; error?: string };
      if (!res.ok || !data.users) {
        setError(data.error ?? '無法載入會員名單');
        return;
      }
      setMembers(data.users);
    } catch {
      setError('連線失敗，請稍後再試');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const handleUpdateStatus = async (
    userId: number,
    nextStatus: 'approved' | 'disabled'
  ) => {
    setUpdatingId(userId);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ userId, status: nextStatus }),
      });
      const data = (await res.json()) as { user?: MemberRow; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? '更新狀態失敗');
        return;
      }
      setMembers((prev) =>
        prev.map((m) => (m.id === userId ? data.user! : m))
      );
    } catch {
      setError('更新失敗，請稍後再試');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleResetPassword = async (userId: number) => {
    if (newPasswordInput.length < 6) {
      setError('新密碼長度至少需要 6 個字元');
      return;
    }
    setUpdatingId(userId);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ userId, newPassword: newPasswordInput }),
      });
      const data = (await res.json()) as { user?: MemberRow; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? '重設密碼失敗');
        return;
      }
      setMembers((prev) =>
        prev.map((m) => (m.id === userId ? data.user! : m))
      );
      setSuccessMsg(`已成功重設 ${data.user.displayName} 的密碼！`);
      setResetTargetId(null);
      setNewPasswordInput('');
    } catch {
      setError('重設密碼失敗，請稍後再試');
    } finally {
      setUpdatingId(null);
    }
  };

  const pendingCount = members.filter((m) => m.status === 'pending').length;
  const approvedCount = members.filter((m) => m.status === 'approved').length;
  const disabledCount = members.filter((m) => m.status === 'disabled').length;

  return (
    <section>
      <div className="tool-header">
        <div className="tool-title-block">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onBack}
            style={{ paddingLeft: 0, minHeight: 'auto' }}
          >
            <ArrowLeft size={16} />
            返回工具總覽
          </button>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Shield size={22} color="var(--primary)" />
            會員帳號管理
          </h2>
          <p className="tool-subtitle">
            查看所有實驗室註冊名單，核准新申請、停用帳號或協助重設忘記密碼的成員帳號。
          </p>
        </div>

        <button type="button" className="btn" onClick={loadMembers} disabled={loading}>
          <RefreshCw size={16} />
          重新整理名單
        </button>
      </div>

      {/* 統計摘要 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: '0.75rem',
          marginBottom: '1rem',
        }}
      >
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>總帳號數</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{members.length}</div>
        </div>
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>待審核</div>
          <div
            style={{
              fontSize: '1.35rem',
              fontWeight: 700,
              color: pendingCount > 0 ? 'var(--warn)' : 'var(--text-primary)',
            }}
          >
            {pendingCount}
          </div>
        </div>
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>已核准</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--success)' }}>
            {approvedCount}
          </div>
        </div>
        <div className="card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>已停用</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--text-muted)' }}>
            {disabledCount}
          </div>
        </div>
      </div>

      <div className="card">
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

        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            載入會員名單中…
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>姓名</th>
                  <th>Email</th>
                  <th>角色</th>
                  <th>狀態</th>
                  <th>註冊時間</th>
                  <th>管理操作</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => {
                  const isSelf = currentUser?.id === m.id;
                  const isResettingThis = resetTargetId === m.id;
                  return (
                    <tr key={m.id}>
                      <td style={{ fontWeight: 600 }}>
                        {m.displayName} {isSelf ? '（我）' : ''}
                      </td>
                      <td>{m.email}</td>
                      <td>
                        <span
                          className="category-tag"
                          style={
                            m.role === 'admin'
                              ? { background: '#eff6ff', color: '#0369a1', borderColor: '#bae6fd', fontWeight: 600 }
                              : undefined
                          }
                        >
                          {m.role === 'admin' ? '管理員' : '一般成員'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                          <span
                            className={`status-pill ${
                              m.status === 'approved'
                                ? 'status-ok'
                                : m.status === 'pending'
                                  ? 'status-warn'
                                  : 'status-err'
                            }`}
                          >
                            {m.status === 'approved'
                              ? '已核准'
                              : m.status === 'pending'
                                ? '待審核'
                                : '已停用'}
                          </span>
                          {m.resetRequested && (
                            <span className="status-pill status-warn">
                              申請重設密碼
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        {new Date(m.createdAt).toLocaleString('zh-TW')}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                          {m.status !== 'approved' && (
                            <button
                              type="button"
                              className="btn btn-primary"
                              disabled={updatingId === m.id}
                              onClick={() => handleUpdateStatus(m.id, 'approved')}
                              style={{ minHeight: '32px', padding: '0.25rem 0.65rem', fontSize: '0.85rem' }}
                            >
                              <CheckCircle2 size={14} />
                              {m.status === 'pending' ? '核准' : '重新啟用'}
                            </button>
                          )}
                          {m.status === 'approved' && !isSelf && (
                            <button
                              type="button"
                              className="btn"
                              disabled={updatingId === m.id}
                              onClick={() => handleUpdateStatus(m.id, 'disabled')}
                              style={{ minHeight: '32px', padding: '0.25rem 0.65rem', fontSize: '0.85rem', color: 'var(--error)' }}
                            >
                              <Ban size={14} />
                              停用
                            </button>
                          )}
                          {!isResettingThis ? (
                            <button
                              type="button"
                              className="btn"
                              onClick={() => {
                                setResetTargetId(m.id);
                                setNewPasswordInput('');
                                setError(null);
                              }}
                              style={{ minHeight: '32px', padding: '0.25rem 0.65rem', fontSize: '0.85rem' }}
                            >
                              <KeyRound size={14} />
                              重設密碼
                            </button>
                          ) : (
                            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
                              <input
                                type="password"
                                placeholder="輸入新密碼 (≥6碼)"
                                value={newPasswordInput}
                                onChange={(e) => setNewPasswordInput(e.target.value)}
                                style={{ width: '140px', padding: '0.25rem 0.45rem', fontSize: '0.85rem' }}
                              />
                              <button
                                type="button"
                                className="btn btn-primary"
                                disabled={updatingId === m.id}
                                onClick={() => handleResetPassword(m.id)}
                                style={{ minHeight: '30px', padding: '0.2rem 0.55rem', fontSize: '0.82rem' }}
                              >
                                確定
                              </button>
                              <button
                                type="button"
                                className="btn"
                                onClick={() => setResetTargetId(null)}
                                style={{ minHeight: '30px', padding: '0.2rem 0.55rem', fontSize: '0.82rem' }}
                              >
                                取消
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
