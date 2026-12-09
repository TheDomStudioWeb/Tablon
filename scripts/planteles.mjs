/* Carga los planteles de los clubes de la Liga Profesional desde API-Football
   y los guarda en Firestore (fantasia/jugadores) con puesto y precio inicial.
   Corre en GitHub Actions ("Cargar planteles de Fantasía"). Usa ~31 pedidos a la API. */
import crypto from 'node:crypto';
import '../worker/shim.js';
import '../data.js';
import '../fantasia.js';
import { matchClub, norm } from '../worker/worker.js';

const D = globalThis.TABLON_DATA, F = globalThis.TABLON_FANT;
const KEY = process.env.API_FOOTBALL_KEY, PROY = process.env.FB_PROJECT_ID || 'tablon-app';
const clubes = Object.values(D.comps.LPF.zonas).flat().filter(t => !/^as\d|^asc/.test(t.id) && !/ascendido/i.test(t.n));
const dormir = ms => new Promise(r => setTimeout(r, ms));
let pedidos = 0;
async function api(p) {
  pedidos++; await dormir(6500); // plan gratis: 10 pedidos por minuto
  const r = await fetch('https://v3.football.api-sports.io' + p, { headers: { 'x-apisports-key': KEY } });
  const j = await r.json(); if (j.errors && Object.keys(j.errors).length) throw new Error(p + ': ' + JSON.stringify(j.errors));
  return j.response || [];
}

// Firestore con la cuenta de servicio
const b64 = b => Buffer.from(b).toString('base64url');
async function token() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })), c = b64(JSON.stringify({ iss: process.env.SA_CLIENT_EMAIL, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const key = process.env.SA_PRIVATE_KEY.replace(/\\n/g, '\n');
  const sig = crypto.createSign('RSA-SHA256').update(h + '.' + c).sign(key).toString('base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=' + h + '.' + c + '.' + sig });
  const j = await r.json(); if (!j.access_token) throw new Error('OAuth ' + JSON.stringify(j)); return j.access_token;
}
const enc = v => v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } };

// 1) Equipos argentinos de la API -> clubes de Tablón
const equipos = await api('/teams?country=Argentina');
const malos = /\b(ii|reserve|reserva|women|femenino|w|u\d\d)\b/i;
const mapa = {};
for (const t of clubes) {
  const cands = equipos.filter(e => !e.team.national && !malos.test(e.team.name) && matchClub(e.team.name, clubes) === t.id)
    .sort((a, b) => a.team.name.length - b.team.name.length);
  if (cands[0]) mapa[t.id] = cands[0].team.id; else console.log('SIN EQUIPO EN LA API:', t.n);
}
console.log('Clubes encontrados:', Object.keys(mapa).length, 'de', clubes.length);

// 2) Planteles
const J = {}, porClub = {};
for (const t of clubes) {
  if (!mapa[t.id]) continue;
  const sq = await api('/players/squads?team=' + mapa[t.id]);
  const pls = (sq[0] && sq[0].players) || [];
  porClub[t.id] = pls.length;
  for (const p of pls) {
    const pos = F.puesto(p.position);
    J[p.id] = [p.name, t.id, pos, F.precioInicial(pos, t.r, p.age, p.number, p.id), p.number || 0, p.age || 0];
  }
  console.log(t.n.padEnd(32), pls.length, 'jugadores');
}
const precios = Object.values(J).map(x => x[3]).sort((a, b) => a - b);
console.log('Jugadores:', precios.length, '· precio mínimo', precios[0], '· mediana', precios[precios.length >> 1], '· máximo', precios[precios.length - 1]);

// 3) Guardar
const tok = await token();
const url = `https://firestore.googleapis.com/v1/projects/${PROY}/databases/(default)/documents/fantasia/jugadores`;
const doc = { t: Date.now(), equipos: mapa, j: J };
const r = await fetch(url, { method: 'PATCH', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(doc).map(([k, v]) => [k, enc(v)])) }) });
if (!r.ok) throw new Error('Firestore ' + r.status + ' ' + (await r.text()).slice(0, 300));
console.log('Guardado en fantasia/jugadores · pedidos a la API:', pedidos);
