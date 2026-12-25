# Quinta versión: más juego

Petición en [`peticion.md`](peticion.md); motivos, datos y fuentes en [`../escalado/estudio.md`](../escalado/estudio.md) (apartados 3 a 10). Aquí solo está lo que hay que hacer.

**Objetivo.** El jugador pasa de 10 a 40 niveles, con mecánicas que cambian la partida y funciones que se abren al avanzar, y tiene motivos para volver cada día. Puede instalar el juego, jugar sin conexión y enseñar una imagen al compartir el enlace.

**Fuera de alcance.** Relevos, obra común, copia del progreso en servidor, temporadas, equipo, álbum, Glaciar, Google Play, anuncios y pagos. Tampoco se cambian los niveles 1 a 10, las reglas 4, el reto diario clásico ni los precios actuales.

**Reglas para todos los bloques**
- `REGLAS` sigue en 4. Las pruebas doradas actuales pasan **sin editar sus valores**.
- Textos en `es.ts` y `en.ts`; iconos en SVG; sin `style="` (CSP). Lo exige `src/proyecto.test.ts`.
- Una sola batería de pruebas a la vez. Un commit por tarea terminada.


## Cambios tras el análisis de impacto (mandan sobre los bloques)

Motivos y comprobaciones en [`impacto.md`](impacto.md).

1. **B1:** `v5` vive **solo** en la clave `torre-diaria:v5`, sin copia ni recuperación. Se escribe `v5` y luego la principal; si esta falla, se restaura el `v5` anterior. Si la principal falta o no se entiende, `v5` empieza vacío. Los objetos y monedas ganados siguen en la principal.
2. **B1:** `MAX_VISTOS` se queda en 16 (10 avisos + 5).
3. **A1 y A3:** viento, lado de salida y tolerancia van por turno, no por índice de la secuencia. Dorada nueva con viento y guardar a la vez.
4. **A1:** el requisito es ≤ 0,1 m/s de velocidad lateral en el primer contacto. El evento `soltada` lleva también la x de destino. Comprobar que el punto de suelta siempre es alcanzable (viento 0,40, plataforma 0,8 y torre inclinada).
5. **E3:** modo experto propio en `DatosImagen`, `etiquetaModo`, `nombreImagen`, `datosTarjeta` y `cobrar`.
6. **F1:** contar los logros atrasados (hasta 2.100 monedas de golpe).
7. **G3, caché:** se llena solo al instalar, entera o nada, nunca al navegar. Se rechaza lo que no sea 200, venga redirigido o sea `text/html` (salvo `/`).
8. **G3, actualización:** `skipWaiting()` al instalar, sin `clients.claim()`; `updateViaCache: "none"` en lugar de la cabecera; `registration.update()` al volver a la vista; una sola recarga, solo en el inicio y sin `?reto=` ni `?libre=`. Una página vieja abierta no debe quedarse sin sus archivos.
9. **G3, emergencia:** `scripts/sw-baja.js`, probado con una e2e y explicado en el README.
10. **H:** se programa y se prueba, pero **no se despliega con la v5**. Servidor, `_routes.json` y `wrangler.jsonc` van en `medicion/`, no en la raíz ni en `public/`. `MEDICION_ACTIVA` apagada.
11. **H4:** interruptor apagado por defecto; solo se envía con permiso. Con la medición inactiva no se ve el interruptor y el texto de privacidad no cambia.
12. **H2:** sin base o con error de D1, 204. Antes de activarla, seguir los pasos de `impacto.md`.

## Bloque A. Mecánicas en la simulación (`src/logica/simulacion.ts`)

**A1. Viento.** Opción `viento?: { fuerza: number }`, en metros que se desvía la pieza al caer: 0,25, 0,40 o 0,55.
- Módulo puro `viento.ts`: las 2 primeras piezas, sin viento; después, tramos de 3 piezas con sentido e intensidad (×0,6 o ×1) sacados de la semilla `<semilla>|viento|<tramo>`.
- El desvío D se reparte en los 30 primeros pasos de la caída, como velocidad horizontal que sube y baja hasta 0. El primer contacto llega hacia el paso 35, así que la pieza aterriza sin velocidad lateral.
- La calidad se mide donde va a caer: `|xColgada + D − objetivo|`. En un perfecto, el imán la crea en `objetivo − D`.
- `estado()` añade `viento` (D con signo) y `punteria` (`objetivo − D`).

