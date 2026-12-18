import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSessionUser } from '../_lib/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: '不支援的請求方法' });
  }

  try {
    const user = await getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: '尚未登入' });
    }
    return res.status(200).json({ user });
  } catch (err) {
    console.error('Auth me error:', err);
    return res.status(500).json({ error: '無法驗證登入狀態' });
  }
}
