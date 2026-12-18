import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureUsersTable } from '../_lib/db.js';
import {
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from '../_lib/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: '不支援的請求方法' });
  }

  try {
    const body = (req.body ?? {}) as { email?: string; password?: string };
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';

    if (!email || !password) {
      return res.status(400).json({ error: '請輸入 Email 與密碼' });
    }

    const sql = await ensureUsersTable();
    const rows = await sql`
      SELECT id, email, display_name, password_hash, role, status
      FROM users
      WHERE email = ${email}
      LIMIT 1
    `;
    const row = rows[0];

    if (!row || !verifyPassword(password, String(row.password_hash))) {
      return res.status(401).json({ error: 'Email 或密碼錯誤' });
    }

    if (row.status === 'pending') {
      return res
        .status(403)
        .json({ error: '此帳號尚在「待審核」中，請等待管理員核准後再登入' });
    }

    if (row.status === 'disabled') {
      return res
        .status(403)
        .json({ error: '此帳號已被停用，如有疑問請聯繫實驗室管理員' });
    }

    const user = {
      id: Number(row.id),
      email: String(row.email),
      displayName: String(row.display_name),
      role: (row.role === 'admin' ? 'admin' : 'member') as 'admin' | 'member',
      status: 'approved' as const,
    };

    const token = signSessionToken(user.id);
    setSessionCookie(res, token);

    await sql`UPDATE users SET reset_requested = FALSE WHERE id = ${user.id}`;

    return res.status(200).json({ user });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: '登入失敗，請稍後再試' });
  }
}
