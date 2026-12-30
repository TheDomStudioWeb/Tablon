/* =========================================================
   TABLÓN · Cobrador de Tablón Pro (Google Apps Script, gratis)
   Dos formas de pago con Mercado Pago:
     · Temporada: pago único, Pro hasta el fin de la temporada.
     · Mensual: suscripción automática, Pro mientras esté al día.
   Al aprobarse, activa Tablón Pro en Firebase (usuarios/{uid}: premium, plan, proHasta).
   Escribe en Firestore con la cuenta de Google dueña del proyecto (sin plan Blaze).

   Propiedades del script (Configuración del proyecto → Propiedades del script):
     MP_TOKEN            Access token de PRODUCCIÓN de Mercado Pago (puede ser el mismo de Vital)
     PROYECTO            tablon-app
     PRECIO              29900        temporada, precio normal
     PRECIO_LANZAMIENTO  19900        temporada, precio de lanzamiento (opcional)
     LANZAMIENTO_HASTA   2027-01-24   último día del precio de lanzamiento (opcional)
     PRECIO_MENSUAL      4900         suscripción mensual
     TEMPORADA           2027
     FIN_TEMPORADA       2028-01-31   hasta cuándo vale el pago de temporada (opcional)
   ========================================================= */

function prop(k, def) { return PropertiesService.getScriptProperties().getProperty(k) || def; }
function salida(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function urlScript() { return ScriptApp.getService().getUrl(); }
const UID_OK = /^[A-Za-z0-9]{20,40}$/;
const REF = /^([A-Za-z0-9]{20,40})\|(?:tablon-(mensual|temporada)\d*|pro\d{4})$/;
function temporada() { return prop('TEMPORADA', '2027'); }
function finTemporada() { return new Date(prop('FIN_TEMPORADA', (Number(temporada()) + 1) + '-01-31') + 'T23:59:59-03:00'); }

function precios() {
  const normal = Number(prop('PRECIO', 29900)), lanz = Number(prop('PRECIO_LANZAMIENTO', 0)), hasta = prop('LANZAMIENTO_HASTA', '');
  const esLanz = lanz > 0 && hasta && Date.parse(hasta + 'T23:59:59-03:00') > Date.now();
  return { temporada: temporada(), precio: esLanz ? lanz : normal, normal: normal, lanzamiento: !!esLanz, hasta: esLanz ? hasta : null,
    mensual: Number(prop('PRECIO_MENSUAL', 4900)) };
}

/* ---------- Entradas web ---------- */
function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.accion === 'precio') return salida(Object.assign({ ok: true }, precios()));
    if (p.accion === 'pagar') return salida(crearCobro(p));
    if (p.accion === 'verificar') return salida(verificar(p.uid));
    if (p.accion === 'gracias') return HtmlService.createHtmlOutput(paginaGracias()).setTitle('Tablón · Pago recibido');
    return salida({ ok: true, servicio: 'Tablón cobros' });
  } catch (err) { return salida({ ok: false, error: String(err && err.message || err) }); }
}

// Avisos (webhooks) de Mercado Pago
function doPost(e) {
  try {
    const q = (e && e.parameter) || {};
    let b = {}; try { b = JSON.parse((e.postData && e.postData.contents) || '{}'); } catch (x) {}
    const tipo = b.type || q.type || q.topic || '', id = (b.data && b.data.id) || q['data.id'] || q.id;
    if (!id) return ContentService.createTextOutput('ok');
    if (/authorized_payment/.test(tipo)) { const ap = mp('GET', '/authorized_payments/' + id); if (ap && ap.payment && ap.payment.id) aplicarPago(mp('GET', '/v1/payments/' + ap.payment.id), ap.preapproval_id); }
    else if (/preapproval/.test(tipo)) aplicarSuscripcion(mp('GET', '/preapproval/' + id));
    else if (/payment/.test(tipo)) aplicarPago(mp('GET', '/v1/payments/' + id));
  } catch (err) { console.error(err); }
  return ContentService.createTextOutput('ok');
}