**A2. Plataforma móvil.** Opción `plataforma?: { amplitud: number; velocidad: number }`: 0,4 m a 0,2 m/s, 0,6 a 0,3 o 0,8 a 0,4; onda triangular desde el centro.
- **No se mueve ningún cuerpo de planck.** La física va en el sistema de la plataforma: la x de la pieza que cuelga es `posicionVaiven(...) − xPlataforma(paso)`, y la pantalla suma `xPlataforma` a la torre. Así el cemento, los umbrales de quietud y los límites no cambian (decisión 2).
- `estado()` añade `plataforma` (x en metros).

**A3. Guardar pieza.** Opción `guardar?: boolean`; método `guardar()` y `puedeGuardar()`; `Ayuda.tipo` admite `"guardar"`.
- Hueco vacío: se aparta la que cuelga y sale la siguiente. Hueco ocupado: se intercambian. Una vez por pieza soltada; la nueva sale desde el borde.
- Separa el **turno** (lado de salida y tolerancia desde la pieza 100) del **índice en la secuencia** (forma, especial y eventos). Sin guardar, son iguales.
- `estado()` añade `guardada`. Los índices dejan de ser crecientes: no usar `aTramos` con estas partidas.

**A4. Jugadores simulados (`scripts/duracion.ts`).** Apuntan a `punteria` y calculan el paso con el vaivén y la plataforma juntos. Compensan el viento solo en parte: novato 60 %, medio 85 % y experto 95 % (supuesto). Sin mecánicas se usa el cálculo actual, tal cual. No usan guardar (lo vigila `proyecto.test.ts`).

| Requisito | Cómo se comprueba |
|---|---|
| Sin opciones nuevas, todo da lo mismo que hoy | Doradas actuales sin tocar; `medir:niveles` da las mismas cifras en 1 a 10 |
| Con cada mecánica, la misma llamada a `jugar` da el mismo resultado, y pantalla y `jugar` coinciden (9 decimales) | Doradas nuevas (viento, plataforma, ambas, guardar); e2e en D |
| Un perfecto con viento acaba a ≤ 0,02 m del objetivo y sin velocidad lateral al tocar | Prueba con las tres fuerzas y los dos sentidos |
| Soltar sobre el objetivo sin compensar 0,25 m da «bueno»; con 0,55 m, «normal» | Prueba unitaria |
| La torre y las cementadas siguen a la plataforma sin deslizar | Prueba: posición relativa igual tras 600 pasos |
| `guardar()` devuelve `false` dos veces seguidas, sin la opción o sin pieza colgando; se repite desde `ayudas` | Prueba unitaria |
| Una especial guardada sigue siendo especial al recuperarla | Prueba unitaria |

Pruebas: `npx vitest run src/logica/simulacion.test.ts src/logica/viento.test.ts scripts`

## Bloque B. Guardado y desbloqueos (depende de nada)

**B1. Campos nuevos, todos dentro de `Progreso.v5`** (la versión del guardado sigue en 3):
`{ primerDia, misiones: { dia, …contadores, cofre }, cofres, logros: string[], experto: Record<dia, { puntos, altura, piezas, perfectos, reglas }>, medida: { ultimoDia, fallos } }`, más `ajustes.medicion`, que va también en `v5`.
- **Pestañas viejas:** `normalizar` de la v4 borra los campos que no conoce. Por eso `v5` se copia en una segunda clave, `torre-diaria:v5`; si la principal existe sin `v5`, se recupera de ahí. Si la principal falta, la copia se ignora.
- `MAX_VISTOS` sube a 32, pero los avisos no pasan de 16 en total: la v4 corta ahí. Hoy son 10 y se añaden 5: `viento`, `plataforma`, `guardar`, `misiones` y `experto`.

**B2. Funciones por nivel** (`src/logica/funciones.ts`): `misiones` al completar el 5, `guardar` el 10 y `experto` el 25. Se **deducen** de `progreso.niveles`, sin guardar nada: quien ya los completó las tiene al abrir. `siguienteObjetivo` ofrece la función siguiente si faltan 3 niveles o menos; si no, lo de hoy.

