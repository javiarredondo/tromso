// Pronóstico de actividad de auroras, con los datos públicos de NOAA SWPC.
// - kp3: índice Kp previsto en bloques de 3 h para los próximos 3 días (y lo observado).
// - outlook: Kp máximo previsto por día para los próximos 27 días (pronóstico largo, poco preciso).
// - ovation: probabilidad de aurora AHORA sobre Tromsø (modelo OVATION, próxima ~media hora).
// Las nubes las pide la app directamente a Open-Meteo.

const LAT = 70, LON = 19; // celda más cercana a Tromsø en la grilla de OVATION
const MONTHS = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };

async function getJson(u) { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }
async function getText(u) { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); }

async function kp3() {
  const j = await getJson('https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json');
  const rows = Array.isArray(j[0]) ? j.slice(1).map(r => ({ time_tag: r[0], kp: r[1], observed: r[2] })) : j;
  return rows.map(r => ({
    t: String(r.time_tag).replace(' ', 'T').replace(/(\.\d+)?$/, '') + 'Z',
    kp: Number(r.kp),
    observed: r.observed
  })).filter(r => !isNaN(r.kp));
}

async function outlook() {
  const t = await getText('https://services.swpc.noaa.gov/text/27-day-outlook.txt');
  const out = [];
  t.split('\n').forEach(line => {
    const m = line.match(/^(\d{4})\s+(\w{3})\s+(\d{1,2})\s+(\d+)\s+(\d+)\s+(\d+)/);
    if (m && MONTHS[m[2]]) out.push({ d: m[1] + '-' + MONTHS[m[2]] + '-' + m[3].padStart(2, '0'), kp: Number(m[6]) });
  });
  return out;
}

async function ovation() {
  const j = await getJson('https://services.swpc.noaa.gov/json/ovation_aurora_latest.json');
  const c = (j.coordinates || []).find(p => p[0] === LON && p[1] === LAT);
  return { prob: c ? c[2] : null, time: j['Forecast Time'] || null };
}

export default async function handler(req, res) {
  const settle = p => p.then(v => v, e => ({ error: String(e.message || e) }));
  const [a, b, c] = await Promise.all([settle(kp3()), settle(outlook()), settle(ovation())]);
  res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=3600');
  res.status(200).json({ updated: new Date().toISOString(), kp3: a, outlook: b, ovation: c });
}
