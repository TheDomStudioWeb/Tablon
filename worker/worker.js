/* Tablón — Worker de datos en vivo (Cloudflare Workers)
   Trae de API-Football el marcador, el minuto, los goles (con autor), las tarjetas y los penales,
   y los escribe en Firestore con la MISMA forma que la app ya lee:
   resultados/{torneo}.m[idPartido] = { l, v, e, min, p, ev:[{t,q,m,j}] }.

   Torneos: Liga Profesional, Primera Nacional, Copa Argentina, Libertadores, Sudamericana
   y Supercopas/Recopas. El Federal A queda con carga manual (la API lo cubre mal).

   Cómo ahorra cuota (plan gratis: 100 pedidos por día):
   1. Si un torneo no tiene partidos hoy según el fixture de Tablón, no pide nada.
   2. La primera vez del día pide UNA vez la lista de partidos de ese torneo y anota qué partido
      de la API corresponde a cada partido de Tablón (en Firestore, vivo/estado).
   3. Después, en cada vuelta, pide en UN solo pedido todos los partidos que están por empezar
      o en juego (hasta 20 por pedido, de todos los torneos juntos). Ese pedido ya trae los eventos.

   Los partidos de las copas se arman igual que en la app (cuadro, grupos, series de ida y vuelta).
   Si se cambia esa lógica en app.js, hay que cambiarla también acá (funciones partidos*).

   La clave de API y la cuenta de servicio viven como secretos del Worker, nunca en la app. */

import './shim.js';
import '../data.js';
import '../oficial.js';
import '../fantasia.js';
const D = globalThis.TABLON_DATA, FANT = globalThis.TABLON_FANT, OF = globalThis.TABLON_OFICIAL;

/* ---------- Clubes: los de las ligas y las copas de Tablón, más los que agregó el admin ---------- */
const BASE = {};
Object.values(D.comps).forEach(c => Object.values(c.zonas).flat().forEach(t => { BASE[t.id] = t; }));
Object.values(D.copas).forEach(k => (k.extras || []).forEach(t => { if (!BASE[t.id]) BASE[t.id] = t; }));

/* ---------- Emparejar nombres de la API con los clubes de Tablón ---------- */
export const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const VAC = new Set(['club', 'atletico', 'atletic', 'at', 'ca', 'cd', 'fc', 'sc', 'cf', 'de', 'del', 'la', 'el', 'los', 'las', 'y', 'sportivo', 'asociacion', 'social', 'deportivo', 'sport', 'esporte', 'clube']);
const toks = s => norm(String(s).replace(/\(.*\)/, '')).split(' ').filter(w => w.length > 1 && !VAC.has(w));

// Alias para los nombres que la API escribe distinto a Tablón (en minúscula y sin acentos).
// Si el log dice «no reconozco X», sumá acá el nombre de la API apuntando al id del club.
export const ALIAS = {
  'boca juniors': 'boca', 'river plate': 'river', 'racing club': 'racing', 'velez sarsfield': 'velez',
  'rosario central': 'central', 'central cordoba de santiago': 'central-cordoba', 'central cordoba santiago del estero': 'central-cordoba',
  'argentinos juniors': 'argentinos', 'gimnasia l p': 'gimnasia-lp', 'gimnasia la plata': 'gimnasia-lp', 'gimnasia y esgrima la plata': 'gimnasia-lp',
  'gimnasia mendoza': 'gimnasia-m', 'newells old boys': 'newells', 'san lorenzo': 'san-lorenzo', 'estudiantes l p': 'estudiantes',
  'estudiantes rio cuarto': 'estudiantes-rc', 'defensa y justicia': 'defensa', 'union santa fe': 'union', 'independiente rivadavia': 'ind-rivadavia',
  'instituto cordoba': 'instituto', 'talleres cordoba': 'talleres', 'godoy cruz': 'godoy-cruz', 'atletico tucuman': 'atl-tucuman', 'san martin san juan': 'san-martin-sj',
  // otros países (nombres habituales de API-Football)
  'atletico mg': 'atl-mineiro', 'atletico mineiro': 'atl-mineiro', 'rb bragantino': 'bragantino', 'red bull bragantino': 'bragantino', 'vasco da gama': 'vasco',
  'sao paulo': 'sao-paulo', 'atletico paranaense': 'athletico-pr', 'athletico paranaense': 'athletico-pr', 'independiente del valle': 'idv', 'ldu quito': 'ldu',
  'liga de quito': 'ldu', 'deportivo tachira': 'tachira', 'deportivo la guaira': 'la-guaira', 'montevideo city': 'mvd-city', 'montevideo city torque': 'mvd-city'
};