| Requisito | Cómo se comprueba |
|---|---|
| Un guardado v3 real, de los de `progreso.test.ts`, se lee sin perder nada | Prueba: igual campo a campo, más `v5` vacío |
| Tras escribir con el `normalizar` de la v4, `v5` se recupera, sin cobrar dos veces cofres ni logros | Prueba con una copia del `normalizar` viejo como caso fijo |
| Con los niveles 5 o 10 ya hechos, la función está abierta | Prueba unitaria |
| Ciudad y Nubes ya desbloqueadas siguen así | Prueba unitaria |
| 365 días de experto, con `v5` y su copia, ocupan ≤ 100 KB | Prueba existente, ampliada (a medir) |

Pruebas: `npx vitest run src/logica/progreso.test.ts src/logica/avisos.test.ts src/logica/funciones.test.ts src/logica/catalogo.test.ts`

## Bloque C. Niveles 11 a 40 (depende de A)

**C1. Mundos en `niveles.ts`.** `MUNDOS` (Puerto 1-10, Ciudad 11-25, Nubes 26-40); `Nivel` añade `mundo`, `viento?` y `plataforma?`; las filas nuevas llevan su semilla escrita. `jefe` es el último **de cada mundo** (hoy es el último de la lista: el 10 dejaría de serlo). `mundoCompleto` pasa a ser por mundo, con sus 200 monedas. `opcionesDeNivel` pone `guardar: true` desde el 11.

**C2. Generador `scripts/generar-niveles.ts --mundo=ciudad|nubes`.** Propone candidatos, los filtra con los tres perfiles, calcula `p2` y `p3` con `umbrales()` y escribe los válidos en un archivo temporal según salen. Los finalistas se repiten con 20 intentos. Para conseguir niveles difíciles, mueve vidas (1 a 3), velocidad (1,3 a 2,2 m/s), mecánica y margen de piezas.

**C3. Selección**, fija en el código:

| | Ciudad | Nubes |
|---|---|---|
| Mecánica | 11-13 viento 0,25; 14-19, 0,40; 20-25, 0,55 | 26-28 plataforma 0,4 m; 29-34, 0,6; 35-40, 0,8. Además, viento 0,25 en 33 y 36, y 0,40 en 38 y 40 |
| Fáciles / medios / difíciles | 6 / 6 / 3 | 4 / 7 / 4 |
| Jefe | 25: 18 m con 2 vidas (a medir) | 40: 20 m con 2 vidas (a medir) |

Dificultad según lo que gana el medio: fácil, 90 % o más; medio, del 60 al 89 %; difícil, del 40 al 59 %.

| Requisito | Cómo se comprueba |
|---|---|
| Niveles 1 a 10 idénticos en número, semilla, opciones, `p2` y `p3` | Prueba con sus valores copiados |
| El experto gana ≥ 70 % en todos y saca 3 estrellas en ≥ 30 % | `medir:niveles` |
| El novato gana ≥ 60 % en 11, 12, 13, 26, 27 y 28, donde se enseña la mecánica | `medir:niveles` |
| Mediana del medio al ganar: de 20 a 120 s; jefes, de 60 a 150 | `medir:niveles` |
| Reparto de dificultad de la tabla; nunca dos difíciles seguidos, salvo antes del jefe | `medir:niveles` |
| Por mundo, 5 tipos de objetivo o más, ninguno en más de 4 niveles ni dos veces seguidas | Prueba unitaria |
| `medir:niveles --mundo=X` tarda cerca de un minuto (a medir) | El script imprime su duración |

Pruebas: `npx vitest run src/logica/niveles.test.ts scripts/niveles.test.ts` y `npm run medir:niveles -- --mundo=…`

## Bloque D. Pantalla de los mundos (depende de A, B y C)

