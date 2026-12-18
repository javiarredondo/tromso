import { Redis } from '@upstash/redis';

// Datos compartidos del grupo (comentarios, "me interesa", checklist, puerta cargada a mano...).
// Usa la misma base Upstash que la app de Egipto, con otra clave.
const redis = Redis.fromEnv();
const STATE_KEY = 'tromso_state';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.status(200).end(); return; }
  try {
    if (req.method === 'GET') {
      const data = await redis.get(STATE_KEY);
      return res.status(200).json(data || null);
    }
    if (req.method === 'POST') {
      const payload = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (!payload || typeof payload !== 'object') return res.status(400).json({ error: 'bad payload' });
      if (JSON.stringify(payload).length > 400000) return res.status(413).json({ error: 'too large' });
      await redis.set(STATE_KEY, payload);
      return res.status(200).json({ success: true });
    }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Redis error:', error);
    return res.status(500).json({ error: error.message });
  }
}
