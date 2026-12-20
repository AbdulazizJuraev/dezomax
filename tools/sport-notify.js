/* ============================================================
   Futbol bildirishnomalari: bugungi va ertangi HAR BIR o'yinga bittadan, boshlanishidan 15 daqiqa oldin.
   Manba — ESPN (sport.html ham shundan oladi). data/notifications.json ga `at` bilan yoziladi,
   yuborishni mavjud tizim bajaradi (server/server.js → FCM). Vaqti o'zgargan o'yin qayta yozganda yangilanadi.
   .github/workflows/auto-notify.yml chaqiradi.  Sinov: node tools/sport-notify.js --dry
   ============================================================ */

const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'data', 'notifications.json');
const TZ = 5 * 3600000;   // Toshkent UTC+5
const DAY = 86400000;
const BEFORE = 15 * 60000;
/* Asosiy turnirlar — hamma ligani olsa kuniga 70+ xabar bo'lib ketadi */
const LEAGUES = /^(eng\.1|esp\.1|ita\.1|ger\.1|fra\.1|uzb\.1|uefa\.(champions|europa|europa\.conf|nations|euro)|fifa\.(world|cwc|worldq\.(afc|uefa))|afc\.champions)$/;

const ymd = t => new Date(t + TZ).toISOString().slice(0, 10).replace(/-/g, '');
const hhmm = t => new Date(t + TZ).toISOString().slice(11, 16);

async function matches(now) {
  const byId = new Map();
  // ESPN sanasi Toshkent kunidan farq qiladi (kechki o'yinlar) — kecha, bugun, ertaga so'raladi
  for (const off of [-1, 0, 1]) {
    const url = `https://site.api.espn.com/apis/v2/scoreboard/header?sport=soccer&dates=${ymd(now + off * DAY)}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error(`ESPN ${r.status}`);
    for (const lg of (await r.json()).sports?.[0]?.leagues || []) {
      if (!LEAGUES.test(lg.slug || '')) continue;
      for (const ev of lg.events || []) {
        const c = ev.competitors || [];
        const a = c.find(x => x.homeAway === 'home') || c[0], b = c.find(x => x.homeAway === 'away') || c[1];
        if (!a || !b || !ev.date) continue;
        byId.set(ev.id, { id: ev.id, start: Date.parse(ev.date), league: lg.shortName || lg.name, a: a.displayName || a.name, b: b.displayName || b.name });
      }
    }
  }
  const last = Math.floor((now + TZ) / DAY) + 1;   // ertangi kun oxirigacha
  return [...byId.values()].filter(m => m.start - BEFORE > now && Math.floor((m.start + TZ) / DAY) <= last)
    .sort((x, y) => x.start - y.start);
}

(async () => {
  const now = Date.now();
  const list = await matches(now);
  const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  const old = data.items || [];
  const fresh = list.map(m => ({
    id: `sport-${m.id}`,
    title: '⚽ Futbol boshlanyapti',
    body: `${m.a} — ${m.b} · ${hhmm(m.start)} · ${m.league}`,
    at: new Date(m.start - BEFORE).toISOString(),
    url: 'sport.html',
    created: new Date(now).toISOString(),
  }));
  const ids = new Set(fresh.map(n => n.id));
  // vaqti kelmagan eski sport xabarlari yangidan yoziladi (ko'chirilgan/bekor qilingan o'yin); 1 kundan eskisi o'chadi
  const keep = old.filter(n => !String(n.id).startsWith('sport-') || (!ids.has(n.id) && Date.parse(n.at) <= now && Date.parse(n.at) > now - DAY));
  const sig = a => JSON.stringify(a.filter(n => String(n.id).startsWith('sport-')).map(n => [n.id, n.at, n.body]).sort());
  const items = keep.concat(fresh);
  console.log(`Futbol: ${fresh.length} ta o'yin`);
  for (const n of fresh) console.log(' ', new Date(Date.parse(n.at) + TZ).toISOString().slice(0, 16).replace('T', ' '), '|', n.body);
  if (sig(items) !== sig(old) && !process.argv.includes('--dry')) {
    fs.writeFileSync(FILE, JSON.stringify({ updated: new Date().toISOString(), items }, null, 2) + '\n');
  }
})().catch(e => { console.error('sport-notify:', e.message); process.exit(1); });
