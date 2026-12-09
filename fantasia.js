/* =========================================================
   Fútbol de Fantasía de Primera — reglamento y cálculos
   Lo usan la app (navegador) y el worker de datos en vivo.
   ========================================================= */
(function () {
  const F = {};

  F.temporada = 2027;
  F.presupuesto = 45;            // en millones
  F.maxPorClub = 3;
  F.cupo = { ARQ: 2, DEF: 5, VOL: 5, DEL: 3 };   // 15 jugadores: 11 titulares + 4 suplentes
  F.cambiosPorFecha = 4;
  F.formaciones = ['4-4-2', '4-3-3', '3-4-3', '3-5-2', '4-5-1', '5-3-2', '5-4-1'];
  F.puestos = { ARQ: 'Arquero', DEF: 'Defensor', VOL: 'Volante', DEL: 'Delantero' };
  F.orden = ['ARQ', 'DEF', 'VOL', 'DEL'];

  // Cuántos titulares de cada puesto pide una formación
  F.lineas = form => { const [d, v, a] = form.split('-').map(Number); return { ARQ: 1, DEF: d, VOL: v, DEL: a }; };

  // Puesto de API-Football -> puesto de Tablón
  F.puesto = p => ({ G: 'ARQ', Goalkeeper: 'ARQ', D: 'DEF', Defender: 'DEF', M: 'VOL', Midfielder: 'VOL', F: 'DEL', Attacker: 'DEL' })[p] || 'VOL';

  /* Reglamento de puntos (por partido)
     s = { pos, min, g, a, sav, conc, am, roj, patj, perr, nota } */
  F.REGLAS = [
    ['Jugó hasta 59 minutos', '+1'],
    ['Jugó 60 minutos o más', '+2'],
    ['Gol de arquero', '+10'], ['Gol de defensor', '+6'], ['Gol de volante', '+5'], ['Gol de delantero', '+4'],
    ['Asistencia', '+3'],
    ['Valla invicta (60 min o más): arquero', '+4'], ['Valla invicta: defensor', '+3'], ['Valla invicta: volante', '+1'],
    ['Arquero: cada 3 atajadas', '+1'],
    ['Penal atajado', '+5'], ['Penal errado', '−2'],
    ['Arquero o defensor: cada 2 goles en contra', '−1'],
    ['Amarilla', '−1'], ['Roja', '−3'],
    ['Nota del partido 8 o más', '+3'], ['Nota 7,5 a 7,9', '+2'], ['Nota 7 a 7,4', '+1'], ['Nota menor a 6', '−1'],
    ['Capitán', 'puntos ×2']
  ];
  F.puntos = s => {
    if (!s || !s.min) return 0;
    const pos = s.pos; let p = s.min >= 60 ? 2 : 1;
    p += (s.g || 0) * ({ ARQ: 10, DEF: 6, VOL: 5, DEL: 4 })[pos];
    p += (s.a || 0) * 3;
    if (s.min >= 60 && !s.conc) p += ({ ARQ: 4, DEF: 3, VOL: 1, DEL: 0 })[pos];
    if (pos === 'ARQ') p += Math.floor((s.sav || 0) / 3);
    p += (s.patj || 0) * 5 - (s.perr || 0) * 2;
    if (pos === 'ARQ' || pos === 'DEF') p -= Math.floor((s.conc || 0) / 2);
    p -= (s.am || 0) + (s.roj || 0) * 3;
    const n = +s.nota || 0;
    if (n >= 8) p += 3; else if (n >= 7.5) p += 2; else if (n >= 7) p += 1; else if (n > 0 && n < 6) p -= 1;
    return p;
  };

  // Estadística compacta de API-Football (/fixtures/players) -> s
  F.deApi = (pl, rojaPorDoble) => {
    const st = (pl.statistics || [])[0] || {}, gm = st.games || {}, gl = st.goals || {}, cd = st.cards || {}, pn = st.penalty || {};
    return { pos: F.puesto(gm.position), min: gm.minutes || 0, g: gl.total || 0, a: gl.assists || 0, sav: gl.saves || 0,
      conc: gl.conceded || 0, am: cd.yellow || 0, roj: cd.red || 0, patj: pn.saved || 0, perr: pn.missed || 0, nota: gm.rating ? +gm.rating : 0 };
  };

  /* Precio inicial (en millones) según puesto, fuerza del club, edad y número de camiseta.
     Después de cada fecha el precio se mueve según los puntos (F.nuevoPrecio). */
  F.precioInicial = (pos, ratingClub, edad, numero, id) => {
    const base = { ARQ: 2.4, DEF: 2.5, VOL: 2.9, DEL: 3.5 }[pos] || 2.5;
    const club = 0.55 + 0.95 * Math.max(0, Math.min(1, ((ratingClub || 70) - 62) / 24));
    const ed = !edad ? 0.9 : edad < 20 ? 0.6 : edad < 23 ? 0.85 : edad <= 30 ? 1 : edad <= 33 ? 0.85 : 0.7;
    const num = !numero ? 0.7 : numero <= 11 ? 1.2 : numero <= 25 ? 0.95 : 0.7;
    let h = 0; String(id).split('').forEach(c => { h = (h * 31 + c.charCodeAt(0)) % 1000; });
    const ruido = 0.88 + (h / 1000) * 0.24;
    return Math.max(0.5, Math.min(8, Math.round(base * club * ed * num * ruido * 10) / 10));
  };
  F.nuevoPrecio = (precio, pts) => {
    const d = pts >= 12 ? 0.4 : pts >= 8 ? 0.2 : pts >= 5 ? 0.1 : pts <= 0 ? -0.2 : pts <= 2 ? -0.1 : 0;
    return Math.max(0.5, Math.min(12, Math.round((precio + d) * 10) / 10));
  };

  const PL = { ARQ: ['arquero', 'arqueros'], DEF: ['defensor', 'defensores'], VOL: ['volante', 'volantes'], DEL: ['delantero', 'delanteros'] };
  F.nombrePuesto = (p, n) => PL[p][n === 1 ? 0 : 1];
  const plata = n => '$' + (Math.round(n * 10) / 10).toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' M';
  F.plata = plata;

  /* Validar un plantel.
     eq = { plantel:[ids], tit:[ids], cap, form }  ·  J = mapa id -> {pos, club, precio} */
  F.validar = (eq, J) => {
    const errs = [], cnt = { ARQ: 0, DEF: 0, VOL: 0, DEL: 0 }, porClub = {};
    let gasto = 0;
    (eq.plantel || []).forEach(id => { const j = J[id]; if (!j) return; cnt[j.pos]++; porClub[j.club] = (porClub[j.club] || 0) + 1; gasto += j.precio; });
    F.orden.forEach(p => { const d = F.cupo[p] - cnt[p]; if (d > 0) errs.push(`Faltan ${d} ${F.nombrePuesto(p, d)}`); if (d < 0) errs.push(`Te sobran ${-d} ${F.nombrePuesto(p, -d)}`); });
    Object.entries(porClub).forEach(([c, n]) => { if (n > F.maxPorClub) errs.push(`Máximo ${F.maxPorClub} jugadores del mismo club`); });
    if (gasto > F.presupuesto + 1e-6) errs.push(`Te pasaste del presupuesto por ${plata(gasto - F.presupuesto)}`);
    const L = F.lineas(eq.form || '4-4-2'), ct = { ARQ: 0, DEF: 0, VOL: 0, DEL: 0 };
    (eq.tit || []).forEach(id => { const j = J[id]; if (j) ct[j.pos]++; });
    if ((eq.plantel || []).length === 15) F.orden.forEach(p => { if (ct[p] !== L[p]) errs.push(`El ${eq.form} pide ${L[p]} ${F.nombrePuesto(p, L[p])} titular${L[p] === 1 ? '' : 'es'}`); });
    if (eq.cap && !(eq.tit || []).includes(eq.cap)) errs.push('El capitán tiene que ser titular');
    if (!eq.cap && (eq.plantel || []).length === 15) errs.push('Elegí un capitán');
    return { ok: !errs.length, errs: [...new Set(errs)], gasto, cnt };
  };

  /* Puntos de un equipo en una fecha.
     al = { tit, sup, cap } (la formación que tenía para esa fecha) · P = mapa id -> [pts, min, ...]
     Si un titular no jugó y la fecha terminó, entra el primer suplente de su mismo puesto que sí jugó. */
  F.puntosFecha = (al, P, J, terminada) => {
    if (!al || !P) return { total: 0, det: [] };
    const tit = [...(al.tit || [])], usados = new Set(), det = [];
    if (terminada) tit.forEach((id, i) => {
      const r = P[id]; if (r && r[1] > 0) return;
      const pos = (J[id] || {}).pos;
      const s = (al.sup || []).find(x => !usados.has(x) && (J[x] || {}).pos === pos && P[x] && P[x][1] > 0);
      if (s) { usados.add(s); tit[i] = s; det.push({ entra: s, sale: id }); }
    });
    let total = 0;
    tit.forEach(id => { const r = P[id]; if (!r) return; total += r[0] * (id === al.cap ? 2 : 1); });
    return { total, tit, det };
  };

  (typeof window !== 'undefined' ? window : globalThis).TABLON_FANT = F;
})();
