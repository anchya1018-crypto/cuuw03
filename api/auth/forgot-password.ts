import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureUsersTable } from '../_lib/db.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: '不支援的請求方法' });
  }

  try {
    const body = (req.body ?? {}) as { email?: string };
    const email = (body.email ?? '').trim().toLowerCase();

    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: '請輸入有效的 Email 格式' });
    }

    const sql = await ensureUsersTable();
    await sql`
      UPDATE users
      SET reset_requested = TRUE
      WHERE email = ${email}
    `;

    return res.status(200).json({
      message:
        '若此 Email 已註冊，系統已記錄您的重設密碼申請。請通知實驗室管理員於「會員管理」頁面為您重設密碼。',
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({ error: '送出申請失敗，請稍後再試' });
  }
}
