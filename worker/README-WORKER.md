# Tablón — Worker de datos en vivo

Carga solo el marcador, el minuto, los goles (con autor), las tarjetas y los penales de la **Liga Profesional**, la **Primera Nacional**, la **Copa Argentina**, la **Libertadores**, la **Sudamericana** y las **Supercopas y Recopas**, directo en la app. El Federal A sigue con carga manual (la API lo cubre mal). El sistema manual («Minuto a minuto») queda como respaldo y para corregir.

Corre en **Cloudflare Workers** (gratis). Tu clave de API y la cuenta de servicio viven como secretos del worker, nunca en la app.

## La cuota (importante)

API-Football gratis da **100 pedidos por día**. El worker está hecho para gastar muy poco:

- Si un torneo **no tiene partidos hoy** según Tablón, no hace ningún pedido para ese torneo.
- La **primera vez del día**, hace **un pedido por torneo** con partidos para anotar qué partido de la API es cada partido de Tablón (lo guarda en Firestore, en `vivo/estado`).
- Después, en cada vuelta, hace **un solo pedido** con todos los partidos que están por empezar o en juego, de todos los torneos juntos (hasta 20 por pedido). Ese pedido ya trae goles, tarjetas y cambios.
- A los partidos ya finalizados no los vuelve a pedir.

Un día con Libertadores y Sudamericana a la vez gasta unos 2 pedidos al empezar y 1 por vuelta mientras se juega: con el cron cada 15 minutos queda muy lejos de los 100.

**Copa Argentina:** se sigue en vivo solo si el partido tiene **fecha cargada** (en la app, tocá el partido → «Fecha y sede»). Sin fecha, el worker no sabe cuándo buscarlo.

## Cómo se publica (sin instalar nada)

GitHub lo publica solo en Cloudflare cada vez que cambia el worker o `data.js` (workflow `.github/workflows/worker.yml`). Solo hay que cargar **una vez** estos 6 secretos en GitHub → repo Tablon → **Settings → Secrets and variables → Actions → New repository secret**:

| Secreto | De dónde sale |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Cloudflare → tu perfil → API Tokens → Create Token → plantilla «Edit Cloudflare Workers» |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare → Workers & Pages → a la derecha, «Account ID» |
| `API_FOOTBALL_KEY` | tu clave de api-football.com |
| `SA_CLIENT_EMAIL` | Firebase → Configuración del proyecto → Cuentas de servicio → Generar nueva clave privada → en el JSON, `client_email` |
| `SA_PRIVATE_KEY` | del mismo JSON, `private_key` (se puede pegar tal cual, en una o varias líneas) |
| `TEST_TOKEN` | una palabra cualquiera, para la prueba manual |

Después: pestaña **Actions → «Publicar worker de datos en vivo» → Run workflow**. Si falta un secreto, el paso «Revisar que estén los secretos» dice cuál.

## Probarlo sin esperar al cron

El worker publica una URL. Entrá a `https://tablon-vivo.TU-SUBDOMINIO.workers.dev/?token=probar123` (la palabra que pusiste en TEST_TOKEN). Corre un ciclo y te devuelve un log: qué torneos miró, cuántos partidos actualizó o qué equipos no reconoció.

## Confirmar los IDs de torneo

Los IDs que vienen puestos son los habituales de API-Football: `128` Liga Profesional, `129` Primera Nacional, `130` Copa Argentina, `13` Libertadores y `11` Sudamericana. Conviene confirmarlos con tu clave:

```
https://v3.football.api-sports.io/leagues?country=Argentina&season=2027
https://v3.football.api-sports.io/leagues?search=libertadores
https://v3.football.api-sports.io/leagues?search=sudamericana
https://v3.football.api-sports.io/leagues?search=recopa
```

Para **Supercopas y Recopas** (`LEAGUE_AFA`) poné, separados por coma, los IDs que aparezcan para el Trofeo de Campeones, la Supercopa Argentina, la Supercopa Internacional y la Recopa Sudamericana (la búsqueda `country=Argentina` y `search=recopa` los muestra). La Recopa de Campeones es nueva: si la API todavía no la tiene, se carga a mano.

## Si no reconoce un equipo

El worker empareja los nombres de la API con los clubes de Tablón (los toma directo de `data.js` de la app, incluidos los clubes de otros países y los que agregaste desde el panel) y una tabla de alias dentro de `worker.js`. Solo compara contra los clubes de ese torneo, así «Nacional» o «Universidad Católica» no se confunden de país. Si el log dice «no reconozco Tal vs Cual», agregá ese nombre (como lo escribe la API, en minúscula y sin acentos) a la tabla `ALIAS` de `worker.js` apuntando al id del club, y volvé a `wrangler deploy`.

## Cómo encaja con la app

El worker escribe en `resultados/{torneo}.m[idPartido]` con la misma forma que la app ya lee: `{ l, v, e, min, p, ev:[{t,q,m,j}] }` (`p` = quién ganó por penales). En las copas arma los cruces igual que la app (cuadro, grupos, series de ida y vuelta), así los ganadores avanzan solos. No hay que tocar nada en la app. Si cargás algo a mano y después el worker trae ese partido, lo pisa con el dato de la API (salvo que ya esté finalizado en Firestore, que no lo vuelve a tocar).


## Importante

El worker lee `../data.js` (los datos de la app). Como se publica solo desde GitHub, cada cambio de equipos o copas en `data.js` vuelve a publicar el worker sin hacer nada.
