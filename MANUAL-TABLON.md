# Tablón · Manual interno (para Claudio)

## Qué es
App gratuita (con una parte paga, Tablón Pro) del fútbol argentino 2027: Liga Profesional, Primera Nacional y Federal A. Proyecto personal de Daniel, desarrollado por The DOM Studio Web. No está asociada a la AFA, la LPF ni los clubes.

## Secciones
- **Inicio:** elegís tu club y ves su próximo partido con cuenta regresiva, la fecha en curso y accesos a todo lo demás.
- **Fixture:** los partidos fecha por fecha, con resultado, partidos en vivo y estadio. En Primera, también los playoffs del Apertura y del Clausura.
- **Tablas:** posiciones, Tabla Anual y promedios (Primera); zonas y ascensos (Nacional y Federal A). «¿Y si se juega todo?» simula lo que falta. Antes de la primera fecha avisa cuándo arranca, y los equipos todavía a definir (ascendidos) aparecen al final y en gris.
- **Prode:** tocás el número de cada equipo y elegís los goles (0 a 9). 3 puntos si clavás el resultado, 1 si acertás quién gana o el empate. Un ×2 por fecha duplica un partido. Cada partido cierra 10 minutos antes.
- **Modo DT:** elegís equipo y rival, formación, estilo y presión, y dirigís el partido minuto a minuto con hasta 5 cambios.
- **Más (☰):** Clubes, Canchas, Campaña DT, cómo se juega cada torneo y Mi cuenta.

## En la computadora (vista de PC, desde 1024 px de ancho)
- El menú va al costado, siempre a la vista, con todas las secciones (no hace falta el ☰). El canto lleva los colores de tu club.
- **Inicio** muestra tu club y la fecha a la izquierda, y la tabla a la derecha. **Fixture** muestra la fecha entera en tres columnas (dos en pantallas chicas).
- **Tablas:** la de Primera va partida en dos (los que juegan los playoffs y los que quedan afuera). En la Nacional y el Federal A se ven todas las zonas juntas.
- **Prode:** los partidos a la izquierda; tu puntaje y tus grupos, a la derecha. **Modo DT:** la formación que elegís se dibuja en la pizarra, y durante el partido el relato va al costado.
- Las ventanas (elegir goles, grupos, cambios) se abren en el medio y se cierran con Escape o tocando afuera.
- En el celular no cambia nada. En el código: `PC`, `dos()`, `caja()` y `lateral()` en `app.js`, y el bloque «Vista de PC» al final de los estilos de `index.html`.

## Estado (06/12/2026)
- Funciona en «modo prueba»: sin nube, todo se guarda en el teléfono y todo está desbloqueado para jugar.
- El panel de administración (cargar resultados, escudos, promedios) solo aparece en el teléfono de Daniel: se habilita abriendo una vez la app con `?admin=tablon` al final de la dirección.
- Desde el 22/12/2026 están cargados los equipos definitivos y los fixtures oficiales (ver «Torneo 2027: datos oficiales»).

