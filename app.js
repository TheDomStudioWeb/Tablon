/* Tablón · interfaz */
(function(){
const D = window.TABLON_DATA, M = window.MOTOR, S = window.STORE, LS = S.LS;
const PRO = Object.assign({ whatsapp: '5492613431216' }, window.TABLON_PRO || {});
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
const fmtN = n => n == null ? '—' : Number(n).toLocaleString('es-AR');
const HOY = new Date().toISOString().slice(0, 10);
const DIAS = ['dom','lun','mar','mié','jue','vie','sáb'];
const fmtF = iso => { if (!iso) return 'A confirmar'; const d = new Date(iso + 'T12:00:00'); return `${DIAS[d.getDay()]} ${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}`; };
const COMPS = ['LPF', 'PN', 'FA'];

const P = { comp: LS.get('comp', 'LPF'), fecha: {}, tabla: LS.get('tablaVista', {}), proy: false, dt: LS.get('dt', null), live: null, timer: null, vel: 1, admFecha: {}, verAviso: !LS.get('avisoOk', false) };
if (!COMPS.includes(P.comp)) P.comp = 'LPF';
const toast = (t, ms = 2600) => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), ms); };
S.toast = toast;

/* ===== Clubes y fixtures efectivos ===== */
const BASE = {}; COMPS.forEach(c => M.equipos(D.comps[c]).forEach(t => BASE[t.id] = t));
Object.values(D.copas || {}).forEach(k => (k.extras || []).forEach(t => { if (!BASE[t.id]) BASE[t.id] = t; }));
const club = id => BASE[id] || extra()[id] || { id, n: id || 'A definir', c: '?', r: 55, e: 'A definir' };
/* Nombre corto para filas angostas (fixture, Prode): el nombre de tribuna, no el oficial */
const CORTO = { 'Argentinos Juniors':'Argentinos', 'Atlético Tucumán':'Atl. Tucumán', 'Barracas Central':'Barracas', 'Boca Juniors':'Boca', 'River Plate':'River',
  'Central Córdoba (SdE)':'Central Córdoba', 'Defensa y Justicia':'Defensa', 'Deportivo Riestra':'Riestra', 'Estudiantes (LP)':'Estudiantes', 'Gimnasia y Esgrima (LP)':'Gimnasia LP',
  'Gimnasia y Esgrima (Mendoza)':'Gimnasia (Mza)', 'Independiente Rivadavia':'Ind. Rivadavia', "Newell's Old Boys":"Newell's", 'Vélez Sarsfield':'Vélez', 'Sarmiento (Junín)':'Sarmiento',
  'Racing Club':'Racing', 'San Lorenzo de Almagro':'San Lorenzo', 'Ferro Carril Oeste':'Ferro', 'Chacarita Juniors':'Chacarita', 'Gimnasia y Esgrima (Jujuy)':'Gimnasia (J)',
  'Defensores de Belgrano':'Defensores', 'Almirante Brown':'Alte. Brown', 'Atlético de Rafaela':'Rafaela', 'Agropecuario Argentino':'Agropecuario', 'Ferrocarril Midland':'Midland',
  'Juventud Unida Universitario':'Juventud Unida', 'A. C. San Martín (Mendoza)':'San Martín (Mza)',
  'San Martín (Formosa)':'San Martín (F)', 'Gimnasia y Esgrima (Chivilcoy)':'Gimnasia (Ch)', 'Sol de América (Formosa)':'Sol de América', 'Defensores de Belgrano (Villa Ramallo)':'Def. Belgrano (VR)',
  'Atenas (Río Cuarto)':'Atenas (RC)', 'Talleres (Remedios de Escalada)':'Talleres (RE)', 'Deportivo Camioneros':'Camioneros', 'Estudiantes (Río Cuarto)':'Estudiantes (RC)', 'Deportivo Madryn':'Madryn' };
const corto = t => t.ph ? t.n.replace(/\s*\(.*\)$/, '') : (CORTO[t.n] || t.n);
function extra() { const o = {}; COMPS.concat(['CA', 'LIB', 'SUD', 'AFA']).forEach(c => (S.fxOf[c]?.equipos || []).forEach(t => o[t.id] = t)); return o; }
const _cache = {};
function compE(c) {
  const base = D.comps[c], of = S.fxOf[c];
  if (!of || !of.zonas) return base;
  const k = 'comp' + c + (of.ts || 0); if (_cache[k]) return _cache[k];
  const zonas = {}; Object.entries(of.zonas).forEach(([z, ids]) => zonas[z] = ids.map(club));
  return _cache[k] = Object.assign({}, base, { zonas });
}
function fixture(c) {
  const of = S.fxOf[c], k = 'fx' + c + (of ? of.ts || 1 : 'prov');
  if (_cache[k]) return _cache[k];
  return _cache[k] = M.prepFixture(c, of ? JSON.parse(JSON.stringify(of)) : M.provisorio(D.comps[c]));
}
const equiposDe = c => M.equipos(compE(c));
const esClasico = p => (D.comps.LPF.clasicos || []).some(([a, b]) => (a === p.h && b === p.a) || (a === p.a && b === p.h));
function fechaActual(c) { const fx = fixture(c), R = S.res[c] || {};
  const f = fx.fechas.find(f => f.ps.some(p => !R[p.id] || R[p.id].e !== 'F')); return (f || fx.fechas[fx.fechas.length-1]).n; }
function buscarClub(q, pool) {
  const n = M.norm(q); if (!n) return null;
  const list = pool || Object.values(Object.assign({}, BASE, extra()));
  const unico = arr => arr.length === 1 ? arr[0] : null;   // si dos clubes coinciden (Nacional de Uruguay y Atlético Nacional), no adivina
  let hit = list.find(t => M.norm(t.n) === n || t.id === n.replace(/ /g, '-')) || unico(list.filter(t => M.norm(t.c) === n));
  if (hit) return hit;
  if (list.filter(t => M.norm(t.c) === n).length > 1) return null;
  const cand = list.filter(t => { const tn = M.norm(t.n); return tn.startsWith(n) || n.startsWith(tn) || n.split(' ').every(w => tn.split(' ').includes(w)); });
  if (cand.length === 1) return cand[0];
  let best = null, bs = 0; const qw = new Set(n.split(' '));
  let empate = false;
  list.forEach(t => { const tw = M.norm(t.n).split(' '); const inter = tw.filter(w => qw.has(w)).length; const sc = inter / Math.max(tw.length, qw.size); if (sc > bs) { bs = sc; best = t; empate = false; } else if (sc === bs && sc > 0) empate = true; });
  return bs >= .5 && !empate ? best : null;
}
function buscarPartido(id) {
  if (id.startsWith('AFA-')) { const K = cuadroAFA(), p = K.partidos.find(x => x.id === id); return p ? { c: 'AFA', p, f: p.d ? { d: p.d } : null, po: true } : null; }
  { const cc = id.split('-')[0]; if (esConm(cc)) { const L = cuadroConm(cc), todos = L.series.flatMap(x => [x.ida, x.vta]).concat(Object.values(L.grupos).flatMap(g => g.ps), [L.fin]);
    const p = todos.find(x => x.id === id); return p ? { c: cc, p, f: p.d ? { d: p.d } : null, po: true } : null; } }
  if (id.startsWith('CA-')) { for (const ps of cuadroCA().rondas) { const p = ps.find(x => x.id === id); if (p) return { c: 'CA', p, f: p.d ? { d: p.d } : null, po: true }; } return null; }
  const c = id.split('-')[0]; if (!COMPS.includes(c)) return null;
  for (const f of fixture(c).fechas) { const p = f.ps.find(x => x.id === id); if (p) return { c, p, f }; }
  const m = id.match(/^LPF-(AP|CL)-/); if (m) { const L = llaveLPF(m[1]); for (const k of ['O','C','S','F']) { const p = L[k].find(x => x.id === id); if (p) return { c, p, f: null, po: true }; } }
  return null;
}
function tablaLPF(fase, R) {
  R = R || S.res.LPF || {}; const eq = equiposDe('LPF'), fx = fixture('LPF');
  return fase === 'AP' ? M.tabla(eq, fx, R, { desde: 1, hasta: 15 }) : fase === 'CL' ? M.tabla(eq, fx, R, { desde: 16, hasta: 30 }) : M.tabla(eq, fx, R);
}
function llaveLPF(fase) { return M.llave('LPF', fase, tablaLPF(fase).slice(0, 16).map(x => x.id), S.res.LPF || {}); }

/* Íconos de línea (reemplazan emojis) */
const ICP = { info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', alerta:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
  cancha:'<rect x="2.5" y="5" width="19" height="14" rx="1"/><path d="M12 5v14"/><circle cx="12" cy="12" r="3"/><path d="M2.5 9h3v6h-3M21.5 9h-3v6h3"/>',
  diana:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', pizarra:'<rect x="3" y="4" width="18" height="13" rx="1"/><path d="M8 21l4-4 4 4"/><path d="M7 8l2 2M9 8l-2 2"/><circle cx="16" cy="12" r="1.6"/><path d="M9.5 11.5c2-2 4-2 5 0"/>',
  llave:'<path d="M14.5 6.5a4 4 0 1 0 3 3L21 6l-3-3-3.5 3.5z"/><path d="M11 13l-7 7"/>', grupo:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2 .8 3.2 2.6 3.8 5.5"/>',
  copa:'<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H3.5c0 3 1.5 5 4 5M17 6h3.5c0 3-1.5 5-4 5M12 14v4M8 21h8M9.5 18h5"/>', escudo:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  lista:'<path d="M9 6h12M9 12h12M9 18h12"/><path d="M4 6h.5M4 12h.5M4 18h.5"/>', calendario:'<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  telefono:'<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>', clasico:'<path d="M5 19l14-14M5 5l14 14"/><circle cx="12" cy="12" r="9"/>',
  bandera:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', reloj:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2.5h6"/>', prueba:'<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3"/><path d="M7 15h10"/>',
  balon:'<circle cx="12" cy="12" r="9"/><path d="M12 7.2l4.3 3.1-1.6 5h-5.4l-1.6-5z"/><path d="M12 7.2V4.5M8.7 15.3l-2.4 1.6M15.3 15.3l2.4 1.6"/>',
  cambio:'<path d="M7 7h11l-3-3M7 7l3 3M17 17H6l3 3M17 17l-3-3"/>',
  check:'<path d="M4 12.5l5 5L20 6.5"/>', usuario:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>', menu:'<path d="M4 7h16M4 12h16M4 17h10"/>' };
const ic = (n, sz = 20) => `<svg class="ic" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICP[n] || ''}</svg>`;
/* ===== Piezas ===== */
/* Centrado de escudos: recorta el margen vacío (transparente, o blanco si la imagen trae fondo blanco) y lo vuelve a centrar */
function cajaEscudo(im) { const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0); const d = cx.getImageData(0, 0, W, H).data;
  // Fondo = transparente o claro y sin color (blanco, gris claro) conectado con el borde: se recorre desde los bordes y se descarta
  const fondo = i => d[i + 3] < 24 || (d[i + 3] > 0 && Math.min(d[i], d[i + 1], d[i + 2]) > 200 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) < 28);
  const vis = new Uint8Array(W * H), pila = [];
  const push = (x, y) => { const k = y * W + x; if (vis[k]) return; if (!fondo(k * 4)) return; vis[k] = 1; pila.push(k); };
  for (let x = 0; x < W; x++) { push(x, 0); push(x, H - 1); } for (let y = 0; y < H; y++) { push(0, y); push(W - 1, y); }
  while (pila.length) { const k = pila.pop(), x = k % W, y = (k - x) / W; if (x > 0) push(x - 1, y); if (x < W - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < H - 1) push(x, y + 1); }
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x; if (!vis[k] && d[k * 4 + 3] >= 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  // Si casi todo era "fondo" (escudo blanco sobre transparente), se usa solo la transparencia
  if (x1 < 0 || (x1 - x0) * (y1 - y0) < W * H * 0.04) { x0 = W; y0 = H; x1 = -1; y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] >= 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  return x1 < 0 ? { x: 0, y: 0, w: W, h: H } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }; }
function encuadrar(im, L = 96) { const b = cajaEscudo(im), k = L / Math.max(b.w, b.h), w = Math.round(b.w * k), h = Math.round(b.h * k), cv = document.createElement('canvas'); cv.width = L; cv.height = L;
  const cx = cv.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(im, b.x, b.y, b.w, b.h, (L - w) / 2, (L - h) / 2, w, h);
  let u = cv.toDataURL('image/webp', .9); if (!u.startsWith('data:image/webp')) u = cv.toDataURL('image/png'); return u; }
const ESC_OK = new Map(); let escPend = 0, escTimer = null;
function escCentrado(raw) { if (!raw) return ''; const ok = ESC_OK.get(raw); if (ok) return ok === 1 ? raw : ok;
  if (!ESC_OK.has(raw + '#')) { ESC_OK.set(raw + '#', 1); escPend++; const im = new Image();
    im.onload = () => { try { ESC_OK.set(raw, encuadrar(im)); } catch (e) { ESC_OK.set(raw, 1); } fin(); }; im.onerror = () => { ESC_OK.set(raw, 1); fin(); }; im.src = raw; }
  function fin() { if (--escPend === 0) { clearTimeout(escTimer); escTimer = setTimeout(() => render(), 30); } }
  return raw; }
const escudo = id => S.escudosOn ? escCentrado(S.escudos.LPF?.[id] || S.escudos.PN?.[id] || S.escudos.FA?.[id] || S.escudos.CA?.[id] || S.escudos.LIB?.[id] || S.escudos.SUD?.[id] || '') : '';
/* Dónde se guarda el escudo de un club: en su liga si está en una; si no (B Metro, C, extranjeros), en la copa */
const compDeClub = id => COMPS.find(c => equiposDe(c).some(t => t.id === id)) || (club(id).pais ? 'LIB' : 'CA');
function badge(t, cls = '') { if (!t) return '';
  const e = escudo(t.id); if (e) return `<div class="badge esc ${cls}" aria-hidden="true"><img src="${e}" alt=""></div>`;
  const st = t.col ? `background:#111317;color:#fff;border:0;box-shadow:inset 0 0 0 2.5px ${t.col[0]},inset 0 0 0 4.5px ${t.col[1]}` : 'background:#1E2126;color:#A8A49A;border:1.5px dashed #5b5f66';
  return `<div class="badge ${cls}" style="${st}" aria-hidden="true"><span>${esc(t.c)}</span></div>`; }