- **D1. Partida.** `dibujo.ts`, `efectos.ts` y las caídas suman `estado().plataforma` a la torre, no al agua ni al fondo. Flecha de viento junto al gancho, con 1 a 3 puntas según la fuerza, visible mientras la pieza cuelga, y pocas rayas de aire (ninguna con movimiento reducido). Los niveles 11 o más se ven en el escenario de su mundo, sin cambiar el equipado.
- **D2. Botón de guardar** en la barra derecha, bajo reloj y cemento, con la pieza guardada dibujada dentro. Sale en la libre, en los niveles desde el 11 y en el reto experto. También con la tecla G. Se anota en `data-ayudas`.
- **D3. Mapa.** 40 niveles en tres tramos, con su nombre y su dibujo; el título cambia con el tramo visible. Los niveles 5, 10 y 25 llevan la etiqueta «Desbloquea: …» hasta completarlos. La ventana del nivel dice «Con viento» o «Plataforma móvil».
- **D4. Avisos** la primera vez de cada mecánica y, en el fin de los niveles 5, 10 y 25, «Nuevo: …». Quien ya los tenía completados lo ve una vez al abrir el inicio.

| Requisito | Cómo se comprueba |
|---|---|
| Los niveles 11 y 26 en pantalla acaban igual que `jugar` con sus `data-*` | e2e nueva `mundos.spec.ts` |
| La flecha apunta hacia donde se desvía la pieza | e2e con `data-viento` |
| Al abrir el mapa se ve centrado el nivel actual (probar 1, 11, 26 y 40), también en 320×568 | `niveles.spec.ts` |
| La barra con tres botones no tapa el marcador ni la pausa en 320×568; botones de 44 px o más | `objetos.spec.ts` |
| En el reto clásico no sale el botón de guardar | `retos.spec.ts` |
| Fotogramas dentro de los límites actuales (p95 ≤ 25 ms en escritorio y ≤ 33 en móvil emulado) en un nivel con viento y plataforma | `rendimiento.spec.ts`, caso nuevo |

Pruebas: `npx playwright test mundos niveles objetos retos introduccion --project=escritorio --project=movil`

## Bloque E. Volver cada día (depende de A y B)

**E1. Panel Retos con tres pestañas,** con el componente `.pestanas` de la Tienda: **Hoy** (racha, ficha del reto, misiones y reto experto), **Calendario** y **Logros**. Lo bloqueado se ve con candado y su condición («Completa el nivel 25»). El inicio no gana fichas; la de «Reto de hoy» muestra un punto si queda algo por hacer.

**E2. Misiones** (`misiones.ts`). Tres al día por semilla de la fecha, una de cada grupo:

| Grupo | Repertorio |
|---|---|
| Corta | Coloca 40 piezas · Haz 8 perfectos · Termina 2 partidas |
| Habilidad | Combo de 4 · Llega a 12 m en una partida · Gana un nivel (vale repetir) |
| Larga | Juega el reto de hoy · Haz 20 perfectos · Coloca 100 piezas |

- Si salen perfectos o piezas en los grupos corto y largo a la vez, el largo pasa al siguiente de su lista.
- **Cofre** al completar las tres: 100 monedas y un objeto que rota por día (reloj, cemento, corazón). Si está al máximo (9) o sin desbloquear, 60 monedas en su lugar. El contenido se ve antes. Se entrega solo, así que no se pierde por no abrirlo.
- Las repeticiones de un reto no cuentan.