/* pool: lista de clubes posibles (solo los de ese torneo), así «Nacional» o «Universidad Católica» no se confunden de país */
export function matchClub(nombre, pool) {
  const k = norm(nombre);
  if (ALIAS[k] && pool.some(t => t.id === ALIAS[k])) return ALIAS[k];
  const ex = pool.find(t => norm(t.n) === k || norm(t.n.replace(/\(.*\)/, '')) === k);
  if (ex) return ex.id;
  const tk = toks(nombre); let best = null, bs = 0, empate = false;
  for (const t of pool) { const tt = toks(t.n), inter = tt.filter(w => tk.includes(w)).length; if (!inter) continue;
    const sc = inter / Math.max(tt.length, tk.length); if (sc > bs) { bs = sc; best = t.id; empate = false; } else if (sc === bs) empate = true; }
  return best && !empate ? best : null;
}

/* ---------- Estado del partido: código de API-Football -> código de Tablón ---------- */
export function statusTablon(short) {
  if (['1H', '2H', 'HT', 'ET', 'BT', 'P', 'LIVE', 'INT'].includes(short)) return 'J'; // en juego
  if (['FT', 'AET', 'PEN'].includes(short)) return 'F'; // final
  if (['SUSP', 'PST', 'ABD', 'CANC', 'AWD', 'WO'].includes(short)) return 'S'; // suspendido
  return null; // NS (no empezó) u otro: no tocamos nada
}

/* ---------- Normalizar un partido de la API a la forma de Tablón ----------
   rev = true si en Tablón el local es el visitante de la API (pasa en canchas neutrales). */
export function normalizarPartido(apiFx, rev) {
  const e = statusTablon(apiFx.fixture.status.short);
  if (!e) return null;
  let l = apiFx.goals.home ?? 0, v = apiFx.goals.away ?? 0;
  const r = { e };
  if (e === 'J') r.min = apiFx.fixture.status.elapsed ?? null;
  const pen = apiFx.score && apiFx.score.penalty;
  if (pen && pen.home != null && pen.away != null && pen.home !== pen.away) r.p = (pen.home > pen.away) !== !!rev ? 'l' : 'v';
  const homeId = apiFx.teams.home.id, ev = [];
  (apiFx.events || []).forEach(x => {
    let q = x.team && x.team.id === homeId ? 'l' : 'v'; if (rev) q = q === 'l' ? 'v' : 'l';
    if (x.comments === 'Penalty Shootout') return; // los penales de la definición no son goles del partido
    const m = x.time && (x.time.elapsed != null) ? x.time.elapsed + (x.time.extra || 0) : null;
    const j = (x.player && x.player.name) || '';
    if (x.type === 'Goal' && x.detail !== 'Missed Penalty') ev.push({ t: 'g', q, m, j });
    else if (x.type === 'Card' && x.detail === 'Yellow Card') ev.push({ t: 'y', q, m, j });
    else if (x.type === 'Card' && x.detail === 'Red Card') ev.push({ t: 'r', q, m, j });
    else if (x.type === 'subst') { const o = { t: 'c', q, m, j }; if (x.assist && x.assist.name) o.js = x.assist.name; ev.push(o); } // player = entra, assist = sale
  });
  ev.sort((a, b) => (a.m == null ? 999 : a.m) - (b.m == null ? 999 : b.m));
  if (ev.length) r.ev = ev;
  if (rev) [l, v] = [v, l];
  r.l = l; r.v = v;
  return r;
}

/* ---------- Partidos de cada torneo, con el mismo id que usa la app ---------- */
const sumarDias = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const gan1 = (h, a, r) => { if (!h || !a || !r || r.e !== 'F' || r.l == null) return null; if (r.l > r.v) return h; if (r.v > r.l) return a; return r.p === 'l' ? h : r.p === 'v' ? a : null; };
const ganSerie = (h, a, ri, rv) => { if (!h || !a || !ri || !rv || ri.e !== 'F' || rv.e !== 'F') return null;
  const gh = ri.l + rv.v, ga = ri.v + rv.l; return gh > ga ? h : ga > gh ? a : rv.p === 'l' ? a : rv.p === 'v' ? h : null; };
const RR4 = [[[0,1],[2,3]],[[2,0],[3,1]],[[0,3],[1,2]],[[1,0],[3,2]],[[0,2],[1,3]],[[3,0],[2,1]]];

