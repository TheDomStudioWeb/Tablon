/* Tablón · configuración.
   Para conectar la nube: pegá acá la configuración web de tu proyecto de Firebase (Consola → Configuración del proyecto → Tus apps → Web).
   Mientras quede en null, la app funciona en "modo prueba": todo se guarda en el teléfono y todo está desbloqueado. */
window.TABLON_FIREBASE_CONFIG = {
  apiKey: "AIzaSyDwywoyTtOvJiM6HpG_UYzzwyFVsLi71lc",
  authDomain: "tablon-app.firebaseapp.com",
  projectId: "tablon-app",
  storageBucket: "tablon-app.firebasestorage.app",
  messagingSenderId: "949475385664",
  appId: "1:949475385664:web:2c73c92493944a76b11aa5"
};
/* WhatsApp para pedir claves de Tablón Pro (código de país + área + número, sin signos). */
window.TABLON_PRO = { whatsapp: '5492613431216',
  /* URL del Apps Script «Tablón cobros» (termina en /exec). Vacía = se vende solo con claves por WhatsApp. */
  cobros: 'https://script.google.com/macros/s/AKfycbxf2IccLtNsID-km0TsrxtnwoRP44RM8Hn-QQ295X4iRZykjFQEfFen4IttdOMNSW4zog/exec' };