**E3. Reto experto** (`experto.ts`). Semilla `experto|AAAA-MM-DD`; 3 vidas, 1,5 m/s, guardar pieza, sin objetos ni «¿Seguir?». La mecánica rota: viento 0,40, plataforma 0,6 m, ambas (0,25 y 0,4 m).
- Modos nuevos en `flujo.ts`: `experto` y `repeticionExperto`, con las mismas reglas que el oficial (`sinSalida`, medianoche, un intento que cuenta). **No** suma racha ni toca `diarios`.
- Medallas propias, a medir con `npm run medir:experto` (días 1 a 30): bronce, mediana del novato; plata, la del medio; oro, percentil 25 del experto; redondeo a 50 hacia abajo. Si las medianas de dos mecánicas difieren más del 25 %, umbrales por mecánica. Provisionales: 300, 1.500 y 4.000.
- Premio: monedas de la partida más 10, 20, 40 o 60 (sin medalla, bronce, plata, oro).
- Se comparte con su texto («reto experto #N») y sin enlace `?reto=`.

**E4. Logros e hitos** (`logros.ts`). Se calculan con lo ya guardado y se pagan una vez, también lo conseguido antes:

| Logro | Monedas |
|---|---|
| 1.000 piezas · 500 perfectos · 50 m · combo de 15 · racha de 7 · 10 cofres | 100 cada uno |
| 10.000 piezas · 5.000 perfectos · 100 m · 100 retos diarios · 10 oros · 40 niveles completados | 250 cada uno |
| Todas las estrellas de Puerto, Ciudad y Nubes | Solo insignia (ya se pagan 200 por mundo) |

Rachas de 30, 100 y 365: temas de piezas exclusivos (Coral, Aurora y Cometa), que se deducen de `racha.mejor`. Se ven en la Tienda con su condición. Cuidado: `loTiene` da por gratis todo tema con `precio: 0`.

| Requisito | Cómo se comprueba |
|---|---|
| Las mismas 3 misiones para una fecha, de grupos distintos y sin repetir tipo, en 365 días | Prueba unitaria |
| Cofre y logros se cobran una sola vez, también con dos pestañas | Pruebas de `Guardado` |
| El reto clásico y el experto no comparten resultado, medalla ni racha | Prueba y e2e |
| Cambiar de día a mitad de un experto lo guarda en su día | Prueba, como la del oficial |
| Novato con bronce, medio con plata y experto con oro en ≥ 50 % de los días | `medir:experto`, cerca de un minuto |
| El fin mantiene 3 botones y como mucho 2 líneas de novedades | e2e |
| Los temas de racha no salen gratis ni se pueden comprar | Prueba de `catalogo.ts` |

Pruebas: `npx vitest run src/logica src/juego/flujo.test.ts` y `npx playwright test retos misiones experto progreso --project=escritorio --project=movil`

## Bloque F. Economía (depende de C y E)

- **F1.** `scripts/economia.ts` suma misiones (cofre diario), experto desde que se completa el 25, logros y niveles (3 al día; 1, 2 y 3 estrellas según el perfil). El tiempo de esos niveles sale de los minutos del día.
- **F2.** Tema nuevo de pago, **Medianoche, 9.000 monedas**. Hoy el experto completa el catálogo justo el día 7: cualquier ingreso nuevo lo adelanta. Un artículo más evita subir precios (decisión 5).

| Requisito (`npm run medir:economia`) | Valor |
|---|---|
| Medio completa el catálogo | Entre los días 10 y 30 |
| Experto completa el catálogo | No antes del día 7 |
| Primera compra del novato | ≤ 12 min de juego |
| Temas del medio el día 7 | De 3 a 6 |
| Precios actuales | Sin cambios (prueba) |

Si no cuadra, ajustar por este orden: precio de Medianoche, monedas del cofre, monedas de los logros.

## Bloque G. Web instalable e imagen (independiente)

- **G1. Imágenes.** `scripts/generar-imagenes.ts` dibuja con el Chromium de Playwright, desde `logo.ts`: iconos de 192 y 512, 512 adaptable, 180 para iPhone y `og.png` de 1200×630, solo con el logo para que valga en los dos idiomas. Los PNG van en `public/`. Ajustar la prueba «dist/ no contiene imágenes» a una lista cerrada con estos cinco.
- **G2. Manifiesto y metadatos.** `manifest.webmanifest`, `apple-touch-icon` y `og:image` con dirección completa `https://torre-diaria.pages.dev/og.png` (WhatsApp no acepta rutas relativas).
- **G3. Service worker propio,** sin dependencias. Una integración en `astro.config.mjs` escribe `dist/sw.js` al compilar, con la lista de archivos y una versión sacada de su contenido.
  - Navegación: **primero la red**, con 3 s de espera, y si falla la copia. `_astro/`: primero la copia. `/api/*`: no se toca.
  - Se guarda `/`, **no** `/index.html`: Pages lo redirige y una respuesta redirigida no sirve para navegar. Los enlaces `?reto=` y `?libre=` usan esa misma copia.
  - Sin `skipWaiting`. Si hay versión nueva, se activa y se recarga solo al volver a la pestaña **con el inicio a la vista**, y una vez por versión.
  - `_headers`: `/sw.js` con `Cache-Control: no-cache`. Se registra solo en la compilación normal, no en desarrollo ni en la demostración.
  - Dejar escrito en el README cómo publicar un `sw.js` que se borra a sí mismo, por si algo falla.
- **G4. «Instalar el juego»** en Ajustes: botón si el navegador lo ofrece; en iPhone, instrucciones y el aviso de que la aplicación instalada empieza con el progreso a cero.

| Requisito | Cómo se comprueba |
|---|---|
| Tras una visita, sin red se abre y se juega una partida, también con `?reto=` | e2e `instalable.spec.ts` sin conexión |
| Con una versión nueva publicada, la siguiente visita ya la carga | e2e con dos compilaciones servidas en la misma dirección |
| Con una partida, una pausa o un fin a la vista nunca se recarga | La misma e2e |
| El manifiesto es válido y los iconos existen con su tamaño; `og.png` ≤ 300 KB | `compilacion.spec.ts` |
| Sin errores de CSP | `csp.spec.ts` |

El resto de las e2e, con `serviceWorkers: "block"` en `playwright.config.ts`. Pruebas: `npx playwright test instalable compilacion csp --project=escritorio`

## Bloque H. Medición anónima (depende de B)

- **H1. Cliente** (`src/juego/medicion.ts`). **Una petición por persona y día**, al empezar la primera partida: `POST /api/medida` con `{ v: 1, vida, nivel, fallos }`.
  - `vida`: días desde `primerDia` (0 a 400). `nivel`: el pendiente (1 a 41). `fallos`: derrotas en él desde el último envío (0 a 50).
  - Quien ya jugaba: `primerDia` es su primer reto guardado; si no tiene ninguno, no envía nada, para no contarlo como nuevo.
  - El día se marca antes de enviar. Sin reintentos ni esperas: si falla, se pierde ese dato.
- **H2. Servidor** (`functions/api/medida.ts`, `migraciones/0001.sql`, `wrangler.jsonc` con el identificador de la base por rellenar). Dos tablas sin índices extra, `WITHOUT ROWID`: `retencion(fecha, vida, personas)` y `niveles(fecha, nivel, personas, fallos)`. Son 2 filas escritas por persona y día. La fecha la pone el servidor. Valida método, `Origin`, tamaño (≤ 256 bytes) y rangos. No guarda ni registra IP, navegador ni identificadores.
- **H3.** `public/_routes.json` con `include: ["/api/*"]`. Constante `MEDICION_ACTIVA` para apagarla.
- **H4. Privacidad.** Texto nuevo en Ajustes, en los dos idiomas, que diga qué se envía, e interruptor «Estadísticas anónimas», activado por defecto (duda 1).
- **H5. Consulta** `scripts/retencion.sql`: vuelta a 1, 7 y 30 días por fecha de llegada, y personas y fallos por nivel.

| Requisito | Cómo se comprueba |
|---|---|
| Acepta lo válido y suma; rechaza método, origen, tamaño y rangos incorrectos sin escribir | Vitest con el SQL real sobre `node:sqlite` |
| Dos partidas el mismo día, una petición; con el interruptor apagado, ninguna | e2e con la ruta interceptada |
| Con error 500, sin respuesta o sin red, se juega igual y sin errores en consola del código | e2e |
| El cuerpo solo lleva `v`, `vida`, `nivel` y `fallos` | e2e |
| Funciona en local sin cuenta | A mano: `npx wrangler pages dev dist` con D1 local; anotar el resultado |

`astro preview` no ejecuta Functions: responder 204 a `/api/medida` desde las ayudas comunes de e2e. Pruebas: `npx vitest run functions src/juego/medicion.test.ts` y `npx playwright test medicion csp --project=escritorio`

## Bloque I. Cierre (depende de todos)

- `npm run check` y `npm test` (hoy, 531 pruebas en 26 s).
- **Suite completa, solo aquí:** `npm run e2e` (hoy, unos 23 min; medir la nueva). El CI tiene un tope de 30 min por trabajo.
- JavaScript de `dist/` ≤ 150 KB con gzip (hoy, 102 KB): `compilacion.spec.ts`.
- `medir:niveles`, `medir:economia`, `medir:experto` y `medir:duracion`, de uno en uno, con las cifras en `mediciones.md`. `medir:duracion` debe dar lo mismo que hoy.
- Capturas de mapa, viento, plataforma, guardar, las tres pestañas de Retos y Ajustes, en móvil y escritorio y en los dos idiomas.

**Despliegue, solo tras la aprobación del usuario** (copiar al README): 1) `npx wrangler d1 create torre-diaria-medidas`; 2) poner su identificador en `wrangler.jsonc` y comprobar que ese archivo no cambia la configuración actual de Pages; 3) aplicar `migraciones/0001.sql` con `--remote`; 4) `npm run build` y desplegar como hasta ahora; 5) comprobar que `/api/medida` responde 204, que `/` no invoca Functions, que carga sin red y que el enlace enseña su imagen.