// Ligas: fechas del fixture oficial; el partido puede caer cualquier día del fin de semana largo
export function partidosLiga(c, fx) {
  if (!fx || !Array.isArray(fx.fechas)) return [];
  return fx.fechas.flatMap(f => (f.ps || []).map(p => ({ id: p.id || `${c}-${f.n}-${p.h}-${p.a}`, h: p.h, a: p.a, d: f.desde || f.d || null, dias: f.desde ? 5 : 4 })));
}
// Copa Argentina: cuadro de 32 cruces; los ganadores avanzan. Se sigue en vivo solo si el partido tiene fecha cargada.
export function partidosCA(fx, R) {
  if (!fx || !fx.cuadro) return [];
  const out = [], meta = fx.meta || {}; let cur = fx.cuadro.map(([h, a]) => [h, a]);
  for (let r = 1; r <= 6 && cur.length; r++) {
    const ws = cur.map(([h, a], i) => { const id = `CA-${r}-${String(i + 1).padStart(2, '0')}`; if (h && a) out.push({ id, h, a, d: (meta[id] || {}).d || null, dias: 1 }); return gan1(h, a, R[id]); });
    cur = ws.length > 1 ? Array.from({ length: ws.length / 2 }, (_, i) => [ws[2 * i], ws[2 * i + 1]]) : [];
  }
  return out;
}
// Libertadores / Sudamericana
export function partidosConm(c, fx, R) {
  if (!fx) return [];
  const CP = D.copas[c], F = CP.fechas, meta = fx.meta || {}, out = [], W = {};
  const add = (id, h, a, d) => { if (h && a) out.push({ id, h, a, d: (meta[id] || {}).d || d, dias: 3 }); };
  const serie = (id, h, a, fI, fV) => { add(id + '-i', h, a, fI); add(id + '-v', a, h, fV); return ganSerie(h, a, R[id + '-i'], R[id + '-v']); };
  const ref = x => { const m = /^W:(.+)$/.exec(x || ''); return m ? (W[m[1]] || null) : (x || null); };
  CP.previas.forEach(([k]) => ((fx.previas || {})[k] || []).forEach(([x, y], i) => { W[`${k}-${i + 1}`] = serie(`${c}-${k}-${i + 1}`, ref(x), ref(y), F[k][0], F[k][1]); }));
  Object.entries(fx.grupos || {}).forEach(([g, ids]) => RR4.forEach((md, mi) => md.forEach(([x, y], j) => add(`${c}-G-${g}-${mi * 2 + j + 1}`, ids[x], ids[y], F.G[mi]))));
  if (CP.conPlayoffs) (fx.playoffs || []).forEach(([x, y], i) => { W['PO-' + (i + 1)] = serie(`${c}-PO-${i + 1}`, ref(x), ref(y), F.PO[0], F.PO[1]); });
  let prev = (fx.octavos || []).map(([x, y], i) => serie(`${c}-O-${i + 1}`, ref(x), ref(y), F.O[0], F.O[1]));
  if (prev.length === 8) {
    for (const [k, n] of [['Q', 4], ['S', 2]]) prev = Array.from({ length: n }, (_, i) => serie(`${c}-${k}-${i + 1}`, prev[2 * i], prev[2 * i + 1], F[k][0], F[k][1]));
    add(`${c}-F`, prev[0], prev[1], F.F[0]);
  }
  return out;
}
// Supercopas y Recopas
export function partidosAFA(fx, R) {
  fx = fx || {}; const out = [], meta = fx.meta || {}, set = fx.set || {}, W = {};
  const ref = x => { const m = /^W:(.+)$/.exec(x || ''); return m ? (W[m[1]] || null) : (x || null); };
  const d = (id, def) => (meta[id] || {}).d || def;
  for (const it of D.copas.AFA.items) {
    const id = 'AFA-' + it.id;
    if (it.tipo === 'final') { const h = ref(set[it.id + '.h'] || it.h), a = ref(set[it.id + '.a'] || it.a);
      if (h && a) out.push({ id, h, a, d: d(id, it.d), dias: 1 }); W[it.id] = gan1(h, a, R[id]); }
    if (it.tipo === 'serie') out.push({ id: id + '-i', h: it.h, a: it.a, d: d(id + '-i', it.d[0]), dias: 1 }, { id: id + '-v', h: it.a, a: it.h, d: d(id + '-v', it.d[1]), dias: 1 });
    if (it.tipo === 'tri') { const [A, B, C] = it.eq.map((x, i) => set[it.id + '.' + i] || x), m1 = id + '-1';
      out.push({ id: m1, h: A, a: B, d: d(m1, it.d), dias: 1 }); const w1 = gan1(A, B, R[m1]);
      if (w1) { const l1 = w1 === A ? B : A; out.push({ id: id + '-2', h: C, a: l1, d: d(id + '-2', it.d), dias: 1 }, { id: id + '-3', h: C, a: w1, d: d(id + '-3', it.d), dias: 1 }); } }
  }
  return out;
}
const enVentana = (p, hoy) => !!p.d && hoy >= p.d && hoy <= sumarDias(p.d, p.dias - 1);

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
async function fsSet(env, tok, path, obj, campos) {
  const mask = (campos || Object.keys(obj)).map(k => 'updateMask.fieldPaths=' + k).join('&');
  const fields = {}; for (const k in obj) fields[k] = enc(obj[k]);
  const r = await fetch(`${FS(env)}/${path}?${mask}`, { method: 'PATCH', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ fields }) });
  if (!r.ok) throw new Error('fsSet ' + path + ': ' + r.status + ' ' + (await r.text()).slice(0, 200));
}

