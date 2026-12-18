import { Redis } from '@upstash/redis';
import { createClient } from 'redis';

// Datos compartidos del grupo (comentarios, "me interesa", checklist, puertas cargadas a mano, notas).
// Funciona con cualquiera de las dos bases que ofrece Vercel en Storage:
// - Upstash for Redis: variables KV_REST_API_URL / KV_REST_API_TOKEN (o UPSTASH_REDIS_REST_*).
// - Redis oficial: variable REDIS_URL.
const STATE_KEY = 'tromso_state';

let tcp = null;
async function store() {
  const restUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const restToken = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (restUrl && restToken) {
    const r = new Redis({ url: restUrl, token: restToken });
    return { get: () => r.get(STATE_KEY), set: v => r.set(STATE_KEY, v) };
  }
  if (process.env.REDIS_URL) {
    if (!tcp) { tcp = createClient({ url: process.env.REDIS_URL }); tcp.on('error', () => {}); await tcp.connect(); }
    return {
      get: async () => { const s = await tcp.get(STATE_KEY); return s ? JSON.parse(s) : null; },
      set: v => tcp.set(STATE_KEY, JSON.stringify(v))
    };
  }
  throw new Error('No hay base de datos conectada (falta KV_REST_API_URL o REDIS_URL)');
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.status(200).end(); return; }
  try {
    const db = await store();
    if (req.method === 'GET') {
      const data = await db.get();
      return res.status(200).json(data || null);
    }
    if (req.method === 'POST') {
      const payload = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (!payload || typeof payload !== 'object') return res.status(400).json({ error: 'bad payload' });
      if (JSON.stringify(payload).length > 400000) return res.status(413).json({ error: 'too large' });
      await db.set(payload);
      return res.status(200).json({ success: true });
    }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('State error:', error);
    return res.status(500).json({ error: error.message });
  }
}