## Torneo 2027: datos oficiales (cargados el 22/12/2026)
- **Primera:** 30 equipos en una sola tabla (ya no hay zonas), 30 fechas: Apertura (1 a 15, del 24/1 al 9/5) y Clausura (16 a 30, del 4/7 al 7/11). Cada equipo juega una vez contra los otros 29 y dos contra su clásico o pareja. Suben Godoy Cruz y Deportivo Madryn; bajan Aldosivi y Estudiantes de Río Cuarto. Falta que la Liga publique días y horarios.
- **Primera Nacional:** zonas del sorteo, 36 fechas. Suben San Martín de Formosa y Cipolletti (Federal A), Excursionistas y Arsenal (B Metro). Bajan Acassuso, San Miguel y Nueva Chicago a la B Metro y Güemes al Federal A. Arranca el fin de semana del 6/2; las demás fechas son estimadas. Las fechas 7 y 25 son interzonales: los cruces son oficiales, pero la localía solo está confirmada en Rafaela – Aldosivi.
- **Federal A:** los 36 equipos están confirmados (suben Altos Hornos Zapla, Juventud Unida de Gualeguaychú, Huracán de Ingeniero White y Pacífico de General Alvear). Las zonas y el fixture son estimados hasta que los publique el Consejo Federal.
- **Promedios:** la base suma 2025 y 2026 (2024 ya no cuenta) y viene en `oficial.js`. Todos arrancan con 64 partidos, salvo Gimnasia de Mendoza (32, ascendió para 2026). Godoy Cruz y Madryn arrancan de cero. Si se carga otra base desde el panel, manda esa; «Volver a la oficial» la borra.
- **Dónde están:** los clubes en `data.js`; los fixtures, los cuadros y los resultados oficiales en `oficial.js`. Vienen con la app, sin cargar nada desde el panel. Lo que guarde el administrador (sedes, horarios, resultados, sorteos nuevos) se suma encima. «Volver al fixture de la app» borra lo cargado a mano y deja lo oficial.
- **Cierre del Prode y la Fantasía:** mientras un partido de Primera o de la Nacional no tenga hora cargada, cierra el viernes de esa fecha a las 0.

## Copa Argentina 2027 (pastilla «Copas» arriba del inicio, o menú ☰ → Copas)
- **Cuadro:** en «Llave», el cuadro completo de eliminación directa (se desliza hacia la derecha hasta la final, con el camino de cada ganador marcado en dorado y tu club resaltado); en «Por ronda», los cruces ronda por ronda (32avos, 16avos, octavos, cuartos, semifinales y final). El cuadro oficial (sorteo del 22/12/2026) ya está cargado; faltan fechas y sedes. Si tu club juega la Copa, arriba aparece su camino.
- **Clasificados:** los 64 equipos por categoría: 30 de la Liga Profesional 2026, 15 de la Primera Nacional, 10 del Federal A, 5 de la Primera B y 4 de la Primera C (el último en entrar fue Sacachispas).
- **Cómo se juega:** eliminación directa a partido único en cancha neutral; si empatan, penales. El campeón va a la Copa Libertadores 2028.
- **Admin, cargar el sorteo:** en Copas, «Copiar texto para la IA», pegarlo en una IA con el cuadro oficial y pegar los 32 partidos que devuelve (uno por renglón, en el orden del cuadro). Tablón reconoce los clubes; si aparece uno que no estaba (por ejemplo el 4.º de la C), lo agrega solo.
- **Admin, escudos de la Copa:** en Copas, tarjeta «Escudos de la Copa», con los 64 clubes. Se pueden subir varias imágenes juntas (nombradas como el club) o tocar un lugar para cargar ese solo. Cada escudo se guarda en la liga del club; los de la Primera B y la C quedan en la Copa.
- **Admin, resultados:** tocar el partido y cargar el marcador; si empatan, elegir quién ganó por penales. El ganador pasa solo a la ronda siguiente. Ahí mismo se cargan la fecha, la hora y la sede.