/* ---------- API-Football ---------- */
async function af(env, path, cuenta) {
  cuenta.n++;
  const r = await fetch('https://v3.football.api-sports.io' + path, { headers: { 'x-apisports-key': env.API_FOOTBALL_KEY } });
  const j = await r.json();
  if (j && j.errors && Object.keys(j.errors).length) throw new Error('API-Football: ' + JSON.stringify(j.errors));
  return (j && j.response) || [];
}

/* ---------- Torneos que sigue el worker (los IDs de liga se configuran en wrangler.toml) ---------- */
function torneos(env) {
  const ids = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
  return [
    { c: 'LPF', ligas: ids(env.LEAGUE_LPF), arma: (fx) => partidosLiga('LPF', fx) },
    { c: 'PN',  ligas: ids(env.LEAGUE_PN),  arma: (fx) => partidosLiga('PN', fx) },
    { c: 'CA',  ligas: ids(env.LEAGUE_CA),  arma: partidosCA },
    { c: 'LIB', ligas: ids(env.LEAGUE_LIB), arma: (fx, R) => partidosConm('LIB', fx, R) },
    { c: 'SUD', ligas: ids(env.LEAGUE_SUD), arma: (fx, R) => partidosConm('SUD', fx, R) },
    { c: 'AFA', ligas: ids(env.LEAGUE_AFA), arma: partidosAFA }
  ].filter(t => t.ligas.length);
}

