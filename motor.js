/* Tablón · motor: fixture, tablas, playoffs y simulador de partidos */
(function(){
const M = {};
M.rng = seed => { let a = seed>>>0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1|a); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; }; };
M.hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h>>>0; };
M.addDays = (iso, n) => { const d = new Date(iso+'T12:00:00'); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); };
M.norm = s => String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();

/* round robin, método del círculo */
M.rr = ids => {
  const t = ids.slice(); if (t.length % 2) t.push(null);
  const n = t.length, rounds = [];
  for (let r = 0; r < n-1; r++) {
    const ps = [];
    for (let i = 0; i < n/2; i++) {
      let h = t[i], a = t[n-1-i];
      if (i === 0 ? r % 2 : (r + i) % 2) [h, a] = [a, h];
      if (h && a) ps.push([h, a]);
    }
    rounds.push(ps);
    t.splice(1, 0, t.pop());
  }
  return rounds;
};

M.equipos = comp => Object.values(comp.zonas).flat();
M.zonaDe = (comp, id) => { for (const [z, ts] of Object.entries(comp.zonas)) if (ts.some(t => t.id === id)) return z; return null; };

M.provisorio = comp => {
  let rondas = [];
  const zs = Object.entries(comp.zonas);
  if (comp.id === 'LPF') {
    rondas = M.rr(zs[0][1].map(t => t.id));
    rondas.splice(comp.fechaClasicos-1, 0, comp.clasicos.map(p => p.slice()));
  } else {
    const porZona = zs.map(([z, ts]) => { const ida = M.rr(ts.map(t => t.id)); return ida.concat(ida.map(r => r.map(([h,a]) => [a,h]))); });
    const nR = Math.max(...porZona.map(r => r.length));
    for (let i = 0; i < nR; i++) rondas.push(porZona.flatMap(r => r[i] || []));
    if (comp.interzonales && zs.length === 2) {
      const A = zs[0][1].map(t => t.id), B = zs[1][1].map(t => t.id);
      comp.interzonales.forEach((f, k) => {
        const ps = A.map((id, i) => k ? [B[(i+3) % B.length], id] : [id, B[i]]);
        rondas.splice(f-1, 0, ps);
      });
    }
  }
  if (comp.id === 'LPF') { const loc = {}, ult = {};
    rondas = rondas.map(ps => ps.map(([h, a]) => { const lh = loc[h]||0, la = loc[a]||0;
      if (la < lh || (la === lh && ult[h] === 'L' && ult[a] !== 'L')) [h, a] = [a, h];
      loc[h] = (loc[h]||0) + 1; ult[h] = 'L'; ult[a] = 'V'; return [h, a]; })); }
  const gap = i => comp.id === 'LPF' && i >= 15 ? 49 : 0;
  return { prov: true, fechas: rondas.map((ps, i) => ({ n: i+1, d: M.addDays(comp.inicio, 7*i + gap(i)), ps: ps.map(([h,a]) => ({ h, a })) })) };
};

M.prepFixture = (compId, fx) => {
  fx.fechas.forEach(f => f.ps.forEach(p => { p.id = p.id || `${compId}-${f.n}-${p.h}-${p.a}`; p.f = f.n; }));
  return fx;
};

M.ganador = (p, r) => { if (!r || r.e !== 'F') return null; if (r.l > r.v) return p.h; if (r.v > r.l) return p.a; return r.p === 'l' ? p.h : r.p === 'v' ? p.a : null; };