## Copa Libertadores 2027 (menú ☰ → Copas → Libertadores)
- Los 47 clasificados y los cruces de las fases previas están cargados. Argentina: River, Boca, Belgrano, Platense, Rosario Central y Argentinos a grupos; Independiente Rivadavia juega la Fase 2 contra The Strongest (16/2 en Mendoza, 23/2 en La Paz).
- **Clasificados:** los 47 cupos por país (Argentina 1 a 6, Brasil 1 a 7, etc.), con la fase donde entra cada uno (Grupos, Fase 2 o Fase 1).
- **Fases previas:** Fase 1 (6 equipos), Fase 2 (16) y Fase 3 (8), todas a ida y vuelta. Los 4 ganadores de la Fase 3 van a grupos; los 4 perdedores, a la Sudamericana.
- **Grupos:** 8 grupos de 4, con la tabla (pasan los 2 primeros; el 3.º va a la Sudamericana) y los 12 partidos de cada grupo por fecha.
- **Llave:** octavos, cuartos y semifinales a ida y vuelta, y final única el 27 de noviembre de 2027. Cada serie muestra el global y los dos partidos; si empatan en el global, penales en la vuelta.
- **Admin:** en la tarjeta «Libertadores (admin)», cuatro cargas con su texto para la IA: completar clasificados (ej. «Argentina 2: River Plate»), fases previas (con «Ganador F1-2» para los lugares que salen de una serie anterior), grupos («A: club, club, club, club») y octavos (en el orden del cuadro, local de la ida primero). Los resultados se cargan tocando cada partido, ida y vuelta por separado. Hay una tarjeta para los escudos de los clubes de otros países.
- Fechas clave: arranca el 2 de febrero de 2027; sorteo de grupos el 17 de marzo; sorteo de octavos el 2 de junio.

## Copa Sudamericana 2027 (menú ☰ → Copas → Sudamericana)
- **Clasificados:** 44 cupos por país. Argentina (6) y Brasil (6) entran directo a grupos; los otros 8 países, a la Primera fase. Se suman 12 de la Libertadores: los 4 perdedores de la Fase 3 (a grupos) y los 8 terceros de grupo (a los playoffs).
- Argentinos: Gimnasia (LP), Vélez, Instituto, Lanús, Estudiantes y Barracas Central.
- **Primera fase (cruces cargados, del 23/2 al 4/3):** 16 cruces de ida y vuelta entre clubes del mismo país (desde 2027 vuelve a ser ida y vuelta). Los ganadores van a grupos.
- **Grupos:** 8 grupos de 4. El 1.º va directo a octavos; el 2.º juega los playoffs.
- **Playoffs:** 2.º de la Sudamericana contra 3.º de la Libertadores. Antes de cargar los cruces, la pestaña muestra sola cómo vienen los segundos de la Sudamericana y los terceros de la Libertadores, sacados de las tablas de grupo.
- **Llave:** octavos (con «Ganador PO-3» para los lugares que salen de los playoffs), cuartos, semis y final única el 20 de noviembre de 2027 en Santa Cruz de la Sierra.
- **Admin:** igual que la Libertadores: clasificados, primera fase, grupos, playoffs y octavos, cada uno con su texto para la IA.

## Supercopas y Recopas (menú ☰ → Copas → Supercopas)
- **Trofeo de Campeones 2026:** River le ganó 4 a 0 a Belgrano el 19/12/2026 en el Kempes y juega las dos Supercopas de 2027.
- **Recopa de Campeones 2027:** triangular nuevo de la AFA entre Boca, Estudiantes y Rosario Central. Estaba prevista para enero y se postergó, sin fecha ni sede nuevas. Partido 1: Estudiantes – Central; partido 2: Boca contra el perdedor; partido 3: Boca contra el ganador. No hay empates: 3 puntos por ganar en los 90, 2 por ganar por penales, 1 por perder por penales. La tabla se arma sola.
- **Recopa Sudamericana 2027:** Boca – Palmeiras, ida el jueves 18/2 en La Bombonera y vuelta el jueves 25/2 en San Pablo, las dos 21:30.
- **Supercopa Argentina 2027** y **Supercopa Internacional 2027:** las dos son River – Boca. Fecha y sede a confirmar.
- **Admin:** en la tarjeta «Supercopas (admin)» se elige el equipo de los lugares pendientes (por ejemplo, el campeón del Clausura). Resultados, penales, fechas y sedes, tocando cada partido.

