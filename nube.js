/* Tablón · datos en la nube (Firebase) o en modo local de prueba */
(function(){
const LS = { get(k, d) { try { const v = JSON.parse(localStorage.getItem('tablon.' + k)); return v == null ? d : v; } catch (e) { return d; } },
             set(k, v) { try { localStorage.setItem('tablon.' + k, JSON.stringify(v)); } catch (e) {} } };
const COMPS = ['LPF', 'PN', 'FA'];
const O = window.TABLON_OFICIAL; // fixtures, cuadros y resultados oficiales que viajan con la app
const COPAS = ['CA', 'LIB', 'SUD', 'AFA']; // copas: solo cuadro (fixtures/CA) y resultados (resultados/CA)
const S = { LS, modo: 'local', listo: false, user: null, admin: false, premium: false, nombre: LS.get('nombre', ''),
  res: {}, fxOf: {}, prode: LS.get('prode', {}), grupos: [], _l: [],
  escudos: {}, escudosOn: true, promedios: {}, miClub: LS.get('miClub', '') };
S.on = fn => S._l.push(fn);
S.emit = () => S._l.forEach(f => { try { f(); } catch (e) { console.error(e); } });

const cfg = window.TABLON_FIREBASE_CONFIG;
let db = null, auth = null, FV = null;

function local() {
  // Modo prueba: todo desbloqueado para jugar, pero el panel de administración solo
  // se habilita en el teléfono de Daniel, abriendo una vez la app con ?admin=tablon
  if (/[?&]admin=tablon\b/.test(location.search)) LS.set('adminLocal', true);
  S.modo = 'local'; S.admin = !!LS.get('adminLocal', false); S.premium = true;
  COMPS.forEach(c => { S.res[c] = O.resultados(c, LS.get('res.' + c, {})); S.fxOf[c] = O.fixture(c, LS.get('fx.' + c, null)); S.escudos[c] = LS.get('esc.' + c, {}); S.promedios[c] = O.promedios(c, LS.get('prom.' + c, null)); });
  COPAS.forEach(c => { S.res[c] = O.resultados(c, LS.get('res.' + c, {})); S.fxOf[c] = O.fixture(c, LS.get('fx.' + c, null)); S.escudos[c] = LS.get('esc.' + c, {}); });
  S.escudosOn = LS.get('escOn', true);
  S.listo = true;
}

if (cfg && cfg.apiKey && window.firebase) {
  try {
    firebase.initializeApp(cfg); db = firebase.firestore(); auth = firebase.auth(); FV = firebase.firestore.FieldValue;
    S.modo = 'nube';
    COMPS.forEach(c => {
      S.res[c] = O.resultados(c, LS.get('cache.res.' + c, {})); S.fxOf[c] = O.fixture(c, LS.get('cache.fx.' + c, null));
      db.collection('resultados').doc(c).onSnapshot(d => { const m = (d.exists && d.data().m) || {}; S.res[c] = O.resultados(c, m); LS.set('cache.res.' + c, m); S.emit(); }, e => console.warn('resultados', e.code));
      db.collection('fixtures').doc(c).onSnapshot(d => { const x = d.exists ? d.data() : null; S.fxOf[c] = O.fixture(c, x); LS.set('cache.fx.' + c, x); S.emit(); }, e => console.warn('fixtures', e.code));
      S.escudos[c] = LS.get('cache.esc.' + c, {});
      db.collection('escudos').doc(c).onSnapshot(d => { S.escudos[c] = (d.exists && d.data().m) || {}; LS.set('cache.esc.' + c, S.escudos[c]); S.emit(); }, e => console.warn('escudos', e.code));
      S.promedios[c] = O.promedios(c, LS.get('cache.prom.' + c, null));
      db.collection('promedios').doc(c).onSnapshot(d => { const x = d.exists ? d.data() : null; S.promedios[c] = O.promedios(c, x); LS.set('cache.prom.' + c, x); S.emit(); }, e => console.warn('promedios', e.code));
    });
    COPAS.forEach(c => {
      S.res[c] = O.resultados(c, LS.get('cache.res.' + c, {})); S.fxOf[c] = O.fixture(c, LS.get('cache.fx.' + c, null));
      db.collection('resultados').doc(c).onSnapshot(d => { const m = (d.exists && d.data().m) || {}; S.res[c] = O.resultados(c, m); LS.set('cache.res.' + c, m); S.emit(); }, e => console.warn('resultados', e.code));
      db.collection('fixtures').doc(c).onSnapshot(d => { const x = d.exists ? d.data() : null; S.fxOf[c] = O.fixture(c, x); LS.set('cache.fx.' + c, x); S.emit(); }, e => console.warn('fixtures', e.code));
      S.escudos[c] = LS.get('cache.esc.' + c, {});
      db.collection('escudos').doc(c).onSnapshot(d => { S.escudos[c] = (d.exists && d.data().m) || {}; LS.set('cache.esc.' + c, S.escudos[c]); S.emit(); }, e => console.warn('escudos', e.code));
    });
    S.escudosOn = LS.get('cache.escOn', true);
    db.collection('escudos').doc('config').onSnapshot(d => { S.escudosOn = !d.exists || d.data().on !== false; LS.set('cache.escOn', S.escudosOn); S.emit(); }, () => {});
    auth.getRedirectResult().catch(e => S.error = e.code);
    auth.onAuthStateChanged(async u => {
      S.user = u; S.admin = false; S.premium = false; S.grupos = []; if (S.fant) { S.fant.cargado = false; S.fant.eq = null; }
      if (u) {
        S.nombre = S.nombre || (u.displayName || '').split(' ')[0];
        try { S.admin = (await db.collection('admins').doc(u.uid).get()).exists; } catch (e) {}
        try { const d = await db.collection('usuarios').doc(u.uid).get(); S.premium = proVigente(d) || S.admin; S.plan = d.exists ? (d.data().plan || '') : ''; S.proHasta = d.exists && d.data().proHasta ? d.data().proHasta.toMillis() : 0;
          // Tu club viaja con tu cuenta (web, APK y otros teléfonos)
          const mc = d.exists && d.data().miClub;
          if (mc && mc !== S.miClub) { S.miClub = mc; LS.set('miClub', mc); }
          else if (!mc && S.miClub) db.collection('usuarios').doc(u.uid).set({ miClub: S.miClub }, { merge: true }).catch(() => {});
        } catch (e) {}
        try { const d = await db.collection('prode').doc(u.uid).get(); if (d.exists) S.prode = Object.assign({}, S.prode, d.data().picks || {}); LS.set('prode', S.prode); } catch (e) {}
        await S.cargarGrupos();
      }
      S.listo = true; S.emit();
    });
  } catch (e) { console.error(e); local(); }
} else local();

// Tablón Pro vigente: premium y, si es mensual, con la fecha de vencimiento por delante
function proVigente(d) { if (!d || !d.exists) return false; const x = d.data(); if (!x.premium) return false; return !x.proHasta || x.proHasta.toMillis() > Date.now(); }
const CAP = window.Capacitor, NATIVO = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
S.nativo = NATIVO;
// La app carga la web publicada: se llama directo al puente nativo (registerPlugin no existe en este modo)
const nat = (plugin, metodo, op) => CAP.registerPlugin ? CAP.registerPlugin(plugin)[metodo](op || {}) : CAP.nativePromise(plugin, metodo, op || {});
S.nat = nat;
S.login = async () => {
  if (!auth) return;
  if (NATIVO) {  // APK: login nativo de Google (la ventana web de Google no funciona dentro de la app)
    const r = await nat('FirebaseAuthentication', 'signInWithGoogle');
    const tok = r && r.credential && r.credential.idToken;
    if (!tok) throw new Error('No se pudo entrar con Google');
    await auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(tok));
    return;
  }
  const p = new firebase.auth.GoogleAuthProvider();
  try { await auth.signInWithPopup(p); }
  catch (e) { if (/popup|cancel|operation-not-supported/.test(e.code || '')) await auth.signInWithRedirect(p); else throw e; }
};
S.logout = async () => { if (NATIVO) { try { await nat('FirebaseAuthentication', 'signOut'); } catch (e) {} } return auth && auth.signOut(); };

/* ---- Resultados y fixture (solo administradores) ---- */
S.guardarResultados = async (c, mapa) => {
  if (S.modo === 'local') { Object.entries(mapa).forEach(([id, r]) => { if (r) S.res[c][id] = r; else delete S.res[c][id]; }); LS.set('res.' + c, S.res[c]); S.emit(); return; }
  const upd = {}; Object.entries(mapa).forEach(([id, r]) => upd['m.' + id] = r || FV.delete());
  const ref = db.collection('resultados').doc(c);
  try { await ref.update(upd); } catch (e) { if (e.code === 'not-found') await ref.set({ m: Object.fromEntries(Object.entries(mapa).filter(([, r]) => r)) }); else throw e; }
};
S.guardarFixture = async (c, fx) => {
  if (fx) fx = O.paraGuardar(c, fx);
  if (S.modo === 'local') { S.fxOf[c] = O.fixture(c, fx); LS.set('fx.' + c, fx); S.emit(); return; }
  const ref = db.collection('fixtures').doc(c);
  if (fx) await ref.set(fx); else await ref.delete();
};

/* ---- Escudos (solo administradores los cargan) ---- */
S.guardarEscudos = async (c, mapa) => {
  if (S.modo === 'local') { Object.entries(mapa).forEach(([id, v]) => { if (v) S.escudos[c][id] = v; else delete S.escudos[c][id]; }); LS.set('esc.' + c, S.escudos[c]); S.emit(); return; }
  const upd = {}; Object.entries(mapa).forEach(([id, v]) => upd['m.' + id] = v || FV.delete());
  const ref = db.collection('escudos').doc(c);
  try { await ref.update(upd); } catch (e) { if (e.code === 'not-found') await ref.set({ m: Object.fromEntries(Object.entries(mapa).filter(([, v]) => v)) }); else throw e; }
};
S.setEscudosOn = async on => {
  if (S.modo === 'local') { S.escudosOn = on; LS.set('escOn', on); S.emit(); return; }
  await db.collection('escudos').doc('config').set({ on });
};
/* ---- Promedios: base de las temporadas anteriores (la carga un admin) ---- */
S.guardarPromedios = async (c, data) => {
  if (S.modo === 'local') { S.promedios[c] = O.promedios(c, data); LS.set('prom.' + c, data); S.emit(); return; }
  const ref = db.collection('promedios').doc(c); if (data) await ref.set(data); else await ref.delete();
};
/* ---- Mi club ---- */
S.setMiClub = id => { S.miClub = id; LS.set('miClub', id); if (db && S.user) db.collection('usuarios').doc(S.user.uid).set({ miClub: id }, { merge: true }).catch(() => {}); S.emit(); };
S.guardarReglas = async (gid, reglas) => { await db.collection('grupos').doc(gid).update({ reglas }); await S.cargarGrupos(); S.emit(); };

/* ---- Prode ---- */
let tProde = null;
S.setPick = (id, pick) => {
  if (pick) S.prode[id] = pick; else delete S.prode[id];
  LS.set('prode', S.prode);
  if (S.modo === 'nube' && S.user) { clearTimeout(tProde); tProde = setTimeout(() =>
    db.collection('prode').doc(S.user.uid).set({ picks: S.prode, nombre: S.nombre || 'Sin nombre', ts: Date.now() }).catch(e => S.toast && S.toast('No se guardó el Prode: ' + e.code)), 900); }
};
S.setNombre = n => { S.nombre = n; LS.set('nombre', n); if (S.modo === 'nube' && S.user) db.collection('prode').doc(S.user.uid).set({ nombre: n }, { merge: true }).catch(() => {}); };

/* ---- Tablón Pro ---- */
S.refrescarPremium = async () => { if (!db || !S.user) return S.premium;
  try { const d = await db.collection('usuarios').doc(S.user.uid).get(); S.premium = proVigente(d) || S.admin; S.plan = d.exists ? (d.data().plan || '') : ''; S.proHasta = d.exists && d.data().proHasta ? d.data().proHasta.toMillis() : 0; } catch (e) {}
  S.emit(); return S.premium; };
/* ---- Clave premium ---- */
S.canjear = async clave => {
  clave = clave.trim().toUpperCase();
  if (S.modo === 'local') { S.premium = true; return 'ok'; }
  if (!S.user) throw new Error('Primero entrá con tu cuenta de Google.');
  const ref = db.collection('claves').doc(clave), d = await ref.get();
  if (!d.exists) throw new Error('Esa clave no existe. Revisá que esté bien escrita.');
  const k = d.data();
  if (k.uid && k.uid !== S.user.uid) throw new Error('Esa clave ya la usó otra persona.');
  const b = db.batch();
  if (!k.uid) b.update(ref, { uid: S.user.uid, usada: true, fecha: Date.now() });
  b.set(db.collection('usuarios').doc(S.user.uid), { premium: true, clave }, { merge: true });
  await b.commit(); S.premium = true; S.emit(); return 'ok';
};
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const codigo = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), x => ABC[x % ABC.length]).join('');
S.generarClaves = async (n, nota) => {
  const lista = Array.from({ length: n }, () => 'TBL-' + codigo(4) + '-' + codigo(4));
  if (S.modo === 'local') { const L = LS.get('claves', []); lista.forEach(k => L.push({ id: k, usada: false, nota })); LS.set('claves', L); return lista; }
  const b = db.batch(); lista.forEach(k => b.set(db.collection('claves').doc(k), { uid: null, usada: false, creada: Date.now(), nota: nota || '' }));
  await b.commit(); return lista;
};
S.listarClaves = async () => {
  if (S.modo === 'local') return LS.get('claves', []);
  const q = await db.collection('claves').get(); return q.docs.map(d => Object.assign({ id: d.id }, d.data())).sort((a, b) => (b.creada || 0) - (a.creada || 0));
};

