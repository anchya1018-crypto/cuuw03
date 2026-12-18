import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureUsersTable } from '../_lib/db.js';
import { getSessionUser, hashPassword } from '../_lib/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const currentUser = await getSessionUser(req);
    if (!currentUser) {
      return res.status(401).json({ error: '請先登入' });
    }
    if (currentUser.role !== 'admin') {
      return res.status(403).json({ error: '僅限管理員存取此功能' });
    }

    const sql = await ensureUsersTable();

    if (req.method === 'GET') {
      const rows = await sql`
        SELECT id, email, display_name, role, status, reset_requested, created_at
        FROM users
        ORDER BY id ASC
      `;
      const users = rows.map((r) => ({
        id: Number(r.id),
        email: String(r.email),
        displayName: String(r.display_name),
        role: String(r.role),
        status: String(r.status),
        resetRequested: Boolean(r.reset_requested),
        createdAt: String(r.created_at),
      }));
      return res.status(200).json({ users });
    }

    if (req.method === 'PATCH') {
      const body = (req.body ?? {}) as {
        userId?: number;
        status?: string;
        newPassword?: string;
      };
      const userId = Number(body.userId);

      if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ error: '無效的使用者編號' });
      }

      // 管理員協助重設密碼
      if (typeof body.newPassword === 'string') {
        if (body.newPassword.length < 6) {
          return res.status(400).json({ error: '新密碼長度至少需要 6 個字元' });
        }
        const passwordHash = hashPassword(body.newPassword);
        const updated = await sql`
          UPDATE users
          SET password_hash = ${passwordHash}, reset_requested = FALSE
          WHERE id = ${userId}
          RETURNING id, email, display_name, role, status, reset_requested, created_at
        `;
        if (updated.length === 0) {
          return res.status(404).json({ error: '找不到該使用者' });
        }
        const r = updated[0];
        return res.status(200).json({
          user: {
            id: Number(r.id),
            email: String(r.email),
            displayName: String(r.display_name),
            role: String(r.role),
            status: String(r.status),
            resetRequested: Boolean(r.reset_requested),
            createdAt: String(r.created_at),
          },
        });
      }

      // 核准或停用帳號
      const nextStatus = body.status;
      if (nextStatus !== 'approved' && nextStatus !== 'disabled') {
        return res.status(400).json({ error: '無效的狀態設定' });
      }
      if (userId === currentUser.id && nextStatus === 'disabled') {
        return res.status(400).json({ error: '無法停用自己目前使用的管理員帳號' });
      }

      const updated = await sql`
        UPDATE users
        SET status = ${nextStatus}
        WHERE id = ${userId}
        RETURNING id, email, display_name, role, status, reset_requested, created_at
      `;
      if (updated.length === 0) {
        return res.status(404).json({ error: '找不到該使用者' });
      }
      const r = updated[0];
      return res.status(200).json({
        user: {
          id: Number(r.id),
          email: String(r.email),
          displayName: String(r.display_name),
          role: String(r.role),
          status: String(r.status),
          resetRequested: Boolean(r.reset_requested),
          createdAt: String(r.created_at),
        },
      });
    }

    return res.status(405).json({ error: '不支援的請求方法' });
  } catch (err) {
    console.error('Admin users error:', err);
    return res.status(500).json({ error: '會員管理操作失敗，請稍後再試' });
  }
}