## Seguimiento en vivo y minuto a minuto
En cada partido, el administrador tiene abajo el bloque «Minuto a minuto». Ahí carga, además del marcador y el estado (Final / En juego / Suspendido), el minuto actual y los eventos del partido: goles (con el minuto y el autor), tarjetas amarillas y rojas. Cada evento indica el equipo (local o visitante). Al agregar un gol, el marcador sube solo; al borrarlo, baja. El hincha ve el partido con el cartel ● EN VIVO y el minuto, y una línea de tiempo con los goles (ícono de pelota) y las tarjetas (rectángulo amarillo o rojo), cada uno con su autor y minuto, del lado del equipo que corresponde. Todo se carga a mano; no depende de ninguna fuente externa.

## Goleadores
La pestaña «Goleadores» (arriba de Tablas, en cada torneo) arma sola la tabla de artilleros con los goles que el administrador fue cargando en el minuto a minuto, siempre que el gol tenga nombre de autor. Ordena por cantidad de goles y muestra el club de cada jugador. Un gol cargado sin autor cuenta en el marcador pero no aparece acá.

## Resultados automáticos (worker)
El worker de datos en vivo carga solo los resultados, el minuto, los goles, las tarjetas y los penales de la Liga Profesional, la Primera Nacional, la Copa Argentina (si el partido tiene fecha cargada), la Libertadores, la Sudamericana y las Supercopas. Gasta muy poca cuota: un pedido por torneo al empezar el día y uno solo por vuelta para todos los partidos en juego. El Federal A y la Recopa de Campeones siguen con carga manual. Todo lo automático se puede corregir a mano.

## Preguntas frecuentes
- «¿Cómo cargo mi Prode?» → En Prode, tocá el «?» de cada equipo y elegí cuántos goles hace.
- «¿Por qué la tabla está toda en cero?» → Todavía no se jugó la primera fecha. Tocá «¿Y si se juega todo?» para ver una proyección.
- «¿Dónde cargo los resultados?» → Panel de administración, solo en el teléfono de Daniel.
- «¿Cómo sigo un partido en vivo?» → El administrador abre el partido y, en «Minuto a minuto», va cargando el minuto, los goles (con autor) y las tarjetas; el hincha lo ve actualizarse.
- «¿De dónde salen los goleadores?» → De los goles con autor cargados en el minuto a minuto. Si cargás el gol sin nombre, no suma a goleadores.

**Dirección de arte usada (06/12/2026):** «Pizarra con camiseta», mezcla de las direcciones B y C. Concepto: el pizarrón del DT (fondo verde pizarra, trazos y anotaciones en tiza) que se pone la camiseta de tu club. Estructura: en Inicio, arriba la «camiseta» de tu club (franja con sus colores, fecha en números grandes tipo dorsal, cuenta regresiva y accesos); sin club elegido, una media cancha dibujada en tiza invita a elegirlo. Debajo, dos atajos (Prode y Modo DT), la fecha, la tabla y enlaces en lista. Gesto: la app se tiñe con los colores del club elegido (la camiseta del Inicio y la muesca de la barra de abajo). Tipos: Anton (números y títulos), Archivo (texto), Kalam (anotaciones a mano). Acciones en tiza amarilla. Sin emojis: íconos de línea. Descartadas: negro + dorado con Cinzel (versión inicial) y «Tablero de cancha» (dirección A).

**Vista de PC (26/12/2026):** mismo pizarrón. Estructura: menú lateral fijo y contenido en columnas. Gesto: la formación del Modo DT dibujada en la pizarra con los colores del club.


## Ver los pronósticos del grupo
Dentro de cada grupo (Prode → tocar el grupo), la sección **Pronósticos** muestra, fecha por fecha, qué cargó cada integrante. Antes de que cierre el partido solo aparece ✓ (ya cargó) o — (no cargó); el resultado que puso cada uno se ve recién cuando el partido cierra, 10 minutos antes de empezar, para que nadie copie.