/* ---- Grupos de Prode ---- */
S.cargarGrupos = async () => {
  if (S.modo !== 'nube' || !S.user) { S.grupos = []; return; }
  try { const q = await db.collection('grupos').where('miembros', 'array-contains', S.user.uid).get();
        S.grupos = q.docs.map(d => Object.assign({ id: d.id }, d.data())); } catch (e) { console.warn('grupos', e.code); }
};
S.crearGrupo = async nombre => {
  if (S.modo !== 'nube' || !S.user) throw new Error('Los grupos necesitan la versión en la nube y entrar con Google.');
  if (!S.premium) throw new Error('Crear grupos es parte de Tablón Pro.');
  const code = codigo(6), ref = db.collection('grupos').doc(), b = db.batch();
  b.set(ref, { nombre, code, owner: S.user.uid, miembros: [S.user.uid], nombres: { [S.user.uid]: S.nombre || 'Yo' }, creado: Date.now() });
  b.set(db.collection('gcodes').doc(code), { gid: ref.id, owner: S.user.uid });
  await b.commit(); await S.cargarGrupos(); S.emit(); return code;
};
S.unirGrupo = async code => {
  if (S.modo !== 'nube' || !S.user) throw new Error('Para sumarte a un grupo entrá con tu cuenta de Google.');
  code = code.trim().toUpperCase();
  const c = await db.collection('gcodes').doc(code).get(); if (!c.exists) throw new Error('No encontré un grupo con ese código.');
  const ref = db.collection('grupos').doc(c.data().gid), g = await ref.get();
  if (!(g.data().miembros || []).includes(S.user.uid))
    await ref.update({ miembros: FV.arrayUnion(S.user.uid), ['nombres.' + S.user.uid]: S.nombre || 'Sin nombre' });
  await S.cargarGrupos(); S.emit(); return g.data().nombre;
};
S.picksDe = async uids => {
  const out = {}; await Promise.all(uids.map(async u => { try { const d = await db.collection('prode').doc(u).get(); out[u] = d.exists ? d.data() : { picks: {} }; } catch (e) { out[u] = { picks: {} }; } }));
  return out;
};

