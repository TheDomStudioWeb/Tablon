/* =========================================================
   TABLÓN · Cobrador de Tablón Pro (Google Apps Script, gratis)
   Pago único por temporada en Mercado Pago; al aprobarse, activa
   Tablón Pro en Firebase (usuarios/{uid}.premium = true).
   No necesita el plan Blaze: escribe en Firestore con la cuenta de
   Google dueña del proyecto.

   Propiedades del script (Configuración del proyecto → Propiedades del script):
     MP_TOKEN            Access token de PRODUCCIÓN de Mercado Pago (APP_USR-...), puede ser el mismo de Vital
     PROYECTO            tablon-app
     PRECIO              9900          precio normal de la temporada
     PRECIO_LANZAMIENTO  5900          precio de lanzamiento (opcional)
     LANZAMIENTO_HASTA   2027-01-24    último día del precio de lanzamiento (opcional)
     TEMPORADA           2027
   ========================================================= */

function prop(k, def) { return PropertiesService.getScriptProperties().getProperty(k) || def; }
function salida(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function urlScript() { return ScriptApp.getService().getUrl(); }
const UID_OK = /^[A-Za-z0-9]{20,40}$/;
function temporada() { return prop('TEMPORADA', '2027'); }
function plan() { return 'pro' + temporada(); }

/* Precio vigente: el de lanzamiento hasta la fecha indicada (inclusive, hora de Argentina), después el normal */
function precioVigente() {
  const normal = Number(prop('PRECIO', 9900)), lanz = Number(prop('PRECIO_LANZAMIENTO', 0)), hasta = prop('LANZAMIENTO_HASTA', '');
  const fin = hasta ? Date.parse(hasta + 'T23:59:59-03:00') : 0;
  const esLanz = lanz > 0 && fin > Date.now();
  return { precio: esLanz ? lanz : normal, normal: normal, lanzamiento: esLanz, hasta: esLanz ? hasta : null, temporada: temporada() };
}

/* ---------- Entradas web ---------- */
function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.accion === 'precio') return salida(Object.assign({ ok: true }, precioVigente()));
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
    let b = {};
    try { b = JSON.parse((e.postData && e.postData.contents) || '{}'); } catch (x) {}
    const tipo = b.type || q.type || q.topic || '';
    const id = (b.data && b.data.id) || q['data.id'] || q.id;
    if (id && /payment/.test(tipo)) aplicarPago(mp('GET', '/v1/payments/' + id));
  } catch (err) { console.error(err); }
  return ContentService.createTextOutput('ok');
}

/* ---------- Crear el cobro (pago único) ---------- */
function crearCobro(p) {
  if (!UID_OK.test(p.uid || '')) throw new Error('Usuario inválido');
  const pv = precioVigente();
  const pref = mp('POST', '/checkout/preferences', {
    items: [{ title: 'Tablón Pro · Temporada ' + pv.temporada, quantity: 1, unit_price: pv.precio, currency_id: 'ARS' }],
    external_reference: p.uid + '|' + plan(),
    payer: p.email ? { email: p.email } : undefined,
    back_urls: { success: urlScript() + '?accion=gracias', pending: urlScript() + '?accion=gracias', failure: urlScript() + '?accion=gracias' },
    auto_return: 'approved',
    notification_url: urlScript(),
    statement_descriptor: 'TABLON'
  });
  return { ok: true, url: pref.init_point, precio: pv.precio };
}

/* ---------- Aplicar pagos ---------- */
function aplicarPago(pago) {
  if (!pago || pago.status !== 'approved') return false;
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('pg_' + pago.id)) return true;            // ya procesado
  const m = String(pago.external_reference || '').match(/^([A-Za-z0-9]{20,40})\|(pro\d{4})$/);
  if (!m) return false;                                            // no es de Tablón (por ejemplo, un pago de Vital)
  escribirUsuario(m[1], { premium: true, plan: m[2], pago: String(pago.id), monto: pago.transaction_amount });
  props.setProperty('pg_' + pago.id, '1');
  return true;
}