## Reglas del grupo
- **Clásica:** 3 puntos por resultado exacto, 1 por acertar ganador o empate.
- **Con diferencia:** 5 por exacto, 3 por acertar ganador y diferencia de gol, 1 por acertar solo ganador o empate.
El creador del grupo elige cuál se usa tocándola. En las dos, el ×2 duplica un partido por fecha.

## Tablón en el teléfono (APK de Android)
- Se descarga **Tablon.apk** desde la última versión publicada en GitHub (Releases del repo Tablon) y se instala.
- La app abre la misma Tablón de la web, así que cada mejora que se publica llega sola, sin reinstalar. Solo hay que bajar un APK nuevo cuando cambia algo del widget o del ingreso.
- Para entrar se usa **Entrar con Google** con la ventana propia del teléfono.

## Widget de tu club
- Mantener apretado en la pantalla de inicio → **Widgets** → **Tablón** → arrastrarlo.
- Muestra tu club con su escudo, su puesto y sus puntos; el **próximo partido** con rival, día, hora y cuenta regresiva; el **marcador en vivo** mientras juega (se actualiza cada pocos minutos); y el **último resultado**.
- Se alimenta de lo que elegiste como «Tu club» en Tablón. Para cambiarlo, elegí otro club en la app.
- Tocar el widget abre Tablón; tocar «↻» lo actualiza.

## Comprar Tablón Pro
- **Mi cuenta** → **Comprar Tablón Pro con Mercado Pago**. Es un solo pago por toda la temporada (precio de lanzamiento hasta el 24 de enero).
- Al volver de Mercado Pago, Pro se activa solo. Si no, tocar **Ya pagué: verificar**.
- Las claves **TBL-…** siguen sirviendo para regalar Pro.

## Manual en PDF
- **Mi cuenta** → **Manual de uso** → **Descargar**: el manual completo de Tablón con índice y capturas (archivo `manual-tablon.pdf` del repo).
- Se edita en `manual/manual.html` (las capturas están en `manual/capturas`) y se arma con `node manual/armar.js`.


## Fútbol de Fantasía de Primera (Tablón Pro)
- Se entra desde el Inicio (**Fútbol de Fantasía de Primera**) o el menú ☰. Botón **Armá tu 11**; una vez guardado, **Mi 11**.
- Plantel de **15 jugadores reales** de la Liga Profesional: 2 arqueros, 5 defensores, 5 volantes y 3 delanteros (11 titulares + 4 suplentes).
- **Presupuesto de $45 M** y como máximo **3 jugadores del mismo club**. Se elige formación (4-4-2, 4-3-3, 3-4-3, 3-5-2, 4-5-1, 5-3-2, 5-4-1) y un **capitán** que suma doble.
- El mercado de cada fecha **cierra cuando empieza el primer partido**; lo que cambies después cuenta para la fecha siguiente. Desde la Fecha 2, **4 cambios por fecha**.
- Si un titular no juega, entra solo el primer suplente de su puesto que sí jugó.
- **Puntos automáticos** al terminar cada partido: minutos jugados, goles (según el puesto), asistencias, valla invicta, atajadas, penales, tarjetas, goles en contra y la nota del partido. El reglamento completo está en la pestaña **Reglamento**.
- Los **precios suben y bajan** según los puntos de cada jugador.
- Pestañas: **Mi 11**, **Puntos** (por fecha, con la cancha), **Ranking** general y **Reglamento**. En cada grupo del Prode hay un botón **Ranking de Fantasía del grupo**.
- Para guardar el equipo hace falta **Tablón Pro**; cualquiera puede armarlo para probar.

## Tablón Pro: precios (desde dic 2026)
- **Temporada:** $29.900 (lanzamiento $19.900 hasta el 24/01), un solo pago.
- **Mensual:** $4.900 por mes, suscripción automática de Mercado Pago; se cancela cuando quieras.
- Incluye: Fútbol de Fantasía de Primera, Campaña DT completa y crear grupos de Prode.