/* ---- Fútbol de Fantasía de Primera ---- */
S.fant = { J: null, P: {}, eq: null, cargado: false, equipos: null };
S.cargarFant = async (forzar) => {
  if (S.fant.cargado && !forzar) return S.fant;
  if (!db) { S.fant.J = S.fant.J || {}; S.fant.eq = S.fant.eq || LS.get('fantEq', null); S.fant.cargado = true; return S.fant; }
  try {
    const qs = await db.collection('fantasia').get(), J = {}, PP = {};
    qs.forEach(d => { const x = d.data();
      if (d.id === 'jugadores') Object.entries(x.j || {}).forEach(([id, v]) => { J[id] = { id, n: v[0], club: v[1], pos: v[2], precio: v[3], num: v[4], edad: v[5] }; });
      else if (/^F\d+$/.test(d.id)) PP[+d.id.slice(1)] = { p: x.p || {}, partidos: x.partidos || {} }; });
    S.fant.J = J; S.fant.P = PP;
  } catch (e) { console.warn('fantasia', e.code); S.fant.J = S.fant.J || {}; }
  if (S.user) { try { const d = await db.collection('fantasia_equipos').doc(S.user.uid).get(); S.fant.eq = d.exists ? d.data() : null; } catch (e) {} }
  S.fant.cargado = true; S.emit(); return S.fant;
};
S.guardarEquipo = async eq => {
  eq.nombreDT = S.nombre || ''; eq.t = Date.now(); S.fant.eq = eq;
  if (!db || !S.user) { LS.set('fantEq', eq); S.emit(); return; }
  await db.collection('fantasia_equipos').doc(S.user.uid).set(eq); S.emit();
};
S.equiposFant = async uids => {
  const out = {};
  if (!db) return out;
  if (!uids) { const qs = await db.collection('fantasia_equipos').limit(500).get(); qs.forEach(d => { out[d.id] = d.data(); }); return out; }
  await Promise.all(uids.map(async u => { try { const d = await db.collection('fantasia_equipos').doc(u).get(); if (d.exists) out[u] = d.data(); } catch (e) {} }));
  return out;
};

window.STORE = S;
})();