function filaPartido(p, c, opt = {}) {
  const H = p.h || !p.hl ? club(p.h) : { n: p.hl, c: '?', ph: 1 }, A = p.a || !p.al ? club(p.a) : { n: p.al, c: '?', ph: 1 }, r = (S.res[c] || {})[p.id];
  const mid = r && r.l != null ? `<div class="score">${r.l} - ${r.v}</div>${r.e === 'J' ? `<div class="vivo">● EN VIVO${r.min != null ? " " + r.min + "'" : ''}</div>` : r.e === 'S' ? '<div class="tiny muted">SUSP.</div>' : r.p ? `<div class="tiny muted">pen. ${r.p === 'l' ? H.c : A.c}</div>` : ''}`
    : r && r.e === 'S' ? '<div class="tiny muted">SUSP.</div>' : `<div class="vs">VS</div><div class="tiny muted">${esc(p.t || '')}</div>`;
  const z = p.iz ? 'Interzonal · ' : opt.zona && c !== 'LPF' ? `Zona ${M.zonaDe(compE(c), p.h) || '?'} · ` : '';
  return `<div class="pt" data-go="partido/${esc(p.id)}"><div class="eq${H.ph ? ' tbd' : ''}">${badge(H)}<b>${esc(corto(H))}</b></div><div class="mid">${mid}</div><div class="eq v${A.ph ? ' tbd' : ''}">${badge(A)}<b>${esc(corto(A))}</b></div>
    <div class="meta">${z}${esClasico(p) && c === 'LPF' ? '<span class="tag au">CLÁSICO</span> ' : ''}${c === 'CA' || c === 'AFA' || esConm(c) ? esc([p.et || '', p.d ? fmtF(p.d) + (p.t ? ' ' + p.t : '') : '', p.s || (c === 'CA' || p.neutral ? 'Sede a confirmar' : H.e || '')].filter(Boolean).join(' · ')) : p.lc ? 'Localía a confirmar' : esc(p.s || H.e || '')}</div></div>`;
}
function avisoProv(c) {
  if (c === 'PN' && S.fxOf.PN?.fechas?.some(f => f.est)) return `<div class="aviso">${ic('info')}<div><b>Cruces oficiales.</b> El torneo arranca el fin de semana del 6 de febrero; las fechas siguientes son estimadas hasta que la AFA publique el calendario.</div></div>`;
  if (S.fxOf[c]) return '';
  return `<div class="aviso">${ic('alerta')}<div><b>Fixture provisorio.</b> Los equipos están confirmados. Las zonas, los cruces y las fechas son estimados hasta que los publique el Consejo Federal.</div></div>`;
}
const sel = (arr, v) => arr.map(([k, t]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(t)}</option>`).join('');
const optsEquipos = (v, excluir) => COMPS.map(c => `<optgroup label="${esc(D.comps[c].nombre)}">${equiposDe(c).filter(t => t.id !== excluir && !t.ph).map(t => `<option value="${t.id}"${t.id === v ? ' selected' : ''}>${esc(t.n)}</option>`).join('')}</optgroup>`).join('');
const firma = () => `<div class="firma">Tablón es una app no oficial: no está asociada a la AFA, la LPF ni a los clubes.<br>Desarrollado por The DOM Studio Web · WhatsApp 261-3431216 · thedomstudioweb@gmail.com</div>`;
const upsell = que => `<div class="card au"><h3 class="cz" style="color:var(--au)">Tablón Pro</h3><p class="small">${que} es parte de <b>Tablón Pro</b>. Con Tablón Pro jugás el Fútbol de Fantasía de Primera, la Campaña DT completa y creás grupos de Prode. Por mes o por toda la temporada.</p>
  <div class="row wrapf" style="margin-top:10px">${PRO.cobros ? '<button class="btn fill sm" data-go="cuenta">Comprar Tablón Pro</button>' : ''}<a class="btn ${PRO.cobros ? 'ghost' : 'fill'} sm" href="https://wa.me/${PRO.whatsapp}?text=${encodeURIComponent('Hola, quiero una clave de Tablón Pro')}" target="_blank" rel="noopener">Pedir mi clave</a><button class="btn sm" data-go="cuenta">Ya tengo clave</button></div></div>`;

const inicioPartido = (p, f) => { if (!f || !f.d) return null; const t = /^\d{1,2}:\d{2}$/.test(p.t || '') ? p.t.padStart(5, '0') : '00:00'; return new Date(f.d + 'T' + t + ':00-03:00'); };
/* Cuándo cierra: a la hora del partido o, si todavía no tiene hora, cuando arranca el fin de semana de la fecha */
const cierrePartido = (p, f) => inicioPartido(p, !p.t && f && f.desde ? { d: f.desde } : f);
const estimada = (c, f) => !S.fxOf[c] || !!(f && f.est);
const cerradoProde = (c, p, f) => { if ((S.res[c] || {})[p.id]) return true; const d = cierrePartido(p, f); if (!d) return false; return Date.now() > d.getTime() - (p.t ? 10 * 60000 : 0); };
function linkAgenda(p, f) { const H = club(p.h), A = club(p.a), d = inicioPartido(p, f); if (!d) return '';
  const z = n => String(n).padStart(2, '0'), ymd = x => x.getFullYear() + z(x.getMonth() + 1) + z(x.getDate());
  let dates; if (p.t) { const fin = new Date(d.getTime() + 2 * 3600000), hm = x => ymd(x) + 'T' + z(x.getHours()) + z(x.getMinutes()) + '00'; dates = hm(d) + '/' + hm(fin); }
  else { const sig = new Date(d.getTime() + 86400000); dates = ymd(d) + '/' + ymd(sig); }
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&ctz=America/Argentina/Buenos_Aires&text=' + encodeURIComponent(H.n + ' vs ' + A.n) + '&dates=' + dates + '&location=' + encodeURIComponent('Estadio ' + (p.s || H.e || '')) + '&details=' + encodeURIComponent('Agendado desde Tablón'); }
function proximoDe(id) { const out = []; COMPS.forEach(c => { if (!equiposDe(c).some(t => t.id === id)) return; const R = S.res[c] || {};
  fixture(c).fechas.forEach(f => f.ps.forEach(p => { if ((p.h === id || p.a === id) && !(R[p.id] && R[p.id].e === 'F')) out.push({ c, p, f }); })); }); return out[0] || null; }
const compDe = id => COMPS.find(c => equiposDe(c).some(t => t.id === id)) || 'LPF';

/* ===== Vistas ===== */
const V = {};
/* Vista de PC (desde 1024 px): menú al costado y secciones en columnas. En el celular, dos() y caja() devuelven todo en fila, como siempre. */
const PC = matchMedia('(min-width:1024px)');
const dos = (a, b, cls = '') => PC.matches ? `<div class="cols ${cls}"><div>${a}</div><div>${b}</div></div>` : a + b;
const caja = (cls, h) => PC.matches ? `<div class="${cls}">${h}</div>` : h;
PC.addEventListener('change', () => { cerrarSheet(); render(); });

V.inicio = () => {
  const c = P.comp, fx = fixture(c), n = fechaActual(c), f = fx.fechas.find(x => x.n === n);
  const tb = c === 'LPF' ? tablaLPF(n <= 15 ? 'AP' : 'CL') : M.tabla(compE(c).zonas[Object.keys(compE(c).zonas)[0]], fx, S.res[c] || {});
  const clasicos = c === 'LPF' ? f.ps.filter(esClasico) : [];
  const pend = f.ps.filter(p => !cerradoProde(c, p, f) && !S.prode[p.id]).length;
  return `${P.verAviso ? `<div class="aviso">${ic('info')}<div>${esc(D.notaProvisoria)} <button class="lock" data-act="avisoOk" style="text-decoration:underline">Entendido</button></div></div>` : ''}
  ${dos(`${miClubHTML()}
  <div class="atajos">
    <button class="atajo lleno" data-go="prode"><b>${pend || 'Listo'}</b><span>${pend ? (pend === 1 ? 'partido sin pronosticar' : 'partidos sin pronosticar') : 'Tu Prode de la fecha ' + n}</span></button>
    <button class="atajo linea" data-go="dt"><b>DT</b><span>Dirigí el partido vos</span></button>
  </div>
  <h2>Fecha ${n}</h2><p class="small muted" style="margin-top:-4px">Fin de semana del ${fmtF(f.d)}${estimada(c, f) ? ' (estimado)' : ''}</p>
  ${clasicos.length ? `<p class="mano" style="margin-top:10px">${clasicos.length > 1 ? '¡Fecha de clásicos!' : 'El clásico de la fecha'}</p>` : ''}
  <div class="card lp">${(clasicos.length ? clasicos.concat(f.ps.filter(p => !esClasico(p))) : f.ps).slice(0, 6).map(p => filaPartido(p, c, { zona: 1 })).join('')}
    ${f.ps.length > 6 ? `<button class="btn ghost block sm" style="margin-top:8px" data-go="fixture">Ver los ${f.ps.length} partidos</button>` : ''}</div>`, `
  <h2>Así están ${c === 'LPF' ? (n <= 15 ? 'en el Apertura' : 'en el Clausura') : 'las posiciones'}</h2>
  <div class="card">${tablaHTML(tb.slice(0, PC.matches ? 14 : 5), c, {})}<button class="btn ghost block sm" style="margin-top:8px" data-go="tablas">Tabla completa</button></div>
  ${PC.matches ? '' : `<div class="enlaces">
    <button data-go="fantasia">${ic('pizarra', 24)}<span class="sp"><b>Fútbol de Fantasía de Primera ${S.premium ? '' : '<span class="tag au">🔒 PRO</span>'}</b><small>Armá tu 11 con jugadores reales y sumá puntos.</small></span></button>
    <button data-go="campania">${ic('copa', 24)}<span class="sp"><b>Campaña DT ${S.premium ? '' : '<span class="tag au">🔒 PRO</span>'}</b><small>Llevá a tu club por todo el torneo.</small></span></button>
    <button data-go="clubes">${ic('escudo', 24)}<span class="sp"><b>Clubes</b><small>Apodos, fundación, estadios y su camino.</small></span></button>
    <button data-go="copas">${ic('copa', 24)}<span class="sp"><b>Copas 2027</b><small>Copa Argentina, Libertadores, Sudamericana y Supercopas.</small></span></button>
    <button data-go="canchas">${ic('cancha', 24)}<span class="sp"><b>Canchas</b><small>Sedes, capacidad y cómo llegar.</small></span></button>
  </div>`}`, 'ini')}
  ${firma()}`;
};
const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIAS_L = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const rayas = t => t && t.col ? `repeating-linear-gradient(90deg,${t.col[0]} 0 34px,${t.col[1]} 34px 68px)` : 'var(--panel2)';
const PIZARRA = `<svg viewBox="0 0 330 150" aria-hidden="true" fill="none" stroke="rgba(241,243,236,.55)" stroke-width="2" stroke-linecap="round"><path d="M8 8H322V142H8Z"/><path d="M165 8V142"/><circle cx="165" cy="75" r="26"/><path d="M8 40H52V110H8M322 40H278V110H322"/>
  <g stroke="#F1F3EC" stroke-width="2.5"><path d="M70 52l10 10M80 52l-10 10M70 92l10 10M80 92l-10 10M118 70l10 10M128 70l-10 10"/></g><g stroke="#F4E27A" stroke-width="2.5"><circle cx="236" cy="58" r="7"/><circle cx="236" cy="98" r="7"/><circle cx="202" cy="78" r="7"/></g>
  <path d="M130 70C150 40 180 36 196 66" stroke="#F4E27A" stroke-width="2.5" stroke-dasharray="6 6"/><path d="M190 58l8 9-11 3" stroke="#F4E27A" stroke-width="2.5"/></svg>`;
function miClubHTML() {
  const id = S.miClub;
  if (!id || !club(id).n) return `<section class="pizarra-hero" aria-label="Elegí tu club">${PIZARRA}
    <p class="mano" style="margin-top:10px">¿De qué cuadro sos?</p>
    <p class="small muted" style="margin:4px 0 10px">Elegilo y la app se pone su camiseta: su próximo partido, la cuenta regresiva y cómo viene en la tabla.</p>
    <label class="sr" for="selMiClub">Tu club</label><select id="selMiClub" data-ch="miClub"><option value="">Elegí tu club…</option>${COMPS.map(c => `<optgroup label="${esc(D.comps[c].nombre)}">${equiposDe(c).filter(t => !t.ph).map(t => `<option value="${t.id}">${esc(t.n)}</option>`).join('')}</optgroup>`).join('')}</select></section>`;
  const t = club(id), nx = proximoDe(id), c = compDe(id);
  const tb = c === 'LPF' ? tablaLPF('AN') : M.tabla(compE(c).zonas[M.zonaDe(compE(c), id)] || [], fixture(c), S.res[c] || {}), pos = tb.findIndex(x => x.id === id) + 1, row = tb[pos - 1] || {};
  let fecha = '', falta = '';
  const riv = nx ? club(nx.p.h === id ? nx.p.a : nx.p.h) : null, local = nx && nx.p.h === id;
  if (nx) { const d = inicioPartido(nx.p, nx.f);
    if (d) { fecha = `<div class="row" style="align-items:flex-end;gap:12px;margin-top:8px"><div class="num">${d.getDate()}</div><div style="padding-bottom:6px"><div class="mes">${MESES[d.getMonth()].toUpperCase()}</div><div class="small b">${DIAS_L[d.getDay()]}${nx.p.t ? ', ' + esc(nx.p.t) : ''}</div></div></div>`;
      const ms = d - Date.now(), dd = Math.max(0, Math.floor(ms / 86400000)), hh = Math.max(0, Math.floor(ms % 86400000 / 3600000));
      falta = ms > 0 ? `<div class="falta"><span>Faltan</span><div><b data-roll="${dd}">${dd}</b> <span>${dd === 1 ? 'día' : 'días'}</span></div><div><b data-roll="${hh}">${hh}</b> <span>h</span></div></div>` : '<div class="falta"><b class="vivo">HOY</b></div>'; } }
  const H = nx ? club(nx.p.h) : null, A = nx ? club(nx.p.a) : null;
  return `<section class="camiseta" style="background:${rayas(t)}" aria-label="Tu club"><div class="dorso">
    <div class="row"><span class="mano sp">Tu club${nx ? ' · Fecha ' + nx.f.n : ''}</span><button class="lock" data-act="cambiarClub" style="color:#fff;min-height:40px">Cambiar</button></div>
    ${nx ? `${fecha}<h1 data-go="partido/${nx.p.id}" style="cursor:pointer">${esc(corto(H).toUpperCase())} <span class="vs" style="font-size:20px">vs</span> ${esc(corto(A).toUpperCase())}</h1>
      <div class="small" style="color:#D5DCD7;margin-top:4px">${local ? 'De local' : 'De visitante'} en ${esc(nx.p.s || H.e || 'cancha a definir')}${!S.fxOf[nx.c] ? ' · fixture provisorio' : nx.p.lc ? ' · localía a confirmar' : nx.f.est ? ' · fecha estimada' : ''}</div>${falta}
      <div class="acc"><a class="btn sm fill" href="${linkAgenda(nx.p, nx.f)}" target="_blank" rel="noopener">${ic('calendario', 18)} Agendar</a><button class="btn sm" data-act="dtDesde" data-l="${nx.p.h}" data-v="${nx.p.a}" data-yo="${id}">${ic('pizarra', 18)} Dirigirlo</button><button class="btn sm" data-go="club/${id}">Ver club</button></div>`
      : `<h1>${esc(t.n.toUpperCase())}</h1><p class="small" style="color:#D5DCD7;margin-top:6px">Sin partidos pendientes.</p>`}
    <div class="small" style="margin-top:12px;color:#D5DCD7">${pos ? `${esc(corto(t))}: ${pos}.º, ${row.pts || 0} pts ` : ''}<span class="forma">${(row.ult || []).map(u => `<i class="${u}"></i>`).join('')}</span></div>
  </div></section>`;
}
V.fixture = () => {
  const c = P.comp, fx = fixture(c), n = P.fecha[c] || fechaActual(c), f = fx.fechas.find(x => x.n === n) || fx.fechas[0];
  const vista = P.tabla['fx' + c] || 'fechas';
  const tabs = c === 'LPF' ? `<div class="chips">${[['fechas','Fechas'],['AP','Playoffs Apertura'],['CL','Playoffs Clausura']].map(([k, t]) => `<button class="chip ${vista === k ? 'on' : ''}" data-act="vista" data-k="fx${c}" data-v="${k}">${t}</button>`).join('')}</div>` : '';
  if (c === 'LPF' && vista !== 'fechas') return tabs + llaveHTML(vista);
  return `${tabs}${avisoProv(c)}
  <div class="fechabar"><button class="icbtn" data-act="fecha" data-d="-1" aria-label="Fecha anterior">‹</button>
    <div class="t"><div class="cz b" style="font-size:17px">Fecha ${f.n}</div><div class="small muted">${fmtF(f.d)}${estimada(c, f) ? ' · estimada' : ''}${c === 'LPF' ? ' · ' + (f.n <= 15 ? 'Apertura' : 'Clausura') : ''}</div></div>
    <button class="icbtn" data-act="fecha" data-d="1" aria-label="Fecha siguiente">›</button></div>
  <div class="chips">${fx.fechas.map(x => `<button class="chip ${x.n === f.n ? 'on' : ''}" data-act="irFecha" data-n="${x.n}">${x.n}</button>`).join('')}</div>
  ${f.ps.some(p => p.iz) ? '<div class="aviso">' + ic('clasico') + '<div><b>Fecha interzonal.</b> Cada equipo juega contra uno de la otra zona. Donde dice «localía a confirmar», el sorteo todavía no informó quién es local.</div></div>' : ''}
  <div class="card lp">${f.ps.map(p => filaPartido(p, c, { zona: 1 })).join('')}</div>`;
};

function llaveHTML(fase) {
  const L = llaveLPF(fase), R = S.res.LPF || {};
  const box = p => { const r = R[p.id], H = p.h ? club(p.h) : null, A = p.a ? club(p.a) : null;
    const go = p.h && p.a ? `data-go="partido/${p.id}"` : '';
    return `<div class="lm" ${go}><div class="${p.w && p.w === p.h ? 'w' : ''}"><span>${H ? esc(H.n) : 'A definir'}</span><b>${r && r.l != null ? r.l : ''}</b></div>
      <div class="${p.w && p.w === p.a ? 'w' : ''}"><span>${A ? esc(A.n) : 'A definir'}</span><b>${r && r.v != null ? r.v : ''}</b></div>${r && r.p ? '<div class="tiny muted">definió por penales</div>' : ''}</div>`; };
  const fin = fase === 'AP' ? 15 : 30, jugadas = fixture('LPF').fechas.filter(f => f.n <= fin && f.n > fin - 15).every(f => f.ps.every(p => (R[p.id] || {}).e === 'F'));
  return `<div class="aviso">${ic('bandera')}<div>${jugadas ? 'Llave definida por la tabla final.' : '<b>Si terminara hoy:</b> la llave se arma con los 16 primeros de la tabla actual.'} Partido único, local el mejor ubicado; si empatan, penales.</div></div>
  <div class="llave">${[['O','Octavos'],['C','Cuartos'],['S','Semis'],['F','Final']].map(([k, t]) => `<div class="rd"><div class="tiny muted b c">${t.toUpperCase()}</div>${L[k].map(box).join('')}</div>`).join('')}</div>
  ${L.campeon ? `<div class="hero c"><div class="kick">Campeón del ${fase === 'AP' ? 'Apertura' : 'Clausura'}</div><div class="row" style="justify-content:center;margin-top:8px">${badge(club(L.campeon), 'lg')}<h2>${esc(club(L.campeon).n)}</h2></div></div>` : ''}`;
}

const sinJugar = c => !Object.values(S.res[c] || {}).some(r => r && r.l != null);
function tablaHTML(rows, c, opt) {
  const cut = opt.cut || 0, desc = opt.desc || 0, n = opt.total || rows.length, inicio = opt.inicio || 0;
  return `<table class="tb"><thead><tr><th>#</th><th style="text-align:left">Equipo</th><th>PJ</th><th class="hide-s">G</th><th class="hide-s">E</th><th class="hide-s">P</th><th>DG</th><th>PTS</th><th class="hide-s">Forma</th></tr></thead><tbody>
  ${rows.map((x, i) => { const t = club(x.id), pos = i + 1 + inicio;
    const cls = [cut && pos === cut ? 'cut' : '', desc && pos > n - desc ? 'desc' : ''].join(' ');
    return `<tr class="${cls}${t.ph ? ' tbd' : ''}" data-go="club/${t.id}"><td><span class="pos">${pos}</span></td><td class="n"><div>${badge(t)}<span>${esc(t.ph ? corto(t) : t.n)}</span></div></td><td>${x.pj}</td><td class="hide-s">${x.g}</td><td class="hide-s">${x.e}</td><td class="hide-s">${x.p}</td><td>${x.dg > 0 ? '+' : ''}${x.dg}</td><td class="pts">${x.pts}</td>
    <td class="hide-s"><span class="forma">${x.ult.map(u => `<i class="${u}"></i>`).join('')}</span></td></tr>`; }).join('')}</tbody></table>`;
}
/* En PC la tabla larga va partida en dos, una al lado de la otra, para verla entera sin bajar */
function tablaPartida(rows, c, opt, k, tits) {
  if (!PC.matches) return `<div class="card">${tablaHTML(rows, c, opt)}</div>`;
  const o = Object.assign({ total: rows.length }, opt), t = i => tits ? `<p class="mano">${tits[i]}</p>` : '';
  return `<div class="par"><div class="card">${t(0)}${tablaHTML(rows.slice(0, k), c, o)}</div><div class="card">${t(1)}${tablaHTML(rows.slice(k), c, Object.assign({}, o, { inicio: k }))}</div></div>`;
}
function proyeccion(c) {
  const R = Object.assign({}, S.res[c] || {}), k = 'proy' + c + JSON.stringify(R).length + (S.fxOf[c]?.ts || '');
  if (_cache[k]) return _cache[k];
  fixture(c).fechas.forEach(f => f.ps.forEach(p => { if (!R[p.id] || R[p.id].e !== 'F') { const r = M.simRapido(club(p.h), club(p.a), M.hash(p.id)); R[p.id] = { l: r.l, v: r.v, e: 'F' }; } }));
  return _cache[k] = R;
}
V.tablas = () => {
  const c = P.comp, comp = compE(c), fx = fixture(c), R = P.proy ? proyeccion(c) : (S.res[c] || {});
  const zonas = Object.keys(comp.zonas);
  const opciones = (c === 'LPF' ? [['AP','Apertura'],['CL','Clausura'],['AN','Tabla Anual'],['PR','Promedios']] : c === 'PN' ? zonas.map(z => [z, 'Zona ' + z]).concat([['ASC','Ascensos']]) : zonas.map(z => [z, 'Zona ' + z])).concat([['GOL','Goleadores']]);
  let v = P.tabla['tb' + c]; if (!opciones.some(o => o[0] === v)) v = opciones[0][0];
  let cuerpo = '';
  if (v === 'GOL') {
    const rows = M.goleadores(fx, R);
    cuerpo = !rows.length
      ? `<div class="card"><h3>Goleadores</h3><p class="small muted">Todavía no hay goles con autor cargados. El administrador los va cargando en cada partido, en «Minuto a minuto».</p></div>`
      : `<div class="card"><table class="tb"><thead><tr><th>#</th><th style="text-align:left">Jugador</th><th style="text-align:left">Club</th><th>Goles</th></tr></thead><tbody>${rows.map((x, i) => `<tr data-go="club/${x.cid}"><td><span class="pos">${i + 1}</span></td><td class="n"><span>${esc(x.j)}</span></td><td class="n"><div>${badge(club(x.cid))}<span>${esc(club(x.cid).c)}</span></div></td><td class="pts">${x.g}</td></tr>`).join('')}</tbody></table></div>
       <p class="small muted">Se arma con los goles que el administrador carga en el minuto a minuto de cada partido.</p>`;
  } else if (c === 'LPF' && v === 'PR') {
    const base = S.promedios.LPF, rows = M.promedios(equiposDe('LPF'), base, tablaLPF('AN', R)), ult = rows.filter(x => x.pj).length - 1, partes = PC.matches ? [0, 15] : [0];
    cuerpo = !base ? `<div class="card"><h3>Tabla de promedios</h3><p class="small muted">Todavía no está cargada la base de las temporadas anteriores. ${S.admin ? 'Cargala desde el Panel de administración (sección «Promedios»).' : 'Aparece cuando el administrador la cargue.'}</p></div>` :
    `${PC.matches ? '<div class="par">' : ''}${partes.map((ini, z) => `<div class="card"><table class="tb"><thead><tr><th>#</th><th style="text-align:left">Equipo</th><th>PTS</th><th>PJ</th><th>PROM</th></tr></thead><tbody>${rows.slice(ini, partes[z + 1]).map((x, j) => { const i = ini + j, t = club(x.id);
      return `<tr class="${i === ult ? 'desc' : ''}" data-go="club/${t.id}"><td><span class="pos">${i + 1}</span></td><td class="n"><div>${badge(t)}<span>${esc(t.n)}</span></div></td><td>${x.pts}</td><td>${x.pj}</td><td class="pts">${x.pj ? x.prom.toFixed(3) : '–'}${x.nuevo ? '*' : ''}</td></tr>`; }).join('')}</tbody></table></div>`).join('')}${PC.matches ? '</div>' : ''}
     <p class="small muted">Puntos de 2025, 2026 y 2027, divididos por los partidos jugados. El último desciende. * Recién ascendido: cuenta solo 2027. Gimnasia de Mendoza ascendió para 2026 y no suma 2025.</p>`;
  } else if (c === 'LPF') {
    const rows = tablaLPF(v, R);
    cuerpo = `${v === 'AN' ? tablaPartida(rows, c, { desc: 1 }, 15) : tablaPartida(rows, c, { cut: 16 }, 16, ['Juegan los playoffs', 'Quedan afuera'])}
     <p class="small muted">${v === 'AN' ? 'El 1.º es Campeón de Liga y clasifica a la Libertadores. El último de la Tabla Anual desciende (el otro descenso es por promedios).' : 'La línea dorada marca a los 16 que juegan los playoffs.'}</p>`;
  } else if (v === 'ASC') {
    const [za, zb] = zonas.map(z => M.tabla(comp.zonas[z], fx, R));
    cuerpo = za[0].pj === 0 && zb[0].pj === 0 && !P.proy ? `<div class="card"><h3>Ascensos</h3><p class="small muted">Se van a ver acá cuando empiece el torneo. Mientras tanto, tocá «¿Y si se juega todo?» para ver una proyección.</p></div>` : `<div class="card"><h3>Final por el 1.er ascenso</h3><div class="row" style="justify-content:space-around;margin-top:8px">${[za[0], zb[0]].map(x => `<div class="c">${badge(club(x.id), 'lg')}<div class="small b" style="margin-top:6px">${esc(club(x.id).n)}</div><div class="tiny muted">1.º de su zona</div></div>`).join('<div class="cz">VS</div>')}</div></div>
      <div class="card"><h3>Reducido por el 2.º ascenso</h3><p class="small muted">Del 2.º al 8.º de cada zona, más el perdedor de la final.</p>
      <div class="grid2" style="margin-top:8px">${[za, zb].map((t, i) => `<div><div class="tiny muted b">ZONA ${zonas[i]}</div>${t.slice(1, 8).map((x, j) => `<div class="row small" style="padding:4px 0">${j + 2}. ${badge(club(x.id))} ${esc(club(x.id).n)}</div>`).join('')}</div>`).join('')}</div></div>`;
  } else {
    const zona = z => `<div class="card">${PC.matches ? `<h3>Zona ${esc(z)}</h3>` : ''}${tablaHTML(M.tabla(comp.zonas[z], fx, R), c, c === 'PN' ? { cut: 8, desc: 2 } : {})}</div>`;
    cuerpo = `${PC.matches ? caja('par', zonas.map(zona).join('')) : zona(v)}<p class="small muted">${c === 'PN' ? 'El 1.º juega la final por el ascenso. Del 2.º al 8.º, al Reducido. Los 2 últimos descienden.' : esc(D.comps.FA.formato)}</p>`;
  }
  // En PC se ven todas las zonas juntas: una sola pastilla «Zonas» en lugar de una por zona
  const pas = PC.matches && c !== 'LPF' ? [[zonas.includes(v) ? v : zonas[0], 'Zonas']].concat(opciones.filter(o => !zonas.includes(o[0]))) : opciones;
  return `<div class="chips">${pas.map(([k, t]) => `<button class="chip ${k === v ? 'on' : ''}" data-act="vista" data-k="tb${c}" data-v="${k}">${t}</button>`).join('')}</div>
  <div class="row" style="justify-content:space-between;margin:4px 0 6px"><span class="small muted">${P.proy ? '<span class="tag cy">PROYECCIÓN</span> resultados simulados de lo que falta' : 'Resultados reales cargados'}</span>
  <button class="btn sm ${P.proy ? 'fill' : ''}" data-act="proy">${P.proy ? 'Ver la real' : '¿Y si se juega todo?'}</button></div>${sinJugar(c) && !P.proy && v !== 'PR' && v !== 'ASC' && v !== 'GOL' ? `<div class="aviso">${ic('reloj')}<div>Todavía no se jugó ninguna fecha: la tabla arranca con la Fecha 1${D.comps[c].inicio ? ' (' + fmtF(D.comps[c].inicio) + ')' : ''}. Mientras tanto, tocá «¿Y si se juega todo?» para ver cómo podría terminar.</div></div>` : ''}${cuerpo}`;
};

function lineaEventos(p, r) {
  if (!r || !Array.isArray(r.ev) || !r.ev.length) return '';
  const H = club(p.h), A = club(p.a);
  const nombre = e => e.t === 'c'
    ? `${esc(e.j || 'Entra')}${e.js ? ' <span class="evsale">por ' + esc(e.js) + '</span>' : ''}`
    : esc(e.j || (e.t === 'g' ? 'Gol' : e.t === 'y' ? 'Amarilla' : 'Roja'));
  const marca = e => e.t === 'g' ? ic('balon', 18) : e.t === 'c' ? ic('cambio', 18) : `<span class="tarj ${e.t === 'y' ? 'am' : 'ro'}" title="${e.t === 'y' ? 'Amarilla' : 'Roja'}"></span>`;
  const min = e => e.m != null ? `<span class="evm">${e.m}'</span>` : '';
  const filas = r.ev.map(e => e.q === 'l'
    ? `<div class="evrow"><div class="evc l">${min(e)}${marca(e)}<span>${nombre(e)}</span></div><div></div></div>`
    : `<div class="evrow"><div></div><div class="evc v"><span>${nombre(e)}</span>${marca(e)}${min(e)}</div></div>`).join('');
  return `<div class="card"><h3>Minuto a minuto</h3><div class="eventos"><div class="evcab"><span>${esc(H.c)}</span><span>${esc(A.c)}</span></div>${filas}</div></div>`;
}

V.partido = id => {
  const hit = buscarPartido(id); if (!hit) return '<div class="empty">No encontré ese partido.</div>';
  const { c, p, f } = hit, H = club(p.h), A = club(p.a), r = (S.res[c] || {})[p.id], comp = D.comps[c] || D.copas[c], copa = c === 'CA' || c === 'AFA' || esConm(c), neutral = c === 'CA' || !!p.neutral;
  const est = neutral ? (p.s || 'Sede a confirmar') : (p.s || H.e), ciudad = neutral ? (p.ci || '') : (H.ci || '');
  const ult = id2 => { if (copa) return []; const out = []; fixture(c).fechas.forEach(ff => ff.ps.forEach(q => { const rr = (S.res[c] || {})[q.id]; if ((q.h === id2 || q.a === id2) && rr && rr.e === 'F') out.push(rr.l === rr.v ? 'E' : (rr.l > rr.v) === (q.h === id2) ? 'G' : 'P'); })); return out.slice(-5); };
  const pick = S.prode[p.id];
  const cerrado = f ? cerradoProde(c, p, f) : !!r;
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Estadio ' + est + ' ' + ciudad)}`;
  return `<button class="btn ghost sm" data-act="atras" style="margin-top:12px">‹ Volver</button>
  <div class="hero"><div class="kick c">${esc(comp.nombre)} · ${copa ? esc(c === 'CA' ? rondaNombre(p.ronda) : p.et || '') : hit.po ? 'Playoffs' : 'Fecha ' + f.n}${esClasico(p) && c === 'LPF' ? ' · CLÁSICO' : ''}</div>
    <div class="marcador" style="margin-top:14px"><div data-go="club/${H.id}">${badge(H, 'lg')}<div class="nm">${esc(H.n)}</div></div>
      <div>${r && r.l != null ? `<div class="g">${r.l} - ${r.v}</div>` : '<div class="cz" style="font-size:22px;color:var(--mu)">VS</div>'}
      <div class="tiny muted b" style="margin-top:6px">${!r ? (f ? fmtF(f.d) + (p.t ? ' · ' + esc(p.t) : '') : 'A confirmar') : r.e === 'J' ? `<span class="vivo">● EN VIVO${r.min != null ? " " + r.min + "'" : ''}</span>` : r.e === 'S' ? 'SUSPENDIDO' : 'FINAL'}${r && r.p ? ' · ganó por penales ' + esc(r.p === 'l' ? H.n : A.n) : ''}</div></div>
      <div data-go="club/${A.id}">${badge(A, 'lg')}<div class="nm">${esc(A.n)}</div></div></div></div>
  ${dos(`${p.serie ? serieCard(p) : ''}
  ${lineaEventos(p, r)}
  ${COMPS.includes(c) && !S.fxOf[c] ? '<div class="aviso">' + ic('alerta') + '<div>Cruce y fecha provisorios hasta el sorteo oficial.</div></div>' : p.lc ? '<div class="aviso">' + ic('info') + '<div>Cruce oficial. Falta que la AFA confirme quién es local.</div></div>' : ''}
  <div class="card"><h3>La cancha</h3><div class="b">${esc(est || 'A definir')}</div><div class="small muted">${neutral ? 'Cancha neutral' + (ciudad ? ' · ' + esc(ciudad) : '') : esc(ciudad) + (H.pr ? ', ' + esc(H.pr) : '') + (H.cap && !p.s ? ' · capacidad ' + fmtN(H.cap) : '')}</div>
    <div class="row wrapf" style="margin-top:10px">${est && est !== 'A definir' ? `<a class="btn sm ghost" href="${maps}" target="_blank" rel="noopener">Cómo llegar</a>` : ''}${f && !r ? `<a class="btn sm ghost" href="${linkAgenda(p, f)}" target="_blank" rel="noopener">${ic('calendario', 18)} Agendar</a>` : ''}</div></div>
  <div class="grid2">${[H, A].map(t => `<div class="card"><div class="row">${badge(t)}<b class="small">${esc(t.n)}</b></div><div class="small muted" style="margin-top:6px">${t.a ? esc(t.a) + '<br>' : ''}${t.f ? 'Fundado en ' + t.f + '<br>' : ''}Últimos: <span class="forma">${ult(t.id).map(u => `<i class="${u}"></i>`).join('') || '—'}</span></div></div>`).join('')}</div>`, `
  ${!hit.po ? `<div class="card"><h3>Tu Prode</h3>${cerrado ? `<div class="small muted">Cerrado. ${pick ? `Pusiste ${pick[0]} - ${pick[1]}` : 'No pronosticaste este partido.'}${pick && r && r.e === 'F' ? ` · <b>${M.puntosProde(pick, r)} pts</b>` : ''}</div>` : stepperProde(p)}</div>` : ''}
  ${p.h && p.a ? '' : '<!--'}<div class="card"><h3>Jugalo vos</h3><p class="small muted">Dirigí a uno de los dos en Modo DT, o simulá el partido en un segundo.</p>
    <div class="row wrapf" style="margin-top:10px"><button class="btn fill sm" data-act="dtDesde" data-l="${H.id}" data-v="${A.id}" data-yo="${H.id}">Dirigir a ${esc(H.c)}</button>
    <button class="btn fill sm" data-act="dtDesde" data-l="${H.id}" data-v="${A.id}" data-yo="${A.id}">Dirigir a ${esc(A.c)}</button><button class="btn sm" data-act="simRap" data-l="${H.id}" data-v="${A.id}">Simulación rápida</button></div><div id="simOut"></div></div>${p.h && p.a ? '' : '-->'}
  ${S.admin ? adminPartido(c, p) + (copa ? adminSede(c, p) : '') : ''}`)}`;
};
function stepperProde(p) {
  const pk = S.prode[p.id];
  const st = s => `<div class="step"><button data-act="pk" data-id="${p.id}" data-s="${s}" data-d="-1" aria-label="Menos">−</button><b>${pk ? pk[s] : '–'}</b><button data-act="pk" data-id="${p.id}" data-s="${s}" data-d="1" aria-label="Más">+</button></div>`;
  return `<div class="row" style="justify-content:space-between">${st(0)}<span class="muted small">${pk ? (pk[0] > pk[1] ? 'Gana ' + esc(club(p.h).c) : pk[0] < pk[1] ? 'Gana ' + esc(club(p.a).c) : 'Empate') : 'Sin pronóstico'}</span>${st(1)}</div>`;
}
function adminPartido(c, p) {
  const r = (S.res[c] || {})[p.id] || {}, H = club(p.h), A = club(p.a), ev = Array.isArray(r.ev) ? r.ev : [];
  const tipo = e => e.t === 'g' ? 'Gol' : e.t === 'y' ? 'Amarilla' : e.t === 'r' ? 'Roja' : 'Cambio';
  const detalle = e => e.t === 'c' ? (e.j ? ' · entra ' + esc(e.j) : '') + (e.js ? ', sale ' + esc(e.js) : '') : (e.j ? ' · ' + esc(e.j) : '');
  const lista = ev.length ? `<div class="evadm">${ev.map((e, i) => `<div class="row" style="justify-content:space-between;gap:8px"><span class="small">${e.m != null ? e.m + "' " : ''}${tipo(e)} · ${esc(e.q === 'l' ? H.c : A.c)}${detalle(e)}</span><button class="btn ghost sm" data-act="admEvDel" data-c="${c}" data-id="${p.id}" data-i="${i}" aria-label="Borrar evento">✕</button></div>`).join('')}</div>` : '<p class="tiny muted">Sin eventos cargados.</p>';
  return `<div class="card au"><h3>Cargar resultado (admin)</h3><div class="row"><input type="number" min="0" id="aL" value="${r.l ?? ''}" placeholder="${esc(H.c)}" inputmode="numeric"><span>–</span><input type="number" min="0" id="aV" value="${r.v ?? ''}" placeholder="${esc(A.c)}" inputmode="numeric"></div>
  <div class="row" style="margin-top:8px"><select id="aE">${sel([['F','Final'],['J','En juego'],['S','Suspendido']], r.e || 'F')}</select><input type="number" min="0" max="130" id="aMin" value="${r.min ?? ''}" placeholder="min." inputmode="numeric" style="max-width:88px">${/-(AP|CL)-|^CA-|^(LIB|SUD|AFA)-.*-v$|^(LIB|SUD)-F$|^AFA-(TC|SA|SI|RC-\d)$/.test(p.id) ? `<select id="aP">${sel([['','Sin penales'],['l','Penales: ' + H.c],['v','Penales: ' + A.c]], r.p || '')}</select>` : ''}</div>
  <div class="row" style="margin-top:10px"><button class="btn fill sm" data-act="admGuardar" data-c="${c}" data-id="${p.id}">Guardar</button><button class="btn sm ghost" data-act="admBorrar" data-c="${c}" data-id="${p.id}">Borrar resultado</button></div>
  <div style="margin-top:14px;border-top:1px solid var(--line);padding-top:12px"><h3 style="margin:0 0 8px">Minuto a minuto</h3>${lista}
    <div class="row wrapf" style="margin-top:10px;gap:6px"><select id="evT">${sel([['g','Gol'],['y','Amarilla'],['r','Roja'],['c','Cambio']], 'g')}</select><select id="evQ">${sel([['l', H.c], ['v', A.c]], 'l')}</select><input type="number" min="0" max="130" id="evM" placeholder="min." inputmode="numeric" style="max-width:76px"><input type="text" id="evJ" placeholder="Jugador (o quién entra)" style="flex:1;min-width:120px"><input type="text" id="evJ2" placeholder="Sale (solo en cambios)" style="flex:1;min-width:120px"></div>
    <button class="btn sm block" style="margin-top:8px" data-act="admEv" data-c="${c}" data-id="${p.id}">+ Agregar evento</button>
    <p class="tiny muted" style="margin-top:6px">Un gol con jugador suma a la tabla de goleadores y actualiza el marcador solo. En un cambio, "Jugador" es quién entra y "Sale" quién sale.</p></div></div>`;
}