/* ---------- Crear el cobro ---------- */
function crearCobro(p) {
  if (!UID_OK.test(p.uid || '')) throw new Error('Usuario inválido');
  const pv = precios();
  if (p.plan === 'mensual') {
    const mail = (p.mpmail || p.email || '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) throw new Error('Falta el mail de tu cuenta de Mercado Pago');
    const sus = mp('POST', '/preapproval', {
      reason: 'Tablón Pro · mensual', external_reference: p.uid + '|tablon-mensual', payer_email: mail,
      auto_recurring: { frequency: 1, frequency_type: 'months', transaction_amount: pv.mensual, currency_id: 'ARS' },
      back_url: urlScript() + '?accion=gracias', status: 'pending'
    });
    PropertiesService.getScriptProperties().setProperty('pre_' + p.uid, sus.id);
    return { ok: true, url: sus.init_point, precio: pv.mensual };
  }
  const pref = mp('POST', '/checkout/preferences', {
    items: [{ title: 'Tablón Pro · Temporada ' + pv.temporada, quantity: 1, unit_price: pv.precio, currency_id: 'ARS' }],
    external_reference: p.uid + '|tablon-temporada' + pv.temporada,
    payer: p.email ? { email: p.email } : undefined,
    back_urls: { success: urlScript() + '?accion=gracias', pending: urlScript() + '?accion=gracias', failure: urlScript() + '?accion=gracias' },
    auto_return: 'approved', notification_url: urlScript(), statement_descriptor: 'TABLON'
  });
  return { ok: true, url: pref.init_point, precio: pv.precio };
}

/* ---------- Aplicar pagos y suscripciones ---------- */
// Dos avisos del mismo pago pueden llegar juntos: se atienden de a uno, para no sumar los días dos veces
function conCandado(f) {
  const c = LockService.getScriptLock(); c.waitLock(25000);
  try { return f(); } finally { c.releaseLock(); }
}
function aplicarPago(pago, preId) { return conCandado(function () { return aplicarPagoSolo(pago, preId); }); }
function aplicarPagoSolo(pago, preId) {
  if (!pago || pago.status !== 'approved') return false;
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('pg_' + pago.id)) return true;
  let ref = pago.external_reference || '';
  if (!/\|/.test(ref)) {   // cobro de una suscripción: la referencia está en la suscripción
    const sid = preId || (pago.metadata && pago.metadata.preapproval_id) || (pago.point_of_interaction && pago.point_of_interaction.transaction_data && pago.point_of_interaction.transaction_data.subscription_id);
    if (sid) { const s = mp('GET', '/preapproval/' + sid); ref = (s && s.external_reference) || ''; }
  }
  const m = ref.match(REF); if (!m) return false;   // no es de Tablón (por ejemplo, de Vital)
  const uid = m[1], mensual = m[2] === 'mensual';
  const u = leerUsuario(uid), actual = u.proHasta ? Date.parse(u.proHasta) : 0;
  const hasta = mensual ? new Date(Math.max(Date.now(), actual) + 33 * 864e5) : finTemporada();
  escribirUsuario(uid, { premium: true, plan: mensual ? 'mensual' : 'temporada' + temporada(), proHasta: hasta, pago: String(pago.id), monto: pago.transaction_amount });
  props.setProperty('pg_' + pago.id, '1');
  return true;
}
function aplicarSuscripcion(s) { return conCandado(function () { return aplicarSuscripcionSolo(s); }); }
function aplicarSuscripcionSolo(s) {
  if (!s || s.status !== 'authorized' || !s.next_payment_date) return false;
  const m = String(s.external_reference || '').match(REF); if (!m || m[2] !== 'mensual') return false;
  const uid = m[1]; PropertiesService.getScriptProperties().setProperty('pre_' + uid, s.id);
  const u = leerUsuario(uid), actual = u.proHasta ? Date.parse(u.proHasta) : 0, prox = Date.parse(s.next_payment_date) + 3 * 864e5;
  if (prox > actual) escribirUsuario(uid, { premium: true, plan: 'mensual', proHasta: new Date(prox), suscripcion: String(s.id) });
  return true;
}

/* ---------- Verificar desde la app ("Ya pagué") ---------- */
function verificar(uid) {
  if (!UID_OK.test(uid || '')) throw new Error('Usuario inválido');
  ['tablon-temporada' + temporada(), 'pro' + temporada(), 'tablon-mensual'].forEach(function (r) {
    const x = mp('GET', '/v1/payments/search?sort=date_created&criteria=desc&limit=10&status=approved&external_reference=' + encodeURIComponent(uid + '|' + r));
    (x && x.results || []).forEach(function (pg) { aplicarPago(pg); });
  });
  const pre = PropertiesService.getScriptProperties().getProperty('pre_' + uid);
  if (pre) aplicarSuscripcion(mp('GET', '/preapproval/' + pre));
  const u = leerUsuario(uid), activo = u.premium && (!u.proHasta || Date.parse(u.proHasta) > Date.now());
  return { ok: true, activo: !!activo, plan: u.plan || null, hasta: u.proHasta || null, mensaje: activo ? '¡Tablón Pro activo!' : 'Todavía no figura el pago' };
}

