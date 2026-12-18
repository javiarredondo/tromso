// Estado en vivo de los vuelos en el aeropuerto de Tromsø (TOS), con los datos públicos de Avinor
// ("Flight data from Avinor"). Avinor pide cachear y no consultar más de cada ~3 minutos.
// Avinor publica solo los vuelos de las próximas horas: unos días antes la lista sale vacía.
// Devuelve, por vuelo: hora programada, hora nueva, estado, puerta (salidas) y cinta (llegadas).

const FLIGHTS = ['DY1147', 'DY1146'];
const STATUS = { N: 'Nueva info', E: 'Nueva hora', D: 'Despegó', A: 'Aterrizó', C: 'Cancelado' };

function tag(xml, name) {
  const m = xml.match(new RegExp('<' + name + '>([^<]*)</' + name + '>'));
  return m ? m[1].trim() : null;
}

async function feed(direction) {
  const url = 'https://asrv.avinor.no/XmlFeed/v1.0?TimeFrom=12&TimeTo=72&airport=TOS&direction=' + direction;
  const r = await fetch(url, { headers: { 'User-Agent': 'trip-app' } });
  if (!r.ok) throw new Error('Avinor ' + r.status);
  const xml = await r.text();
  const out = [];
  const re = /<flight [^>]*>([\s\S]*?)<\/flight>/g;
  let m;
  while ((m = re.exec(xml))) {
    const f = m[1];
    const id = tag(f, 'flight_id');
    if (!id || !FLIGHTS.includes(id.replace(/\s/g, ''))) continue;
    const st = f.match(/<status code="([^"]*)"(?: time="([^"]*)")?/);
    out.push({
      id: id.replace(/\s/g, ''),
      dir: direction,
      airport: tag(f, 'airport'),
      sched: tag(f, 'schedule_time'),
      gate: tag(f, 'gate'),
      belt: tag(f, 'belt_number'),
      checkin: tag(f, 'check_in'),
      status: st ? st[1] : null,
      statusText: st ? (STATUS[st[1]] || st[1]) : null,
      statusTime: st && st[2] ? st[2] : null,
      delayed: tag(f, 'delayed') === 'Y'
    });
  }
  return out;
}

export default async function handler(req, res) {
  try {
    const [dep, arr] = await Promise.all([feed('D'), feed('A')]);
    res.setHeader('Cache-Control', 's-maxage=180, stale-while-revalidate=300');
    return res.status(200).json({ source: 'Avinor', updated: new Date().toISOString(), flights: dep.concat(arr) });
  } catch (e) {
    return res.status(502).json({ error: String(e.message || e) });
  }
}