M.tabla = (equipos, fx, R, opt = {}) => {
  const rows = {}; equipos.forEach(t => rows[t.id] = { id: t.id, pj:0, g:0, e:0, p:0, gf:0, gc:0, dg:0, pts:0, ult:[] });
  const desde = opt.desde || 1, hasta = opt.hasta || 999, enJuego = opt.enJuego !== false;
  fx.fechas.forEach(f => { if (f.n < desde || f.n > hasta) return; f.ps.forEach(p => {
    const r = R[p.id]; if (!r || r.l == null || !(r.e === 'F' || (enJuego && r.e === 'J'))) return;
    [[p.h, r.l, r.v], [p.a, r.v, r.l]].forEach(([id, a, b]) => { const x = rows[id]; if (!x) return;
      x.pj++; x.gf += a; x.gc += b; if (a > b) { x.g++; x.pts += 3; x.ult.push('G'); } else if (a === b) { x.e++; x.pts++; x.ult.push('E'); } else { x.p++; x.ult.push('P'); } });
  }); });
  const nom = id => (equipos.find(t => t.id === id) || {}).n || id;
  // Los equipos todavía a definir (ascendidos sin nombre) van al final mientras no jugaron
  const ph = id => (equipos.find(t => t.id === id) || {}).ph && !(rows[id] && rows[id].pj) ? 1 : 0;
  return Object.values(rows).map(x => (x.dg = x.gf - x.gc, x.ult = x.ult.slice(-5), x))
    .sort((a, b) => ph(a.id) - ph(b.id) || b.pts - a.pts || b.dg - a.dg || b.gf - a.gf || nom(a.id).localeCompare(nom(b.id)));
};

/* Playoffs LPF: 16 equipos a partido único, local el mejor ubicado */
M.CRUCES = [[0,15],[7,8],[3,12],[4,11],[1,14],[6,9],[2,13],[5,10]];
M.llave = (compId, fase, top16, R) => {
  const pref = `${compId}-${fase}-`;
  const ronda = (pares, k) => pares.map(([h, a], i) => { const p = { id: pref + k + (i+1), h, a, fase, ronda: k }; p.w = M.ganador(p, R[p.id]); return p; });
  const o = ronda(M.CRUCES.map(([i, j]) => [top16[i] || null, top16[j] || null]), 'O');
  const sig = (prev, k) => { const ps = []; for (let i = 0; i < prev.length; i += 2) ps.push([prev[i].w, prev[i+1].w]); return ronda(ps, k); };
  const c = sig(o, 'C'), s = sig(c, 'S'), fi = sig(s, 'F');
  return { O: o, C: c, S: s, F: fi, campeon: fi[0].w };
};

/* ===== Simulador ===== */
M.FORM = { '4-4-2':[0,0,0], '4-3-3':[4,-1,-2], '4-2-3-1':[2,1,-1], '3-5-2':[1,3,-2], '4-5-1':[-2,3,1], '5-3-2':[-3,-1,5] };
M.ESTILO = { ofensivo:[5,0,-4], equilibrado:[0,0,0], defensivo:[-5,0,5], contragolpe:[-2,-2,3] };
M.PRESION = { alta:[0,3,0,1.6], media:[0,0,0,1], baja:[0,-2,1,.7] };
const JUG = ['el 9','el 10','el 7','el 11','el 8','el 5','el 4','el 3','el 2','el central','el lateral','el que entró'];

M.tacticaIA = (rOwn, rOpp) => { const d = rOwn - rOpp;
  if (d < -7) return { form:'5-3-2', estilo:'contragolpe', presion:'baja' };
  if (d < -3) return { form:'4-5-1', estilo:'defensivo', presion:'media' };
  if (d > 7) return { form:'4-3-3', estilo:'ofensivo', presion:'alta' };
  return { form:'4-4-2', estilo:'equilibrado', presion:'media' }; };