/* ---------- Revisión automática (activador cada hora) ---------- */
function sincronizar() {
  const desde = new Date(Date.now() - 3 * 864e5).toISOString();
  const r = mp('GET', '/v1/payments/search?sort=date_created&criteria=desc&limit=100&status=approved&range=date_created&begin_date=' + encodeURIComponent(desde) + '&end_date=NOW');
  (r && r.results || []).forEach(function (pg) { try { aplicarPago(pg); } catch (x) { console.error(x); } });
  const props = PropertiesService.getScriptProperties().getProperties();
  Object.keys(props).filter(function (k) { return k.indexOf('pre_') === 0; }).forEach(function (k) {
    try { aplicarSuscripcion(mp('GET', '/preapproval/' + props[k])); } catch (x) { console.error(x); }
  });
}
// Ejecutar UNA vez a mano para crear el activador horario
function instalarActivador() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'sincronizar') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('sincronizar').timeBased().everyHours(1).create();
}
// Ejecutar a mano para probar la conexión con Mercado Pago y Firebase
function probar() {
  const yo = mp('GET', '/users/me'); console.log('Mercado Pago OK: ' + yo.nickname + ' (' + yo.site_id + ')');
  const r = UrlFetchApp.fetch(fsUrl('usuarios?pageSize=1'), { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  console.log('Firebase: ' + (r.getResponseCode() === 200 ? 'OK' : 'ERROR ' + r.getResponseCode() + ' ' + r.getContentText()));
  console.log('Precios: ' + JSON.stringify(precios()));
}

/* ---------- Mercado Pago ---------- */
function mp(metodo, ruta, cuerpo) {
  const op = { method: metodo.toLowerCase(), muteHttpExceptions: true, contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + prop('MP_TOKEN', ''), 'X-Idempotency-Key': Utilities.getUuid() } };
  if (cuerpo) op.payload = JSON.stringify(cuerpo);
  const r = UrlFetchApp.fetch('https://api.mercadopago.com' + ruta, op), j = JSON.parse(r.getContentText() || '{}');
  if (r.getResponseCode() >= 300) throw new Error('Mercado Pago: ' + (j.message || r.getResponseCode()));
  return j;
}

/* ---------- Firestore (REST con la cuenta dueña del proyecto) ---------- */
function fsUrl(p) { return 'https://firestore.googleapis.com/v1/projects/' + prop('PROYECTO', 'tablon-app') + '/databases/(default)/documents/' + p; }
function leerUsuario(uid) {
  const r = UrlFetchApp.fetch(fsUrl('usuarios/' + uid), { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return {};
  const f = JSON.parse(r.getContentText()).fields || {};
  return { premium: !!(f.premium && f.premium.booleanValue), plan: f.plan && f.plan.stringValue, proHasta: f.proHasta && f.proHasta.timestampValue };
}
function escribirUsuario(uid, datos) {
  const fields = { proDesde: { timestampValue: new Date().toISOString() } };
  Object.keys(datos).forEach(function (k) { const v = datos[k];
    fields[k] = v instanceof Date ? { timestampValue: v.toISOString() } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { doubleValue: v } : { stringValue: String(v) }; });
  const mask = Object.keys(fields).map(function (k) { return 'updateMask.fieldPaths=' + k; }).join('&');
  const r = UrlFetchApp.fetch(fsUrl('usuarios/' + uid) + '?' + mask, { method: 'patch', contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, payload: JSON.stringify({ fields: fields }), muteHttpExceptions: true });
  if (r.getResponseCode() >= 300) throw new Error('Firestore: ' + r.getContentText());
}

function paginaGracias() {
  return '<meta name="viewport" content="width=device-width,initial-scale=1"><div style="font-family:system-ui;text-align:center;padding:48px 24px;background:#0A0A0A;color:#f4f2ea;min-height:100vh;box-sizing:border-box">' +
    '<div style="font-size:56px">🏆</div><h1 style="color:#D4AF37">¡Gracias!</h1><p style="opacity:.85;font-size:18px">Volvé a Tablón: Tablón Pro se activa solo en unos segundos.<br>Si no, tocá «Ya pagué: verificar» en Mi cuenta.</p></div>';
}