V.prode = () => {
  const c = P.comp, fx = fixture(c), n = P.fecha['pr' + c] || fechaActual(c), f = fx.fechas.find(x => x.n === n) || fx.fechas[0], R = S.res[c] || {};
  const T = M.totalProde(S.prode, c, fx, R), x2k = 'x2|' + c + '-' + f.n, x2 = S.prode[x2k];
  const pend = f.ps.filter(p => !cerradoProde(c, p, f) && !S.prode[p.id]).length;
  const puntaje = `<div class="hero"><div class="kick">Prode ${esc(D.comps[c].nombre)}</div><div class="row" style="margin-top:10px;justify-content:space-around">
    <div class="c"><div class="kpi" data-roll="${T.pts}">${T.pts}</div><div class="tiny muted">Puntos</div></div><div class="c"><div class="kpi" data-roll="${T.ex}">${T.ex}</div><div class="tiny muted">Exactos</div></div>
    <div class="c">${anillo(T.jug ? T.ex / T.jug : 0, T.jug ? Math.round(T.ex / T.jug * 100) + '%' : '—')}<div class="tiny muted">Puntería</div></div></div>
    <p class="tiny muted c" style="margin-top:10px">3 puntos si clavás el resultado, 1 si acertás quién gana o el empate. Elegí un <b class="x2t">×2</b> por fecha para duplicar.</p></div>`;
  const picks = `
  <div class="fechabar"><button class="icbtn" data-act="fechaPr" data-d="-1" aria-label="Fecha anterior">‹</button><div class="t"><div class="cz b">Fecha ${f.n}</div><div class="small muted">${fmtF(f.d)}${pend ? ' · <span style="color:var(--au2)">te faltan ' + pend + '</span>' : ''}</div></div><button class="icbtn" data-act="fechaPr" data-d="1" aria-label="Fecha siguiente">›</button></div>
  <div class="card lp">${f.ps.map(p => { const H = club(p.h), A = club(p.a), r = R[p.id], pk = S.prode[p.id], pts = M.puntosProde(pk, r), cerr = cerradoProde(c, p, f), esX2 = x2 === p.id;
    const st = k => `<button class="gol ${pk ? 'ok' : ''}" data-act="pkPick" data-id="${p.id}" data-s="${k}" aria-label="Goles de ${esc((k ? A : H).n)}: ${pk ? pk[k] : 'sin elegir'}">${pk ? pk[k] : '?'}</button>`;
    const ver = pts == null ? '' : pts > 0 ? `<span class="ver ok">+${pts * (esX2 ? 2 : 1)}</span>` : '<span class="ver no">0</span>';
    return `<div class="prow ${esX2 ? 'x2on' : ''}"><span class="row b small">${badge(H)}${esc(H.c)}</span>
      ${cerr ? `<span class="c" style="grid-column:span 3">${r && r.l != null ? `<span class="score" style="font-size:16px">${r.l} - ${r.v}</span>` : '<span class="tag">CERRADO</span>'}<div class="tiny muted">${pk ? 'Tu pick: ' + pk.join('-') : 'Sin pick'} ${ver}${esX2 ? ' <b class="x2t">×2</b>' : ''}</div></span>` : st(0) + '<span class="guion">–</span>' + st(1)}
      <span class="row b small" style="justify-content:flex-end">${esc(A.c)}${badge(A)}</span>${cerr ? '<span></span>' : `<button class="x2b ${esX2 ? 'on' : ''}" data-act="x2" data-k="${x2k}" data-id="${p.id}" aria-label="Duplicar este partido" aria-pressed="${esX2}">×2</button>`}</div>`; }).join('')}</div>
  <p class="tiny muted c">Cada partido se cierra 10 minutos antes del inicio (o al empezar el día, si todavía no tiene horario).</p>
  `, amigos = `<h2>Grupos de amigos</h2>${grupos()}`;
  return PC.matches ? dos(picks, puntaje + amigos, 'ang') : puntaje + picks + amigos;
};
function anillo(frac, txt) { const C = 2 * Math.PI * 22, v = Math.max(0, Math.min(1, frac));
  return `<div class="anillo"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="22" class="a0"/><circle cx="26" cy="26" r="22" class="a1" style="stroke-dasharray:${C};--off:${C * (1 - v)}"/></svg><b>${txt}</b></div>`; }
function grupos() {
  if (S.modo === 'local') return `<div class="card small muted">Los grupos de Prode funcionan cuando Tablón está conectado a la nube (Firebase) y entrás con tu cuenta de Google. En modo prueba tu Prode se guarda solo en este teléfono.</div>`;
  if (!S.user) return `<div class="card"><p class="small">Entrá con Google para sumarte a grupos y competir con tus amigos.</p><button class="btn fill sm" style="margin-top:10px" data-act="login">Entrar con Google</button></div>`;
  return `${S.grupos.map(g => `<div class="card row" data-act="verGrupo" data-id="${g.id}" style="cursor:pointer"><div class="tic">${ic('grupo', 24)}</div><div class="sp"><b>${esc(g.nombre)}</b><div class="tiny muted">${g.miembros.length} integrantes · reglas ${esc((M.REGLAS[g.reglas] || M.REGLAS.clasico).n.toLowerCase())} · código ${esc(g.code)}</div></div><span class="muted">›</span></div>`).join('') || '<div class="small muted">Todavía no estás en ningún grupo.</div>'}
  <div class="card"><div class="row"><input id="gCode" placeholder="Código del grupo" maxlength="6" autocapitalize="characters"><button class="btn sm" data-act="unirGrupo">Sumarme</button></div>
  ${S.premium ? `<div class="row" style="margin-top:10px"><input id="gNom" placeholder="Nombre del grupo nuevo" maxlength="40"><button class="btn fill sm" data-act="crearGrupo">Crear</button></div>` : '<p class="small lock" style="margin-top:10px">Crear grupos es parte de Tablón Pro.</p>'}</div>`;
}
/* Pronósticos de los integrantes: se ven recién cuando el partido cierra (así nadie copia); antes, solo si ya cargó */
function pronosGrupo(g, data, c) {
  const fx = fixture(c), n = P.fecha['gr' + c] || fechaActual(c), f = fx.fechas.find(x => x.n === n) || fx.fechas[0], R = S.res[c] || {};
  const nom = u => (data[u] || {}).nombre || g.nombres?.[u] || 'Sin nombre';
  const filas = f.ps.map(p => { const H = club(p.h), A = club(p.a), cerr = cerradoProde(c, p, f), r = R[p.id];
    return `<div class="pg"><div class="row b small">${badge(H)}${esc(H.c)} <span class="muted">${r && r.l != null ? r.l + ' - ' + r.v : 'vs'}</span> ${esc(A.c)}${badge(A)}</div><div class="pgu">${g.miembros.map(u => { const pk = ((data[u] || {}).picks || {})[p.id], x2 = ((data[u] || {}).picks || {})['x2|' + c + '-' + f.n] === p.id;
      return `<span class="pgi ${pk ? 'ok' : ''}">${esc(nom(u))} <b>${pk ? (cerr ? pk.join('-') : '✓') : '—'}</b>${x2 && cerr ? ' <b class="x2t">×2</b>' : ''}</span>`; }).join('')}</div></div>`; }).join('');
  return `<div class="card" style="margin-top:12px"><div class="row" style="justify-content:space-between"><button class="icbtn" data-act="fechaGr" data-g="${g.id}" data-d="-1" aria-label="Fecha anterior">‹</button><div class="c"><div class="tiny muted b">Pronósticos · ${esc(D.comps[c].corto)}</div><div class="cz b">Fecha ${f.n}</div></div><button class="icbtn" data-act="fechaGr" data-g="${g.id}" data-d="1" aria-label="Fecha siguiente">›</button></div>
  <p class="tiny muted" style="margin:6px 0">✓ = ya cargó su pronóstico. Los resultados de cada uno se muestran cuando el partido cierra, 10 minutos antes de empezar, así nadie copia.</p>${filas}</div>`; }
async function verGrupo(id, vista) {
  const g = S.grupos.find(x => x.id === id); if (!g) return;
  if (!P._gdata || P._gdata.id !== id) { abrirSheet('<div class="empty">Calculando el ranking…</div>'); P._gdata = { id, data: await S.picksDe(g.miembros) }; }
  const data = P._gdata.data, c = P.comp, fx = fixture(c), n = fechaActual(c), fFin = fx.fechas.filter(f => f.ps.some(p => (S.res[c] || {})[p.id]?.e === 'F')).pop();
  const ult = fFin ? fFin.n : n;
  const filas = g.miembros.map(u => { let pts = 0, ex = 0, fecha = 0; COMPS.forEach(cc => { const T = M.totalProde((data[u] || {}).picks || {}, cc, fixture(cc), S.res[cc] || {}, g.reglas); pts += T.pts; ex += T.ex; if (cc === c) fecha = T.porFecha[ult] || 0; });
    return { u, n: (data[u] || {}).nombre || g.nombres?.[u] || 'Sin nombre', pts, ex, fecha }; });
  const porFecha = vista === 'fecha'; filas.sort((a, b) => porFecha ? b.fecha - a.fecha || b.pts - a.pts : b.pts - a.pts || b.ex - a.ex);
  const texto = `🏆 Prode «${g.nombre}» en Tablón\n` + filas.map((x, i) => `${i + 1}. ${x.n}: ${porFecha ? x.fecha : x.pts} pts`).join('\n') + `\nSumate con el código ${g.code}`;
  const dueño = S.user && g.owner === S.user.uid, reglas = g.reglas || 'clasico';
  abrirSheet(`<h2 style="margin-top:0">${esc(g.nombre)}</h2><p class="small muted">Código para invitar: <b class="cz" style="color:var(--au)">${esc(g.code)}</b></p>
  <div class="chips" style="margin-top:10px"><button class="chip ${porFecha ? '' : 'on'}" data-act="grupoVista" data-id="${id}" data-v="gral">General</button><button class="chip ${porFecha ? 'on' : ''}" data-act="grupoVista" data-id="${id}" data-v="fecha">Fecha ${ult} · ${esc(D.comps[c].corto)}</button></div>
  <div class="podio">${filas.slice(0, 3).map((x, i) => `<div class="pd p${i + 1}"><div class="pdn">${i + 1}</div><b>${esc(x.n)}</b><span>${porFecha ? x.fecha : x.pts} pts</span></div>`).join('')}</div>
  <table class="tb" style="margin-top:8px"><thead><tr><th>#</th><th style="text-align:left">Jugador</th><th>Exactos</th><th>PTS</th></tr></thead><tbody>${filas.map((x, i) => `<tr><td>${i + 1}</td><td class="n">${esc(x.n)}${x.u === S.user.uid ? ' <span class="tag au">VOS</span>' : ''}</td><td>${x.ex}</td><td class="pts">${porFecha ? x.fecha : x.pts}</td></tr>`).join('')}</tbody></table>
  <div class="row wrapf" style="margin-top:12px"><a class="btn sm fill" href="https://wa.me/?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener">Compartir por WhatsApp</a><button class="btn sm ghost" data-act="copiar" data-t="${esc('Sumate a mi Prode «' + g.nombre + '» en Tablón con el código ' + g.code + ' 👉 ' + location.origin)}">Copiar invitación</button></div>
  ${pronosGrupo(g, data, c)}
  <button class="btn block" style="margin-top:12px" data-act="fGrupo" data-g="${g.id}">${ic('pizarra', 18)} Ranking de Fantasía del grupo</button>
  <div class="card" style="margin-top:12px"><div class="tiny muted b">Reglas del grupo${dueño ? ' · como creador, elegís cuál se usa' : ''}</div>
  ${Object.entries(M.REGLAS).map(([k, r]) => `<div class="regla ${reglas === k ? 'on' : ''}"${dueño ? ` data-act="grupoReglas" data-id="${id}" data-v="${k}" role="button"` : ''}><b>${reglas === k ? '● ' : '○ '}${esc(r.n)}</b><span class="small">${esc(r.d)}.</span></div>`).join('')}
  <p class="tiny muted" style="margin-top:6px">En las dos, el ×2 duplica los puntos del partido que elijas en cada fecha.</p></div>`);
}

/* ===== Modo DT ===== */
const FORMS = Object.keys(M.FORM), ESTS = [['ofensivo','Ofensivo'],['equilibrado','Equilibrado'],['defensivo','Defensivo'],['contragolpe','Contragolpe']], PRES = [['alta','Alta'],['media','Media'],['baja','Baja']];
function tacticaHTML(t, pref) {
  const g = (k, arr) => `<div class="opts">${arr.map(([v, l]) => `<button class="opt ${t[k] === v ? 'on' : ''}" data-act="${pref}" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
  return `<div class="col"><div class="tiny muted b">Formación</div>${g('form', FORMS.map(f => [f, f]))}<div class="tiny muted b">Estilo</div>${g('estilo', ESTS)}<div class="tiny muted b">Presión</div>${g('presion', PRES)}</div>`;
}
/* La formación que elegís, dibujada en la pizarra (solo en PC, donde hay lugar) */
function pizarraDT(d) {
  const t = club(d.yo), col = t.col || ['#F4E27A', '#17221C'], corre = { ofensivo: 34, contragolpe: -10, defensivo: -30 }[d.t.estilo] || 0;
  const lin = [1].concat(d.t.form.split('-').map(Number)), paso = 430 / (lin.length - 1);
  const pts = lin.flatMap((n, i) => Array.from({ length: n }, (_, j) => [i ? 62 + i * paso + corre : 48, 200 + (j - (n - 1) / 2) * (n > 3 ? 78 : 96)]));
  const pr = { alta: 3, media: 2, baja: 1 }[d.t.presion] || 2, ult = 62 + 430 + corre;
  return `<div class="pizdt"><p class="mano">${esc(corto(t))}, ${esc(d.t.form)}</p><svg viewBox="0 0 660 400" role="img" aria-label="${esc(t.n)} parado ${esc(d.t.form)}" fill="none" stroke-linecap="round">
    <g stroke="rgba(241,243,236,.4)" stroke-width="2"><path d="M10 10H650V390H10ZM330 10V390M10 105H98V295H10M650 105H562V295H650"/><circle cx="330" cy="200" r="52"/></g>
    <g stroke="#F4E27A" stroke-width="2.5">${Array.from({ length: pr }, (_, k) => 200 + (k - (pr - 1) / 2) * 110).map(y => `<path stroke-dasharray="7 7" d="M${ult + 30} ${y}H${ult + 74}"/><path d="M${ult + 66} ${y - 8}l10 8-10 8"/>`).join('')}</g>
    ${pts.map(([x, y]) => `<circle cx="${x.toFixed(0)}" cy="${y}" r="17" fill="${col[0]}" stroke="${col[1]}" stroke-width="5"/><circle cx="${x.toFixed(0)}" cy="${y}" r="20.5" stroke="rgba(241,243,236,.8)" stroke-width="1.5"/>`).join('')}</svg></div>`;
}
V.dt = () => {
  if (P.live) return dtLive();
  const d = P.dt = P.dt || { yo: 'boca', rival: 'river', local: true, t: { form: '4-4-2', estilo: 'equilibrado', presion: 'media' } };
  return `<div class="hero"><div class="kick">Modo DT</div><h2 style="margin:6px 0">Vos sos el técnico</h2><p class="small muted">Elegí equipo y rival, armá la táctica y dirigí minuto a minuto: podés cambiar el dibujo, la presión y hacer hasta 5 cambios.</p></div>
  ${dos(PC.matches ? pizarraDT(d) : '', `<div class="card col"><label class="tiny muted b">Tu equipo</label><select data-ch="dtYo">${optsEquipos(d.yo)}</select>
    <label class="tiny muted b">Rival</label><select data-ch="dtRival">${optsEquipos(d.rival, d.yo)}</select>
    <div class="opts"><button class="opt ${d.local ? 'on' : ''}" data-act="dtLocal" data-v="1">Jugás de local</button><button class="opt ${!d.local ? 'on' : ''}" data-act="dtLocal" data-v="0">Jugás de visitante</button></div>
    <div class="row small muted">${badge(club(d.yo))} rating ${club(d.yo).r} <span class="sp"></span> rating ${club(d.rival).r} ${badge(club(d.rival))}</div></div>
  <div class="card">${tacticaHTML(d.t, 'dtTac')}</div>
  <button class="btn fill block" data-act="dtJugar">¡A la cancha!</button>
  <p class="tiny muted c" style="margin-top:8px">El rating es un número de juego para el simulador, no un dato oficial.</p>`)}`;
};
function momentoSVG(L) {
  const h = L.mhist; if (!h.length) return '';
  const W = 300, H = 56, n = Math.max(95, h.length), bw = W / n;
  const bars = h.map((x, i) => { const v = Math.max(-5, Math.min(5, x.v)), alto = Math.abs(v) / 5 * (H / 2 - 4);
    return `<rect x="${(i * bw).toFixed(1)}" y="${v >= 0 ? H / 2 - alto : H / 2}" width="${Math.max(1, bw - .6).toFixed(1)}" height="${alto.toFixed(1)}" class="${v >= 0 ? 'm0' : 'm1'}"/>${x.g != null ? `<path d="M${(i * bw + bw / 2).toFixed(1)} ${x.g === 0 ? 5 : H - 5}h.01" class="mg"/>` : ''}`; }).join('');
  const et = h.findIndex(x => x.p === 2);
  return `<div class="momento"><div class="tiny muted b row" style="justify-content:space-between"><span>${esc(L.eq[0].c)} ataca</span><span>MOMENTO DEL PARTIDO</span><span>${esc(L.eq[1].c)} ataca</span></div>
  <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" class="mz"/>${et > 0 ? `<line x1="${et * bw}" y1="0" x2="${et * bw}" y2="${H}" class="me"/>` : ''}${bars}</svg></div>`;
}
/* Las dos formaciones paradas en la cancha durante el partido (solo en PC). El local ataca hacia la derecha; las rojas sacan un jugador. */
function formacionesSVG(L) {
  const lado = s => { const t = L.t[s], c = L.eq[s].col || ['#F1F3EC', '#17221C'], mio = s === L.yo, x = v => (s ? 200 - v : v).toFixed(1);
    const lin = t.form.split('-').map(Number); for (let k = 0; k < L.rojas[s]; k++) lin[lin.indexOf(Math.max(...lin))]--;
    const corre = { ofensivo: 5, defensivo: -4, contragolpe: -2 }[t.estilo] || 0, sube = { alta: 3, baja: -3 }[t.presion] || 0, paso = 58 / (lin.length - 1);
    const pts = [[8, 50]].concat(lin.flatMap((n, i) => Array.from({ length: n }, (_, j) => [27 + i * paso + corre + sube, 50 + (j - (n - 1) / 2) * (n > 4 ? 17 : n > 3 ? 21 : 25) + (s ? 2.5 : -2.5)])));
    return pts.map(([a, y]) => `<circle cx="${x(a)}" cy="${y}" r="3.1" fill="${c[0]}" stroke="${c[1]}" stroke-width="1.1"/><circle cx="${x(a)}" cy="${y}" r="4.1" stroke="${mio ? '#F4E27A' : 'rgba(241,243,236,.55)'}" stroke-width="${mio ? .9 : .5}"/>`).join(''); };
  return `<svg class="forms" viewBox="0 0 200 100" role="img" aria-label="${esc(L.eq[0].n)} ${L.t[0].form}, ${esc(L.eq[1].n)} ${L.t[1].form}" fill="none"><path d="M0 26H22V74H0M200 26H178V74H200" stroke="rgba(241,243,236,.45)" stroke-width=".7"/>${lado(0)}${lado(1)}</svg>`;
}
function dtLive() {
  const L = P.live, yo = L.yo, ev = L.ev.slice(-40), en = L.en[yo];
  const ultimo = L.ev[L.ev.length - 1] || {}, side = ultimo.s, ballX = ultimo.tipo === 'gol' || ultimo.tipo === 'atajada' || ultimo.tipo === 'afuera' || ultimo.tipo === 'peligro' ? (side === 0 ? 86 : 14) : 50 + L.momento * 6;
  const pos = L.posesion();
  return dos(`<div class="card" style="margin-top:12px"><div class="marcador"><div>${badge(L.eq[0], 'lg')}<div class="nm">${esc(L.eq[0].n)}${yo === 0 ? ' <span class="tag au">VOS</span>' : ''}</div></div>
    <div><div class="g">${L.g[0]} - ${L.g[1]}</div><div class="reloj">${L.fin ? 'FINAL' : L.min === 0 ? 'Previa' : L.entretiempo ? 'ENTRETIEMPO' : L.reloj()}</div>${L.pen ? `<div class="tiny muted">Penales ${L.pen[0]}-${L.pen[1]}</div>` : ''}</div>
    <div>${badge(L.eq[1], 'lg')}<div class="nm">${esc(L.eq[1].n)}${yo === 1 ? ' <span class="tag au">VOS</span>' : ''}</div></div></div>
  ${PC.matches ? `<div class="parados"><span class="mano">${[0, 1].map(s => `${esc(corto(L.eq[s]))}, ${L.t[s].form}`).join('</span><span class="mano">')}</span></div>` : ''}
  <div class="cancha" style="margin-top:12px">${PC.matches ? formacionesSVG(L) : ''}<div class="pelota" style="left:${Math.max(6, Math.min(94, ballX))}%;top:${30 + (L.min * 37 % 40)}%"></div><div class="gol-fx ${P.golFx ? 'on' : ''}">¡GOOOL!</div></div>
  ${momentoSVG(L)}
  <div class="row tiny muted" style="margin-top:8px;justify-content:space-between"><span>Posesión ${pos}%</span><span>Tiros ${L.tiros[0]} (${L.arco[0]}) · ${L.tiros[1]} (${L.arco[1]})</span><span>${100 - pos}%</span></div>
  <div class="barra"><i style="width:${pos}%;background:var(--au)"></i><i style="flex:1;background:var(--br)"></i></div>
  <div class="row tiny muted" style="margin-top:8px">Energía de tu equipo <span class="sp"></span>${Math.round(en)}%</div>
  <div class="barra"><i style="width:${en}%;background:${en > 60 ? 'var(--ok)' : en > 40 ? 'var(--au)' : 'var(--no)'}"></i></div></div>
  ${L.fin ? dtFin() : `<div class="row" style="gap:6px"><button class="btn fill sp" data-act="dtPlay">${P.timer ? '⏸ Pausa' : L.min === 0 ? '▶ Arrancar' : '▶ Seguir'}</button>
    ${[1, 2, 4].map(v => `<button class="btn sm ${P.vel === v ? 'fill' : ''}" data-act="dtVel" data-v="${v}">x${v}</button>`).join('')}
    <button class="btn sm" data-act="dtCambio">Cambio ${L.cambios[yo]}/5</button></div>
  ${L.entretiempo ? '<div class="aviso">' + ic('reloj') + '<div>Entretiempo: es el momento para cambios y ajustar la táctica. Los cambios acá no gastan ventana.</div></div>' : ''}
  <details class="card" ${P.timer && !PC.matches ? '' : 'open'}><summary class="b">Táctica en vivo</summary><div style="margin-top:10px">${tacticaHTML(L.t[yo], 'liveTac')}</div></details>`}`, `
  <div class="card relato"><h3>Relato</h3><div class="feed">${ev.slice().reverse().map(e => `<div class="ev ${e.tipo}"><span class="m">${e.m}</span><span class="t">${esc(e.txt)}</span></div>`).join('') || '<div class="small muted">Esperando el pitazo inicial…</div>'}</div></div>`);
}
function dtFin() {
  const L = P.live, ctx = L.ctx || {};
  return `<div class="row wrapf" style="gap:8px">${ctx.camp ? '<button class="btn fill" data-act="campVolver">Volver a la campaña</button>' : `<button class="btn fill" data-act="dtRevancha">Revancha</button><button class="btn" data-act="dtNuevo">Otro partido</button>`}
  <button class="btn ghost" data-act="copiar" data-t="${esc(`Dirigí a ${L.eq[L.yo].n} en Tablón: ${L.eq[0].n} ${L.g[0]} - ${L.g[1]} ${L.eq[1].n}${L.pen ? ` (penales ${L.pen[0]}-${L.pen[1]})` : ''} ⚽ ${location.origin}`)}">Compartir</button></div>`;
}
function dtArrancar(L, V, yoLocal, t, ctx) {
  dtStop();
  const tYo = Object.assign({}, t), tRiv = M.tacticaIA((yoLocal ? V : L).r, (yoLocal ? L : V).r);
  const Pm = new M.Partido(L, V, yoLocal ? tYo : tRiv, yoLocal ? tRiv : tYo, (Date.now() ^ M.hash(L.id + V.id)) >>> 0, { ia: yoLocal ? [false, true] : [true, false], neutral: ctx && ctx.neutral });
  Pm.yo = yoLocal ? 0 : 1; Pm.ctx = ctx || {}; P.live = Pm; go('dt');
}
function dtStop() { if (P.timer) { clearInterval(P.timer); P.timer = null; } }
function dtTick() {
  const L = P.live; if (!L) return dtStop();
  const nuevos = L.paso();
  if (nuevos.some(e => e.tipo === 'gol')) { P.golFx = true; setTimeout(() => { P.golFx = false; if (location.hash === '#dt') render(); }, 1100); if (navigator.vibrate) navigator.vibrate(120); }
  if (L.entretiempo || L.fin) { dtStop(); if (L.fin && L.ctx && L.ctx.ko && L.g[0] === L.g[1]) L.penales(); }
  if (location.hash === '#dt') render(); else dtStop();
}
function dtPlay() { const L = P.live; if (!L || L.fin) return; if (P.timer) return dtStop(), render();
  if (L.entretiempo) L.entretiempo = false; P.timer = setInterval(dtTick, { 1: 650, 2: 320, 4: 140 }[P.vel] || 650); render(); }