M.Partido = class {
  constructor(local, visita, tL, tV, seed, opt = {}) {
    this.eq = [local, visita]; this.t = [Object.assign({}, tL), Object.assign({}, tV)];
    this.rnd = M.rng(seed || (Date.now() & 0xffffff)); this.ia = opt.ia || [true, true];
    this.min = 0; this.g = [0,0]; this.en = [100,100]; this.cambios = [0,0]; this.ventanas = [0,0];
    this.rojas = [0,0]; this.amar = [0,0]; this.tiros = [0,0]; this.arco = [0,0]; this.pos = [0,0];
    this.ev = []; this.fin = false; this.parte = 1; this.extra1 = 1 + Math.floor(this.rnd()*3); this.extra2 = 2 + Math.floor(this.rnd()*5);
    this.neutral = !!opt.neutral; this.momento = 0; this.mhist = [];
  }
  fuerza(s) {
    const t = this.t[s], f = M.FORM[t.form] || [0,0,0], e = M.ESTILO[t.estilo] || [0,0,0], p = M.PRESION[t.presion] || [0,0,0,1];
    const base = this.eq[s].r + (s === 0 && !this.neutral ? 3 : 0) - this.rojas[s]*5 - (this.en[s] < 70 ? (70 - this.en[s]) / 5 : 0);
    return { at: base + f[0] + e[0] + p[0], me: base + f[1] + e[1] + p[1], de: base + f[2] + e[2] + p[2] };
  }
  reloj() { if (this.parte === 1) return this.min <= 45 ? `${this.min}'` : `45+${this.min-45}'`; const m = this.min; return m <= 90 ? `${m}'` : `90+${m-90}'`; }
  log(tipo, txt, s) { txt = txt.replace(/\b(de|a) el (?=\d)/g, (_, x) => x === 'a' ? 'al ' : 'del ');  // «gol del 9», «remate al 10»
    this.ev.push({ m: this.reloj(), tipo, txt, s }); return this.ev[this.ev.length-1]; }
  cambio(s) {
    if (this.cambios[s] >= 5 || this.fin) return false;
    const enEntretiempo = this.parte === 2 && this.min === 45;
    if (!enEntretiempo && this.ventanas[s] >= 3 && !this._ventanaAbierta?.[s]) return false;
    if (!enEntretiempo && !this._ventanaAbierta?.[s]) { this.ventanas[s]++; (this._ventanaAbierta ||= [false,false])[s] = true; }
    this.cambios[s]++; this.en[s] = Math.min(100, this.en[s] + 9);
    this.log('cambio', `Cambio en ${this.eq[s].n}: entra un jugador fresco (${this.cambios[s]}/5).`, s); return true;
  }
  iaDecide(s) {
    const o = 1 - s, dif = this.g[s] - this.g[o], t = this.t[s];
    if ([60, 70, 80].includes(this.min) && this.cambios[s] < 5) { this.cambio(s); if (this.min === 60) this.cambio(s); }
    if (this.min === 65 || this.min === 78) {
      if (dif < 0) Object.assign(t, { estilo:'ofensivo', presion:'alta', form: this.min === 78 ? '3-5-2' : '4-3-3' });
      else if (dif === 1 && this.min === 78) Object.assign(t, { estilo:'defensivo', form:'5-3-2', presion:'baja' });
    }
  }
  paso() {
    if (this.fin) return [];
    const ini = this.ev.length; this._ventanaAbierta = [false,false];
    this.min++;
    if (this.parte === 1 && this.min === 1) this.log('silbato', `¡Arrancó el partido en ${this.neutral ? 'cancha neutral' : 'la cancha de ' + this.eq[0].n}!`);
    for (const s of [0,1]) if (this.ia[s]) this.iaDecide(s);
    const F = [this.fuerza(0), this.fuerza(1)], r = this.rnd;
    const pL = Math.min(.72, Math.max(.28, .5 + (F[0].me - F[1].me) / 90));
    const s = r() < pL ? 0 : 1, o = 1 - s; this.pos[s]++;
    const pAt = Math.min(.42, Math.max(.12, .26 + (F[s].at - F[o].de) / 420));
    let ataque = r() < pAt, bonus = 0, quien = s;
    if (!ataque && this.t[o].estilo === 'contragolpe' && r() < .04) { ataque = true; bonus = 6; quien = o; }
    if (ataque) {
      const a = quien, d = 1 - a, jug = JUG[Math.floor(r()*JUG.length)];
      this.momento = Math.max(-5, Math.min(5, this.momento + (a === 0 ? 1.4 : -1.4)));
      if (r() < .5) {
        this.tiros[a]++;
        const pg = Math.min(.32, Math.max(.05, .15 + (F[a].at + bonus - F[d].de) / 380));
        const x = r();
        if (x < pg) { this.arco[a]++; this.g[a]++;
          const frases = [`¡GOOOL de ${this.eq[a].n}! ${cap(jug)} la mandó a guardar.`, `¡Golazo de ${this.eq[a].n}! Remate de ${jug} al ángulo.`,
            `¡Gol! ${cap(jug)} empujó la pelota en el área chica. ${this.eq[a].n} lo grita.`, `¡Gol de cabeza de ${jug}! Centro perfecto y adentro para ${this.eq[a].n}.`];
          if (bonus) frases.push(`¡Gol de contra! ${this.eq[a].n} salió rápido y ${jug} definió solo.`);
          this.log('gol', frases[Math.floor(r()*frases.length)], a);
        } else if (x < pg + .35) { this.arco[a]++;
          if (r() < .45) this.log('atajada', `¡Qué atajada! El arquero de ${this.eq[d].n} le sacó el remate a ${jug}.`, a);
        } else if (r() < .35) this.log('afuera', [`${cap(jug)} de ${this.eq[a].n} le pegó desde afuera… ¡a la tribuna!`, `Cabezazo de ${jug} que se va apenas desviado.`, `Remate cruzado de ${jug}, se va cerca del palo.`][Math.floor(r()*3)], a);
      } else if (r() < .12) this.log('peligro', `Avanza ${this.eq[a].n} por la banda, pero la defensa despeja.`, a);
    }
    this.momento *= .82; this.mhist.push({ m: this.min, p: this.parte, v: Math.round(this.momento * 10) / 10, g: this.ev.slice(ini).find(e => e.tipo === 'gol')?.s });
    for (const k of [0,1]) {
      const mult = (M.PRESION[this.t[k].presion] || [0,0,0,1])[3] * (this.t[k].estilo === 'ofensivo' ? 1.1 : 1);
      this.en[k] = Math.max(0, this.en[k] - .55 * mult);
      if (r() < .022) { this.amar[k]++; this.log('amarilla', `Amarilla para ${JUG[Math.floor(r()*9)]} de ${this.eq[k].n}.`, k); }
      if (r() < .0016 && this.rojas[k] < 2) { this.rojas[k]++; this.log('roja', `¡Roja! ${this.eq[k].n} se queda con uno menos.`, k); }
    }
    if (this.parte === 1 && this.min === 45 + this.extra1) {
      this.log('silbato', `Final del primer tiempo: ${this.eq[0].n} ${this.g[0]} – ${this.g[1]} ${this.eq[1].n}.`);
      this.parte = 2; this.min = 45; this.en = this.en.map(e => Math.min(100, e + 8)); this.entretiempo = true;
    } else if (this.parte === 2 && this.min === 90 + this.extra2) {
      this.fin = true;
      const g = this.g; this.log('fin', g[0] === g[1] ? `¡Terminó! Empate ${g[0]} a ${g[1]}.` : `¡Terminó! Ganó ${this.eq[g[0] > g[1] ? 0 : 1].n} ${Math.max(...g)} a ${Math.min(...g)}.`);
    } else this.entretiempo = false;
    return this.ev.slice(ini);
  }
  posesion() { const t = this.pos[0] + this.pos[1] || 1; return Math.round(this.pos[0] * 100 / t); }
  penales() {
    const r = this.rnd, p = [0,0], lista = [];
    for (let i = 0; i < 5 || p[0] === p[1]; i++) {
      for (const s of [0,1]) { const ok = r() < .76; if (ok) p[s]++; lista.push({ s, ok }); }
      if (i > 15) break;
    }
    this.pen = p; this.log('fin', `Penales: ${this.eq[0].n} ${p[0]} – ${p[1]} ${this.eq[1].n}. Pasa ${this.eq[p[0] > p[1] ? 0 : 1].n}.`);
    return { p, lista, w: p[0] > p[1] ? 0 : 1 };
  }
};
function cap(s){ return s.charAt(0).toUpperCase() + s.slice(1); }