## Orden y recortes

Orden: **A, B, C, D, E, F, G, H, I.** G y H no dependen de los mundos y pueden adelantarse.

Si algo se complica, recortar por este orden: 1) combinar viento y plataforma, en niveles y experto; 2) temas de racha de 100 y 365, que nadie puede ganar todavía; 3) dibujos propios de cada tramo del mapa; 4) dejar Nubes en 10 niveles; 5) publicar sin medición, con `MEDICION_ACTIVA` apagada.

## Impacto y riesgos

- **Datos guardados:** solo se añaden campos. El riesgo es una pestaña con la v4 abierta, que borra lo nuevo; lo cubre la copia de B1.
- **Servidor nuevo y límites compartidos:** Functions gasta de las 100.000 peticiones diarias que usan también los demás Workers, como el disparador de App_Noticias. Con una petición por persona caben muchas, pero alguien podría agotarlas a propósito. Arreglo: desplegar sin `functions/`.
- **Datos falsos:** sin identificadores no se pueden evitar envíos inventados. Las cifras son orientativas.
- **Service worker:** un fallo aquí dura más que un despliegue. Por eso la red va primero y hay salida de emergencia escrita.
- **Dificultad y diversión:** solo hay jugadores simulados, y su forma de compensar el viento es un supuesto. Alguien debe jugar los 30 niveles antes de publicar.
- **Partes delicadas:** `simulacion.ts`, por las pruebas doradas; `principal.ts`, donde todo se une; y las e2e de Retos, que cambian por las pestañas.
- Corresponde lanzar `analista-impacto`: datos existentes, servicio externo, límites gratuitos y privacidad.