/* ===== Campaña DT (Pro) ===== */
function campNueva(c, yo) {
  const fx = fixture(c), fechas = c === 'LPF' ? fx.fechas.filter(f => f.n <= 15) : fx.fechas;
  const zona = M.zonaDe(compE(c), yo);
  return { c, yo, zona, fechas: fechas.map(f => ({ n: f.n, ps: f.ps.filter(p => c !== 'PN' || M.zonaDe(compE(c), p.h) === zona || M.zonaDe(compE(c), p.a) === zona).map(p => ({ id: 'K' + p.id, h: p.h, a: p.a })) })),
    res: {}, i: 0, fase: 'liga', seed: Date.now() >>> 0 };
}
const campEquipos = K => K.c === 'LPF' ? equiposDe('LPF') : compE(K.c).zonas[K.zona];
const campTabla = K => M.tabla(campEquipos(K), { fechas: K.fechas }, K.res);
function campSimResto(K, ps) { ps.forEach(p => { if (!K.res[p.id]) { const r = M.simRapido(club(p.h), club(p.a), (K.seed ^ M.hash(p.id)) >>> 0, { neutral: p.neutral }); K.res[p.id] = { l: r.l, v: r.v, e: 'F' }; if (p.ko && r.l === r.v) K.res[p.id].p = ((K.seed + M.hash(p.id)) % 2) ? 'l' : 'v'; } }); }
function campPartidoMio(K) {
  if (K.fase === 'liga') { const f = K.fechas[K.i]; return f && f.ps.find(p => p.h === K.yo || p.a === K.yo); }
  if (K.fase === 'po') { const L = M.llave('K', 'AP', K.top16, K.res); for (const k of ['O','C','S','F']) { const p = L[k].find(x => (x.h === K.yo || x.a === K.yo) && !K.res[x.id]); if (p) return Object.assign(p, { ko: true }); } }
  if (K.fase === 'final') return K.final;
  return null;
}
function campAvanzar(K) {
  if (K.fase === 'liga') {
    campSimResto(K, K.fechas[K.i].ps); K.i++;
    if (K.i >= K.fechas.length) { const tb = campTabla(K), pos = tb.findIndex(x => x.id === K.yo) + 1; K.pos = pos;
      if (K.c === 'LPF') { if (pos <= 16) { K.fase = 'po'; K.top16 = tb.slice(0, 16).map(x => x.id); } else K.fase = 'fin'; }
      else if (pos === 1) { const otra = Object.keys(compE('PN').zonas).find(z => z !== K.zona), rival = M.tabla(compE('PN').zonas[otra], fixture('PN'), proyeccion('PN'))[0].id;
        K.fase = 'final'; K.final = { id: 'K-FINAL', h: K.yo, a: rival, ko: true, neutral: true }; }
      else K.fase = 'fin'; }
  } else if (K.fase === 'po') {
    const L = M.llave('K', 'AP', K.top16, K.res); for (const k of ['O','C','S','F']) campSimResto(K, L[k].filter(p => p.h && p.a).map(p => Object.assign(p, { ko: true })));
    let L2 = M.llave('K', 'AP', K.top16, K.res); const vivo = ['O','C','S','F'].some(k => L2[k].some(p => (p.h === K.yo || p.a === K.yo) && !K.res[p.id]));
    if (!vivo) { for (let i = 0; i < 4 && !L2.campeon; i++) { ['O','C','S','F'].forEach(k => campSimResto(K, L2[k].filter(p => p.h && p.a).map(p => Object.assign(p, { ko: true })))); L2 = M.llave('K', 'AP', K.top16, K.res); }
      K.fase = 'fin'; K.campeon = L2.campeon; }
  } else if (K.fase === 'final') { K.fase = 'fin'; K.campeon = M.ganador(K.final, K.res[K.final.id]); }
  LS.set('camp', K);
}
function campRegistrar(K, p, r) { K.res[p.id] = r; campAvanzar(K); }
/* ===== Fútbol de Fantasía de Primera ===== */
const FT = window.TABLON_FANT;
const fJ = () => (S.fant && S.fant.J) || {};
const apellido = n => { const p = String(n || '').trim().split(' '); return p.length > 1 && p[0].length <= 3 && p[0].endsWith('.') ? p.slice(1).join(' ') : (p.length > 1 ? p.slice(1).join(' ') : n); };
function fFechas() {
  const fx = fixture('LPF');
  return fx.fechas.map(f => { const ts = f.ps.map(p => cierrePartido(p, f)).filter(Boolean).map(d => d.getTime());
    return { n: f.n, f, cierre: ts.length ? Math.min(...ts) : (f.d ? new Date(f.d + 'T00:00:00-03:00').getTime() : 0) }; });
}
function fAbierta() { const now = Date.now(); return fFechas().find(x => x.cierre > now) || null; }
function fTerminada(n) { const f = fixture('LPF').fechas.find(x => x.n === n), R = S.res.LPF || {}; return !!f && f.ps.every(p => (R[p.id] || {}).e === 'F'); }
function fSnap(eq, n) { if (!eq || !eq.snap) return null; let best = null, bk = 0; Object.entries(eq.snap).forEach(([k, v]) => { const m = +k.slice(1); if (m <= n && m > bk) { bk = m; best = v; } }); return best; }
function fTotales(eq) {
  const out = { total: 0, porFecha: {} }; if (!eq) return out;
  Object.entries(S.fant.P || {}).forEach(([n, d]) => { const al = fSnap(eq, +n); if (!al) return; const r = FT.puntosFecha(al, d.p, fJ(), fTerminada(+n)); out.porFecha[n] = r; out.total += r.total; });
  return out;
}
function fBorrador() {
  if (!P.fe) { const e = S.fant.eq; P.fe = e ? { nombre: e.nombre || '', form: e.form || '4-4-2', plantel: [...(e.plantel || [])], tit: [...(e.tit || [])], cap: e.cap || null } : { nombre: '', form: '4-4-2', plantel: [], tit: [], cap: null }; }
  return P.fe;
}
function fRebalance(eq) { // ajusta titulares a la formación, por puesto
  const J = fJ(), L = FT.lineas(eq.form);
  FT.orden.forEach(pos => {
    let tit = eq.tit.filter(id => (J[id] || {}).pos === pos); const banco = eq.plantel.filter(id => (J[id] || {}).pos === pos && !eq.tit.includes(id));
    while (tit.length > L[pos]) { const s = tit.pop(); eq.tit = eq.tit.filter(x => x !== s); }
    while (tit.length < L[pos] && banco.length) { const e = banco.shift(); tit.push(e); eq.tit.push(e); }
  });
  if (eq.cap && !eq.tit.includes(eq.cap)) eq.cap = null;
}
function fCambios(eq) { // cuántos jugadores cambió respecto de la fecha anterior
  const ab = fAbierta(); if (!ab || !S.fant.eq || ab.n <= 1) return { n: 0, libre: true, fecha: ab && ab.n };
  const base = fSnap(S.fant.eq, ab.n - 1); if (!base) return { n: 0, libre: true, fecha: ab.n };
  const antes = new Set([...(base.tit || []), ...(base.sup || [])]);
  return { n: eq.plantel.filter(id => !antes.has(id)).length, libre: false, fecha: ab.n };
}
const fPrecio = n => FT.plata(n);
function fFicha(id, modo, pts) {
  const j = fJ()[id]; if (!j) return '';
  const cap = fBorrador().cap === id || (modo === 'ver' && P._capVer === id);
  return `<button class="fj" data-act="fJug" data-id="${id}" data-m="${modo || ''}">${badge(club(j.club))}${cap ? '<i class="fcap">C</i>' : ''}<b>${esc(apellido(j.n))}</b><small>${pts != null ? `<span class="fpts">${pts}</span> pts` : fPrecio(j.precio)}</small></button>`;
}
function fCancha(eq, opts) {
  const J = fJ(), L = FT.lineas(eq.form), o = opts || {};
  const fila = pos => { const ids = eq.tit.filter(id => (J[id] || {}).pos === pos); let h = ids.map(id => fFicha(id, o.modo, o.pts ? o.pts(id) : null)).join('');
    for (let i = ids.length; i < L[pos]; i++) h += o.modo === 'ver' ? '' : `<button class="fj vacio" data-act="fElegir" data-pos="${pos}">+<small>${FT.puestos[pos]}</small></button>`;
    return `<div class="ffila">${h}</div>`; };
  const banco = []; FT.orden.forEach(pos => { const n = FT.cupo[pos] - L[pos], ids = eq.plantel.filter(id => (J[id] || {}).pos === pos && !eq.tit.includes(id));
    for (let i = 0; i < n; i++) banco.push(ids[i] ? fFicha(ids[i], o.modo, o.pts ? o.pts(ids[i]) : null) : (o.modo === 'ver' ? '' : `<button class="fj vacio" data-act="fElegir" data-pos="${pos}">+<small>${FT.puestos[pos]}</small></button>`)); });
  return `<div class="fcancha">${fila('DEL')}${fila('VOL')}${fila('DEF')}${fila('ARQ')}</div><div class="fbanco"><div class="tiny muted b">Suplentes</div><div class="ffila">${banco.join('')}</div></div>`;
}
V.fantasia = arg => {
  const tab = arg || P.fTab || 'mi11'; P.fTab = tab;
  if (!S.fant.cargado) { S.cargarFant(); return `<div class="empty">Cargando la Fantasía…</div>`; }
  const J = fJ(), hay = Object.keys(J).length > 0, eq = S.fant.eq, ab = fAbierta();
  const tabs = [['mi11', eq ? 'Mi 11' : 'Armá tu 11'], ['puntos', 'Puntos'], ['ranking', 'Ranking'], ['reglas', 'Reglamento']];
  let h = `<div class="hero"><div class="kick">Fútbol de Fantasía de Primera</div><h2 style="margin:4px 0">${eq ? esc(eq.nombre || 'Mi 11') : 'Armá tu 11'}</h2>
    <p class="small muted">Armá tu equipo ideal con jugadores reales y sumá puntos con lo que hacen en la cancha.</p>
    ${ab ? `<p class="tiny" style="margin-top:6px;color:var(--au2)">${fCierreTxt(ab)}</p>` : ''}</div>
    <div class="chips" style="margin:12px 0">${tabs.map(([k, t]) => `<button class="chip ${tab === k ? 'on' : ''}" data-go="fantasia/${k}">${t}</button>`).join('')}</div>`;
  if (tab === 'reglas') return h + fReglas();
  if (!hay) return h + `<div class="aviso">${ic('reloj')}<div><b>Los planteles de 2027 se cargan antes de la Fecha 1.</b> Cuando estén, vas a poder armar tu 11 con los jugadores reales de los 30 clubes de Primera. Mientras tanto, mirá el reglamento.</div></div>` + fReglas() + firma();
  if (tab === 'puntos') return h + fVistaPuntos(eq) + firma();
  if (tab === 'ranking') return h + fVistaRanking() + firma();
  return h + fVistaArmar() + firma();
};
function fCierreTxt(ab) {
  const d = new Date(ab.cierre - 3 * 3600e3), dia = fmtF(d.toISOString().slice(0, 10)), hh = d.getUTCHours(), mm = d.getUTCMinutes();
  return `Fecha ${ab.n}: el mercado cierra el ${dia}` + (hh || mm ? ` a las ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}` : ' (cuando se confirme el horario del primer partido)');
}
function fReglas() {
  return dos(`<div class="card"><h3>Cómo se juega</h3><ul class="small" style="padding-left:18px;margin:6px 0 0">
    <li>Armás un plantel de <b>15 jugadores</b> de la Liga Profesional: 2 arqueros, 5 defensores, 5 volantes y 3 delanteros. Juegan 11 y 4 quedan de suplentes.</li>
    <li>Tenés <b>${FT.plata(FT.presupuesto)}</b> de presupuesto y podés tener hasta <b>${FT.maxPorClub} jugadores del mismo club</b>.</li>
    <li>Elegís la formación (${FT.formaciones.join(', ')}) y un <b>capitán</b>, que suma el doble.</li>
    <li>El mercado de cada fecha <b>cierra cuando empieza el primer partido</b>. Lo que cambies después cuenta para la fecha siguiente.</li>
    <li>Desde la Fecha 2 tenés <b>${FT.cambiosPorFecha} cambios por fecha</b>. Antes de la Fecha 1, cambios libres.</li>
    <li>Si un titular no juega, entra solo el primer suplente de su puesto que sí jugó.</li>
    <li>Los precios <b>suben y bajan</b> según los puntos de cada jugador.</li>
    <li>Los puntos se calculan solos al terminar cada partido, con los datos oficiales del partido.</li></ul></div>`, `
    <div class="card"><h3>Puntos</h3><table class="tb"><tbody>${FT.REGLAS.map(([t, p]) => `<tr><td class="small">${esc(t)}</td><td class="b" style="text-align:right;color:var(--au2);white-space:nowrap">${esc(p)}</td></tr>`).join('')}</tbody></table></div>`);
}
function fVistaArmar() {
  const eq = fBorrador(), J = fJ(), v = FT.validar(eq, J), queda = FT.presupuesto - v.gasto, cb = fCambios(eq);
  const pro = S.premium && S.user;
  const arriba = `${!S.user ? `<div class="aviso">${ic('usuario')}<div>Entrá con Google para guardar tu equipo. <button class="btn sm fill" data-act="login" style="margin-left:6px">Entrar</button></div></div>` : !pro ? `<div class="aviso au">${ic('copa')}<div><b>La Fantasía es parte de Tablón Pro.</b> Armá tu 11 tranquilo; para guardarlo y sumar puntos necesitás Pro. <button class="btn sm fill" data-go="cuenta" style="margin-left:6px">Ver planes</button></div></div>` : ''}
    <div class="card fres"><div><div class="tiny muted">Presupuesto</div><div class="cz b" style="font-size:20px;color:${queda < 0 ? 'var(--rojo,#e5484d)' : 'var(--au)'}">${fPrecio(queda)}</div><div class="tiny muted">quedan de ${fPrecio(FT.presupuesto)}</div></div>
      <div><div class="tiny muted">Plantel</div><div class="cz b" style="font-size:20px">${eq.plantel.length}/15</div><div class="tiny muted">${FT.orden.map(p => `${v.cnt[p]}/${FT.cupo[p]} ${p}`).join(' · ')}</div></div>
      ${cb.libre ? '' : `<div><div class="tiny muted">Cambios F${cb.fecha}</div><div class="cz b" style="font-size:20px;color:${cb.n > FT.cambiosPorFecha ? '#e5484d' : 'inherit'}">${cb.n}/${FT.cambiosPorFecha}</div></div>`}</div>
    <div class="chips" style="margin:8px 0">${FT.formaciones.map(f => `<button class="chip ${eq.form === f ? 'on' : ''}" data-act="fForm" data-v="${f}">${f}</button>`).join('')}</div>
 `, abajo = `
    <div class="card" style="margin-top:12px"><label class="tiny muted b">Nombre de tu equipo</label><input data-ch="fNombre" value="${esc(eq.nombre)}" placeholder="Ej.: Los Tablones FC" maxlength="30">
      ${v.errs.length && eq.plantel.length ? `<ul class="tiny" style="color:#f0a3a3;margin:8px 0 0;padding-left:16px">${v.errs.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
      <button class="btn fill block" style="margin-top:10px" data-act="fGuardar">${S.fant.eq ? 'Guardar cambios' : 'Guardar mi 11'}</button>
      ${S.fant.eq ? '<button class="btn ghost block sm" style="margin-top:6px" data-act="fDescartar">Descartar cambios</button>' : ''}
      <p class="tiny muted" style="margin-top:8px">Tocá un lugar vacío para fichar un jugador. Tocá un jugador para hacerlo capitán, pasarlo al banco o venderlo.</p></div>`;
  return PC.matches ? dos(fCancha(eq), arriba + abajo) : arriba + fCancha(eq) + abajo;
}
function fVistaPuntos(eq) {
  if (!eq) return `<div class="empty">Todavía no armaste tu 11. <button class="btn sm fill" data-go="fantasia/mi11">Armá tu 11</button></div>`;
  const T = fTotales(eq), fechas = Object.keys(T.porFecha).map(Number).sort((a, b) => b - a);
  if (!fechas.length) return `<div class="card c"><div class="kpi">0</div><div class="small muted">puntos</div><p class="small" style="margin-top:8px">Los puntos aparecen cuando se juegue la primera fecha.</p></div>`;
  const n = P.fFecha && T.porFecha[P.fFecha] ? P.fFecha : fechas[0], r = T.porFecha[n], al = fSnap(eq, n), PP = S.fant.P[n].p;
  const vista = { form: eq.form, tit: r.tit || al.tit, plantel: [...(r.tit || al.tit), ...(al.sup || []).filter(x => !(r.tit || al.tit).includes(x))], cap: al.cap };
  P._capVer = al.cap;
  return `<div class="card fres"><div><div class="tiny muted">Total</div><div class="cz b" style="font-size:26px;color:var(--au)">${T.total}</div></div><div><div class="tiny muted">Fecha ${n}</div><div class="cz b" style="font-size:26px">${r.total}</div></div><div><div class="tiny muted">Fechas</div><div class="cz b" style="font-size:26px">${fechas.length}</div></div></div>
    <div class="chips" style="margin:8px 0">${fechas.slice().reverse().map(k => `<button class="chip ${k === n ? 'on' : ''}" data-act="fFecha" data-n="${k}">F${k} · ${T.porFecha[k].total}</button>`).join('')}</div>
    ${fCancha(vista, { modo: 'ver', pts: id => (PP[id] || [0])[0] * (id === al.cap ? 2 : 1) })}
    ${r.det && r.det.length ? `<p class="tiny muted" style="margin-top:8px">Entraron desde el banco: ${r.det.map(x => esc(apellido((fJ()[x.entra] || {}).n)) + ' por ' + esc(apellido((fJ()[x.sale] || {}).n))).join(', ')}.</p>` : ''}
    ${fTerminada(n) ? '' : '<p class="tiny muted" style="margin-top:6px">La fecha sigue en juego: los puntos se actualizan al terminar cada partido.</p>'}`;
}
function fVistaRanking() {
  if (!S.user) return `<div class="empty">Entrá con Google para ver el ranking.</div>`;
  if (!P.fRank) { P.fRank = 'cargando'; S.equiposFant().then(x => { P.fRank = x; render(); }).catch(() => { P.fRank = {}; render(); }); }
  if (P.fRank === 'cargando') return '<div class="empty">Calculando el ranking…</div>';
  const filas = Object.entries(P.fRank).map(([uid, e]) => ({ uid, e, t: fTotales(e).total })).sort((a, b) => b.t - a.t);
  if (!filas.length) return '<div class="empty">Todavía no hay equipos.</div>';
  const yo = filas.findIndex(x => x.uid === S.user.uid);
  return `${yo >= 0 ? `<div class="card c"><div class="tiny muted">Tu puesto</div><div class="kpi">${yo + 1}.º</div><div class="small muted">de ${filas.length} equipos</div></div>` : ''}
    <div class="card"><h3>Ranking general</h3><table class="tb"><tbody>${filas.slice(0, 100).map((x, i) => `<tr${x.uid === S.user.uid ? ' style="background:rgba(212,175,55,.12)"' : ''}><td class="b" style="width:28px">${i + 1}</td><td><b>${esc(x.e.nombre || 'Sin nombre')}</b><div class="tiny muted">DT: ${esc(x.e.nombreDT || '—')}</div></td><td class="b" style="text-align:right;color:var(--au2)">${x.t}</td></tr>`).join('')}</tbody></table>
    <p class="tiny muted" style="margin-top:8px">Para jugar con tus amigos, usá los grupos del Prode: cada grupo muestra también su ranking de Fantasía.</p></div>`;
}
function fSheetElegir(pos) {
  const eq = fBorrador(), J = fJ(), v = FT.validar(eq, J), queda = FT.presupuesto - v.gasto, q = (P.fQ || '').toLowerCase(), fc = P.fClub || '';
  const porClub = {}; eq.plantel.forEach(id => { const c = (J[id] || {}).club; porClub[c] = (porClub[c] || 0) + 1; });
  const lista = Object.values(J).filter(j => j.pos === pos && !eq.plantel.includes(j.id) && (!fc || j.club === fc) && (!q || (j.n + ' ' + club(j.club).n).toLowerCase().includes(q)))
    .sort((a, b) => b.precio - a.precio).slice(0, 80);
  const clubes = [...new Set(Object.values(J).map(j => j.club))].map(club).sort((a, b) => a.n.localeCompare(b.n));
  abrirSheet(`<h3 style="margin-top:0">Fichar ${FT.nombrePuesto(pos, 1)}</h3><p class="small muted">Te quedan <b style="color:var(--au)">${fPrecio(queda)}</b></p>
    <input data-ch="fQ" data-pos="${pos}" value="${esc(P.fQ || '')}" placeholder="Buscar por apellido o club" style="margin:6px 0">
    <select data-ch="fClub" data-pos="${pos}"><option value="">Todos los clubes</option>${clubes.map(c => `<option value="${c.id}" ${fc === c.id ? 'selected' : ''}>${esc(c.n)}</option>`).join('')}</select>
    <div class="flista">${lista.map(j => { const caro = j.precio > queda + 1e-6, lleno = (porClub[j.club] || 0) >= FT.maxPorClub;
      return `<div class="row frow">${badge(club(j.club))}<div class="sp"><b>${esc(j.n)}</b><div class="tiny muted">${esc(corto(club(j.club)))}${j.num ? ' · #' + j.num : ''}${j.edad ? ' · ' + j.edad + ' años' : ''}</div></div><div class="b" style="color:var(--au2);margin-right:8px">${fPrecio(j.precio)}</div>
      <button class="btn sm ${caro || lleno ? '' : 'fill'}" data-act="fFichar" data-id="${j.id}" ${caro || lleno ? 'disabled' : ''}>${lleno ? 'Club lleno' : caro ? 'No alcanza' : 'Fichar'}</button></div>`; }).join('') || '<div class="empty">No hay jugadores con ese filtro.</div>'}</div>`);
}
function fSheetJugador(id, modo) {
  const eq = fBorrador(), j = fJ()[id]; if (!j) return;
  const tit = eq.tit.includes(id), mismos = eq.plantel.filter(x => x !== id && (fJ()[x] || {}).pos === j.pos && eq.tit.includes(x) !== tit);
  const pts = Object.entries(S.fant.P || {}).map(([n, d]) => [n, (d.p[id] || [])[0]]).filter(x => x[1] != null);
  abrirSheet(`<div class="row">${badge(club(j.club), 'lg')}<div class="sp"><h3 style="margin:0">${esc(j.n)}</h3><div class="small muted">${FT.puestos[j.pos]} · ${esc(club(j.club).n)}${j.num ? ' · #' + j.num : ''}</div></div><div class="b" style="color:var(--au)">${fPrecio(j.precio)}</div></div>
    ${pts.length ? `<p class="small" style="margin-top:10px">Puntos: ${pts.map(([n, p]) => `F${n}: <b>${p}</b>`).join(' · ')}</p>` : ''}
    ${modo === 'ver' ? '' : `<div class="col" style="gap:8px;margin-top:12px">
      ${tit ? `<button class="btn ${eq.cap === id ? '' : 'fill'} block" data-act="fCap" data-id="${id}">${eq.cap === id ? 'Ya es tu capitán' : 'Hacerlo capitán (suma doble)'}</button>` : ''}
      ${mismos.map(x => `<button class="btn block" data-act="fSwap" data-a="${id}" data-b="${x}">${tit ? 'Mandar al banco y que entre' : 'Poner de titular por'} ${esc(apellido(fJ()[x].n))}</button>`).join('')}
      <button class="btn ghost block" data-act="fVender" data-id="${id}">Vender (recuperás ${fPrecio(j.precio)})</button></div>`}`);
}
async function fGuardar() {
  const eq = fBorrador(), J = fJ(), v = FT.validar(eq, J);
  if (!S.user) { toast('Primero entrá con Google'); return S.login(); }
  if (!v.ok) return toast(v.errs[0]);
  if (!S.premium) return abrirSheet(`<h3 style="margin-top:0">Guardá tu 11 con Tablón Pro</h3><p class="small">La Fantasía de Primera es parte de Tablón Pro: guardás tu equipo, sumás puntos cada fecha y competís con tus amigos.</p><button class="btn fill block" data-go="cuenta">Ver planes</button>`);
  const cb = fCambios(eq); if (!cb.libre && cb.n > FT.cambiosPorFecha) return toast(`Para la Fecha ${cb.fecha} podés hacer hasta ${FT.cambiosPorFecha} cambios`);
  const ab = fAbierta(); if (!ab) return toast('La temporada de Fantasía terminó');
  const prev = S.fant.eq || {}, sup = eq.plantel.filter(x => !eq.tit.includes(x));
  const snap = Object.assign({}, prev.snap || {}, { ['f' + ab.n]: { tit: [...eq.tit], sup, cap: eq.cap } });
  await S.guardarEquipo({ nombre: eq.nombre.trim() || 'Mi 11', form: eq.form, plantel: [...eq.plantel], tit: [...eq.tit], cap: eq.cap, snap, temporada: FT.temporada });
  P.fRank = null; toast(`¡Listo! Tu 11 juega la Fecha ${ab.n}`); render();
}

V.campania = () => {
  if (!S.premium) return `<div class="hero"><div class="kick">Campaña DT</div><h2 style="margin:6px 0">Llevá a tu club a la gloria</h2><p class="small muted">Elegí un equipo y dirigilo fecha por fecha en el Apertura de la Liga Profesional (con playoffs) o en tu zona de la Primera Nacional (con la final por el ascenso). El resto de los partidos se simula solo.</p></div>${upsell('La Campaña DT')}`;
  let K = LS.get('camp', null);
  // Campañas empezadas antes del sorteo: Madryn ocupa el lugar del 2.º ascendido; si la zona cambió de equipos, se empieza de nuevo
  if (K && K.c === 'LPF' && JSON.stringify(K).includes('asc-reducido')) { K = JSON.parse(JSON.stringify(K).replaceAll('asc-reducido', 'madryn')); LS.set('camp', K); }
  if (K) { const ids = new Set((campEquipos(K) || []).map(t => t.id)); if (!ids.has(K.yo) || K.fechas.some(f => f.ps.some(p => !ids.has(p.h) && !ids.has(p.a)))) { LS.set('camp', null); K = null; } }
  if (!K) return `<div class="hero"><div class="kick">Campaña DT</div><h2 style="margin:6px 0">Nueva campaña</h2><p class="small muted">Liga Profesional: 15 fechas del Apertura y playoffs. Primera Nacional: tu zona completa y, si salís primero, la final por el ascenso.</p></div>
    <div class="card col"><label class="tiny muted b">Torneo</label><select id="kC">${sel([['LPF','Liga Profesional · Apertura'],['PN','Primera Nacional · tu zona']], 'LPF')}</select>
    <label class="tiny muted b">Tu equipo</label><select id="kYo">${['LPF','PN'].map(c => `<optgroup label="${esc(D.comps[c].nombre)}">${equiposDe(c).filter(t => !t.ph).map(t => `<option value="${c}|${t.id}">${esc(t.n)}</option>`).join('')}</optgroup>`).join('')}</select>
    <button class="btn fill" data-act="campNueva">Empezar campaña</button></div>`;
  const tb = campTabla(K), yo = club(K.yo), pos = tb.findIndex(x => x.id === K.yo) + 1, mio = campPartidoMio(K);
  let centro = '';
  if (K.fase === 'fin') centro = `<div class="hero c"><div class="kick">Fin de la campaña</div>${K.campeon === K.yo ? `<h2>🏆 ¡${K.c === 'LPF' ? 'CAMPEÓN DEL APERTURA' : 'ASCENDISTE A PRIMERA'}!</h2>` : `<h2>Terminaste ${K.pos}.º</h2><p class="small muted">${K.c === 'LPF' ? (K.pos > 16 ? 'Quedaste afuera de los playoffs.' : 'Te eliminaron en los playoffs.') + (K.campeon ? ' Campeón: ' + esc(club(K.campeon).n) + '.' : '') : K.pos <= 8 ? 'Te tocaría jugar el Reducido por el segundo ascenso.' : tb.length - K.pos < 2 ? 'Zona de descenso.' : 'Temporada de mitad de tabla.'}</p>`}
    <button class="btn fill" style="margin-top:10px" data-act="campBorrar">Nueva campaña</button></div>`;
  else if (mio) { const H = club(mio.h), A = club(mio.a);
    centro = `<div class="hero"><div class="kick">${K.fase === 'liga' ? 'Fecha ' + K.fechas[K.i].n + ' de ' + K.fechas[K.fechas.length - 1].n : K.fase === 'final' ? 'Final por el ascenso' : 'Playoffs · ' + { O: 'Octavos', C: 'Cuartos', S: 'Semifinal', F: 'FINAL' }[mio.ronda]}</div>
      <div class="marcador" style="margin-top:10px"><div>${badge(H, 'lg')}<div class="nm">${esc(H.n)}</div></div><div class="cz" style="color:var(--mu)">VS</div><div>${badge(A, 'lg')}<div class="nm">${esc(A.n)}</div></div></div>
      <div class="row" style="margin-top:14px"><button class="btn fill sp" data-act="campJugar">Dirigir el partido</button><button class="btn" data-act="campRapido">Simular</button></div></div>`; }
  const salir = K.fase !== 'fin' ? '<button class="btn ghost sm" data-act="campBorrar">Abandonar y empezar otra</button>' : '';
  return dos(`<div class="row" style="margin-top:12px">${badge(yo, 'lg')}<div class="sp"><div class="cz b" style="font-size:17px">${esc(yo.n)}</div><div class="small muted">${K.c === 'LPF' ? 'Apertura' : 'Primera Nacional · Zona ' + K.zona} · vas ${pos}.º</div></div></div>
  ${centro}${PC.matches ? salir : ''}`, `<h2>Tabla de tu campaña</h2><div class="card">${tablaHTML(tb, K.c, K.c === 'LPF' ? { cut: 16 } : { cut: 8, desc: 2 })}</div>
  ${PC.matches ? '' : salir}`);
};

/* ===== Clubes, canchas, formato ===== */
V.clubes = () => { const c = P.comp, comp = compE(c);
  return Object.entries(comp.zonas).map(([z, ts]) => `${c !== 'LPF' ? `<h2>Zona ${esc(z)}</h2>` : '<h2>Los 30 de Primera</h2>'}<div class="grid2">${ts.map(t => `<button class="card row" data-go="club/${t.id}" style="margin:0;text-align:left">${badge(t)}<div><b class="small">${esc(t.n)}</b><div class="tiny muted">${esc(t.ci || '')}</div></div></button>`).join('')}</div>`).join('') + firma(); };
V.club = id => {
  const t = club(id), comps = COMPS.filter(c => equiposDe(c).some(x => x.id === id)), c = comps[0] || P.comp;
  const fx = fixture(c), R = S.res[c] || {}, ps = []; fx.fechas.forEach(f => f.ps.forEach(p => { if (p.h === id || p.a === id) ps.push({ p, f }); }));
  const prox = ps.filter(x => !R[x.p.id] || R[x.p.id].e !== 'F').slice(0, PC.matches ? 8 : 5), jug = ps.filter(x => R[x.p.id] && R[x.p.id].e === 'F').slice(-5).reverse();
  const tb = c === 'LPF' ? tablaLPF('AN') : M.tabla(compE(c).zonas[M.zonaDe(compE(c), id)] || [], fx, R);
  const pos = tb.findIndex(x => x.id === id) + 1;
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Estadio ' + t.e + ' ' + (t.ci || ''))}`;
  const acciones = `<button class="btn block ${S.miClub === t.id ? '' : 'ghost'}" data-act="setMiClub" data-id="${t.id}" style="margin-bottom:10px">${S.miClub === t.id ? '★ Es tu club' : '☆ Seguir como mi club'}</button>
  <button class="btn fill block" data-act="dtDesde" data-l="${t.id}" data-v="${(prox[0] && (prox[0].p.h === id ? prox[0].p.a : prox[0].p.h)) || 'river'}" data-yo="${t.id}">Dirigilo en Modo DT</button>`;
  return `<button class="btn ghost sm" data-act="atras" style="margin-top:12px">‹ Volver</button>
  ${dos(`<div class="hero c"><div class="row" style="justify-content:center">${badge(t, 'xl')}</div><h2 style="margin:12px 0 2px">${esc(t.n)}</h2><div class="muted small">${t.a ? esc(t.a) + ' · ' : ''}${esc(t.ci || '')}${t.pr ? ', ' + esc(t.pr) : ''}</div>
    <div class="row" style="justify-content:space-around;margin-top:14px"><div><div class="kpi">${t.f || '—'}</div><div class="tiny muted">Fundado</div></div><div><div class="kpi">${pos || '—'}${pos ? '.º' : ''}</div><div class="tiny muted">${c === 'LPF' ? 'TABLA ANUAL' : 'EN SU ZONA'}</div></div><div><div class="kpi">${t.r}</div><div class="tiny muted">Rating DT</div></div></div>
    ${t.col ? `<div class="row" style="justify-content:center;margin-top:12px"><i style="width:22px;height:22px;border-radius:4px;background:${t.col[0]};border:1px solid var(--line)"></i><i style="width:22px;height:22px;border-radius:4px;background:${t.col[1]};border:1px solid var(--line)"></i><span class="tiny muted">Colores</span></div>` : ''}</div>
  <div class="card"><h3>${esc(t.e || 'Estadio a definir')}</h3><div class="small muted">${esc(t.ci || '')}${t.cap ? ' · capacidad ' + fmtN(t.cap) : ''}</div>${t.e && t.e !== 'A definir' ? `<a class="btn sm ghost" style="margin-top:10px" href="${maps}" target="_blank" rel="noopener">Cómo llegar</a>` : ''}</div>
  ${t.ph ? '<div class="aviso">' + ic('alerta') + '<div>Este lugar todavía no tiene dueño: se completa cuando terminen los torneos de ascenso.</div></div>' : ''}
  ${PC.matches ? acciones : ''}`, `<h2>Próximos partidos</h2><div class="card">${prox.map(x => filaPartido(x.p, c)).join('') || '<div class="small muted">Sin partidos pendientes.</div>'}</div>
  ${jug.length ? `<h2>Últimos resultados</h2><div class="card">${jug.map(x => filaPartido(x.p, c)).join('')}</div>` : ''}
  ${PC.matches ? '' : acciones}`)}`;
};
V.canchas = () => {
  const q = M.norm(P.qCancha || ''), todas = []; const vistos = new Set();
  COMPS.forEach(c => equiposDe(c).forEach(t => { if (t.ph || vistos.has(t.id)) return; vistos.add(t.id); todas.push(Object.assign({ comp: c }, t)); }));
  const f = todas.filter(t => (P.cComp || 'todas') === 'todas' || t.comp === P.cComp).filter(t => !q || M.norm(t.e + ' ' + t.n + ' ' + t.ci).includes(q)).sort((a, b) => (b.cap || 0) - (a.cap || 0));
  return `<h2>Canchas 2027</h2><input placeholder="Buscar estadio, club o ciudad" value="${esc(P.qCancha || '')}" data-ch="qCancha">
  <div class="chips" style="margin-top:10px">${[['todas','Todas'],['LPF','Primera'],['PN','Nacional'],['FA','Federal A']].map(([k, t]) => `<button class="chip ${(P.cComp || 'todas') === k ? 'on' : ''}" data-act="cComp" data-v="${k}">${t}</button>`).join('')}</div>
  <div class="card ls">${f.map(t => `<div class="list-sede">${badge(t)}<div class="sp"><b class="small">${esc(t.e)}</b><div class="tiny muted">${esc(t.n)} · ${esc(t.ci || '')}</div></div><div class="r"><div class="b small">${t.cap ? fmtN(t.cap) : '—'}</div>
    <a class="tiny" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Estadio ' + t.e + ' ' + (t.ci || ''))}" target="_blank" rel="noopener">Mapa</a></div></div>`).join('') || '<div class="empty">No hay canchas con esa búsqueda.</div>'}</div>
  <p class="tiny muted">Capacidades según las fichas públicas de cada torneo; pueden variar por obras o habilitaciones.</p>${firma()}`;
};
V.formato = () => `<h2>Cómo se juega en 2027</h2>${caja('tres', COMPS.map(c => `<div class="card"><h3 class="cz" style="color:var(--au)">${esc(D.comps[c].nombre)}</h3><p class="small">${esc(D.comps[c].formato)}</p><p class="tiny muted" style="margin-top:6px">${S.fxOf[c] ? 'Fixture oficial cargado.' : 'Fixture provisorio.'}</p></div>`).join(''))}<div class="aviso">${ic('info')}<div>${esc(D.notaProvisoria)}</div></div>${firma()}`;

/* Compra de Tablón Pro con Mercado Pago (pago único por temporada) */
const fmtPesos = n => '$' + Math.round(n).toLocaleString('es-AR');
function comprarPro() { if (!PRO.cobros || S.modo !== 'nube') return '';
  if (!P.precioPro) { P.precioPro = 'cargando'; fetch(PRO.cobros + '?accion=precio').then(r => r.json()).then(j => { P.precioPro = j.ok ? j : null; render(); }).catch(() => { P.precioPro = null; }); }
  const pv = P.precioPro && P.precioPro !== 'cargando' ? P.precioPro : null;
  if (!pv) return '<div class="empty" style="padding:12px">Cargando precios…</div>';
  const temp = pv.lanzamiento ? `<b class="cz" style="font-size:24px;color:var(--au)">${fmtPesos(pv.precio)}</b> <s class="muted small">${fmtPesos(pv.normal)}</s><div class="tiny" style="color:var(--au2)">Lanzamiento hasta el ${pv.hasta.split('-').reverse().slice(0, 2).join('/')}</div>` : `<b class="cz" style="font-size:24px;color:var(--au)">${fmtPesos(pv.precio)}</b>`;
  return `<div class="planes">
    <div class="plan dest"><div class="tiny b" style="color:var(--au2)">TEMPORADA ${esc(pv.temporada)} · LA MÁS CONVENIENTE</div>${temp}<div class="tiny muted">Un solo pago, todo el año</div><button class="btn fill block" style="margin-top:8px" data-act="comprarPro" data-plan="temporada">Pagar la temporada</button></div>
    ${pv.mensual ? `<div class="plan"><div class="tiny b muted">MENSUAL</div><b class="cz" style="font-size:24px">${fmtPesos(pv.mensual)}</b><div class="tiny muted">por mes · cancelás cuando quieras</div><button class="btn block" style="margin-top:8px" data-act="comprarPro" data-plan="mensual">Suscribirme</button></div>` : ''}</div>
    <button class="btn ghost block sm" style="margin-top:6px" data-act="verificarPro">Ya pagué: verificar</button>`; }
V.cuenta = () => {
  const datos = `  ${S.modo === 'local' ? '<div class="aviso">' + ic('prueba') + '<div><b>Modo prueba.</b> Tablón todavía no está conectado a la nube: todo se guarda en este teléfono y tenés todo desbloqueado para probar.</div></div>' : ''}
  ${S.modo === 'nube' ? (S.user ? `<div class="card row">${S.user.photoURL ? `<img src="${esc(S.user.photoURL)}" alt="" width="44" height="44" style="border-radius:50%">` : ''}<div class="sp"><b>${esc(S.user.displayName || S.user.email)}</b><div class="tiny muted">${S.premium ? '<span class="tag au">PRO</span>' : 'Versión gratis'}${S.admin ? ' <span class="tag cy">ADMIN</span>' : ''}</div></div><button class="btn sm ghost" data-act="logout">Salir</button></div>`
    : `<div class="card"><p class="small">Entrá con Google para guardar tu Prode en la nube, sumarte a grupos y activar Tablón Pro.</p><button class="btn fill" style="margin-top:10px" data-act="login">Entrar con Google</button></div>`) : ''}
  <div class="card col"><label class="tiny muted b">Tu nombre en los rankings</label><div class="row"><input id="nom" value="${esc(S.nombre)}" maxlength="24" placeholder="Cómo te ven tus amigos"><button class="btn sm" data-act="guardarNom">Guardar</button></div></div>`;
  const pro = `
  <div class="card col"><h3>Tablón Pro</h3>${S.premium ? `<p class="small">Tenés Tablón Pro: Fútbol de Fantasía de Primera, Campaña DT completa y crear grupos de Prode.${S.proHasta ? ` <span class="tiny muted">${S.plan === 'mensual' ? 'Se renueva' : 'Vigente hasta'} el ${new Date(S.proHasta).toLocaleDateString('es-AR')}.</span>` : ''}</p>` : `<p class="small muted">Desbloqueá el <b>Fútbol de Fantasía de Primera</b>, la Campaña DT y la creación de grupos de Prode.</p>${comprarPro()}
    <div class="tiny muted b" style="margin-top:12px">¿Te regalaron una clave?</div><div class="row"><input id="clave" placeholder="TBL-XXXX-XXXX" autocapitalize="characters"><button class="btn sm" data-act="canjear">Activar</button></div>
    ${PRO.cobros ? '' : `<a class="small" href="https://wa.me/${PRO.whatsapp}?text=${encodeURIComponent('Hola, quiero una clave de Tablón Pro')}" target="_blank" rel="noopener">¿No tenés clave? Pedila por WhatsApp</a>`}`}</div>`;
  const resto = `
  ${S.user ? `<div class="card"><div class="tiny muted b">Tu código de usuario</div><div class="row" style="margin-top:6px"><code class="small" style="word-break:break-all">${esc(S.user.uid)}</code><button class="btn sm ghost" data-act="copiar" data-t="${esc(S.user.uid)}">Copiar</button></div><p class="tiny muted" style="margin-top:6px">Sirve para darte permisos de administrador.</p></div>` : ''}
  <div class="card row"><div class="tic">${ic('lista', 24)}</div><div class="sp"><b>Manual de uso</b><div class="tiny muted">Todo Tablón explicado, con capturas (PDF)</div></div><a class="btn sm" href="manual-tablon.pdf" target="_blank" rel="noopener" download="Manual-Tablon.pdf">Descargar</a></div>
  ${S.admin ? `<button class="btn block" data-go="admin">${ic('llave', 18)} Panel de administración</button>` : ''}
  `;
  return `<h2>Mi cuenta</h2>
  ${PC.matches ? dos(datos + resto, pro) : datos + pro + resto}${firma()}`;
};

/* ===== Copas: Copa Argentina ===== */
const CUP = D.copas.CA;
const rondaNombre = n => (CUP.rondas.find(x => x[0] === String(n)) || [, ''])[1];
function ganadorKO(p, r) { if (!p.h || !p.a || !r || r.e !== 'F' || r.l == null) return null;
  if (r.l > r.v) return p.h; if (r.v > r.l) return p.a; return r.p === 'l' ? p.h : r.p === 'v' ? p.a : null; }
function cuadroCA() {
  const of = S.fxOf.CA, R = S.res.CA || {}, meta = (of && of.meta) || {}, k = 'CA' + (of ? of.ts : 0) + M.hash(JSON.stringify(R));
  if (_cache[k]) return _cache[k];
  const rondas = [];
  CUP.rondas.forEach(([n], ri) => {
    const ps = ri === 0 ? (of && of.cuadro ? of.cuadro.map(([h, a]) => ({ h, a })) : Array.from({ length: 32 }, () => ({})))
      : Array.from({ length: rondas[ri - 1].length / 2 }, (_, i) => ({ h: rondas[ri - 1][2 * i].w || null, a: rondas[ri - 1][2 * i + 1].w || null, hl: 'Ganador ' + (2 * i + 1) + ' de ' + CUP.rondas[ri - 1][1].toLowerCase(), al: 'Ganador ' + (2 * i + 2) + ' de ' + CUP.rondas[ri - 1][1].toLowerCase() }));
    ps.forEach((p, i) => { p.id = 'CA-' + n + '-' + String(i + 1).padStart(2, '0'); p.ko = true; p.neutral = true; p.ronda = n; Object.assign(p, meta[p.id] || {}); p.w = ganadorKO(p, R[p.id]); });
    rondas.push(ps);
  });
  return _cache[k] = { rondas, sorteado: !!(of && of.cuadro), campeon: rondas[rondas.length - 1][0].w || null };
}
function idsCopa() { const nuevos = (S.fxOf.CA?.equipos || []).map(t => t.id);
  return CUP.cats.map(cat => ({ t: cat.t, ids: cat.ids.map(id => club(id).ph && nuevos.length ? nuevos.shift() : id) })); }
V.copas = () => {
  const sel = P.copa || 'CA';
  return `<div class="chips" style="margin:12px 0 0">${[['CA','Copa Argentina'],['LIB','Libertadores'],['SUD','Sudamericana'],['AFA','Supercopas']].map(([k, t]) => `<button class="chip ${sel === k ? 'on' : ''}" data-act="copaSel" data-v="${k}">${t}</button>`).join('')}</div>` + (esConm(sel) ? vistaConm(sel) : sel === 'AFA' ? vistaAFA() : vistaCA());
};
function vistaCA() {
  const K = cuadroCA(), R = S.res.CA || {}, tab = P.copaTab || 'cuadro', cats = idsCopa(), todos = cats.flatMap(x => x.ids);
  const conf = todos.filter(id => !club(id).ph).length, mi = S.miClub && todos.includes(S.miClub) ? club(S.miClub) : null;
  const abierta = (K.rondas.findIndex(ps => ps.some(p => p.h && p.a && !(R[p.id] && R[p.id].e === 'F'))) + 1) || 1;
  const rd = P.copaRonda || String(abierta), ps = K.rondas[+rd - 1] || K.rondas[0];
  let miHTML = '';
  if (mi) { const suyos = K.rondas.flat().filter(p => p.h === mi.id || p.a === mi.id), ult = suyos[suyos.length - 1];
    const fuera = ult && ult.h && ult.a && R[ult.id] && R[ult.id].e === 'F' && ult.w && ult.w !== mi.id;
    miHTML = `<div class="card"><h3>${esc(corto(mi))} en la Copa</h3>${!K.sorteado ? `<p class="small">Está entre los 64. Su rival de 32avos sale en el sorteo.</p>`
      : `<p class="small muted">${K.campeon === mi.id ? '¡Campeón de la Copa Argentina!' : fuera ? 'Quedó eliminado en ' + esc(rondaNombre(ult.ronda).toLowerCase()) + '.' : 'Sigue en carrera: ' + esc(rondaNombre(ult.ronda).toLowerCase()) + '.'}</p>${filaPartido(ult, 'CA')}`}</div>`; }
  const tabs = [['cuadro','Cuadro'],['clasificados','Clasificados'],['formato','Cómo se juega']];
  return `<div class="hero"><div class="kick">Copa Argentina ${CUP.edicion}</div>
    <div class="row" style="margin-top:10px;justify-content:space-around"><div class="c"><div class="kpi" data-roll="64">64</div><div class="tiny muted">Equipos</div></div>
    <div class="c"><div class="kpi" data-roll="${conf}">${conf}</div><div class="tiny muted">Confirmados</div></div>
    <div class="c"><div class="kpi cz" style="font-size:22px">${K.sorteado ? 'SÍ' : 'NO'}</div><div class="tiny muted">Sorteado</div></div></div>
    <p class="tiny muted c" style="margin-top:10px">${esc(CUP.premio)}</p></div>
  <div class="chips" style="margin:12px 0">${tabs.map(([k, t]) => `<button class="chip ${tab === k ? 'on' : ''}" data-act="copaTab" data-v="${k}">${t}</button>`).join('')}</div>
  ${tab === 'cuadro' ? `${!K.sorteado ? `<div class="aviso">${ic('reloj')}<div><b>Todavía no se sorteó el cuadro.</b> ${esc(CUP.sorteo)} Cuando salga, se carga acá y vas a ver todos los cruces hasta la final.</div></div>` : ''}
    ${miHTML}
    ${K.campeon ? `<div class="hero c"><div class="kick">Campeón de la Copa Argentina ${CUP.edicion}</div><div class="row" style="justify-content:center;margin-top:8px">${badge(club(K.campeon), 'lg')}<h2>${esc(club(K.campeon).n)}</h2></div></div>` : ''}
    ${K.sorteado ? `<div class="chips" style="margin:6px 0 10px">${[['llave','Llave'],['ronda','Por ronda']].map(([k, t]) => `<button class="chip ${(P.copaVista || 'llave') === k ? 'on' : ''}" data-act="copaVista" data-v="${k}">${t}</button>`).join('')}</div>
      ${(P.copaVista || 'llave') === 'llave' ? llaveCA(K, mi) : `<div class="chips" style="margin:0 0 10px">${CUP.rondas.map(([n, t]) => `<button class="chip ${rd === n ? 'on' : ''}" data-act="copaRonda" data-v="${n}">${t}</button>`).join('')}</div>
      <div class="card lp">${ps.map(p => filaPartido(p, 'CA')).join('')}</div>
      <p class="tiny muted c">${+rd < CUP.rondas.length ? 'Los ganadores de cada par de partidos se cruzan en la ronda siguiente.' : 'Partido único por el título.'}</p>`}` : ''}`
  : tab === 'clasificados' ? cats.map(cat => `<div class="card"><h3>${esc(cat.t)} · ${cat.ids.length}</h3><div class="clasif">${cat.ids.map(id => { const t = club(id);
      return `<button class="cl${t.ph ? ' tbd' : ''}" data-go="club/${esc(id)}">${badge(t)}<span>${esc(t.ph ? t.n : corto(t))}</span></button>`; }).join('')}</div></div>`).join('')
    + `<p class="tiny muted c">Clasificación según el Boletín de la AFA y las tablas finales de 2026.</p>`
  : `${caja('tres', `<div class="card"><h3>Cómo se juega</h3><p class="small">${esc(CUP.formato)}</p></div><div class="card"><h3>El premio</h3><p class="small">${esc(CUP.premio)}</p></div><div class="card"><h3>El sorteo</h3><p class="small">${esc(CUP.sorteo)}</p></div>`)}`}
  ${S.admin ? adminCopa() : ''}
  ${firma()}`;
}
/* Llave de 64: una columna por ronda; cada cruce ocupa 2^ronda renglones, así queda centrado entre los dos que lo alimentan */
function llaveCA(K, mi) {
  const R = S.res.CA || {};
  const lado = (p, k) => { const id = k ? p.a : p.h, t = id ? club(id) : null, r = R[p.id], g = r && r.l != null ? (k ? r.v : r.l) : '';
    const pen = r && r.p && r.p === (k ? 'v' : 'l') ? '<i class="pen">p</i>' : '';
    return `<div class="${p.w && p.w === id ? 'w' : ''}${t && mi && t.id === mi.id ? ' yo' : ''}"><span>${t ? esc(corto(t)) : '<em>A definir</em>'}</span><b>${g}${pen}</b></div>`; };
  const cols = K.rondas.map((ps, ri) => ps.map((p, i) => {
    const cls = ['cell', 'r' + ri, ri < K.rondas.length - 1 ? (i % 2 ? 'impar' : 'par') : 'fin', p.w ? 'ok' : '', mi && (p.h === mi.id || p.a === mi.id) ? 'mio' : ''].join(' ');
    return `<div class="${cls}" style="grid-column:${ri + 1};grid-row:${2 + i * (1 << ri)} / span ${1 << ri}"><div class="lm" data-go="partido/${p.id}">${lado(p, 0)}${lado(p, 1)}</div></div>`; }).join('')).join('');
  const tit = CUP.rondas.map(([, t], ri) => `<div class="kt" style="grid-column:${ri + 1};grid-row:1">${t}</div>`).join('');
  return `<p class="tiny muted" style="margin:-2px 0 8px">${PC.matches ? '' : 'Deslizá hacia la derecha para seguir la llave hasta la final. '}Tocá un cruce para ver el partido.</p>
  <div class="kc-wrap"><div class="kc">${tit}${cols}</div></div>`;
}
const PROMPT_CA = `Te paso el cuadro OFICIAL de la Copa Argentina 2027 (32avos de final). Devolveme SOLO la lista de los 32 partidos, uno por renglón, EN EL ORDEN DEL CUADRO de arriba hacia abajo (así los ganadores de los partidos 1 y 2 se cruzan en 16avos, los de 3 y 4, y así), con este formato exacto:
Club A - Club B
Usá el nombre completo y habitual de cada club. No agregues números, títulos ni texto antes o después.
Este es el cuadro:
`;
function adminCopa() { const of = S.fxOf.CA;
  return `<div class="card au"><h3>Cargar el sorteo (admin)</h3><p class="small">Estado: ${of && of.cuadro ? `<span class="tag ok">CARGADO</span> el ${new Date(of.ts).toLocaleDateString('es-AR')}` : '<span class="tag au">SIN SORTEO</span>'}</p>
    <ol class="small muted" style="margin:8px 0 8px 18px"><li>Tocá «Copiar texto para la IA».</li><li>Pegalo en ChatGPT, Gemini o Claude junto con el cuadro oficial (texto o foto).</li><li>Pegá acá los 32 partidos que te devuelve, uno por renglón.</li></ol>
    <button class="btn sm" data-act="copiar" data-t="${esc(PROMPT_CA)}">Copiar texto para la IA</button>
    <textarea id="txtCA" rows="6" style="margin-top:8px" placeholder="Boca Juniors - Gimnasia y Esgrima (Chivilcoy)&#10;River Plate - Luján"></textarea>
    <div class="row" style="margin-top:8px"><button class="btn sp" data-act="admCA">Revisar cuadro</button>${of && of.cuadro ? '<button class="btn ghost sm" data-act="admCABorrar">Volver al sorteo de la app</button>' : ''}</div><div id="caOut"></div>
    <p class="tiny muted" style="margin-top:6px">Los resultados se cargan tocando cada partido. Si empatan, elegí quién ganó por penales: el ganador pasa solo a la ronda siguiente.</p></div>
  ${escudosCopa()}`; }
function escudosCopa() { const ts = idsCopa().flatMap(x => x.ids).map(club).filter(t => !t.ph), con = ts.filter(t => escudo(t.id)).length;
  return `<div class="card au"><h3>Escudos de la Copa (admin)</h3><p class="small muted">Están los 64 clubes. Los que ya tienen escudo en su liga aparecen con él. Elegí varias imágenes juntas (nombradas como el club, por ejemplo <code>arsenal.png</code>) o tocá un lugar para cargar ese solo. Cada escudo se guarda en la liga del club, así sirve en toda la app.</p>
    <input type="file" accept="image/*" multiple data-ch="escFiles" data-c="CA" style="margin-top:8px"><div id="escOut"></div>
    <div class="escgrid">${ts.map(t => { const e = escudo(t.id); return `<label class="escit" title="${esc(t.n)}">${e ? `<img src="${e}" alt="">` : `<span>${esc(t.c)}</span>`}<input type="file" accept="image/*" data-ch="escUno" data-id="${t.id}" data-c="${compDeClub(t.id)}" hidden></label>`; }).join('')}</div>
    <p class="tiny muted">${con} de ${ts.length} con escudo.</p></div>`; }
function adminSede(c, p) { const m = (S.fxOf[c]?.meta || {})[p.id] || {};
  if (c === 'CA' && !S.fxOf.CA?.cuadro) return '';
  return `<div class="card au"><h3>Fecha y sede (admin)</h3><div class="row wrapf" style="gap:6px"><input type="date" id="mD" value="${esc(m.d || '')}" style="max-width:160px"><input type="time" id="mT" value="${esc(m.t || '')}" style="max-width:110px"></div>
    <div class="row" style="margin-top:6px"><input id="mS" placeholder="Estadio" value="${esc(m.s || '')}"><input id="mC" placeholder="Ciudad" value="${esc(m.ci || '')}"></div>
    <button class="btn fill sm" style="margin-top:8px" data-act="admCAMeta" data-c="${c}" data-id="${p.id}">Guardar fecha y sede</button></div>`; }
function revisarCuadro(txt) {
  const pool = idsCopa().flatMap(x => x.ids).map(club).filter(t => !t.ph), nuevos = [], errores = [];
  const lineas = txt.split(/\n/).map(l => l.replace(/^\s*\d+[.)-]?\s*/, '').trim()).filter(Boolean);
  if (lineas.length !== 32) errores.push(`Hay ${lineas.length} partidos y tienen que ser 32.`);
  const pares = lineas.map((l, i) => { const par = l.split(/\s+(?:-|–|—|vs\.?)\s+/i).map(x => x.trim());
    if (par.length !== 2) { errores.push(`Renglón ${i + 1}: no entiendo «${l}».`); return [null, null]; } return par; });
  // 1.º los nombres exactos; después los parecidos, solo entre los clubes que quedan libres
  const exacto = n => pool.find(t => M.norm(t.n) === M.norm(n) || M.norm(corto(t)) === M.norm(n) || M.norm(t.c) === M.norm(n));
  const usados = new Set(); pares.flat().forEach(n => { const t = n && exacto(n); if (t) usados.add(t.id); });
  const vistos = new Set();
  const cuadro = pares.map(par => par.map(n => { if (!n) return null;
    let t = exacto(n) || buscarClub(n, pool.filter(x => !usados.has(x.id)));
    if (t && !exacto(n)) usados.add(t.id);
    if (!t) { const id = M.norm(n).replace(/ /g, '-'); t = nuevos.find(x => x.id === id) || { id, n, c: n.replace(/\(.*\)/, '').trim().slice(0, 3).toUpperCase(), r: 52, e: '' }; if (!nuevos.includes(t)) nuevos.push(t); }
    if (vistos.has(t.id)) errores.push(`${t.n} aparece dos veces.`); vistos.add(t.id); return t.id; }));
  return { cuadro, nuevos, errores };
}
let caPendiente = null;

/* ===== Copas CONMEBOL (Libertadores y Sudamericana): mismo motor ===== */
const CONM = ['LIB', 'SUD'], esConm = c => CONM.includes(c);
const paisDe = id => club(id).pais || 'ARG';
const FASE_T = { G: 'Grupos', F2: 'Fase 2', F1: 'Fase 1', P: '1.ª fase' };
const RONDA_T = { F1: 'Fase 1', F2: 'Fase 2', F3: 'Fase 3', P: 'Primera fase', PO: 'Playoffs', O: 'Octavos', Q: 'Cuartos', S: 'Semifinal' };
/* Una serie de ida y vuelta: en la vuelta es local el visitante de la ida. Si empatan en el global, penales en la vuelta. */
function serieKO(id, h, a, R, fI, fV, hl, al, meta, et) {
  const ida = Object.assign({ id: id + '-i', h, a, hl, al, d: fI, serie: id, et: et + ' · Ida' }, meta[id + '-i'] || {}),
        vta = Object.assign({ id: id + '-v', h: a, a: h, hl: al, al: hl, d: fV, serie: id, ko: true, et: et + ' · Vuelta' }, meta[id + '-v'] || {});
  const ri = R[ida.id], rv = R[vta.id]; let gh = null, ga = null, w = null;
  if (ri && ri.l != null) { gh = ri.l; ga = ri.v; }
  if (rv && rv.l != null) { gh = (gh || 0) + rv.v; ga = (ga || 0) + rv.l; }
  if (h && a && ri && ri.e === 'F' && rv && rv.e === 'F') w = gh > ga ? h : ga > gh ? a : rv.p === 'l' ? a : rv.p === 'v' ? h : null;
  return { id, h, a, hl, al, ida, vta, gh, ga, w, et, pen: rv && rv.p && gh === ga ? (rv.p === 'l' ? a : h) : null };
}
const RR4 = [[[0,1],[2,3]],[[2,0],[3,1]],[[0,3],[1,2]],[[1,0],[3,2]],[[0,2],[1,3]],[[3,0],[2,1]]];
function tablaGrupo(ids, ps, R) {
  const t = {}; ids.forEach(id => t[id] = { id, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, dg: 0, pts: 0 });
  ps.forEach(p => { const r = R[p.id]; if (!r || r.e !== 'F' || r.l == null || !t[p.h] || !t[p.a]) return; const H = t[p.h], A = t[p.a];
    H.pj++; A.pj++; H.gf += r.l; H.gc += r.v; A.gf += r.v; A.gc += r.l;
    if (r.l > r.v) { H.g++; A.p++; H.pts += 3; } else if (r.l < r.v) { A.g++; H.p++; A.pts += 3; } else { H.e++; A.e++; H.pts++; A.pts++; } });
  return Object.values(t).map(x => (x.dg = x.gf - x.gc, x)).sort((a, b) => b.pts - a.pts || b.dg - a.dg || b.gf - a.gf || club(a.id).n.localeCompare(club(b.id).n));
}
function cupoEf(c) { const cl = (S.fxOf[c] || {}).clasif || {}; return D.copas[c].cupos.map(k => Object.assign({}, k, { club: cl[k.k] || k.club })); }
function cuadroConm(c) {
  const CP = D.copas[c], of = S.fxOf[c] || {}, R = S.res[c] || {}, F = CP.fechas, meta = of.meta || {}, k = c + (of.ts || 0) + M.hash(JSON.stringify(R));
  if (_cache[k]) return _cache[k];
  const W = {}, ref = x => { if (!x) return [null, 'A definir']; const m = /^W:(.+)$/.exec(x); return m ? [W[m[1]] || null, 'Ganador ' + m[1].replace('-', ' · ')] : [x, null]; };
  const fase = key => ((of.previas || {})[key] || []).map(([x, y], i) => { const [h, hl] = ref(x), [a, al] = ref(y), id = key + '-' + (i + 1);
    const sr = serieKO(`${c}-${id}`, h, a, R, F[key][0], F[key][1], hl, al, meta, RONDA_T[key] + ' · Serie ' + (i + 1)); W[id] = sr.w; return sr; });
  const previas = {}; CP.previas.forEach(([key]) => previas[key] = fase(key));
  const grupos = {}; Object.entries(of.grupos || {}).sort().forEach(([g, ids]) => {
    const ps = RR4.flatMap((md, mi) => md.map(([x, y], j) => Object.assign({ id: `${c}-G-${g}-${mi * 2 + j + 1}`, h: ids[x], a: ids[y], d: F.G[mi], md: mi + 1, et: `Grupo ${g} · Fecha ${mi + 1}` }, meta[`${c}-G-${g}-${mi * 2 + j + 1}`] || {})));
    grupos[g] = { ids, ps, tabla: tablaGrupo(ids, ps, R) }; });
  const PO = CP.conPlayoffs ? (of.playoffs || []).map(([x, y], i) => { const [h, hl] = ref(x), [a, al] = ref(y), sr = serieKO(`${c}-PO-${i + 1}`, h, a, R, F.PO[0], F.PO[1], hl, al, meta, 'Playoffs · Serie ' + (i + 1)); W['PO-' + (i + 1)] = sr.w; return sr; }) : [];
  const oc = of.octavos || Array.from({ length: 8 }, () => [null, null]);
  const O = oc.map(([x, y], i) => { const [h, hl] = ref(x), [a, al] = ref(y); return serieKO(`${c}-O-${i + 1}`, h, a, R, F.O[0], F.O[1], hl || 'A definir', al || 'A definir', meta, 'Octavos · Serie ' + (i + 1)); });
  const sig = (prev, key, n, lbl) => Array.from({ length: n }, (_, i) => serieKO(`${c}-${key}-${i + 1}`, prev[2 * i].w || null, prev[2 * i + 1].w || null, R, F[key][0], F[key][1], `Ganador ${lbl} ${2 * i + 1}`, `Ganador ${lbl} ${2 * i + 2}`, meta, RONDA_T[key] + ' · Serie ' + (i + 1)));
  const Q = sig(O, 'Q', 4, 'octavos'), Sm = sig(Q, 'S', 2, 'cuartos');
  const fin = Object.assign({ id: c + '-F', h: Sm[0].w || null, a: Sm[1].w || null, hl: 'Ganador semifinal 1', al: 'Ganador semifinal 2', d: F.F[0], ko: true, neutral: true, et: 'Final', s: CP.finalSede || undefined }, meta[c + '-F'] || {});
  fin.w = ganadorKO(fin, R[c + '-F']);
  const series = [...Object.values(previas).flat(), ...PO, ...O, ...Q, ...Sm];
  return _cache[k] = { previas, grupos, PO, O, Q, S: Sm, fin, series, campeon: fin.w, sorteoG: !!of.grupos, sorteoO: !!of.octavos, sorteoP: !!of.previas, sorteoPO: !!of.playoffs };
}
const buscarSerie = id => { const c = id.split('-')[0]; return esConm(c) ? cuadroConm(c).series.find(x => x.id === id) : c === 'AFA' ? cuadroAFA().series.find(x => x.id === id) : null; };
function serieCard(p) { const sr = buscarSerie(p.serie); if (!sr) return '';
  const H = sr.h ? club(sr.h) : null, A = sr.a ? club(sr.a) : null, otra = p.id.endsWith('-i') ? sr.vta : sr.ida;
  return `<div class="card"><h3>La serie</h3><div class="row" style="justify-content:space-between"><b class="small">${H ? esc(corto(H)) : esc(sr.hl || 'A definir')}</b><span class="score">${sr.gh != null ? sr.gh + ' - ' + sr.ga : '—'}</span><b class="small">${A ? esc(corto(A)) : esc(sr.al || 'A definir')}</b></div>
    <p class="tiny muted c" style="margin-top:4px">Resultado global${sr.pen ? ' · pasó por penales ' + esc(club(sr.pen).n) : sr.w ? ' · pasa ' + esc(club(sr.w).n) : ''}</p>
    <button class="btn ghost sm block" style="margin-top:8px" data-go="partido/${otra.id}">Ver el partido de ${otra.id.endsWith('-i') ? 'ida' : 'vuelta'}</button></div>`; }
const paisTag = id => { const pa = club(id).pais; return pa ? `<small class="pais">${pa}</small>` : ''; };
function filaSerie(sr) {
  const c = sr.id.split('-')[0];
  const lado = (id, lbl, g) => `<div class="${sr.w && sr.w === id ? 'w' : ''}"><span>${id ? esc(corto(club(id))) + ' ' + paisTag(id) : '<em>' + esc(lbl || 'A definir') + '</em>'}</span><b>${g ?? ''}${sr.pen && sr.pen === id ? '<i class="pen">p</i>' : ''}</b></div>`;
  const leg = (p, t) => { const r = (S.res[c] || {})[p.id]; return `<span>${t}: ${r && r.l != null ? r.l + '-' + r.v : fmtF(p.d)}</span>`; };
  return `<div class="lm serie" data-go="serie/${sr.id}">${lado(sr.h, sr.hl, sr.gh)}${lado(sr.a, sr.al, sr.ga)}<div class="legs">${leg(sr.ida, 'Ida')}${leg(sr.vta, 'Vuelta')}</div></div>`; }
const ladoSerie = (sr, k) => { const id = k ? sr.a : sr.h, t = id ? club(id) : { n: k ? sr.al : sr.hl, c: '?', ph: 1 }; return `<div${id ? ` data-go="club/${id}"` : ''}>${badge(t, 'lg')}<div class="nm">${esc(t.n)}</div></div>`; };
V.serie = id => { const sr = buscarSerie(id); if (!sr) return '<div class="empty">No encontré esa serie.</div>';
  const c = id.split('-')[0];
  return `<button class="btn ghost sm" data-act="atras" style="margin-top:12px">‹ Volver</button>
  <div class="hero"><div class="kick c">${esc(D.copas[c].nombre)} · ${esc(sr.et)}</div>
    <div class="marcador" style="margin-top:14px">${ladoSerie(sr, 0)}<div>${sr.gh != null ? `<div class="g">${sr.gh} - ${sr.ga}</div>` : '<div class="cz" style="font-size:22px;color:var(--mu)">VS</div>'}<div class="tiny muted b" style="margin-top:6px">${sr.w ? 'PASA ' + esc(corto(club(sr.w)).toUpperCase()) + (sr.pen ? ' POR PENALES' : '') : 'GLOBAL'}</div></div>${ladoSerie(sr, 1)}</div></div>
  <div class="card"><h3>Ida</h3>${filaPartido(sr.ida, c)}</div><div class="card"><h3>Vuelta</h3>${filaPartido(sr.vta, c)}</div>
  <p class="tiny muted c">Si empatan en el global, se define por penales en la vuelta.</p>`; };
function tablaG(G, c, mi, nota) {
  return `<table class="tb"><thead><tr><th>#</th><th style="text-align:left">Equipo</th><th>PJ</th><th>DG</th><th>PTS</th></tr></thead><tbody>
  ${G.tabla.map((x, i) => { const t = club(x.id); return `<tr class="${i === (c === 'SUD' ? 0 : 1) ? 'cut' : ''}${x.id === mi ? ' yo' : ''}" data-go="club/${t.id}"><td><span class="pos">${i + 1}</span></td><td class="n"><div>${badge(t)}<span>${esc(corto(t))} ${paisTag(t.id)}</span></div></td><td>${x.pj}</td><td>${x.dg > 0 ? '+' : ''}${x.dg}</td><td class="pts">${x.pts}</td></tr>`; }).join('')}</tbody></table>
  <p class="tiny muted" style="margin-top:6px">${nota}</p>`; }
/* Terceros de grupo de la Libertadores (van a los playoffs de la Sudamericana) */
function tercerosLIB() { const L = cuadroConm('LIB'); return Object.entries(L.grupos).map(([g, G]) => ({ g, id: G.tabla[2]?.id, fin: G.ps.every(p => (S.res.LIB || {})[p.id]?.e === 'F') })); }
function perdedoresF3() { const L = cuadroConm('LIB'); return (L.previas.F3 || []).map(sr => sr.w ? (sr.w === sr.h ? sr.a : sr.h) : null); }
function vistaConm(c) {
  const CP = D.copas[c], L = cuadroConm(c), tk = c + 'Tab', tab = P[tk] || 'clasificados', cup = cupoEf(c), conf = cup.filter(k => k.club).length, mi = S.miClub, tot = cup.length;
  const tabs = [['clasificados','Clasificados'],['previas', c === 'SUD' ? 'Primera fase' : 'Fases previas'],['grupos','Grupos']].concat(CP.conPlayoffs ? [['playoffs','Playoffs']] : [], [['llave','Llave'],['formato','Cómo se juega']]);
  let cuerpo = '';
  if (tab === 'clasificados') {
    const C = CP.candidatos;
    cuerpo = caja('mosaico', Object.keys(CP.paises).map(pa => { const ks = cup.filter(k => k.pais === pa); if (!ks.length) return '';
      return `<div class="card"><h3>${esc(CP.paises[pa])} · ${ks.length}</h3>${ks.map(k => { const t = k.club ? club(k.club) : null;
        const cand = !t && C[k.k] ? C[k.k].map(id => esc(corto(club(id)))).join(' / ') : '';
        return `<div class="cupo"${t ? ` data-go="club/${t.id}"` : ''}><span class="tag ${k.f === 'G' ? 'ok' : 'au'}">${FASE_T[k.f]}</span><div class="sp"><div class="small muted">${esc(k.t)}</div>
          ${t ? `<div class="row">${badge(t)}<b>${esc(t.n)}</b></div>` : `<div class="b" style="color:var(--mu)">A confirmar${cand ? ': ' + cand : ''}</div>`}${!t && k.nota ? `<div class="tiny muted">${esc(k.nota)}</div>` : ''}</div></div>`; }).join('')}</div>`; }).join('')
      + (c === 'SUD' ? `<div class="card"><h3>Desde la Libertadores · 12</h3><p class="small">Los 4 perdedores de la Fase 3 entran a la fase de grupos, y los 8 terceros de grupo, a los playoffs.</p>${perdedoresF3().some(Boolean) ? '<div class="small" style="margin-top:6px">Perdedores de la Fase 3: ' + perdedoresF3().filter(Boolean).map(id => esc(corto(club(id)))).join(', ') + '</div>' : ''}</div>` : ''))
      + `<p class="tiny muted c">Clasificados definitivos al 22 de diciembre de 2026.</p>`;
  } else if (tab === 'previas') {
    cuerpo = !L.sorteoP ? `<div class="aviso">${ic('reloj')}<div><b>Todavía no están los cruces.</b> ${c === 'SUD' ? 'La primera fase arranca el 23 de febrero de 2027: cruces de ida y vuelta entre clubes del mismo país; los 16 ganadores pasan a grupos.' : 'Arrancan el 2 de febrero de 2027. Los 4 ganadores de la Fase 3 van a la fase de grupos; los 4 perdedores, a la Copa Sudamericana.'}</div></div>`
      : CP.previas.map(([k, n, t]) => (L.previas[k] || []).length ? `<h2>${t}</h2><div class="series">${L.previas[k].map(filaSerie).join('')}</div>` : '').join('')
      + `<p class="tiny muted c">Ida y vuelta. Si empatan en el global, penales. Días y horarios en hora argentina.${c === 'LIB' ? ' En la Fase 3, la localía se define por el ranking de la CONMEBOL.' : ''}</p>`;
  } else if (tab === 'grupos') {
    const gk = c + 'Grupo', gs = Object.keys(L.grupos), g = P[gk] && L.grupos[P[gk]] ? P[gk] : gs[0];
    if (!gs.length) cuerpo = `<div class="aviso">${ic('reloj')}<div><b>Los grupos se sortean el 17 de marzo de 2027.</b> Son 8 grupos de 4. ${c === 'SUD' ? 'El 1.º va directo a octavos y el 2.º juega los playoffs contra un tercero de la Libertadores.' : 'Pasan los 2 primeros a octavos y el 3.º va a la Copa Sudamericana.'}</div></div>`;
    else { const G = L.grupos[g];
      cuerpo = `<div class="chips" style="margin:0 0 10px">${gs.map(x => `<button class="chip ${x === g ? 'on' : ''}" data-act="conmGrupo" data-c="${c}" data-v="${x}">Grupo ${x}</button>`).join('')}</div>
      <div class="card"><h3>Grupo ${g}</h3>${tablaG(G, c, mi, c === 'SUD' ? 'El 1.º va a octavos; el 2.º, a los playoffs contra un tercero de la Libertadores.' : 'Los 2 primeros van a octavos. El 3.º pasa a la Copa Sudamericana.')}</div>
      ${caja('fechas-g', [1,2,3,4,5,6].map(md => PC.matches ? `<div class="card"><h3>Fecha ${md} · ${fmtF(CP.fechas.G[md - 1])}</h3>${G.ps.filter(p => p.md === md).map(p => filaPartido(p, c)).join('')}</div>` : `<h3 style="margin:14px 0 6px">Fecha ${md} · ${fmtF(CP.fechas.G[md - 1])}</h3><div class="card">${G.ps.filter(p => p.md === md).map(p => filaPartido(p, c)).join('')}</div>`).join(''))}
      <p class="tiny muted c">Orden de partidos y fechas provisorios hasta el fixture oficial de la CONMEBOL.</p>`; }
  } else if (tab === 'playoffs') {
    const segs = Object.entries(L.grupos).map(([g, G]) => ({ g, id: G.tabla[1]?.id })), ters = tercerosLIB();
    cuerpo = L.sorteoPO ? `<div class="series">${L.PO.map(filaSerie).join('')}</div><p class="tiny muted c">Ida y vuelta. Los 8 ganadores van a octavos contra los primeros de grupo.</p>`
      : `<div class="aviso">${ic('reloj')}<div><b>Los playoffs se juegan desde el 20 de julio de 2027.</b> Los 8 segundos de grupo de la Sudamericana contra los 8 terceros de la Libertadores. Hasta que se carguen los cruces, acá ves cómo vienen los dos lados.</div></div>
        <div class="grid2"><div class="card"><h3>2.º de la Sudamericana</h3>${segs.length ? segs.map(x => `<div class="small" style="padding:4px 0">${x.g}: ${x.id ? esc(corto(club(x.id))) + ' ' + paisTag(x.id) : 'A definir'}</div>`).join('') : '<p class="small muted">Después de la fase de grupos.</p>'}</div>
        <div class="card"><h3>3.º de la Libertadores</h3>${ters.length ? ters.map(x => `<div class="small" style="padding:4px 0">${x.g}: ${x.id ? esc(corto(club(x.id))) + ' ' + paisTag(x.id) + (x.fin ? '' : ' <span class="tiny muted">(parcial)</span>') : 'A definir'}</div>`).join('') : '<p class="small muted">Después de la fase de grupos de la Libertadores.</p>'}</div></div>`;
  } else if (tab === 'llave') {
    const RS = [L.O, L.Q, L.S], tit = ['Octavos','Cuartos','Semifinales','Final'], r = (S.res[c] || {})[c + '-F'];
    const cols = RS.map((xs, ri) => xs.map((sr, i) => `<div class="cell r${ri} ${i % 2 ? 'impar' : 'par'}${sr.w ? ' ok' : ''}${mi && (sr.h === mi || sr.a === mi) ? ' mio' : ''}" style="grid-column:${ri + 1};grid-row:${2 + i * (1 << ri)} / span ${1 << ri}">${filaSerie(sr)}</div>`).join('')).join('')
      + `<div class="cell r3 fin${L.fin.w ? ' ok' : ''}" style="grid-column:4;grid-row:2 / span 8"><div class="lm" data-go="partido/${c}-F">${[0, 1].map(k => { const id = k ? L.fin.a : L.fin.h;
          return `<div class="${L.fin.w && L.fin.w === id ? 'w' : ''}"><span>${id ? esc(corto(club(id))) : '<em>' + esc(k ? L.fin.al : L.fin.hl) + '</em>'}</span><b>${r && r.l != null ? (k ? r.v : r.l) : ''}</b></div>`; }).join('')}<div class="legs"><span>${fmtF(L.fin.d)} · partido único</span></div></div></div>`;
    cuerpo = `${!L.sorteoO ? `<div class="aviso">${ic('reloj')}<div><b>Los octavos se sortean el 2 de junio de 2027.</b>${c === 'SUD' ? ' Los 8 primeros de grupo contra los 8 ganadores de los playoffs.' : ''}</div></div>` : ''}
      ${L.campeon ? `<div class="hero c"><div class="kick">Campeón de la ${esc(CP.nombre)} ${CP.edicion}</div><div class="row" style="justify-content:center;margin-top:8px">${badge(club(L.campeon), 'lg')}<h2>${esc(club(L.campeon).n)}</h2></div></div>` : ''}
      <p class="tiny muted" style="margin:-2px 0 8px">${PC.matches ? '' : 'Deslizá hacia la derecha hasta la final. '}Tocá una serie para ver la ida y la vuelta.</p>
      <div class="kc-wrap"><div class="kc lib">${tit.map((t, ri) => `<div class="kt" style="grid-column:${ri + 1};grid-row:1">${t}</div>`).join('')}${cols}</div></div>`;
  } else cuerpo = caja('tres', `<div class="card"><h3>Cómo se juega</h3><p class="small">${esc(CP.formato)}</p></div><div class="card"><h3>El premio</h3><p class="small">${esc(CP.premio)}</p></div><div class="card"><h3>Fechas clave</h3><p class="small">${esc(CP.sorteos)}</p></div>`);
  return `<div class="hero" style="margin-top:12px"><div class="kick">${esc(CP.nombre)} ${CP.edicion}</div>
    <div class="row" style="margin-top:10px;justify-content:space-around"><div class="c"><div class="kpi" data-roll="${tot}">${tot}</div><div class="tiny muted">Cupos${c === 'SUD' ? ' (+12 de la Lib.)' : ''}</div></div>
    <div class="c"><div class="kpi" data-roll="${conf}">${conf}</div><div class="tiny muted">Con lugar definido</div></div>
    <div class="c"><div class="kpi cz" style="font-size:22px">${CP.fechas.F[0].slice(8, 10)}/${CP.fechas.F[0].slice(5, 7)}</div><div class="tiny muted">Final</div></div></div></div>
  <div class="chips" style="margin:12px 0">${tabs.map(([k, t]) => `<button class="chip ${tab === k ? 'on' : ''}" data-act="conmTab" data-c="${c}" data-v="${k}">${t}</button>`).join('')}</div>
  ${cuerpo}${S.admin ? adminConm(c) : ''}${firma()}`;
}
/* --- Admin de las copas CONMEBOL --- */
const promptConm = (c, k) => { const n = D.copas[c].nombre + ' 2027';
  return { clasif: `Te paso información sobre los clasificados a la ${n}. Devolveme SOLO una lista, un cupo por renglón, con este formato exacto:\nArgentina 2: Nombre del club\nUsá los nombres de cupo de la CONMEBOL (Argentina 1 a 6, Brasil 1 a 7, Bolivia 1 a 4, etc.) y el nombre completo y habitual de cada club. No agregues texto antes ni después.\nEsta es la información:\n`,
    previas: c === 'SUD' ? `Te paso el sorteo OFICIAL de la primera fase de la ${n}. Devolveme SOLO los 16 cruces en el orden oficial, uno por renglón, con el equipo que es local en la IDA primero, debajo de este título:\nPrimera fase:\nClub A - Club B\nSin texto antes ni después.\nEste es el sorteo:\n`
      : `Te paso el sorteo OFICIAL de las fases previas de la ${n}. Devolveme SOLO este formato, con los cruces en el orden oficial (serie 1, 2, 3...) y el equipo que es local en la IDA primero:\nFase 1:\nClub A - Club B\nFase 2:\nClub A - Club B\n(si un lugar es el ganador de una serie anterior, escribí por ejemplo «Ganador F1-2»)\nFase 3:\nGanador F2-1 - Ganador F2-8\nSin texto antes ni después.\nEste es el sorteo:\n`,
    grupos: `Te paso el sorteo OFICIAL de la fase de grupos de la ${n}. Devolveme SOLO los 8 grupos, uno por renglón, en el orden del bombo (1 a 4), con este formato exacto:\nA: Club 1, Club 2, Club 3, Club 4\nUsá el nombre completo y habitual de cada club. Sin texto antes ni después.\nEste es el sorteo:\n`,
    playoffs: `Te paso los cruces OFICIALES de los playoffs de la ${n}. Devolveme SOLO los 8 cruces en el orden oficial, uno por renglón, con el equipo que es local en la IDA primero:\nClub A - Club B\nSin texto antes ni después.\nEstos son los cruces:\n`,
    octavos: `Te paso el cuadro OFICIAL de los octavos de final de la ${n}. Devolveme SOLO los 8 cruces, uno por renglón, EN EL ORDEN DEL CUADRO (así los ganadores de los cruces 1 y 2 se enfrentan en cuartos, los de 3 y 4, y así), con el equipo que es local en la IDA primero:\nClub A - Club B\n${c === 'SUD' ? '(si un lugar es el ganador de un playoff todavía no jugado, escribí por ejemplo «Ganador PO-3»)\n' : ''}Sin texto antes ni después.\nEste es el cuadro:\n` }[k]; };
function adminConm(c) { const of = S.fxOf[c] || {}, CP = D.copas[c], est = x => x ? '<span class="tag ok">CARGADO</span>' : '<span class="tag au">PENDIENTE</span>';
  const bloque = (k, t, ph, estado, rows) => `<div style="margin-top:14px;border-top:1px solid var(--line);padding-top:12px"><h3 style="margin:0 0 6px">${t} ${estado}</h3>
    <button class="btn sm" data-act="copiar" data-t="${esc(promptConm(c, k))}">Copiar texto para la IA</button>
    <textarea id="cm_${c}_${k}" rows="${rows}" style="margin-top:8px" placeholder="${esc(ph)}"></textarea>
    <button class="btn sp" style="margin-top:8px" data-act="admConm" data-c="${c}" data-k="${k}">Revisar</button><div id="cmOut_${c}_${k}"></div></div>`;
  let n = 1;
  return `<div class="card au"><h3>${esc(CP.nombre)} (admin)</h3><p class="small muted">Con cada sorteo: copiá el texto para la IA, pegalo en ChatGPT, Gemini o Claude junto con el sorteo oficial (texto o foto) y pegá acá lo que te devuelve. Tablón reconoce los clubes; los que no conoce los agrega solo.</p>
    ${bloque('clasif', (n++) + ' · Completar clasificados', 'Argentina 2: River Plate', Object.keys(of.clasif || {}).length ? `<span class="tag ok">${Object.keys(of.clasif).length} CARGADOS</span>` : '', 3)}
    ${bloque('previas', (n++) + (c === 'SUD' ? ' · Primera fase' : ' · Fases previas'), c === 'SUD' ? 'Primera fase:\nClub A - Club B' : 'Fase 1:\nRecoleta - Melgar\nFase 2:\n...', est(of.previas), 6)}
    ${bloque('grupos', (n++) + ' · Grupos', 'A: Club, Club, Club, Club', est(of.grupos), 6)}
    ${CP.conPlayoffs ? bloque('playoffs', (n++) + ' · Playoffs', 'Club A - Club B', est(of.playoffs), 5) : ''}
    ${bloque('octavos', (n++) + ' · Octavos', 'Club A - Club B', est(of.octavos), 5)}
    <p class="tiny muted" style="margin-top:10px">Los resultados se cargan tocando cada partido (ida y vuelta por separado). En la vuelta, si empatan en el global, elegí quién ganó por penales.</p></div>${escudosConm(c)}`; }
function escudosConm(c) { const of = S.fxOf[c] || {}, ids = [...new Set(cupoEf(c).map(k => k.club).filter(Boolean).concat(Object.values(D.copas[c].candidatos).flat(), (of.equipos || []).map(t => t.id)))].filter(id => club(id).pais);
  return `<div class="card au"><h3>Escudos de clubes de otros países (admin)</h3><p class="small muted">Los argentinos usan el escudo de su liga. Subí varias imágenes juntas (nombradas como el club) o tocá un lugar.</p>
    <input type="file" accept="image/*" multiple data-ch="escFiles" data-c="LIB" style="margin-top:8px"><div id="escOut"></div>
    <div class="escgrid">${ids.map(club).map(t => { const e = escudo(t.id); return `<label class="escit" title="${esc(t.n)}">${e ? `<img src="${e}" alt="">` : `<span>${esc(t.c)}</span>`}<input type="file" accept="image/*" data-ch="escUno" data-id="${t.id}" data-c="LIB" hidden></label>`; }).join('')}</div></div>`; }
/* Reconoce un club por nombre entre todos los conocidos; si no, lo crea (con país si se sabe) */
function clubPorNombre(n, nuevos, pais) {
  const pool = Object.values(Object.assign({}, BASE, extra())), exacto = pool.find(t => M.norm(t.n) === M.norm(n) || M.norm(corto(t)) === M.norm(n));
  const VAC = new Set(['club','atletico','deportivo','sporting','sport','fc','cd','ca','de','del','la','el','y','sc','cf','union','real','universidad']);
  const pal = x => M.norm(x).split(' ').filter(w => w.length > 2 && !VAC.has(w));
  let t = exacto || nuevos.find(x => M.norm(x.n) === M.norm(n));
  if (!t) { const cand = buscarClub(n, pool), pn = pal(n); if (cand && pn.length && pal(cand.n).some(w => pn.includes(w))) t = cand; }  // parecido solo si comparten una palabra que importa
  if (!t) { t = { id: M.norm(n).replace(/ /g, '-'), n: n.trim(), c: n.replace(/\(.*\)/, '').trim().slice(0, 3).toUpperCase(), r: 66, e: '', pais: pais || 'INT' }; nuevos.push(t); }
  return t.id;
}
function revisarConm(c, k, txt) {
  const CP = D.copas[c], of = S.fxOf[c] || {}, nuevos = (of.equipos || []).slice(), errores = [], lineas = txt.split(/\n/).map(l => l.trim()).filter(Boolean), out = {};
  const refO = n => { const m = /^ganador\s*(f[123]|po|p)\s*[-–·\s]\s*(\d+)$/i.exec(n.trim()); return m ? 'W:' + m[1].toUpperCase() + '-' + m[2] : null; };
  const par = l => { const x = l.replace(/^\s*\d+[.)-]?\s*/, '').split(/\s+(?:-|–|—|vs\.?)\s+/i).map(y => y.trim()); if (x.length !== 2) { errores.push(`No entiendo «${l}».`); return null; }
    return x.map(n => refO(n) || clubPorNombre(n, nuevos)); };
  if (k === 'clasif') { out.clasif = Object.assign({}, of.clasif || {});
    lineas.forEach(l => { const m = /^(.+?)\s*:\s*(.+)$/.exec(l); if (!m) return errores.push(`No entiendo «${l}».`);
      const cupo = CP.cupos.find(q => M.norm(q.k) === M.norm(m[1]).replace(/ /g, '') || M.norm(q.t.split('·')[0]) === M.norm(m[1]));
      if (!cupo) return errores.push(`No reconozco el cupo «${m[1]}».`); out.clasif[cupo.k] = clubPorNombre(m[2], nuevos, cupo.pais === 'CON' ? null : cupo.pais); }); }
  if (k === 'previas') { const pv = {}; CP.previas.forEach(([f]) => pv[f] = []); let cur = CP.previas.length === 1 ? CP.previas[0][0] : null;
    lineas.forEach(l => { const h = /^fase\s*([123])\s*:?$/i.exec(l); if (h) { cur = 'F' + h[1]; return; } if (/^primera\s*fase\s*:?$/i.test(l)) { cur = 'P'; return; }
      if (!cur || !pv[cur]) return errores.push('Falta el título de la fase («Fase 1:») antes de los cruces.'); const x = par(l); if (x) pv[cur].push(x); });
    CP.previas.forEach(([f, n2, t]) => { if (pv[f].length && pv[f].length !== n2) errores.push(`${t.split('·')[0].trim()}: hay ${pv[f].length} cruces y son ${n2}.`); });
    out.previas = pv; }
  if (k === 'grupos') { const gr = {};
    lineas.forEach(l => { const m = /^(?:grupo\s*)?([A-H])\s*[:.-]\s*(.+)$/i.exec(l); if (!m) return errores.push(`No entiendo «${l}».`);
      const ns = m[2].split(/\s*,\s*|\s*;\s*/).filter(Boolean); if (ns.length !== 4) return errores.push(`El grupo ${m[1].toUpperCase()} tiene ${ns.length} equipos y son 4.`);
      gr[m[1].toUpperCase()] = ns.map(n => clubPorNombre(n, nuevos)); });
    if (Object.keys(gr).length !== 8) errores.push(`Hay ${Object.keys(gr).length} grupos y son 8.`);
    const todos = Object.values(gr).flat(); if (new Set(todos).size !== todos.length) errores.push('Hay un club repetido en dos grupos.');
    out.grupos = gr; }
  if (k === 'playoffs' || k === 'octavos') { out[k] = lineas.map(par).filter(Boolean); if (out[k].length !== 8) errores.push(`Hay ${out[k].length} cruces y son 8.`); }
  const nombre = id => { const m = /^W:(.+)$/.exec(id); return m ? 'Ganador ' + m[1] : (nuevos.find(t => t.id === id) || club(id)).n; };
  const nuevosAhora = nuevos.filter(t => !(of.equipos || []).some(x => x.id === t.id));
  return { out, nuevos, nuevosAhora, errores, nombre };
}
let conmPendiente = null;

/* ===== Supercopas y Recopas (AFA + Recopa Sudamericana) ===== */
const AFAD = D.copas.AFA;
function cuadroAFA() {
  const of = S.fxOf.AFA || {}, R = S.res.AFA || {}, meta = of.meta || {}, set = of.set || {}, k = 'AFA' + (of.ts || 0) + M.hash(JSON.stringify(R));
  if (_cache[k]) return _cache[k];
  const W = {}, partidos = [], series = [], items = {};
  const ref = (x, lbl) => { const m = /^W:(.+)$/.exec(x || ''); return m ? [W[m[1]] || null, lbl] : [x || null, lbl]; };
  AFAD.items.forEach(it => {
    const id = 'AFA-' + it.id;
    if (it.tipo === 'final') { const [h, hl] = ref(set[it.id + '.h'] || it.h, it.hl), [a, al] = ref(set[it.id + '.a'] || it.a, it.al);
      const p = Object.assign({ id, h, a, hl, al, d: it.d, s: it.s, ci: it.ci, ko: true, neutral: !!it.neutral, et: it.t }, meta[id] || {}); p.w = ganadorKO(p, R[id]); W[it.id] = p.w;
      partidos.push(p); items[it.id] = { it, p, campeon: p.w }; }
    if (it.tipo === 'serie') { const sr = serieKO(id, it.h, it.a, R, it.d[0], it.d[1], null, null, meta, it.t);
      if (it.hora) [sr.ida, sr.vta].forEach(p => { if (!p.t) p.t = it.hora; }); if (!meta[id + '-i']?.s) sr.ida.s = it.sI; if (!meta[id + '-v']?.s) sr.vta.s = it.sV; W[it.id] = sr.w;
      partidos.push(sr.ida, sr.vta); series.push(sr); items[it.id] = { it, sr, campeon: sr.w }; }
    if (it.tipo === 'tri') { const [A, B, Cc] = it.eq.map((x, i) => set[it.id + '.' + i] || x);
      const m1 = Object.assign({ id: id + '-1', h: A, a: B, d: it.d, s: it.s, ci: it.ci, ko: true, neutral: true, et: it.t + ' · Partido 1' }, meta[id + '-1'] || {});
      const w1 = ganadorKO(m1, R[m1.id]), l1 = w1 ? (w1 === A ? B : A) : null;
      const m2 = Object.assign({ id: id + '-2', h: Cc, a: l1, al: 'Perdedor del partido 1', d: it.d, s: it.s, ci: it.ci, ko: true, neutral: true, et: it.t + ' · Partido 2' }, meta[id + '-2'] || {});
      const m3 = Object.assign({ id: id + '-3', h: Cc, a: w1, al: 'Ganador del partido 1', d: it.d, s: it.s, ci: it.ci, ko: true, neutral: true, et: it.t + ' · Partido 3' }, meta[id + '-3'] || {});
      const tabla = [A, B, Cc].map(x => ({ id: x, pj: 0, pts: 0, gf: 0, gc: 0 }));
      [m1, m2, m3].forEach(p => { const r = R[p.id]; if (!p.h || !p.a || !r || r.e !== 'F' || r.l == null) return;
        const H = tabla.find(x => x.id === p.h), V = tabla.find(x => x.id === p.a); H.pj++; V.pj++; H.gf += r.l; H.gc += r.v; V.gf += r.v; V.gc += r.l;
        if (r.l !== r.v) { (r.l > r.v ? H : V).pts += 3; } else if (r.p) { (r.p === 'l' ? H : V).pts += 2; (r.p === 'l' ? V : H).pts += 1; } });
      tabla.forEach(x => x.dg = x.gf - x.gc); tabla.sort((a, b) => b.pts - a.pts || b.dg - a.dg || b.gf - a.gf || a.gc - b.gc);
      const listo = [m1, m2, m3].every(p => R[p.id]?.e === 'F');
      partidos.push(m1, m2, m3); items[it.id] = { it, ps: [m1, m2, m3], tabla, campeon: listo ? tabla[0].id : null }; }
  });
  return _cache[k] = { partidos, series, items };
}
function vistaAFA() {
  const K = cuadroAFA(), R = S.res.AFA || {};
  const cards = AFAD.items.map(it => { const x = K.items[it.id], camp = x.campeon ? club(x.campeon) : null;
    let cuerpo = '';
    if (it.tipo === 'final') cuerpo = filaPartido(x.p, 'AFA');
    if (it.tipo === 'serie') cuerpo = `<div class="series">${filaSerie(x.sr)}</div>`;
    if (it.tipo === 'tri') cuerpo = `<table class="tb" style="margin-bottom:8px"><thead><tr><th>#</th><th style="text-align:left">Equipo</th><th>PJ</th><th>DG</th><th>PTS</th></tr></thead><tbody>
      ${x.tabla.map((r, i) => { const t = club(r.id); return `<tr data-go="club/${t.id}"><td><span class="pos">${i + 1}</span></td><td class="n"><div>${badge(t)}<span>${esc(corto(t))}</span></div></td><td>${r.pj}</td><td>${r.dg > 0 ? '+' : ''}${r.dg}</td><td class="pts">${r.pts}</td></tr>`; }).join('')}</tbody></table>
      ${x.ps.map(p => filaPartido(p, 'AFA')).join('')}<p class="tiny muted" style="margin-top:8px">${esc(it.regla)}</p>`;
    return `<div class="card"><h3>${esc(it.t)}</h3><p class="small muted" style="margin:-2px 0 8px">${esc(it.desc)}</p>${cuerpo}
      ${camp ? `<div class="row" style="margin-top:10px;gap:8px">${badge(camp)}<b>Campeón: ${esc(camp.n)}</b></div>` : ''}</div>`; }).join('');
  return `<div class="hero" style="margin-top:12px"><div class="kick">Supercopas y Recopas</div><p class="small muted" style="margin-top:8px">Las finales entre campeones: el Trofeo de Campeones, la nueva Recopa de Campeones, la Recopa Sudamericana y las dos Supercopas de 2027.</p></div>
  ${caja('mosaico', cards)}${S.admin ? adminAFA() : ''}${firma()}`;
}
function adminAFA() { const of = S.fxOf.AFA || {}, set = of.set || {};
  const huecos = AFAD.items.flatMap(it => it.tipo === 'final' ? [['h', it.h, it.hl], ['a', it.a, it.al]].filter(([, v]) => !v).map(([k, , l]) => [it.id + '.' + k, it.t + ': ' + l]) : []);
  const ops = v => '<option value="">A definir</option>' + COMPS.map(c => `<optgroup label="${esc(D.comps[c].nombre)}">${equiposDe(c).filter(t => !t.ph).map(t => `<option value="${t.id}"${t.id === v ? ' selected' : ''}>${esc(t.n)}</option>`).join('')}</optgroup>`).join('');
  return `<div class="card au"><h3>Supercopas (admin)</h3>${huecos.length ? `<p class="small muted">Completá los lugares que todavía no tienen equipo:</p>${huecos.map(([k, l]) => `<label class="small" style="display:block;margin-top:8px">${esc(l)}<select data-afa="${k}">${ops(set[k])}</select></label>`).join('')}
    <button class="btn fill sm" style="margin-top:10px" data-act="admAFA">Guardar</button>` : '<p class="small muted">No hay lugares pendientes.</p>'}
    <p class="tiny muted" style="margin-top:8px">Los resultados, las fechas y las sedes se cargan tocando cada partido. En las finales, si empatan, elegí quién ganó por penales.</p></div>`; }

/* ===== Panel admin ===== */
const PROMPT_FX = c => `Te paso el fixture OFICIAL de la ${D.comps[c].nombre} 2027 del fútbol argentino. Convertilo a JSON con EXACTAMENTE este formato y respondé SOLO con el JSON, sin texto antes ni después:
{"zonas":{"A":["Nombre del club", "..."]},"fechas":[{"n":1,"d":"2027-01-24","ps":[{"h":"Club local","a":"Club visitante","t":"21:00","s":"Estadio si figura"}]}]}
Reglas:
- Si todos juegan contra todos en un solo grupo, usá una sola zona llamada "U".
- "n" es el número de fecha. "d" es el primer día de esa fecha en formato AAAA-MM-DD (si no figura, poné "").
- "t" (hora) y "s" (estadio) solo si figuran; si no, dejalos vacíos.
- Usá el nombre completo y habitual de cada club (por ejemplo "Gimnasia y Esgrima (LP)", "Estudiantes (LP)", "Central Córdoba (SdE)").
- No inventes partidos: copiá solo lo que está en el texto.
Este es el fixture:
`;
V.admin = () => {
  if (!S.admin) return '<div class="empty">Esta sección es solo para administradores.</div>';
  const c = P.comp, fx = fixture(c), n = P.admFecha[c] || fechaActual(c), f = fx.fechas.find(x => x.n === n) || fx.fechas[0], R = S.res[c] || {}, of = S.fxOf[c];
  return `<h2>Panel de administración</h2><p class="small muted">Torneo seleccionado arriba: <b>${esc(D.comps[c].nombre)}</b>. ${S.modo === 'local' ? 'Modo prueba: lo que cargues queda solo en este teléfono.' : 'Lo que guardes lo ven todos al instante.'}</p>
  <div class="card au"><h3>1 · Resultados de una fecha</h3>
    <div class="fechabar"><button class="icbtn" data-act="admF" data-d="-1">‹</button><div class="t b">Fecha ${f.n} · ${fmtF(f.d)}</div><button class="icbtn" data-act="admF" data-d="1">›</button></div>
    ${f.ps.map(p => { const r = R[p.id] || {}; return `<div class="row small" style="padding:6px 0;border-bottom:1px solid var(--line)" data-fila="${p.id}"><span class="sp b">${esc(club(p.h).c)}</span>
      <input style="width:54px" type="number" min="0" inputmode="numeric" data-k="l" value="${r.l ?? ''}"><span>-</span><input style="width:54px" type="number" min="0" inputmode="numeric" data-k="v" value="${r.v ?? ''}">
      <span class="sp b r">${esc(club(p.a).c)}</span><select style="width:96px" data-k="e">${sel([['F','Final'],['J','En juego'],['S','Susp.']], r.e || 'F')}</select></div>`; }).join('')}
    <button class="btn fill block" style="margin-top:10px" data-act="admFecha" data-n="${f.n}">Guardar la fecha</button>
    <p class="tiny muted" style="margin-top:6px">Dejá los dos casilleros vacíos para borrar un resultado. Los playoffs se cargan tocando cada cruce en Fixture → Playoffs.</p></div>
  <div class="card"><h3>2 · Pegar resultados</h3><p class="small muted">Un partido por renglón, así: <code>Boca 2 - 1 River</code>. Sirve para copiar de una página de resultados.</p>
    <textarea id="txtRes" rows="5" placeholder="Racing 1 - 0 Independiente&#10;Talleres 2 - 2 Belgrano"></textarea><button class="btn block" style="margin-top:8px" data-act="admPegar">Revisar</button><div id="pegarOut"></div></div>
  <div class="card"><h3>3 · Fixture oficial</h3><p class="small">Estado: ${of ? `<span class="tag ok">OFICIAL</span> cargado el ${new Date(of.ts).toLocaleDateString('es-AR')}` : '<span class="tag au">PROVISORIO</span>'}</p>
    <ol class="small muted" style="margin:8px 0 8px 18px"><li>Tocá «Copiar texto para la IA».</li><li>Pegalo en ChatGPT, Gemini o Claude y abajo pegá el fixture oficial (copiado de la web o de una foto).</li><li>Copiá el JSON que te devuelve y pegalo acá.</li></ol>
    <button class="btn sm" data-act="copiar" data-t="${esc(PROMPT_FX(c))}">Copiar texto para la IA</button>
    <textarea id="txtFx" rows="5" style="margin-top:8px" placeholder='{"zonas":{...},"fechas":[...]}'></textarea>
    <div class="row" style="margin-top:8px"><button class="btn sp" data-act="admFx">Revisar fixture</button>${of ? '<button class="btn ghost sm" data-act="admFxBorrar">Volver al fixture de la app</button>' : ''}</div><div id="fxOut"></div></div>
  <div class="card"><h3>4 · Escudos</h3>
    <label class="row small" style="justify-content:space-between;margin:4px 0 10px"><span>Mostrar escudos en la app</span><input type="checkbox" data-ch="escOn" ${S.escudosOn ? 'checked' : ''} style="width:auto"></label>
    <p class="small muted">Elegí varias imágenes juntas (PNG con fondo transparente). Nombrá cada archivo como el club: <code>boca.png</code>, <code>river plate.png</code>, <code>gimnasia lp.png</code>. Se achican solas.</p>
    <input type="file" accept="image/*" multiple data-ch="escFiles" style="margin-top:8px"><div id="escOut"></div>
    <div class="escgrid">${equiposDe(c).filter(t => !t.ph).map(t => `<label class="escit" title="${esc(t.n)}">${(S.escudos[c] || {})[t.id] ? `<img src="${escCentrado(S.escudos[c][t.id])}" alt="">` : `<span>${esc(t.c)}</span>`}<input type="file" accept="image/*" data-ch="escUno" data-id="${t.id}" hidden></label>`).join('')}</div>
    <p class="tiny muted">Tocá un escudo para cambiar ese solo. ${Object.keys(S.escudos[c] || {}).length} de ${equiposDe(c).filter(t => !t.ph).length} cargados en ${esc(D.comps[c].nombre)}.</p>
    ${Object.keys(S.escudos[c] || {}).length ? `<button class="btn ghost sm" data-act="escBorrar">Quitar todos los de ${esc(D.comps[c].corto)}</button>` : ''}</div>
  ${c === 'LPF' ? `<div class="card"><h3>5 · Promedios</h3><p class="small">Estado: ${S.promedios.LPF ? `<span class="tag ok">CARGADA</span> base de ${Object.keys(S.promedios.LPF.base || {}).length} equipos` : '<span class="tag au">SIN BASE</span>'}</p>
    <p class="small muted">La base oficial (2025 y 2026) ya viene con la app. Solo si hay que corregirla: copiá el texto para la IA, pegalo con la tabla de promedios y pegá acá lo que te devuelve.</p>
    <button class="btn sm" data-act="copiar" data-t="${esc(PROMPT_PROM)}">Copiar texto para la IA</button>
    <textarea id="txtProm" rows="4" style="margin-top:8px" placeholder='{"Boca Juniors":{"pts":180,"pj":96}, ...}'></textarea>
    <div class="row" style="margin-top:8px"><button class="btn sp" data-act="admProm">Revisar y guardar</button>${S.promedios.LPF && !S.promedios.LPF.oficial ? '<button class="btn ghost sm" data-act="admPromBorrar">Volver a la oficial</button>' : ''}</div><div id="promOut"></div></div>` : ''}
  <div class="card"><h3>${c === 'LPF' ? 6 : 5} · Claves de Tablón Pro</h3><div class="row"><input id="cN" type="number" min="1" max="50" value="5" style="width:80px"><input id="cNota" placeholder="Nota (a quién se la diste)"><button class="btn fill sm" data-act="admClaves">Generar</button></div>
    <div id="clavesOut"></div><button class="btn ghost sm" style="margin-top:8px" data-act="admVerClaves">Ver todas las claves</button></div>
  <div class="card small muted"><h3 style="color:var(--tx)">${c === 'LPF' ? 7 : 6} · Sumar otro administrador</h3>Pedile que entre a Tablón, abra «Mi cuenta» y te pase su código de usuario. En la consola de Firebase, Firestore, creá en la colección <code>admins</code> un documento con ese código como ID (puede estar vacío).</div>`;
};
const PROMPT_PROM = `Te paso la tabla de promedios del fútbol argentino al cierre de la temporada 2026. Para cada club armá un JSON con los PUNTOS y los PARTIDOS JUGADOS que suma entre las temporadas 2025 y 2026 (no incluyas 2024 ni 2027). Respondé SOLO con el JSON, con este formato exacto:
{"Boca Juniors":{"pts":125,"pj":64},"River Plate":{"pts":108,"pj":64}}
Usá el nombre completo y habitual de cada club. No inventes números: copiá los de la tabla.
Esta es la tabla:
`;
let fxPendiente = null;
function achicar(file) { return new Promise((ok, mal) => { const fr = new FileReader(); fr.onerror = mal; fr.onload = () => { const im = new Image(); im.onerror = mal; im.onload = () => {
  ok(encuadrar(im)); }; im.src = fr.result; }; fr.readAsDataURL(file); }); }
function revisarFixture(c, txt) {
  const i = txt.indexOf('{'), j = txt.lastIndexOf('}'); if (i < 0) throw new Error('No encuentro el JSON.');
  const J = JSON.parse(txt.slice(i, j + 1)); if (!Array.isArray(J.fechas)) throw new Error('Falta la lista "fechas".');
  const nuevos = {}, mapa = name => { let t = buscarClub(name); if (!t) { const id = M.norm(name).replace(/ /g, '-'); t = nuevos[id] = nuevos[id] || { id, n: name, c: name.replace(/\(.*\)/, '').trim().slice(0, 3).toUpperCase(), r: c === 'LPF' ? 68 : c === 'PN' ? 60 : 53, e: '' }; } return t.id; };
  const fechas = J.fechas.map((f, k) => ({ n: +f.n || k + 1, d: /^\d{4}-\d\d-\d\d$/.test(f.d || '') ? f.d : '', ps: (f.ps || []).map(p => { const o = { h: mapa(p.h), a: mapa(p.a) }; if (p.t) o.t = String(p.t); if (p.s) o.s = String(p.s); return o; }) }));
  let zonas = {}; if (J.zonas && typeof J.zonas === 'object') Object.entries(J.zonas).forEach(([z, ns]) => zonas[z] = [...new Set((ns || []).map(mapa))]);
  if (!Object.keys(zonas).length) { const s = new Set(); fechas.forEach(f => f.ps.forEach(p => { s.add(p.h); s.add(p.a); })); zonas = { U: [...s] }; }
  return { fx: { oficial: true, ts: Date.now(), fechas, zonas, equipos: Object.values(nuevos) }, nuevos: Object.values(nuevos) };
}

/* ===== Menú y render ===== */
const NAV = [['inicio','Inicio','<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],['fixture','Fixture','<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'],
  ['tablas','Tablas','<path d="M4 6h16M4 12h16M4 18h16M9 4v16"/>'],['prode','Prode','<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>'],['dt','Modo DT','<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10z"/>']];
const LADO = [['copas','copa','Copas'],['fantasia','pizarra','Fantasía',1],['campania','balon','Campaña DT',1],['clubes','escudo','Clubes'],['canchas','cancha','Canchas'],['formato','lista','Cómo se juega']];
function lateral(vista) {
  const b = (r, dib, t, x = '') => `<button class="${vista === r ? 'on' : ''}" data-go="${r}"${vista === r ? ' aria-current="page"' : ''}>${dib}<span>${esc(t)}</span>${x}</button>`;
  return `<button class="marca" data-go="inicio" aria-label="Tablón, ir al inicio"><span class="logo">Tablón</span><small>fútbol argentino 2027</small></button>`
    + NAV.map(([r, t, d]) => b(r, `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, t)).join('') + '<hr>'
    + LADO.map(([r, i, t, pro]) => b(r, ic(i, 22), t, pro && !S.premium ? '<em>PRO</em>' : '')).join('') + '<div class="sp"></div>'
    + (S.admin ? b('admin', ic('llave', 22), 'Administración') : '') + (P.instalar ? `<button data-act="instalar">${ic('telefono', 22)}<span>Instalar Tablón</span></button>` : '')
    + b('cuenta', ic('usuario', 22), S.user ? (S.nombre || S.user.displayName || 'Mi cuenta') : 'Mi cuenta');
}
function abrirSheet(html) { $('#sheetIn').innerHTML = html; $('#sheet').classList.add('on'); $('#velo').classList.add('on'); }
function cerrarSheet() { $('#sheet').classList.remove('on'); $('#velo').classList.remove('on'); }
function menu() { abrirSheet(`<div class="menu">${[['copas','copa','Copas'],['fantasia','pizarra','Fútbol de Fantasía'],['clubes','escudo','Clubes'],['canchas','cancha','Canchas'],['campania','copa','Campaña DT'],['formato','lista','Cómo se juega cada torneo'],['cuenta','usuario','Mi cuenta']].concat(S.admin ? [['admin','llave','Panel de administración']] : [])
  .map(([r, i, t]) => `<button data-go="${r}">${ic(i, 22)}${t}</button>`).join('')}${P.instalar ? `<button data-act="instalar">${ic('telefono', 22)}Instalar Tablón en el teléfono</button>` : ''}</div>`); }