M.simRapido = (L, V, seed, opt = {}) => {
  const P = new M.Partido(L, V, M.tacticaIA(L.r, V.r), M.tacticaIA(V.r, L.r), seed, opt);
  while (!P.fin) P.paso();
  return { l: P.g[0], v: P.g[1] };
};

/* Prode: 3 puntos el resultado exacto, 1 punto acertar ganador o empate */
M.REGLAS = { clasico: { n: 'Clásica', d: '3 por resultado exacto, 1 por acertar ganador o empate' },
  diferencia: { n: 'Con diferencia', d: '5 exacto, 3 si acertás ganador y diferencia de gol, 1 si acertás solo el ganador o empate' } };
M.puntosProde = (pick, r, reglas) => { if (!pick || !r || r.e !== 'F') return null; const [a, b] = pick;
  const ok = Math.sign(a - b) === Math.sign(r.l - r.v);
  if (reglas === 'diferencia') { if (a === r.l && b === r.v) return 5; if (ok && a - b === r.l - r.v) return 3; return ok ? 1 : 0; }
  if (a === r.l && b === r.v) return 3; return ok ? 1 : 0; };
/* Puntos de un jugador en un torneo, con el comodín x2 de cada fecha (clave "x2|COMP-n" → id del partido) */
M.totalProde = (picks, comp, fx, R, reglas) => { let pts = 0, ex = 0, jug = 0; const porFecha = {};
  fx.fechas.forEach(f => f.ps.forEach(p => { const pk = picks[p.id]; const pt = M.puntosProde(Array.isArray(pk) ? pk : null, R[p.id], reglas); if (pt == null) return;
    const x2 = picks['x2|' + comp + '-' + f.n] === p.id ? 2 : 1; pts += pt * x2; jug++; if (pt >= 3 && pk[0] === R[p.id].l && pk[1] === R[p.id].v) ex++; porFecha[f.n] = (porFecha[f.n] || 0) + pt * x2; }));
  return { pts, ex, jug, porFecha }; };