## Decisiones

1. **Viento como desvío fijo y conocido,** no como fuerza continua: se aprende, se puede acertar un perfecto y no tumba la torre.
2. **Plataforma resuelta por cambio de referencia.** Moverla en planck obligaría a rehacer cementado, quietud y límites. A cambio, la pieza que cae acompaña a la plataforma (menos de 0,25 m), algo que apenas se nota.
3. **Guardar pieza es gratis,** una vez por pieza soltada, y desde el nivel 11. En 1 a 10 no sale, para no cambiarlos.
4. **Cofre y logros se entregan solos,** sin botón de reclamar: nadie pierde un premio por olvido.
5. **Un tema nuevo de 9.000 monedas** en lugar de subir precios. Amplía un poco el alcance, y es fácil de quitar. Alternativa: cofre y logros sin monedas.
6. **Logros y misiones dentro de Retos,** en pestañas: respeta el inicio sin fichas nuevas.
7. **Una petición al día con datos ya resumidos,** en lugar de una por partida: menos gasto y menos datos.
8. **Dirección fija solo en `og:image`.** Contradice la regla de no escribir el dominio en el código, pero hace falta. Si cambia el dominio, se cambia una constante.
9. **PNG en `dist/`,** que hasta ahora no llevaba imágenes: son obligatorios para instalar y compartir.
10. **D1 y no Supabase:** `ESTRATEGIA_PROYECTOS.md` lo permite porque sus dos huecos están ocupados.

**Dudas para la revisión final** (ninguna es BLOQUEANTE para desarrollar)
1. ¿Estadísticas activadas por defecto con aviso e interruptor, o solo si la persona acepta? El dato se calcula con lo guardado en su navegador y podría exigir consentimiento: conviene asesoría legal antes de desplegar. Hasta entonces se puede publicar con la medición apagada.
2. ¿Quién juega los 30 niveles nuevos antes de publicar?
3. Crear la base D1 y desplegar necesitan la aprobación y la cuenta del usuario.
