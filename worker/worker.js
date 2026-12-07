/* Tablón — Worker de datos en vivo (Cloudflare Workers)
   Consulta API-Football solo mientras hay partidos en vivo y escribe el marcador,
   el minuto, los goles (con autor) y las tarjetas en Firestore, con la MISMA forma
   que la app ya lee: resultados/{comp}.m[idPartido] = {l,v,e,min,ev:[{t,q,m,j}]}.
   Así el hincha lo ve actualizarse sin que nadie cargue nada a mano.
   Federal A queda fuera (la API lo cubre mal): ese sigue con carga manual.

   La clave de API y la cuenta de servicio viven como secretos del Worker, nunca en la app.
   Config por variables de entorno (ver wrangler.toml / README-WORKER.md). */

import CLUBES from './clubes.json' with { type: 'json' };

/* ---------- Emparejar nombres de la API con los clubes de Tablón ---------- */
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\b(club|atletico|atletic|at|ca|cd|fc|de|del|la|el|los|sportivo|asociacion|social|y|-)\b/g, ' ')
  .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

// Alias para los nombres que la API escribe distinto a Tablón. Ampliable: si el worker
// no reconoce un equipo, lo deja anotado en el log para sumar su alias acá.
const ALIAS = {
  'boca juniors': 'boca', 'river plate': 'river', 'racing club': 'racing',
  'velez sarsfield': 'velez', 'rosario central': 'rosario-central',
  'central cordoba santiago': 'central-cordoba', 'central cordoba de santiago del estero': 'central-cordoba',
  'argentinos juniors': 'argentinos', 'gimnasia esgrima la plata': 'gimnasia',
  'gimnasia y esgrima la plata': 'gimnasia', 'newells old boys': 'newells',
  'san lorenzo almagro': 'san-lorenzo', 'estudiantes l p': 'estudiantes',
  'defensa justicia': 'defensa', 'union santa fe': 'union', 'independiente rivadavia': 'ind-rivadavia',
  'instituto cordoba': 'instituto', 'talleres cordoba': 'talleres', 'godoy cruz antonio tomba': 'godoy-cruz',
  'atletico tucuman': 'atl-tucuman', 'san martin san juan': 'san-martin-sj'
};

const idxC = {}, idxN = {};
CLUBES.forEach(c => { idxC[norm(c.c)] = c.id; idxN[norm(c.n)] = c.id; });

export function matchClub(nombre, fixtureClubIds) {
  const k = norm(nombre);
  let id = ALIAS[k] || idxN[k] || idxC[norm(nombre).slice(0, 3)] || null;
  if (!id) { // por tokens: el nombre de la API contiene todas las palabras del club
    const toks = k.split(' ').filter(Boolean);
    for (const c of CLUBES) { const cn = norm(c.n).split(' ').filter(Boolean);
      if (cn.length && cn.every(t => toks.includes(t))) { id = c.id; break; } }
  }
  // si sabemos qué clubes están en el fixture de ese torneo, exigimos que pertenezca
  if (id && fixtureClubIds && !fixtureClubIds.has(id)) return null;
  return id;
}

/* ---------- Estado del partido: código de API-Football -> código de Tablón ---------- */
export function statusTablon(short) {
  if (['1H', '2H', 'HT', 'ET', 'BT', 'P', 'LIVE', 'INT'].includes(short)) return 'J'; // en juego
  if (['FT', 'AET', 'PEN'].includes(short)) return 'F'; // final
  if (['SUSP', 'PST', 'ABD', 'CANC', 'AWD', 'WO'].includes(short)) return 'S'; // suspendido
  return null; // NS (no empezó) u otro: no tocamos nada
}

/* ---------- Normalizar un partido de la API a la forma de Tablón ----------
   apiFx: objeto fixture de API-Football; eventos: /fixtures/events; homeApiId: id del local en la API. */
export function normalizarPartido(apiFx, eventos, homeApiId) {
  const e = statusTablon(apiFx.fixture.status.short);
  if (!e) return null;
  const r = { l: apiFx.goals.home ?? 0, v: apiFx.goals.away ?? 0, e };
  if (e === 'J') r.min = apiFx.fixture.status.elapsed ?? null;
  const ev = [];
  (eventos || []).forEach(x => {
    const q = x.team && x.team.id === homeApiId ? 'l' : 'v';
    const m = x.time && (x.time.elapsed != null) ? x.time.elapsed + (x.time.extra || 0) : null;
    const j = (x.player && x.player.name) || '';
    if (x.type === 'Goal' && x.detail !== 'Missed Penalty') ev.push({ t: 'g', q, m, j });
    else if (x.type === 'Card' && x.detail === 'Yellow Card') ev.push({ t: 'y', q, m, j });
    else if (x.type === 'Card' && x.detail === 'Red Card') ev.push({ t: 'r', q, m, j });
    else if (x.type === 'subst') { const o = { t: 'c', q, m, j }; if (x.assist && x.assist.name) o.js = x.assist.name; ev.push(o); } // en API-Football: player = entra, assist = sale
  });
  ev.sort((a, b) => (a.m == null ? 999 : a.m) - (b.m == null ? 999 : b.m));
  if (ev.length) r.ev = ev;
  return r;
}

/* ---------- Firestore REST: codificar / decodificar valores tipados ---------- */
function enc(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
  const fields = {}; for (const k in v) fields[k] = enc(v[k]); return { mapValue: { fields } };
}
function dec(v) {
  if (!v) return null;
  if ('nullValue' in v) return null;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return +v.integerValue;
  if ('doubleValue' in v) return v.doubleValue;
  if ('stringValue' in v) return v.stringValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(dec);
  if ('mapValue' in v) { const o = {}; const f = v.mapValue.fields || {}; for (const k in f) o[k] = dec(f[k]); return o; }
  return null;
}

