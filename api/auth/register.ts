import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureUsersTable } from '../_lib/db.js';
import { hashPassword, setSessionCookie, signSessionToken } from '../_lib/auth.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: '不支援的請求方法' });
  }

  try {
    const body = (req.body ?? {}) as {
      email?: string;
      displayName?: string;
      password?: string;
    };
    const email = (body.email ?? '').trim().toLowerCase();
    const displayName = (body.displayName ?? '').trim();
    const password = body.password ?? '';

    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: '請輸入有效的 Email 格式' });
    }
    if (!displayName) {
      return res.status(400).json({ error: '請輸入姓名或顯示名稱' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: '密碼長度至少需要 6 個字元' });
    }

    const sql = await ensureUsersTable();

    const existing = await sql`SELECT id FROM users WHERE email = ${email} LIMIT 1`;
    if (existing.length > 0) {
      return res.status(409).json({ error: '此 Email 已經註冊過了' });
    }

    const countRows = await sql`SELECT COUNT(*)::int AS total FROM users`;
    const isFirstUser = Number(countRows[0]?.total ?? 0) === 0;

    const role = isFirstUser ? 'admin' : 'member';
    const status = isFirstUser ? 'approved' : 'pending';
    const passwordHash = hashPassword(password);

    const inserted = await sql`
      INSERT INTO users (email, display_name, password_hash, role, status)
      VALUES (${email}, ${displayName}, ${passwordHash}, ${role}, ${status})
      RETURNING id, email, display_name, role, status
    `;
    const row = inserted[0];

    const user = {
      id: Number(row.id),
      email: String(row.email),
      displayName: String(row.display_name),
      role: row.role as 'admin' | 'member',
      status: row.status as 'pending' | 'approved' | 'disabled',
    };

    if (isFirstUser) {
      const token = signSessionToken(user.id);
      setSessionCookie(res, token);
      return res.status(201).json({
        user,
        autoLoggedIn: true,
        message: '註冊成功！您是第一位註冊者，已自動成為管理員並登入。',
      });
    }

    return res.status(201).json({
      user,
      autoLoggedIn: false,
      message: '註冊申請已送出！目前狀態為「待審核」，請通知管理員核准後再登入。',
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: '註冊失敗，請稍後再試' });
  }
}