/* ---------- Verificar desde la app ("Ya pagué") ---------- */
function verificar(uid) {
  if (!UID_OK.test(uid || '')) throw new Error('Usuario inválido');
  const r = mp('GET', '/v1/payments/search?sort=date_created&criteria=desc&limit=10&status=approved&external_reference=' + encodeURIComponent(uid + '|' + plan()));
  let ok = false;
  (r && r.results || []).forEach(function (pg) { if (aplicarPago(pg)) ok = true; });
  return { ok: true, activo: ok, mensaje: ok ? '¡Tablón Pro activo!' : 'Todavía no figura el pago' };
}

/* ---------- Revisión automática (activador cada hora) ---------- */
function sincronizar() {
  const desde = new Date(Date.now() - 3 * 864e5).toISOString();
  const r = mp('GET', '/v1/payments/search?sort=date_created&criteria=desc&limit=100&status=approved&range=date_created&begin_date=' + encodeURIComponent(desde) + '&end_date=NOW');
  (r && r.results || []).forEach(function (pg) { try { aplicarPago(pg); } catch (x) { console.error(x); } });
}

// Ejecutar UNA vez a mano para crear el activador horario
function instalarActivador() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'sincronizar') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('sincronizar').timeBased().everyHours(1).create();
}

// Ejecutar a mano para probar la conexión con Mercado Pago y Firebase
function probar() {
  const yo = mp('GET', '/users/me');
  console.log('Mercado Pago OK: ' + yo.nickname + ' (' + yo.site_id + ')');
  const url = 'https://firestore.googleapis.com/v1/projects/' + prop('PROYECTO', 'tablon-app') + '/databases/(default)/documents/usuarios?pageSize=1';
  const r = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  console.log('Firebase: ' + (r.getResponseCode() === 200 ? 'OK' : 'ERROR ' + r.getResponseCode() + ' ' + r.getContentText()));
  console.log('Precio vigente: ' + JSON.stringify(precioVigente()));
}

/* ---------- Mercado Pago ---------- */
function mp(metodo, ruta, cuerpo) {
  const op = { method: metodo.toLowerCase(), muteHttpExceptions: true, contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + prop('MP_TOKEN', ''), 'X-Idempotency-Key': Utilities.getUuid() } };
  if (cuerpo) op.payload = JSON.stringify(cuerpo);
  const r = UrlFetchApp.fetch('https://api.mercadopago.com' + ruta, op);
  const j = JSON.parse(r.getContentText() || '{}');
  if (r.getResponseCode() >= 300) throw new Error('Mercado Pago: ' + (j.message || r.getResponseCode()));
  return j;
}

/* ---------- Firestore (REST con la cuenta dueña del proyecto) ---------- */
function escribirUsuario(uid, datos) {
  const url = 'https://firestore.googleapis.com/v1/projects/' + prop('PROYECTO', 'tablon-app') + '/databases/(default)/documents/usuarios/' + uid;
  const fields = { proDesde: { timestampValue: new Date().toISOString() } };
  Object.keys(datos).forEach(function (k) {
    const v = datos[k];
    fields[k] = typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { doubleValue: v } : { stringValue: String(v) };
  });
  const mask = Object.keys(fields).map(function (k) { return 'updateMask.fieldPaths=' + k; }).join('&');
  const r = UrlFetchApp.fetch(url + '?' + mask, { method: 'patch', contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, payload: JSON.stringify({ fields: fields }), muteHttpExceptions: true });
  if (r.getResponseCode() >= 300) throw new Error('Firestore: ' + r.getContentText());
}

function paginaGracias() {
  return '<meta name="viewport" content="width=device-width,initial-scale=1"><div style="font-family:system-ui;text-align:center;padding:48px 24px;background:#0A0A0A;color:#f4f2ea;min-height:100vh;box-sizing:border-box">' +
    '<div style="font-size:56px">🏆</div><h1 style="color:#D4AF37">¡Gracias!</h1><p style="opacity:.85;font-size:18px">Volvé a Tablón: Tablón Pro se activa solo en unos segundos.<br>Si no, tocá «Ya pagué: verificar» en Mi cuenta.</p></div>';
}
