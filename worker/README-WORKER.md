# Tablón — Worker de datos en vivo

Carga sola el marcador, el minuto, los goles (con autor) y las tarjetas de **Liga Profesional** y **Primera Nacional**, directo en la app. Federal A sigue con carga manual (la API lo cubre mal). El sistema manual («Minuto a minuto») queda como respaldo y para corregir.

Corre en **Cloudflare Workers** (gratis). Tu clave de API y la cuenta de servicio viven como secretos del worker, nunca en la app.

## La verdad sobre la cuota (importante)

API-Football gratis da **100 pedidos por día**. Por eso el worker está hecho para gastar poco:

- En los días **sin fecha programada**, no hace ningún pedido (lo chequea antes en el fixture).
- En un día de partidos, **un solo pedido por torneo** trae todos los partidos del día (en vivo y terminados). Después pide los eventos solo de los que están en juego o recién terminaron, y a los ya finalizados no los vuelve a tocar.
- Con el cron por defecto (cada 15 min en la franja de la tarde/noche) una fecha normal entra en los 100 pedidos. Una fecha enorme con muchos partidos a la vez puede pasarse: si eso pasa, la API devuelve «sin cuota» y ese ciclo se saltea (el marcador queda unos minutos viejo); no se rompe nada y podés cargar a mano.

Si querés **seguimiento fino minuto a minuto de verdad**, el plan gratis no alcanza: ahí conviene el plan pago de API-Football (unos US$/mes) y bajar el cron a `*/1` o `*/2`. Con el plan gratis, lo realista es: marcador y goleadores que se actualizan cada 15 min y quedan finos al terminar el partido.

## Qué necesitás crear (todo gratis)

1. **Cuenta en API-Football** → https://www.api-football.com → copiá tu *API key*.
2. **Cuenta de servicio de Google** (para que el worker escriba en Firestore):
   - Firebase Console → ⚙️ Configuración del proyecto → **Cuentas de servicio** → *Generar nueva clave privada*. Descarga un JSON.
   - De ese JSON vas a usar tres cosas: `project_id`, `client_email` y `private_key`.
3. **Cuenta en Cloudflare** → https://dash.cloudflare.com (gratis).

## Instalar (una vez)

Desde esta carpeta `worker/`, con Node instalado:

```bash
npm install -g wrangler
wrangler login

# Confirmá/ajustá en wrangler.toml: SEASON y los IDs de liga (LEAGUE_LPF, LEAGUE_PN).

# Cargá los secretos (te los pide uno por uno):
wrangler secret put API_FOOTBALL_KEY
wrangler secret put FB_PROJECT_ID        # ej: tablon-app
wrangler secret put SA_CLIENT_EMAIL      # client_email del JSON
wrangler secret put SA_PRIVATE_KEY       # private_key del JSON (pegala completa, con los \n)
wrangler secret put TEST_TOKEN           # una palabra cualquiera, ej: probar123

wrangler deploy
```

## Probarlo sin esperar al cron

El worker publica una URL. Entrá a `https://tablon-vivo.TU-SUBDOMINIO.workers.dev/?token=probar123` (la palabra que pusiste en TEST_TOKEN). Corre un ciclo y te devuelve un log: qué torneos miró, cuántos partidos actualizó o qué equipos no reconoció.

## Confirmar los IDs de liga

Los IDs `128` (Liga Profesional) y `129` (Primera Nacional) son los habituales, pero conviene confirmarlos para la temporada 2027. Con tu clave:

```
https://v3.football.api-sports.io/leagues?country=Argentina&season=2027
```

Buscá «Liga Profesional» y «Primera Nacional» y poné sus `id` en `wrangler.toml`.

## Si no reconoce un equipo

El worker empareja los nombres de la API con los clubes de Tablón (archivo `clubes.json`) y una tabla de alias dentro de `worker.js`. Si el log dice «no reconozco Tal vs Cual», agregá ese nombre (como lo escribe la API, en minúscula y sin acentos) a la tabla `ALIAS` de `worker.js` apuntando al id del club, y volvé a `wrangler deploy`.

## Cómo encaja con la app

El worker escribe en `resultados/{torneo}.m[idPartido]` con la misma forma que la app ya lee: `{ l, v, e, min, ev:[{t,q,m,j}] }`. No hay que tocar nada en la app. Si cargás algo a mano y después el worker trae ese partido, lo pisa con el dato de la API (salvo que ya esté finalizado en Firestore, que no lo vuelve a tocar).
