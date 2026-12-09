# Tablón · Puesta en marcha del cobro de Tablón Pro

Dos formas de pago con Mercado Pago: **temporada** (pago único) o **mensual** (suscripción automática). Cuando el pago se aprueba, el cobrador marca `usuarios/{uid}.premium = true` en Firebase y la app se desbloquea sola. Las claves `TBL-…` siguen funcionando para regalar Pro.

Se usa el **mismo Mercado Pago de Vital** (el mismo Access Token): los pagos de Tablón llevan la referencia `uid|pro2027` y los de Vital `uid|mensual/anual`, así que cada cobrador procesa solo los suyos.

## 1. El cobrador (Google Apps Script, gratis)
1. Entrá a https://script.google.com con **la misma cuenta de Google que creó el proyecto de Firebase `tablon-app`** → **Nuevo proyecto**. Nombre: `Tablón cobros`.
2. Borrá lo que tenga `Código.gs` y pegá el contenido de `cobros/Codigo.gs`.
3. ⚙️ **Configuración del proyecto** → tildá **Mostrar el archivo de manifiesto "appsscript.json"**. Volvé al editor, abrí `appsscript.json` y reemplazalo por el de `cobros/appsscript.json`.
4. ⚙️ **Configuración del proyecto** → **Propiedades del script** → agregá:
   - `MP_TOKEN` = el mismo Access Token de producción que usa «Vital cobros» (está en sus Propiedades del script)
   - `PROYECTO` = `tablon-app`
   - `PRECIO` = `29900` (temporada)
   - `PRECIO_LANZAMIENTO` = `19900` (temporada, hasta la fecha de abajo)
   - `PRECIO_MENSUAL` = `4900`
   - `LANZAMIENTO_HASTA` = `2027-01-24`
   - `TEMPORADA` = `2027`
5. Elegí la función **probar** → **Ejecutar**. Google pide permisos: **Revisar permisos** → tu cuenta → **Configuración avanzada** → **Ir a Tablón cobros** → **Permitir**. En el registro tiene que decir «Mercado Pago OK» y «Firebase: OK».
6. Elegí la función **instalarActivador** → **Ejecutar** (revisa los pagos cada hora, por si se pierde un aviso).
7. **Implementar** → **Nueva implementación** → tipo **Aplicación web** → Ejecutar como: **Yo** · Quién tiene acceso: **Cualquier usuario** → **Implementar**. Copiá la **URL de la aplicación web** (termina en `/exec`).

## 2. Conectar la app
Pasale la URL `/exec` a Claude, o pegala en `config.js` → `window.TABLON_PRO = { …, cobros: 'https://script.google.com/macros/s/…/exec' }` y subí el cambio. Con eso aparece en **Mi cuenta** el botón **Comprar Tablón Pro con Mercado Pago** con el precio vigente.

No hace falta tocar los webhooks de Mercado Pago: cada pago de Tablón le avisa directo al cobrador de Tablón.

## Cambiar el precio
Solo en Apps Script → Propiedades del script (`PRECIO`, `PRECIO_LANZAMIENTO`, `LANZAMIENTO_HASTA`). La app muestra siempre lo que dice el cobrador. Para terminar el lanzamiento antes, borrá `PRECIO_LANZAMIENTO`.

## Nueva temporada
Cambiá `TEMPORADA` (por ejemplo, `2028`). Los pagos nuevos quedan como `pro2028`.

## Si algo falla
- Apps Script → **Ejecuciones**: muestra cada aviso de Mercado Pago y los errores.
- Un pago que no se activó: el usuario toca **Ya pagué: verificar** en Mi cuenta; si sigue sin activarse, regalale una clave desde el Panel de administración.


## Actualizar el cobrador (cambio a temporada + mensual, dic 2026)
1. Abrí el proyecto **Tablón cobros** en Apps Script, reemplazá todo `Código.gs` por el nuevo `cobros/Codigo.gs` y guardá.
2. Propiedades del script: `PRECIO` = `29900`, `PRECIO_LANZAMIENTO` = `19900`, agregá `PRECIO_MENSUAL` = `4900`.
3. **Implementar → Administrar implementaciones → ✏️ (editar) → Versión: Nueva versión → Implementar.** Así la URL `/exec` sigue siendo la misma y no hay que tocar la app.
4. Ejecutá **probar** para confirmar «Mercado Pago OK» y «Firebase: OK».

La suscripción mensual se cobra sola todos los meses. Mercado Pago le pide al usuario el mail de su cuenta de Mercado Pago; la app se lo pregunta antes de mandarlo a pagar.