function go(r) { if (location.hash === '#' + r) render(); else location.hash = r; }
let ultimoScroll = {};
function render() {
  const h = (location.hash || '#inicio').slice(1), [ruta, arg] = [h.split('/')[0], decodeURIComponent(h.split('/').slice(1).join('/'))];
  const vista = V[ruta] ? ruta : 'inicio';
  { const mc = S.miClub && club(S.miClub), ro = document.documentElement.style;  // la app se pone la camiseta de tu club
    ro.setProperty('--rayas', mc && mc.col ? `repeating-linear-gradient(90deg,${mc.col[0]} 0 6px,${mc.col[1]} 6px 12px)` : 'var(--au)');
    document.body.classList.toggle('con-club', !!(mc && mc.col)); }
  $('#comps').innerHTML = COMPS.map(c => `<button class="chip ${P.comp === c ? 'on' : ''}" data-act="comp" data-c="${c}"><span class="largo">${esc(D.comps[c].nombre)}</span><span class="corto">${esc(D.comps[c].corto || D.comps[c].nombre)}</span></button>`).join('') + `<button class="chip copas" data-go="copas">${ic('copa', 15)}Copas</button>`;
  const sinComps = ['partido','club','cuenta','dt','campania','formato','copas','serie','fantasia'].includes(vista); $('#comps').style.display = sinComps ? 'none' : ''; document.body.classList.toggle('sin-comps', sinComps);
  const idx = NAV.findIndex(x => x[0] === vista);
  const navY = $('#nav').scrollTop;
  $('#nav').innerHTML = PC.matches ? lateral(vista) : `<i class="muesca" style="--i:${idx < 0 ? -9 : idx}"></i>` + NAV.map(([r, t, ic]) => `<button class="${vista === r ? 'on' : ''}" data-go="${r}" aria-label="${t}"><svg viewBox="0 0 24 24">${ic}</svg>${t}</button>`).join('');
  $('#nav').scrollTop = navY;
  const y = window.scrollY, html = V[vista](arg), nueva = render._ultima !== h;
  $('#app').innerHTML = html;
  if (nueva) { const a = $('#app'); a.classList.remove('entra'); void a.offsetWidth; a.classList.add('entra'); rodar(a); }
  else $('#app').classList.remove('entra');  // si no, la entrada se repite en cada minuto del Modo DT y la pantalla parpadea
  if (!nueva) window.scrollTo(0, y); else window.scrollTo(0, 0);
  render._ultima = h;
}
function rodar(root) { root.querySelectorAll('[data-roll]').forEach(el => { const fin = +el.dataset.roll; if (!fin || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const t0 = performance.now(), dur = 900; const f = t => { const k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(fin * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
}

/* ===== Eventos ===== */
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#sheet').classList.contains('on')) cerrarSheet(); });
document.addEventListener('click', async e => {
  const g = e.target.closest('[data-go]'), a = e.target.closest('[data-act]');
  if (a) {
    const d = a.dataset, act = d.act;
    try {
      switch (act) {
        case 'menu': return menu();
        case 'cerrar': return cerrarSheet();
        case 'cuenta': return go('cuenta');
        case 'atras': return history.length > 1 ? history.back() : go('inicio');
        case 'avisoOk': P.verAviso = false; LS.set('avisoOk', true); return render();
        case 'comp': P.comp = d.c; LS.set('comp', d.c); return render();
        case 'vista': P.tabla[d.k] = d.v; LS.set('tablaVista', P.tabla); return render();
        case 'fecha': case 'fechaPr': case 'admF': {
          const c = P.comp, key = act === 'fecha' ? c : act === 'fechaPr' ? 'pr' + c : null, tot = fixture(c).fechas.length;
          if (act === 'admF') { P.admFecha[c] = Math.min(tot, Math.max(1, (P.admFecha[c] || fechaActual(c)) + +d.d)); }
          else P.fecha[key] = Math.min(tot, Math.max(1, (P.fecha[key] || fechaActual(c)) + +d.d));
          return render(); }
        case 'irFecha': P.fecha[P.comp] = +d.n; return render();
        case 'proy': P.proy = !P.proy; return render();
        case 'pkPick': { const hit = buscarPartido(d.id); if (!hit) return; const p = hit.p || hit, t = club(+d.s ? p.a : p.h), pk = S.prode[d.id];
          return abrirSheet(`<h3>Goles de ${esc(corto(t))}</h3><p class="small muted" style="margin:-2px 0 12px">${esc(corto(club(p.h)))} vs ${esc(corto(club(p.a)))}</p>
            <div class="golgrid">${Array.from({ length: 10 }, (_, i) => `<button class="${pk && pk[+d.s] === i ? 'on' : ''}" data-act="pkSet" data-id="${d.id}" data-s="${d.s}" data-v="${i}">${i}</button>`).join('')}</div>`); }
        case 'pkSet': { const pk = (S.prode[d.id] || [0, 0]).slice(); pk[+d.s] = +d.v; S.setPick(d.id, pk); cerrarSheet(); return render(); }
        case 'pk': { const pk = (S.prode[d.id] || [0, 0]).slice(); pk[+d.s] = Math.max(0, Math.min(15, pk[+d.s] + +d.d)); S.setPick(d.id, pk); return render(); }
        case 'login': return await S.login();
        case 'logout': return S.logout();
        case 'guardarNom': S.setNombre($('#nom').value.trim()); return toast('Nombre guardado');
        case 'comprarPro': { if (!S.user) { toast('Primero entrá con Google'); return S.login(); }
          if (d.plan === 'mensual' && !d.mail) return abrirSheet(`<h3 style="margin-top:0">Suscripción mensual</h3><p class="small">Mercado Pago pide el mail de <b>tu cuenta de Mercado Pago</b> para la suscripción (puede ser distinto del de Google).</p>
            <input id="mpmail" type="email" value="${esc(S.user.email || '')}" placeholder="tu-mail@ejemplo.com" style="margin:8px 0"><button class="btn fill block" data-act="mpSeguir">Continuar a Mercado Pago</button>`);
          toast('Abriendo Mercado Pago…'); const j = await (await fetch(PRO.cobros + '?accion=pagar&plan=' + (d.plan || 'temporada') + '&uid=' + encodeURIComponent(S.user.uid) + '&email=' + encodeURIComponent(S.user.email || '') + (d.mail ? '&mpmail=' + encodeURIComponent(d.mail) : ''))).json();
          if (!j.ok) throw new Error(j.error || 'No se pudo iniciar el pago'); P.esperaPro = Date.now(); const w = window.open(j.url, '_blank'); if (!w) location.href = j.url; return; }
        case 'mpSeguir': { const m = (document.getElementById('mpmail') || {}).value || ''; cerrarSheet(); const b = document.createElement('button'); b.dataset.act = 'comprarPro'; b.dataset.plan = 'mensual'; b.dataset.mail = m.trim() || ' '; document.body.appendChild(b); b.click(); b.remove(); return; }
        case 'verificarPro': { if (!S.user) return toast('Primero entrá con Google'); toast('Revisando el pago…');
          const j = await (await fetch(PRO.cobros + '?accion=verificar&uid=' + encodeURIComponent(S.user.uid))).json();
          if (await S.refrescarPremium()) { toast('¡Listo! Ya tenés Tablón Pro'); return render(); } return toast(j.mensaje || 'Todavía no figura el pago. Probá en unos minutos.'); }
        case 'fElegir': P.fQ = ''; P.fClub = ''; return fSheetElegir(d.pos);
        case 'fFichar': { const eq = fBorrador(), j = fJ()[d.id]; if (!j || eq.plantel.includes(d.id)) return; eq.plantel.push(d.id); fRebalance(eq); cerrarSheet(); return render(); }
        case 'fJug': return fSheetJugador(d.id, d.m);
        case 'fCap': fBorrador().cap = d.id; cerrarSheet(); return render();
        case 'fSwap': { const eq = fBorrador(), a1 = eq.tit.includes(d.a) ? d.a : d.b, b1 = a1 === d.a ? d.b : d.a; eq.tit = eq.tit.map(x => x === a1 ? b1 : x); if (eq.cap === a1) eq.cap = null; cerrarSheet(); return render(); }
        case 'fVender': { const eq = fBorrador(); eq.plantel = eq.plantel.filter(x => x !== d.id); eq.tit = eq.tit.filter(x => x !== d.id); if (eq.cap === d.id) eq.cap = null; fRebalance(eq); cerrarSheet(); return render(); }
        case 'fForm': { const eq = fBorrador(); eq.form = d.v; fRebalance(eq); return render(); }
        case 'fGuardar': return await fGuardar();
        case 'fDescartar': P.fe = null; return render();
        case 'fFecha': P.fFecha = +d.n; return render();
        case 'fGrupo': { const g = S.grupos.find(x => x.id === d.g); if (!g) return; abrirSheet('<div class="empty">Calculando…</div>'); await S.cargarFant(); const E = await S.equiposFant(g.miembros);
          const filas = g.miembros.map(u => ({ u, e: E[u], t: E[u] ? fTotales(E[u]).total : null, n: (g.nombres || {})[u] || 'Sin nombre' })).sort((a, b) => (b.t ?? -1) - (a.t ?? -1));
          return abrirSheet(`<h3 style="margin-top:0">Fantasía de Primera · ${esc(g.nombre)}</h3><table class="tb"><tbody>${filas.map((x, i) => `<tr><td class="b" style="width:28px">${i + 1}</td><td><b>${esc(x.e ? x.e.nombre : x.n)}</b><div class="tiny muted">${esc(x.n)}</div></td><td class="b" style="text-align:right;color:var(--au2)">${x.t == null ? '<span class="tiny muted">sin equipo</span>' : x.t}</td></tr>`).join('')}</tbody></table><button class="btn block" style="margin-top:10px" data-go="fantasia">Ir a la Fantasía</button>`); }
        case 'canjear': await S.canjear($('#clave').value); toast('¡Listo! Ya tenés Tablón Pro'); return render();
        case 'copiar': try { await navigator.clipboard.writeText(d.t); toast('Copiado'); } catch (er) { abrirSheet(`<p class="small">Copialo a mano:</p><textarea rows="8">${esc(d.t)}</textarea>`); } return;
        case 'crearGrupo': { const nm = $('#gNom').value.trim(); if (!nm) return toast('Poné un nombre para el grupo'); const code = await S.crearGrupo(nm); toast('Grupo creado. Código: ' + code, 5000); return render(); }
        case 'unirGrupo': { const nm = await S.unirGrupo($('#gCode').value); toast('Te sumaste a ' + nm); return render(); }
        case 'verGrupo': P._gdata = null; return verGrupo(d.id);
        case 'fechaGr': { const c = P.comp, fx = fixture(c), cur = P.fecha['gr' + c] || fechaActual(c), i = fx.fechas.findIndex(x => x.n === cur), nx = fx.fechas[Math.max(0, Math.min(fx.fechas.length - 1, i + +d.d))]; P.fecha['gr' + c] = nx.n; return verGrupo(d.g); }
        case 'grupoVista': return verGrupo(d.id, d.v);
        case 'grupoReglas': await S.guardarReglas(d.id, d.v); toast('Reglas actualizadas'); return verGrupo(d.id);
        case 'x2': S.setPick(d.k, S.prode[d.k] === d.id ? null : d.id); return render();
        case 'setMiClub': S.setMiClub(S.miClub === d.id ? '' : d.id); toast(S.miClub ? 'Ahora es tu club ★' : 'Dejaste de seguirlo'); return render();
        case 'cambiarClub': S.setMiClub(''); return render();
        case 'escBorrar': if (confirmar('¿Quitar todos los escudos de este torneo?')) { const m = {}; Object.keys(S.escudos[P.comp] || {}).forEach(k => m[k] = null); await S.guardarEscudos(P.comp, m); render(); } return;
        case 'admProm': { const out = $('#promOut'); try { const t = $('#txtProm').value, i = t.indexOf('{'), j = t.lastIndexOf('}'); const J = JSON.parse(t.slice(i, j + 1)), base = {}, no = [];
            Object.entries(J).forEach(([n, v]) => { const cl = buscarClub(n, equiposDe('LPF')); if (cl && v && +v.pj > 0) base[cl.id] = { pts: +v.pts || 0, pj: +v.pj }; else no.push(n); });
            if (!Object.keys(base).length) throw new Error('No reconocí ningún club.');
            await S.guardarPromedios('LPF', { base, ts: Date.now() }); toast('Base de promedios guardada');
            out.innerHTML = `<div class="small" style="color:var(--ok);margin-top:8px">✓ ${Object.keys(base).length} equipos.${no.length ? ' No reconocí: ' + esc(no.join(', ')) : ''}</div>`; }
          catch (er) { out.innerHTML = `<div class="small" style="color:var(--no);margin-top:8px">✕ ${esc(er.message)}</div>`; } return; }
        case 'admPromBorrar': if (confirmar('¿Borrar tu base y volver a la oficial?')) { await S.guardarPromedios('LPF', null); render(); } return;
        case 'instalar': if (P.instalar) { P.instalar.prompt(); P.instalar = null; } return cerrarSheet();
        case 'copaSel': P.copa = d.v; return render();
        case 'admAFA': { const of = Object.assign({}, S.fxOf.AFA || {}), set = Object.assign({}, of.set || {}); document.querySelectorAll('[data-afa]').forEach(el => { if (el.value) set[el.dataset.afa] = el.value; else delete set[el.dataset.afa]; });
          of.set = set; of.ts = Date.now(); await S.guardarFixture('AFA', of); toast('Guardado'); return render(); }
        case 'conmTab': P[d.c + 'Tab'] = d.v; return render();
        case 'conmGrupo': P[d.c + 'Grupo'] = d.v; return render();
        case 'admConm': { const out = $(`#cmOut_${d.c}_${d.k}`), x = revisarConm(d.c, d.k, $(`#cm_${d.c}_${d.k}`).value); conmPendiente = null;
          if (x.errores.length) { out.innerHTML = `<div class="small" style="color:var(--no);margin-top:8px">✕ ${x.errores.map(esc).join('<br>')}</div>`; return; }
          conmPendiente = Object.assign(x, { c: d.c }); const o = x.out, n = x.nombre, pares = v => v.map(([a, b], i) => `${i + 1}. ${esc(n(a))} – ${esc(n(b))}`).join('<br>');
          const prev = d.k === 'clasif' ? Object.entries(o.clasif).map(([k, id]) => `${esc(k)}: ${esc(n(id))}`).join('<br>')
            : d.k === 'previas' ? Object.entries(o.previas).filter(([, v]) => v.length).map(([f, v]) => `<b>${f}</b><br>` + pares(v)).join('<br>')
            : d.k === 'grupos' ? Object.entries(o.grupos).sort().map(([g, v]) => `<b>${g}</b>: ${v.map(id => esc(n(id))).join(', ')}`).join('<br>')
            : pares(o[d.k]);
          out.innerHTML = `<div class="small" style="margin-top:8px">${prev}</div>${x.nuevosAhora.length ? `<div class="small" style="color:var(--au2);margin-top:6px">Clubes nuevos (se agregan): ${esc(x.nuevosAhora.map(t => t.n).join(', '))}</div>` : ''}
            <button class="btn fill block" style="margin-top:8px" data-act="admConmOk">Guardar</button>`; return; }
        case 'admConmOk': { if (!conmPendiente) return; const c = conmPendiente.c, of = Object.assign({}, S.fxOf[c] || {}, conmPendiente.out, { equipos: conmPendiente.nuevos, ts: Date.now() });
          await S.guardarFixture(c, of); conmPendiente = null; toast(D.copas[c].nombre + ' actualizada'); return render(); }
        case 'copaTab': P.copaTab = d.v; return render();
        case 'copaRonda': P.copaRonda = d.v; return render();
        case 'copaVista': P.copaVista = d.v; return render();
        case 'admCA': { const out = $('#caOut'), x = revisarCuadro($('#txtCA').value); caPendiente = null;
          if (x.errores.length) { out.innerHTML = `<div class="small" style="color:var(--no);margin-top:8px">✕ ${x.errores.map(esc).join('<br>')}</div>`; return; }
          caPendiente = x;
          out.innerHTML = `<div class="small" style="margin-top:8px">${x.cuadro.map(([h, a], i) => { const nm = id => (x.nuevos.find(t => t.id === id) || club(id)).n; return `${i + 1}. ${esc(nm(h))} – ${esc(nm(a))}`; }).join('<br>')}</div>
            ${x.nuevos.length ? `<div class="small" style="color:var(--au2);margin-top:6px">Clubes que no estaban en la lista (se agregan): ${esc(x.nuevos.map(t => t.n).join(', '))}</div>` : ''}
            <button class="btn fill block" style="margin-top:8px" data-act="admCAOk">Guardar el cuadro</button>`; return; }
        case 'admCAOk': { if (!caPendiente) return; const prev = S.fxOf.CA || {};
          await S.guardarFixture('CA', { oficial: true, ts: Date.now(), cuadro: caPendiente.cuadro.map(([h, a]) => [h, a]), equipos: caPendiente.nuevos, meta: prev.meta || {} });
          caPendiente = null; P.copaTab = 'cuadro'; toast('Cuadro de la Copa guardado'); return render(); }
        case 'admCABorrar': if (confirmar('¿Volver al sorteo que trae la app? Los resultados cargados quedan guardados.')) { await S.guardarFixture('CA', null); render(); } return;
        case 'admCAMeta': { const cc = d.c || 'CA', of = Object.assign({}, S.fxOf[cc] || {}), meta = Object.assign({}, of.meta || {});
          const m = { d: $('#mD').value, t: $('#mT').value, s: $('#mS').value.trim(), ci: $('#mC').value.trim() }; Object.keys(m).forEach(k => { if (!m[k]) delete m[k]; });
          meta[d.id] = m; of.meta = meta; if (!of.ts) of.ts = Date.now(); await S.guardarFixture(cc, of); toast('Fecha y sede guardadas'); return render(); }
        case 'cComp': P.cComp = d.v; return render();
        /* DT */
        case 'dtLocal': P.dt.local = d.v === '1'; LS.set('dt', P.dt); return render();
        case 'dtTac': P.dt.t[d.k] = d.v; LS.set('dt', P.dt); return render();
        case 'dtJugar': { const yo = club(P.dt.yo), riv = club(P.dt.rival); return P.dt.local ? dtArrancar(yo, riv, true, P.dt.t) : dtArrancar(riv, yo, false, P.dt.t); }
        case 'dtDesde': { P.dt = Object.assign(P.dt || { t: { form: '4-4-2', estilo: 'equilibrado', presion: 'media' } }, { yo: d.yo, rival: d.yo === d.l ? d.v : d.l, local: d.yo === d.l }); LS.set('dt', P.dt); P.live = null; dtStop(); return go('dt'); }
        case 'simRap': { const r = M.simRapido(club(d.l), club(d.v), (Date.now() & 0xffffff)); $('#simOut').innerHTML = `<div class="c" style="margin-top:12px"><div class="score" style="font-size:26px">${r.l} - ${r.v}</div><div class="tiny muted">Simulación (no cuenta para nada). Tocá otra vez para otra.</div></div>`; return; }
        case 'dtPlay': return dtPlay();
        case 'dtVel': P.vel = +d.v; if (P.timer) { dtStop(); dtPlay(); } else render(); return;
        case 'dtCambio': { const L = P.live; if (!L.cambio(L.yo)) toast(L.cambios[L.yo] >= 5 ? 'Ya hiciste los 5 cambios' : 'Ya usaste las 3 ventanas de cambio'); return render(); }
        case 'liveTac': { const L = P.live; L.t[L.yo][d.k] = d.v; L.log('tactica', `Ajuste táctico de ${L.eq[L.yo].n}: ${d.v}.`, L.yo); return render(); }
        case 'dtRevancha': { const L = P.live; return dtArrancar(L.eq[0], L.eq[1], L.yo === 0, P.dt.t); }
        case 'dtNuevo': P.live = null; dtStop(); return render();
        /* Campaña */
        case 'campNueva': { const [c, yo] = $('#kYo').value.split('|'), cSel = $('#kC').value;
          if (c !== cSel) return toast('Elegí un equipo de ' + D.comps[cSel].nombre);
          LS.set('camp', campNueva(c, yo)); return render(); }
        case 'campBorrar': if (confirmar('¿Seguro? Se borra la campaña actual.')) { LS.set('camp', null); render(); } return;
        case 'campRapido': case 'campJugar': { const K = LS.get('camp'), p = campPartidoMio(K); if (!p) return;
          if (act === 'campRapido') { const r = M.simRapido(club(p.h), club(p.a), (Date.now() & 0xffffff) >>> 0, { neutral: p.neutral }); const res = { l: r.l, v: r.v, e: 'F' }; if (p.ko && r.l === r.v) res.p = Math.random() < .5 ? 'l' : 'v'; campRegistrar(K, p, res); toast(`${club(p.h).c} ${r.l} - ${r.v} ${club(p.a).c}${res.p ? ' (penales)' : ''}`); return render(); }
          const yoL = p.h === K.yo; P.dt = P.dt || { t: { form: '4-4-2', estilo: 'equilibrado', presion: 'media' } };
          return dtArrancar(club(p.h), club(p.a), yoL, P.dt.t, { camp: true, ko: !!p.ko, neutral: !!p.neutral, pid: p.id }); }
        case 'campVolver': { const L = P.live, K = LS.get('camp'), p = campPartidoMio(K);
          if (p && p.id === L.ctx.pid) { const res = { l: L.g[0], v: L.g[1], e: 'F' }; if (L.pen) res.p = L.pen[0] > L.pen[1] ? 'l' : 'v'; campRegistrar(K, p, res); }
          P.live = null; return go('campania'); }
        /* Admin */
        case 'admGuardar': { const l = $('#aL').value, v = $('#aV').value; if (l === '' || v === '') return toast('Completá los dos goles');
          const prev = (S.res[d.c] || {})[d.id] || {}, r = { ...prev, l: +l, v: +v, e: $('#aE').value };
          const pp = $('#aP'); if (pp && pp.value) r.p = pp.value; else delete r.p;
          const mm = $('#aMin'); if (mm && mm.value !== '') r.min = +mm.value; else delete r.min;
          await S.guardarResultados(d.c, { [d.id]: r }); toast('Resultado guardado'); return render(); }
        case 'admEv': { const r = { ...((S.res[d.c] || {})[d.id] || {}) }, t = $('#evT').value, q = $('#evQ').value, m = $('#evM').value, j = $('#evJ').value.trim(), j2 = ($('#evJ2') ? $('#evJ2').value.trim() : '');
          const nuevo = { t, q, m: m === '' ? null : +m, j }; if (t === 'c' && j2) nuevo.js = j2;
          r.ev = (Array.isArray(r.ev) ? r.ev.slice() : []); r.ev.push(nuevo);
          r.ev.sort((a, b) => (a.m == null ? 999 : a.m) - (b.m == null ? 999 : b.m));
          if (t === 'g') { r.l = +r.l || 0; r.v = +r.v || 0; if (q === 'l') r.l++; else r.v++; }
          if (!r.e) r.e = 'J';
          await S.guardarResultados(d.c, { [d.id]: r }); toast('Evento agregado'); return render(); }
        case 'admEvDel': { const r = { ...((S.res[d.c] || {})[d.id] || {}) }, i = +d.i; if (!Array.isArray(r.ev) || !r.ev[i]) return;
          const e = r.ev[i]; r.ev = r.ev.slice(); r.ev.splice(i, 1);
          if (e.t === 'g') { if (e.q === 'l') r.l = Math.max(0, (+r.l || 0) - 1); else r.v = Math.max(0, (+r.v || 0) - 1); }
          await S.guardarResultados(d.c, { [d.id]: r }); return render(); }
        case 'admBorrar': await S.guardarResultados(d.c, { [d.id]: null }); toast('Resultado borrado'); return render();
        case 'admFecha': { const mapa = {}, R = S.res[P.comp] || {};
          document.querySelectorAll('[data-fila]').forEach(fl => { const id = fl.dataset.fila, l = fl.querySelector('[data-k=l]').value, v = fl.querySelector('[data-k=v]').value, es = fl.querySelector('[data-k=e]').value;
            if (l === '' && v === '') { if (R[id]) mapa[id] = null; return; } if (l === '' || v === '') return;
            const r = { l: +l, v: +v, e: es }; if (!R[id] || R[id].l !== r.l || R[id].v !== r.v || R[id].e !== r.e) mapa[id] = r; });
          if (!Object.keys(mapa).length) return toast('No hay cambios para guardar');
          await S.guardarResultados(P.comp, mapa); toast(`Guardé ${Object.keys(mapa).length} partido(s)`); return render(); }
        case 'admPegar': { const c = P.comp, pool = equiposDe(c), lin = M.parseResultados($('#txtRes').value, q => buscarClub(q, pool)), R = S.res[c] || {}, mapa = {};
          const filas = lin.map(x => { if (x.error) return `<div class="small" style="color:var(--no)">✕ ${esc(x.linea)} — ${esc(x.error)}</div>`;
            let hit = null; fixture(c).fechas.some(f => f.ps.some(p => { if (p.h === x.h.id && p.a === x.a.id && !(R[p.id] && R[p.id].e === 'F')) { hit = p; return true; } }));
            if (!hit) fixture(c).fechas.some(f => f.ps.some(p => { if (p.h === x.h.id && p.a === x.a.id) { hit = p; return true; } }));
            if (!hit) return `<div class="small" style="color:var(--no)">✕ ${esc(x.linea)} — ese cruce no está en el fixture</div>`;
            mapa[hit.id] = { l: x.l, v: x.v, e: 'F' }; return `<div class="small" style="color:var(--ok)">✓ Fecha ${hit.f}: ${esc(x.h.n)} ${x.l} - ${x.v} ${esc(x.a.n)}</div>`; });
          window._pegar = mapa;
          $('#pegarOut').innerHTML = `<div style="margin-top:8px">${filas.join('')}</div>${Object.keys(mapa).length ? `<button class="btn fill block" style="margin-top:8px" data-act="admPegarOk">Guardar ${Object.keys(mapa).length} resultado(s)</button>` : ''}`; return; }
        case 'admPegarOk': await S.guardarResultados(P.comp, window._pegar || {}); toast('Resultados guardados'); return render();
        case 'admFx': { const out = $('#fxOut'); try { const r = revisarFixture(P.comp, $('#txtFx').value); fxPendiente = r.fx;
            const nP = r.fx.fechas.reduce((s, f) => s + f.ps.length, 0);
            out.innerHTML = `<div class="small" style="margin-top:8px">✓ ${r.fx.fechas.length} fechas, ${nP} partidos, ${Object.values(r.fx.zonas).flat().length} equipos en ${Object.keys(r.fx.zonas).length} zona(s).</div>
              ${r.nuevos.length ? `<div class="small" style="color:var(--au2);margin-top:4px">Equipos nuevos (se crean con datos básicos): ${r.nuevos.map(t => esc(t.n)).join(', ')}</div>` : ''}
              <button class="btn fill block" style="margin-top:8px" data-act="admFxOk">Guardar como fixture oficial</button>`; }
          catch (er) { out.innerHTML = `<div class="small" style="color:var(--no);margin-top:8px">✕ ${esc(er.message)}</div>`; } return; }
        case 'admFxOk': if (!fxPendiente) return; await S.guardarFixture(P.comp, fxPendiente); fxPendiente = null; toast('Fixture oficial guardado'); return render();
        case 'admFxBorrar': if (confirmar('¿Volver al fixture que trae la app? Los resultados cargados quedan guardados.')) { await S.guardarFixture(P.comp, null); render(); } return;
        case 'admClaves': { const n = Math.max(1, Math.min(50, +$('#cN').value || 1)), ks = await S.generarClaves(n, $('#cNota').value.trim());
          $('#clavesOut').innerHTML = `<textarea rows="${Math.min(8, n + 1)}" style="margin-top:8px">${ks.join('\n')}</textarea><button class="btn sm" data-act="copiar" data-t="${esc(ks.join('\n'))}">Copiar claves</button>`; return; }
        case 'admVerClaves': { const L = await S.listarClaves();
          return abrirSheet(`<h2 style="margin-top:0">Claves (${L.length})</h2>${L.map(k => `<div class="row small" style="padding:6px 0;border-bottom:1px solid var(--line)"><code class="sp">${esc(k.id)}</code>${k.nota ? `<span class="tiny muted">${esc(k.nota)}</span>` : ''}${k.usada ? '<span class="tag ok">USADA</span>' : '<span class="tag au">LIBRE</span>'}</div>`).join('') || '<div class="empty">Todavía no generaste claves.</div>'}`); }
      }
    } catch (er) { console.error(er); toast(er.message || er.code || 'Algo falló'); }
    return;
  }
  if (g) { cerrarSheet(); go(g.dataset.go); }
});
function confirmar(t) { const now = Date.now(); if (P._conf && P._conf.t === t && now - P._conf.at < 5000) { P._conf = null; return true; } P._conf = { t, at: now }; toast(t + ' Tocá de nuevo para confirmar.', 5000); return false; }
document.addEventListener('change', async e => { const el = e.target.closest('[data-ch]'); if (!el) return; const k = el.dataset.ch;
  if (k === 'miClub' && el.value) { S.setMiClub(el.value); toast('Listo: ' + club(el.value).n + ' es tu club ★'); return render(); }
  if (k === 'escOn') { await S.setEscudosOn(el.checked); toast(el.checked ? 'Escudos visibles' : 'Escudos ocultos: se ven los distintivos'); return render(); }
  if (k === 'escUno' && el.files[0]) { try { await S.guardarEscudos(el.dataset.c || P.comp, { [el.dataset.id]: await achicar(el.files[0]) }); toast('Escudo guardado'); render(); } catch (er) { toast('No pude leer esa imagen'); } return; }
  if (k === 'escFiles' && el.files.length) { const copa = el.dataset.c === 'CA' || el.dataset.c === 'LIB', pool = el.dataset.c === 'LIB' ? Object.values(Object.assign({}, BASE, extra())).filter(t => t.pais) : copa ? idsCopa().flatMap(x => x.ids).map(club).filter(t => !t.ph) : equiposDe(P.comp), mapa = {}, no = [];
    for (const f of el.files) { const n = f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' '); const cl = buscarClub(n, pool);
      if (!cl) { no.push(f.name); continue; } try { mapa[cl.id] = await achicar(f); } catch (er) { no.push(f.name); } }
    if (copa) { const por = {}; Object.entries(mapa).forEach(([id, v]) => { const cc = compDeClub(id); (por[cc] = por[cc] || {})[id] = v; }); for (const [cc, m] of Object.entries(por)) await S.guardarEscudos(cc, m); }
    else if (Object.keys(mapa).length) await S.guardarEscudos(P.comp, mapa);
    toast(`Guardé ${Object.keys(mapa).length} escudo(s)`); render();
    if (no.length) { const o = $('#escOut'); if (o) o.innerHTML = `<div class="small" style="color:var(--no);margin-top:8px">No reconocí: ${esc(no.join(', '))}. Cambiales el nombre o cargalos de a uno tocando su lugar.</div>`; }
    return; }
  if (k === 'dtYo') { P.dt.yo = el.value; if (P.dt.rival === el.value) P.dt.rival = el.value === 'river' ? 'boca' : 'river'; LS.set('dt', P.dt); render(); }
  if (k === 'dtRival') { P.dt.rival = el.value; LS.set('dt', P.dt); render(); } });
document.addEventListener('input', e => { const el = e.target.closest('[data-ch="fQ"],[data-ch="fNombre"]'); if (!el) return;
  if (el.dataset.ch === 'fNombre') { fBorrador().nombre = el.value; return; }
  P.fQ = el.value; clearTimeout(P._fq); P._fq = setTimeout(() => { fSheetElegir(el.dataset.pos); const i = document.querySelector('[data-ch="fQ"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); });
document.addEventListener('change', e => { const el = e.target.closest('[data-ch="fClub"]'); if (!el) return; P.fClub = el.value; fSheetElegir(el.dataset.pos); });
document.addEventListener('input', e => { const el = e.target.closest('[data-ch="qCancha"]'); if (!el) return; P.qCancha = el.value; clearTimeout(P._q); P._q = setTimeout(() => { render(); const i = document.querySelector('[data-ch="qCancha"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); });
window.addEventListener('hashchange', () => { if (location.hash !== '#dt') dtStop(); render(); });
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); P.instalar = e; });
S.on(() => { if (location.hash === '#dt' && P.timer) return; render(); });
/* ===== Widget de Android (solo en el APK): resumen de tu club para la pantalla de inicio ===== */
let widgetTimer = null, widgetUlt = '';
function datosWidget() {
  const id = S.miClub; if (!id) return { sin: 1 };
  const t = club(id), c = compDe(id), R = S.res[c] || {}, fx = fixture(c);
  const tb = c === 'LPF' ? tablaLPF('AN') : M.tabla(compE(c).zonas[M.zonaDe(compE(c), id)] || [], fx, R), pos = tb.findIndex(x => x.id === id) + 1, row = tb[pos - 1] || {};
  const lado = (p, f) => { const loc = p.h === id, r = club(loc ? p.a : p.h), d = inicioPartido(p, f);
    return { id: p.id, c, loc, rn: r.n, rc: r.c, resc: escudo(r.id), ts: d ? d.getTime() : 0, hora: p.t || '', fecha: f.n, rs: R[p.id] || null }; };
  const prox = [], jug = [];
  fx.fechas.forEach(f => f.ps.forEach(p => { if (p.h !== id && p.a !== id) return; const r = R[p.id]; if (r && r.e === 'F') jug.push(lado(p, f)); else if (prox.length < 3) prox.push(lado(p, f)); }));
  const u = jug.pop();
  return { n: t.n, cc: t.c, col: t.col || null, esc: escudo(id), comp: D.comps[c].corto, pos, pts: row.pts || 0, pj: row.pj || 0,
    tabla: c === 'LPF' ? 'Anual' : 'Zona ' + (M.zonaDe(compE(c), id) || ''), prox, ult: u ? { rc: u.rc, rn: u.rn, loc: u.loc, gf: u.loc ? u.rs.l : u.rs.v, gc: u.loc ? u.rs.v : u.rs.l } : null,
    proyecto: 'tablon-app', ts: Date.now() }; }
function publicarWidget() { if (!S.nativo || !S.listo) return; clearTimeout(widgetTimer); widgetTimer = setTimeout(() => { try {
  const o = datosWidget(), k = JSON.stringify(Object.assign({}, o, { ts: 0 })); if (k === widgetUlt) return; widgetUlt = k;
  S.nat('TablonWidget', 'publicar', { json: JSON.stringify(o) }).catch(() => {}); } catch (e) { console.warn('widget', e); } }, 1200); }
S.on(publicarWidget);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && P.esperaPro && !S.premium && Date.now() - P.esperaPro < 3600000 && S.refrescarPremium) fetch(PRO.cobros + '?accion=verificar&uid=' + encodeURIComponent(S.user ? S.user.uid : '')).catch(() => {}).then(() => S.refrescarPremium()).then(ok => { if (ok) { P.esperaPro = null; toast('¡Listo! Ya tenés Tablón Pro'); } }); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
render();
})();