/* ---------- Un ciclo ---------- */
async function ciclo(env, log) {
  const cuenta = { n: 0 }, tok = await tokenGoogle(env);
  const ahora = Date.now(), hoy = new Date(ahora - 3 * 3600e3).toISOString().slice(0, 10); // día de Argentina (UTC-3)
  const temporada = hoy.slice(0, 4);
  let vivo = (await fsGet(env, tok, 'vivo/estado')) || {};
  if (vivo.fecha !== hoy) { // día nuevo: se arrastran los partidos de anoche que terminaron después de medianoche
    const sigue = {}, punt = {}; Object.entries(vivo.mapa || {}).forEach(([id, x]) => { if (x.ts * 1000 > ahora - 8 * 3600e3) { sigue[id] = x; if ((vivo.puntuado || {})[id]) punt[id] = 1; } });
    vivo = { fecha: hoy, mapa: sigue, mirado: {}, puntuado: punt }; }
  vivo.mapa = vivo.mapa || {}; vivo.mirado = vivo.mirado || {};
  const RES = {}, cambiosVivo = { n: 0 };

  // 1) Qué partidos de Tablón se juegan hoy y, si hace falta, su número de partido en la API
  for (const T of torneos(env)) {
    const fx = OF.fixture(T.c, await fsGet(env, tok, 'fixtures/' + T.c)); // lo oficial de la app + lo que cargó el admin
    const doc = (await fsGet(env, tok, 'resultados/' + T.c)) || {}; RES[T.c] = OF.resultados(T.c, doc.m);
    const ps = T.arma(fx, RES[T.c]), hoyPs = ps.filter(p => enVentana(p, hoy));
    if (!hoyPs.length) { log.push(`${T.c}: hoy no hay partidos`); continue; }
    const mapeados = new Set(Object.values(vivo.mapa).filter(x => x.c === T.c).map(x => x.pid));
    const faltan = hoyPs.filter(p => !mapeados.has(p.id) && (RES[T.c][p.id] || {}).e !== 'F');
    if (!faltan.length) continue;
    if (vivo.mirado[T.c] && ahora - vivo.mirado[T.c] < 2 * 3600e3) continue; // ya miramos hace poco
    const nuevos = {}; (fx && fx.equipos || []).forEach(t => { nuevos[t.id] = t; });
    const pool = [...new Set(ps.flatMap(p => [p.h, p.a]))].map(id => BASE[id] || nuevos[id] || { id, n: id });
    for (const lg of T.ligas) {
      const delDia = await af(env, `/fixtures?league=${lg}&season=${temporada}&date=${hoy}`, cuenta);
      for (const v of delDia) {
        const h = matchClub(v.teams.home.name, pool), a = matchClub(v.teams.away.name, pool);
        if (!h || !a) { log.push(`${T.c}: no reconozco ${v.teams.home.name} vs ${v.teams.away.name}`); continue; }
        let p = hoyPs.find(x => x.h === h && x.a === a), rev = false;
        if (!p) { p = hoyPs.find(x => x.h === a && x.a === h); rev = !!p; }
        if (!p) continue;
        vivo.mapa[String(v.fixture.id)] = { c: T.c, pid: p.id, rev, ts: v.fixture.timestamp };
      }
    }
    vivo.mirado[T.c] = ahora; cambiosVivo.n++;
    log.push(`${T.c}: ${hoyPs.length} partido(s) hoy`);
  }
  if (cambiosVivo.n) await fsSet(env, tok, 'vivo/estado', vivo);

  // 2) Un solo pedido (cada 20 partidos) para todos los que están por empezar o en juego
  const pend = Object.entries(vivo.mapa).filter(([, x]) => RES[x.c] && (RES[x.c][x.pid] || {}).e !== 'F' && x.ts * 1000 <= ahora + 10 * 60e3);
  const porComp = {};
  for (let i = 0; i < pend.length; i += 20) {
    const lote = pend.slice(i, i + 20), datos = await af(env, `/fixtures?ids=${lote.map(([id]) => id).join('-')}`, cuenta);
    for (const v of datos) {
      const x = vivo.mapa[String(v.fixture.id)]; if (!x) continue;
      const r = normalizarPartido(v, x.rev); if (!r) continue;
      RES[x.c][x.pid] = r; (porComp[x.c] = porComp[x.c] || []).push(x.pid);
    }
  }
  for (const [c, pids] of Object.entries(porComp)) { await fsSet(env, tok, 'resultados/' + c, { m: RES[c] }, ['m']); log.push(`${c}: ${pids.length} partido(s) actualizado(s)`); }

  // 3) Fútbol de Fantasía: cuando termina un partido de la Liga Profesional, puntaje de cada jugador
  vivo.puntuado = vivo.puntuado || {};
  const aPuntuar = Object.entries(vivo.mapa).filter(([id, x]) => x.c === 'LPF' && !vivo.puntuado[id] && (RES.LPF && RES.LPF[x.pid] || {}).e === 'F');
  if (aPuntuar.length) {
    const jug = (await fsGet(env, tok, 'fantasia/jugadores')) || { j: {} };
    for (const [id, x] of aPuntuar) {
      try {
        const n = +String(x.pid).split('-')[1]; if (!n) { vivo.puntuado[id] = 1; continue; }
        const eqs = await af(env, `/fixtures/players?fixture=${id}`, cuenta), pts = {}, precios = {};
        for (const eq of eqs) for (const pl of eq.players || []) {
          const st = FANT.deApi(pl), info = (jug.j || {})[pl.player.id];
          if (info) st.pos = info[2];
          if (!st.min) continue;
          const p = FANT.puntos(st);
          pts[pl.player.id] = [p, st.min, st.g, st.a, Math.round((st.nota || 0) * 10)];
          if (info) precios[pl.player.id] = FANT.nuevoPrecio(info[3], p);
        }
        const doc = (await fsGet(env, tok, 'fantasia/F' + n)) || {}; doc.p = Object.assign(doc.p || {}, pts); doc.partidos = Object.assign(doc.partidos || {}, { [x.pid]: 1 });
        await fsSet(env, tok, 'fantasia/F' + n, { p: doc.p, partidos: doc.partidos }, ['p', 'partidos']);
        if (Object.keys(precios).length) { Object.entries(precios).forEach(([pid, pr]) => { jug.j[pid][3] = pr; }); }
        vivo.puntuado[id] = 1; log.push(`Fantasía: fecha ${n}, ${Object.keys(pts).length} jugadores puntuados`);
      } catch (e) { log.push('Fantasía: ' + e.message); }
    }
    if (Object.keys(jug.j || {}).length) await fsSet(env, tok, 'fantasia/jugadores', { j: jug.j }, ['j']);
    await fsSet(env, tok, 'vivo/estado', vivo);
  }
  log.push(`Pedidos a la API en esta vuelta: ${cuenta.n}`);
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