/* ---------- OAuth con la cuenta de servicio (JWT RS256 firmado en el Worker) ---------- */
function b64url(buf) {
  let s = typeof buf === 'string' ? btoa(buf) : btoa(String.fromCharCode(...new Uint8Array(buf)));
  return s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function tokenGoogle(env) {
  const now = Math.floor(Date.now() / 1000);
  const claim = { iss: env.SA_CLIENT_EMAIL, scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 };
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify(claim));
  const pem = env.SA_PRIVATE_KEY.replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head + '.' + body));
  const jwt = head + '.' + body + '.' + b64url(sig);
  const res = await fetch('https://oauth2.googleapis.com/token', { method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=' + jwt });
  const j = await res.json(); if (!j.access_token) throw new Error('OAuth: ' + JSON.stringify(j));
  return j.access_token;
}
const FS = env => `https://firestore.googleapis.com/v1/projects/${env.FB_PROJECT_ID}/databases/(default)/documents`;
async function fsGet(env, tok, path) {
  const r = await fetch(`${FS(env)}/${path}`, { headers: { authorization: 'Bearer ' + tok } });
  if (r.status === 404) return null; if (!r.ok) throw new Error('fsGet ' + path + ': ' + r.status);
  const j = await r.json(); const o = {}; const f = (j.fields || {}); for (const k in f) o[k] = dec(f[k]); return o;
}
async function fsPatchM(env, tok, comp, m) {
  const url = `${FS(env)}/resultados/${comp}?updateMask.fieldPaths=m`;
  const r = await fetch(url, { method: 'PATCH', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' },
    body: JSON.stringify({ fields: { m: enc(m) } }) });
  if (!r.ok) throw new Error('fsPatch ' + comp + ': ' + r.status + ' ' + (await r.text()).slice(0, 200));
}

/* ---------- API-Football ---------- */
async function af(env, path) {
  const r = await fetch('https://v3.football.api-sports.io' + path, { headers: { 'x-apisports-key': env.API_FOOTBALL_KEY } });
  const j = await r.json(); return (j && j.response) || [];
}

/* ---------- Un ciclo: para cada torneo, mirar los partidos del día y volcarlos ----------
   Eficiente con la cuota gratis: UN pedido por torneo trae todos los partidos de hoy
   (en vivo y terminados). Solo pide los eventos de los que están en juego o recién
   terminaron; a los ya finalizados en Firestore no los vuelve a tocar. */
async function ciclo(env, log) {
  const comps = [['LPF', env.LEAGUE_LPF], ['PN', env.LEAGUE_PN]].filter(([, lg]) => lg);
  const tok = await tokenGoogle(env);
  const hoy = new Date().toISOString().slice(0, 10);
  for (const [comp, league] of comps) {
    const fx = await fsGet(env, tok, 'fixtures/' + comp); // fixture oficial cargado por el admin
    if (!fx || !Array.isArray(fx.fechas)) { log.push(`${comp}: sin fixture oficial, lo salto`); continue; }
    // ¿Hay alguna fecha programada para hoy? Si no, no gastamos ni un pedido de la API.
    if (!fx.fechas.some(f => String(f.d || '').slice(0, 10) === hoy)) { log.push(`${comp}: hoy no hay fecha`); continue; }
    const clubIds = new Set(); fx.fechas.forEach(f => (f.ps || []).forEach(p => { clubIds.add(p.h); clubIds.add(p.a); }));
    const buscarPartido = (h, a) => { for (const f of fx.fechas) for (const p of (f.ps || [])) if (p.h === h && p.a === a) return p.id; return null; };
    const delDia = await af(env, `/fixtures?league=${league}&season=${env.SEASON}&date=${hoy}`);
    if (!delDia.length) { log.push(`${comp}: hoy no hay partidos`); continue; }
    const doc = (await fsGet(env, tok, 'resultados/' + comp)) || {};
    const m = doc.m || {}; let cambios = 0;
    for (const v of delDia) {
      const e = statusTablon(v.fixture.status.short); if (!e) continue; // todavía no empezó
      const h = matchClub(v.teams.home.name, clubIds), a = matchClub(v.teams.away.name, clubIds);
      if (!h || !a) { log.push(`${comp}: no reconozco ${v.teams.home.name} vs ${v.teams.away.name}`); continue; }
      const pid = buscarPartido(h, a); if (!pid) continue;
      if (m[pid] && m[pid].e === 'F') continue; // ya finalizado: no gastamos otro pedido
      const eventos = await af(env, `/fixtures/events?fixture=${v.fixture.id}`);
      const r = normalizarPartido(v, eventos, v.teams.home.id); if (!r) continue;
      m[pid] = r; cambios++;
    }
    if (cambios) { await fsPatchM(env, tok, comp, m); log.push(`${comp}: ${cambios} partido(s) actualizado(s)`); }
  }
}

export default {
  async scheduled(event, env, ctx) { const log = []; try { await ciclo(env, log); } catch (e) { log.push('ERROR: ' + e.message); } console.log(log.join(' | ')); },
  // Endpoint manual de prueba: GET /?token=TEST_TOKEN corre un ciclo y devuelve el log.
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.searchParams.get('token') !== env.TEST_TOKEN) return new Response('no', { status: 401 });
    const log = []; try { await ciclo(env, log); } catch (e) { log.push('ERROR: ' + e.message); }
    return new Response(log.join('\n') || 'ok', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
};