/* Promedios: base de temporadas anteriores + lo jugado este año */
M.promedios = (equipos, base, anual) => {
  const B = (base && base.base) || {};
  return equipos.map(t => { const b = B[t.id] || { pts: 0, pj: 0 }, a = anual.find(x => x.id === t.id) || { pts: 0, pj: 0 };
    const pts = (+b.pts || 0) + a.pts, pj = (+b.pj || 0) + a.pj; return { id: t.id, pts, pj, prom: pj ? pts / pj : 0, nuevo: !B[t.id] }; })
    .sort((x, y) => (y.pj > 0) - (x.pj > 0) || y.prom - x.prom);   // sin partidos todavía: al final
};

/* Parser de resultados pegados como texto: "Boca 2 - 1 River" */
M.parseResultados = (txt, buscar) => txt.split(/\n+/).map(l => l.trim()).filter(Boolean).map(l => {
  const m = l.match(/^(.+?)\s+(\d+)\s*[-–a]\s*(\d+)\s+(.+?)$/i); if (!m) return { linea: l, error: 'No entiendo la línea' };
  const h = buscar(m[1]), a = buscar(m[4]);
  return { linea: l, h, a, l: +m[2], v: +m[3], error: !h || !a ? 'No encontré ' + (!h ? m[1] : m[4]) : null };
});

/* Goleadores: suma los goles con autor cargados en los eventos de cada partido.
   El evento guarda el equipo (l/v); el club sale del fixture (p.h / p.a). */
M.goleadores = (fx, R) => {
  const acc = {};
  fx.fechas.forEach(f => f.ps.forEach(p => { const r = R[p.id]; if (!r || !Array.isArray(r.ev)) return;
    r.ev.forEach(e => { if (e.t !== 'g' || !e.j) return; const cid = e.q === 'l' ? p.h : p.a, nombre = String(e.j).trim();
      const k = nombre.toLowerCase() + '|' + cid; (acc[k] = acc[k] || { j: nombre, cid, g: 0 }).g++; }); }));
  return Object.values(acc).sort((a, b) => b.g - a.g || a.j.localeCompare(b.j));
};

window.MOTOR = M;
})();
