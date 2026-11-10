# Torre Diaria: cuarta versión. Impacto

Análisis del 2026-11-10 sobre `docs/proceso/cuarta-version/tareas.md` (plan del mismo día, C1 a C32 y V1 a V29) y `peticion.md`. Base: el código de la rama `cuarta-version` (`cd539d5`, igual a `main` más la petición y el plan), `README.md`, `docs/proceso/tercera-version/impacto.md`, `C:\Users\aitor\Music\ESTRATEGIA_PROYECTOS.md`, las ejecuciones del CI (`gh run list` y `gh run view 42850915926`) y mediciones propias.

Marcas:
- **[comprobado]**: leído en el código, en la configuración o en una fuente.
- **[medido]**: ejecutado hoy en este equipo (Windows 10, Node 24.18.0, Chromium de Playwright 1.64.1).
- **[supuesto]**: deducido sin medir.
- **[a medir]**: umbral que no he podido comprobar; digo cómo se fija.

**Cómo medí sin tocar el proyecto.** Todos los scripts están en el directorio temporal de la sesión (`…\scratchpad\medir\`) e importan el código de `src/` sin modificarlo:
- `contacto-limpio.mjs` y `umbral.mjs`: la `Partida` real (reglas 3, sin especiales), días 1 a 30 y tres errores de puntería (0, 0,25 y 0,6 m), hasta 40 piezas por partida (1.455 piezas colocadas). Miden los pasos entre el primer contacto de la pieza soltada y el evento `colocada`, o el primer paso con la velocidad por debajo de un umbral.
- `reparto.mjs`: el reparto de especiales que propone C18, con el generador real (`crearGenerador`).
- `pantalla.mjs`: el `dist/` actual (compilado a las 17:03, después del último commit de `src/`, el de las 16:08) servido con `page.route`, sin servidor, en los cinco tamaños.
- `idioma.mjs`: el idioma por defecto del Chromium de Playwright.
- `textos2.mjs`: los textos de la interfaz que lleva hoy el JavaScript compilado.

Ejecuté también `npx vitest run` y `npx astro check`, que no escriben en el proyecto (`git status` sigue limpio). No he abierto ningún puerto ni descargado nada de fuera. No he tocado `tareas.md` ni `estado.md`.

---

## 0. Resumen

- **Bloqueantes: ninguno.** Todo es gratis y usa las herramientas de la estrategia (apartado 3).
- **La petición está cubierta entera** (apartado 5.1). Hay cinco lecturas que conviene confirmar en la revisión final: V8, V12, V14, V15 y V21. Además falta una cosa: a quien ya juega nadie le avisa de que los días pasados dejan de poder jugarse (I17).
- **Las e2e cambiarían de idioma en el CI y no en este equipo [medido].** Aquí, el Chromium de Playwright da `navigator.languages = ["es"]`, porque toma el idioma del sistema, `es-ES`. En el Ubuntu de GitHub sería `en-US` [supuesto]. Sin fijar el idioma, todo pasaría aquí y fallaría en el CI. Hay que fijar `locale` desde C1 y para todos los proyectos (I1).
- **El cemento «en cuanto toca la torre» (V14) tiene una cola larga [medido].** Entre el primer contacto y la colocada pasan de mediana 10 pasos (0,17 s). Pero el 11,5 % de las piezas tarda más de 30 pasos, y algunas llegan a 84 pasos (1,4 s, el tope `ESPERA_MAX`). Con un umbral de velocidad de 0,15 m/s, la mediana baja a 3 pasos y el p90 a 11 (I4).
- **`findNewContacts` existe en planck 1.5.1** (`planck.mjs:6359`), **pero no está en `planck.d.ts`.** Para llamarlo hace falta una conversión de tipo, y una prueba que avise si desaparece al actualizar planck. Cuesta unos 9 µs, frente a los 61 a 66 µs de un paso [medido] (I4).
- **El reparto nuevo de especiales cumple con los valores del plan [medido].** Con `P` 0,14, `HUECO_MIN` 3 y `HUECO_MAX` 16: hueco medio de 8,33 piezas, y el 45,8 % de los tramos de 8 piezas con 0 o con 2 especiales o más. Ahora bien, cada especial depende de las anteriores. Sin caché, calcular cada índice cuesta O(n), y `estado()` lo pide en cada fotograma: hace falta una caché (I5).
- **Si `REGLAS = 4` sube sin `UMBRALES[4]`, el juego entero cae al cargar** (`diarios.ts:35-37`) (I19).
- **La siembra por defecto de las e2e (C24) rompe pruebas tal como está escrita.** `especiales.spec.ts:100` espera `vistos` igual a `["dorada"]`. La migración de la v1 (`progreso.spec.ts:5-35`) necesita que no haya progreso guardado. Y `libre.spec.ts:150` prueba el aviso «Toca para soltar». Propongo cómo hacerla (I2).
- **Orden:** el bloque E, el de más riesgo técnico, debería ir justo después del 0 (I8).

---

## 1. Qué se ve afectado

### 1.1. Lógica (`src/logica/`)

| Archivo | Qué cambia | Dónde engancha hoy [comprobado] |
|---|---|---|
| `simulacion.ts` | `REGLAS = 4`; cemento inmediato; `estado().reloj` | `REGLAS` en `:24`. `soltar()` aplica los cementos pendientes en `:337-338`. `colocarEnEspera` en `:531-549` (el cemento se apunta en `:544`). `aplicarCementos` en `:578-604`. `cementar` en `:678-690`. El reloj está en `relojPiezas` (`:300`, `:354`, `:373`). `estado()` en `:438-457` llama a `especialActual()` (`:450`, `:493-496`) |
| `especiales.ts` | Reparto por pieza según las reglas | `tramoDe` y `especialDelTramo` en `:36-58`. `especialDe` en `:60-65`. `AVISO_ESPECIAL` en `:24-28` (va a los diccionarios en C27) |
| `diarios.ts` | Solo hoy; `UMBRALES[4]`; cuenta atrás | `UMBRALES` en `:29-32`. `UMBRAL_*` se calculan al cargar el módulo con `UMBRALES[REGLAS]!` (`:35-37`). `sePuedeJugar` en `:56-58`. `registrarOficial` en `:110-136` exige `sePuedeJugar(dia, hoy)` en `:111` |
| `progreso.ts` | `ajustes.idioma`; avisos en `vistos` | `MAX_VISTOS = 16` en `:23`. `esId` acepta `^[a-z0-9-]{1,24}$` (`:144-146`). `vistos` se normaliza en `:280`. `ajustes` se rehace con 4 campos (`:226-235`). `tutorialVisto` se rellena desde la v1 (`:319`) |
| `catalogo.ts`, `niveles.ts`, `objetos.ts`, `tarjeta.ts`, `recompensas.ts` | Textos a los diccionarios (C27); `siguienteObjetivo` devuelve un objeto (C9) | Lo cita el plan |
| Nuevos | `idioma.ts`, `textos/es.ts`, `textos/en.ts` y `avisos.ts` | — |

### 1.2. Pantalla

- **`principal.ts` (1.353 líneas; el plan dice «unas 1.270»):**
  - el reto se guarda en `:581` con `diaEmpezada` como «hoy». Por eso C20 no rompe el caso de la medianoche [comprobado];
  - `datosDeDia` pide `especialDe(semilla, i)` pieza a pieza (`:234-243`);
  - el aviso de especial está en `:955-972`, y `pedirSoltar` marca `tutorialVisto` al primer toque (`:1111-1118`);
  - la versión se escribe en `:1153`.
- **`flujo.ts`:** el tipo `Pantalla` está en `:23` (C24 suma `tutorial`), y `jugarDia` en `:141` y `:161-165`.
- **`tienda.ts:81-85`:** el SVG lleva las clases `muestra objeto-dibujo congelador`, y choca con la regla `.congelador` de Retos (`estilos.css:917-924`). La causa de C3 queda confirmada midiendo (2.6).
- **`mapa.ts`:** monedas en `:129`; umbrales de estrellas en `:186`.
- **`index.astro`:** `<html lang="es">` en `:20`. `#inicio` es visible en el HTML estático (`:69`, sin `hidden`), así que en inglés se vería un instante en español (2.4). Las tarjetas están en `:135-158`, `#niveles-jugar` en `:343` y `#tienda-mensaje` en `:381`.
- **`estilos.css`:** 2.361 líneas.

### 1.3. Configuración, CI y pruebas

- **`playwright.config.ts`:** no fija `locale` en ningún proyecto [comprobado]. Los dispositivos «Desktop Chrome» y «Pixel 7» tampoco lo traen [medido: con ellos, `navigator.language` vale `"es"` en este equipo].
- **`.github/workflows/pruebas.yml`:** solo corre si el repositorio es público (`if: !private`), y lo es (`gh repo view`: `isPrivate: false`). Tiene 3 trozos de e2e y un tope de 30 min por trabajo.
- **Última ejecución del CI** (`42850915926`, 2026-11-10 16:04, verde) [comprobado]:
  - 5 min 6 s en total;
  - `comprobaciones` en 28 s (`npm run check` unos 7 s y `npm test` 7,9 s, con 465 pruebas);
  - e2e: el trozo 1 en 4 min 46 s (98 pruebas), el 2 en 2 min 38 s (72) y el 3 en 3 min 10 s (71).
- **En este equipo [medido]:** `npx vitest run` tarda 33 s (465 pruebas en 35 archivos; Vitest dice 26,6 s) y `npx astro check` 37 s, sin errores. El plan dice «no consta».
- **Pruebas e2e que tocan lo que se quita o cambia** [comprobado con `grep`]: 77 apariciones de «Copiar texto», «Jugar nivel», «Sin jugar», «Objetos y piezas», «atrasado», `#tienda-mensaje`, «reglas», `#fin-siguiente`, `#tarjeta`, «Partida libre», `#niveles-jugar`, `#niveles-monedas`, «Jugar otra vez» y «Descargar». Por archivo: niveles 16, pantallas 14, compartir 11, retos 11, inicio 10, libre 3, demo 3, progreso 3, capturas 2, y una en anuncios, límites, objetos y partida.
- **Textos en las e2e:** 123 `getByRole`, `getByText` o `getByLabel` con nombre, y 112 `toHaveText` o `toContainText` [comprobado]. Todos dan por hecho el español.
- **Días pasados en las e2e:**
  - las pruebas que juegan un día pasado: `retos.spec.ts:24` («Jugar el día #3») y `:60-79`, y `pantallas.spec.ts:115` («jugarlo es su oficial atrasado»);
  - `arte.spec.ts:298` y `libre.spec.ts:194` abren `?reto=1.5` pero solo miran el aviso [comprobado].
- **`e2e/especiales.spec.ts:68`:** busca una semilla con las especiales exactamente en las piezas 8, 16 y 24. Con las reglas 4, eso sale en una de cada 13.000 semillas, más o menos [cálculo: 0,14 × 0,86⁵ × 0,14 × 3/7 × 0,86⁵ × 0,14 × 0,3 ≈ 7,8·10⁻⁵].
- **`scripts/`:** no simula días atrasados (`grep atrasad scripts/` no da nada). La condición de C22 sobre la economía no hace falta.

### 1.4. Datos y servicios

- **Jugadores reales:** la v3 está publicada desde el 2026-11-10 (README, línea 5). Hay guardados con `version: 3`, días con `reglas: 2` y `reglas: 3`, días `enSuDia: false` (atrasados), `vistos` con las especiales y `tutorialVisto`.
- **Integraciones y trabajos programados:** ninguno. No hay red, SDK ni servidor.

---

## 2. Riesgos

### 2.1. Idioma en las pruebas (R17)

- **Medido:** en este equipo, el Chromium de Playwright, tanto en «Desktop Chrome» como en «Pixel 7», da `navigator.language = "es"`, porque el sistema está en `es-ES` (`Get-Culture`).
- **En el runner de Ubuntu sería `en-US` [supuesto: el sistema del runner va en inglés].**
- El plan dice que el Chromium de Playwright va en `en-US`. Eso solo es cierto en el CI. Si `locale` se fija solo en C29 y solo en «los proyectos actuales», el riesgo es que las pruebas de C29 a C31 pasen aquí y fallen allí, o al revés.
- **Corrección:** `locale: "es-ES"` en el `use` general de `playwright.config.ts` desde C1. Lo heredan los 7 proyectos: `demo`, `rendimiento-*`, `firefox` y `webkit` incluidos. `idioma.spec.ts` usa `test.use({ locale: "en-US" })` (I1).

### 2.2. Siembra por defecto de las e2e (C24)

Cada prueba que no siembra progreso empieza en un navegador nuevo. Con C24, «Jugar» llevaría al tutorial, y `jugarLibre` (`e2e/ayudas.ts:225-229`) y `esperarLibre` fallarían en casi toda la suite. El plan lo resuelve sembrando «tutorial» y todas las novedades, pero:
- **`especiales.spec.ts:100`** espera `vistos` igual a `["dorada"]`. Con las novedades sembradas, el valor sería otro.
- **La migración de la v1** (`progreso.spec.ts:5-35`) necesita que no exista `torre-diaria:progreso`. Una siembra que siempre escriba la clave la anula.
- **«Toca para soltar»** (`libre.spec.ts:150`) prueba el aviso de la primera partida, ligado a `ajustes.tutorialVisto`. No hay que sembrar `tutorialVisto`.
- **`sembrarProgreso`** sustituye el progreso entero (`ayudas.ts:290-300`). Si el sembrado no lleva `vistos`, saldrían las notas de sección encima de Retos, Tienda y Niveles, y moverían las cajas que miden C7 y C8.
- **`objetos.spec.ts:99`** borra el progreso y recarga, y espera un progreso vacío.

La propuesta está en I2: sembrar solo si no hay nada guardado (ni v1 ni v3), sin las especiales, y mezclar los mismos `vistos` en `sembrarProgreso`. Cambia una sola prueba.

### 2.3. Guardado y vuelta atrás

- **Se lee igual que hoy [comprobado]:** los campos nuevos son aditivos y `VERSION_PROGRESO` sigue en 3 (V20).
- **V20 se equivoca en un punto.** La v3 conserva los identificadores nuevos de `vistos`, porque `esId` acepta cualquier `[a-z0-9-]` de hasta 24 caracteres (`progreso.ts:144-146`, `:280`). Con una pestaña vieja abierta, ni vuelve a salir el tutorial ni se pierden los avisos. Lo único que se pierde es `ajustes.idioma`, porque la v3 rehace `ajustes` con sus 4 campos (`:226-235`), y se vuelve a «automático».
- **Si se vuelve a desplegar la v3:**
  - un día con `reglas: 4` se lee (`leerDia` acepta `reglas ≥ 1`, `:168-169`);
  - su medalla se calcula con `UMBRALES[3]`, el valor de reserva (`diarios.ts:45`);
  - su imagen pinta las especiales del reparto de la v3.

  Solo pasa si se vuelve atrás. Se anota.
- **Tutorial para quien ya juega:** con la migración de C23 (`tutorialVisto` o `partidas > 0`), quien jugó en la v3 no lo ve [comprobado: `tutorialVisto` se marca con el primer toque, `principal.ts:1114-1116`]. Las notas de sección y los avisos de objetos sí le saldrán una vez. Las de sección vienen bien (I17); las de objetos sobran para quien ya los tiene (I16).
- **`MAX_VISTOS` 16:** los 10 avisos caben y quedan 6 libres. El comentario de `progreso.ts:22` («hay 3 tipos») queda viejo.

### 2.4. Idioma en la página (C28 y C29)

- **Se verá español un instante en inglés [supuesto].** `#inicio` es visible en el HTML estático y el módulo se ejecuta al acabar de leer la página. Hasta que reescriba los textos, quien tenga el navegador en inglés puede ver el inicio en español. La CSP (`script-src 'self'`) no permite un script en línea que se adelante.
- **Escribir todos los textos al arrancar,** como propone C28, deja el HTML sin textos útiles y hace depender de la reescritura también al español.
- **Propuesta (I12):**
  - el HTML se queda en español, como hoy, y solo se reescribe si el idioma no es español: para quien juega en español no cambia nada, y las e2e tampoco;
  - para el instante en español, una regla de CSS, `html:not([data-idioma]) #juego { visibility: hidden }`, que el módulo quita en cuanto elige el idioma. El juego ya no funciona sin JavaScript, así que no pierde nada.
- **Repintar sin recargar (C29)** es lo más frágil del bloque: textos del lienzo (`dibujo.ts`, «Récord»), efectos («PERFECTO»), `aria-label` y el texto de la imagen. Lo cubre C30. Propongo una sola función `aplicarIdioma()` que repinte la pantalla activa con sus `pintar*`.
- **Fuentes:** el inglés solo necesita el woff2 latino (41.344 B) [comprobado en el CSS compilado]. Igual que el español.

### 2.5. Reglas 4 con jugadores reales

- **Medallas e imágenes de los días guardados:** se conservan si `especialDe` y `medallaDe` usan `jugado.reglas` (C18 y C22), como ya hace `medallaDe` (`diarios.ts:51-53`).
- **`UMBRALES[4]` tiene que entrar en el mismo commit que `REGLAS = 4`.** Si no, `UMBRALES[REGLAS]!.bronce` (`diarios.ts:35`) lanza un `TypeError` al cargar el módulo y no arranca nada (I19).
- **El día del despliegue,** el reto de ese día se juega con las reglas 3 o con las 4 según cuándo cargue cada uno, así que las especiales y el cemento no son iguales para todos. Hay que desplegar poco después de las 00:00 UTC (las 01:00 en Madrid), o aceptarlo (I20).
- **Sin días atrasados (C20):**
  - quien abre `?reto=` de un día pasado ya no lo puede jugar;
  - los días atrasados guardados conservan medalla, monedas y estado, porque no se recalculan;
  - en Retos siguen diciendo «atrasado» (`retos.ts:105`, `:152`), y está bien, porque es lo que pasó.
  - El caso de la medianoche sigue funcionando: `principal.ts:581` pasa `diaEmpezada` como «hoy» [comprobado].

### 2.6. Lo medido en pantalla (dist/ de la v3)

| Tamaño | Logo, borde inferior | «Jugar», borde superior | Hueco | Pieza del inicio (0,95 m) | Tienda y Retos | Ajustes | Congelador / reloj en la Tienda |
|---|---|---|---|---|---|---|---|
| 320×568 | 267 | 362 | **95 px** | ≈ 33 px | arriba 107, abajo 13 | arriba 107, abajo 104 | **114×24** / 114×86 |
| 360×640 | 291 | 449 | 158 | ≈ 37 px | 107 / 13 | 107 / 176 | 135×24 / 135×101 |
| 390×844 | 318 | 655 | 337 | ≈ 40 px | 107 / 13 (Tienda: 55) | 107 / 380 | **150×24** / 150×112 |
| 1280×800 | 318 | 626 | 308 | ≈ 46 px (columna de 450 px) | 107 / 13 | 107 / 336 | 180×24 / 180×135 |
| 1280×600 | 278 | 409 | 131 | ≈ 35 px (columna de 338 px) | 107 / 13 | 107 / 136 | 123×24 / 123×93 |

Medido sin `#inicio-siguiente`: un navegador nuevo no lo muestra. La pieza se calcula con 9,2 m a lo ancho de la columna.

- **C3:** la causa queda confirmada. El SVG del congelador mide 24 px de alto, el `1.5rem` de `.congelador`. Pero su `border-style` calculado es `solid`, no `dashed`, así que esa parte del requisito no falla en `main` y no sirve como prueba de que el arreglo funciona (I9).
- **C6:** en 320×568 el hueco es de 95 px. Con la pieza y el gancho más 2 × 8 px, cabe justo. Cuando aparezca el «Próximo desbloqueo» de C9 (dos líneas sobre «Jugar», desde la segunda visita), lo más probable es que no quepa y haya que bajar el logo [supuesto: la altura del aviso no está medida] (I10).
- **C7:**
  - hoy todos los paneles empiezan a 107 px del borde de arriba. Retos y Tienda se estiran hasta 13 px del borde de abajo, y Ajustes mide 357 px;
  - centrarlos pide que la altura dependa del contenido, con un `max-height`, y no anclarlos arriba y abajo;
  - en 320×568 y 360×640, Retos y Tienda son más altos que la zona (448 y 520 px de alto ocupado), así que quedan con el mismo margen arriba y abajo y se desplazan por dentro (I11).
- **C10, cálculo:**
  - en 320 px hay 34,8 px por metro. La barra de 3,6rem (57,6 px), a 16 px del borde, empieza en x = 2,48 m;
  - la plataforma acaba en 2,0 m, así que no tapa la torre apoyada, pero sí el borde de una pieza que sobresale (centro ≤ 2,0 m más media pieza);
  - en 390 px empieza en 2,83 m, y en la columna de escritorio (450 px), en 3,1 m.

  La bajada a 2,75rem que prevé el plan solo haría falta en 320 px.

### 2.7. Cemento inmediato (C17)

**Pasos entre el primer contacto de la pieza soltada y su colocada (`UMBRAL_QUIETA` 0,05) [medido]**, sin especiales:

| Error de puntería | Piezas | Mediana | p90 | p99 | Máximo | Más de 30 pasos |
|---|---|---|---|---|---|---|
| 0 m (perfecto con imán) | 1.200 | 10 | 24 | 83 | 84 | 9,0 % |
| 0,25 m | 184 | 12 | 83 | 83 | 83 | 28,3 % |
| 0,6 m | 71 | 4 | 30 | 83 | 83 | 9,9 % |

- La cola de 83 a 84 pasos es `ESPERA_MAX` (120 pasos desde la suelta, menos unos 36 de caída). Son piezas que siguen resbalando o meciéndose por encima de 0,05 m/s.
- **Con V14** (cementar en la colocada), una de cada 9 piezas, o una de cada 4 con error medio, se vuelve piedra hasta 1,4 s después de tocar. El objetivo del plan, «≤ 30 pasos», lo cumpliría la partida fijada por suerte, no siempre.

**Primer paso, tras el contacto, con la velocidad lineal y la angular por debajo de un umbral** (o la colocada, si llega antes), con las 1.455 piezas:

| Umbral (m/s y rad/s) | Mediana | p90 | p95 | Más de 30 pasos |
|---|---|---|---|---|
| 0,05 (= V14) | 10 | 43 | 83 | 11,5 % |
| 0,10 | 4 | 19 | 66 | 6,9 % |
| **0,15** | **3** | **11** | 38 | 5,3 % |
| 0,25 | 2 | 7 | 17 | 3,8 % |

- **Recomendación:** `UMBRAL_CEMENTO` 0,15. Se vuelve piedra en 50 ms de mediana y en menos de 0,2 s nueve de cada diez veces, sin congelarla a mitad de un rebote, que es lo que temía V14. El 5 % que sigue tardando son piezas que resbalan de verdad, y congelarlas a media caída se notaría más. Al pasar a estática, se queda quieta y cuenta como colocada en el paso siguiente.
- **Para deshacerlo** basta con poner la constante igual a `UMBRAL_QUIETA`.
- **planck [comprobado]:**
  - `World.findNewContacts` existe (`planck.mjs:6359-6364`), pero no está declarado en `dist/planck.d.ts`, donde sí están `setType` (`:1608`) y `setActive` (`:1639`). `npm run check` rechazaría la llamada directa.
  - `setType` no hace nada con el mundo bloqueado (`planck.mjs:2572`). `colocarEnEspera` se llama fuera de `mundo.step` (`simulacion.ts:409` y `:424`), así que funciona.
  - Coste: `findNewContacts` tras `setType` de 3 cuerpos tarda 9,3 µs de media (1.657 llamadas), frente a 61 a 66 µs por paso en Node [medido]. El cociente que pide C22 (≤ 2) se cumple de sobra.

### 2.8. Reparto de especiales (C18)

**Medido** con el generador real, `<semilla>|especiales4|<índice>` (`reparto.mjs`). La primera puede ser la 8; después, nunca a menos de `HUECO_MIN` piezas, y a `HUECO_MAX` piezas, obligatoria:

| `P` / `HUECO_MIN` / `HUECO_MAX` | Hueco medio | Mín. y máx. | Tramos de 8 con 0 o 2+ | Primera: mediana y máx. | Especiales en las primeras 30 piezas |
|---|---|---|---|---|---|
| **0,14 / 3 / 16 (plan), 50 semillas × 400** | **8,33** | 3 y 16 | **45,8 %** | 12 y 21 | 2,84 |
| 0,14 / 3 / 16, días 1 a 30 × 400 | 8,40 | 3 y 16 | 44,6 % | 14 y 21 | 2,57 |
| 0,12 / 3 / 16 | 8,95 | 3 y 16 | 45,9 % | 14 y 21 | 2,48 |
| 0,15 / 3 / 16 | 8,06 | 3 y 16 | 45,4 % | 12 y 21 | 2,92 |
| 0,16 / 4 / 14 | 8,30 | 4 y 14 | 36,2 % | 12 y 18 | 2,76 |

- **Los valores del plan cumplen sus requisitos:**
  - media entre 7 y 9;
  - tramos irregulares ≥ 25 %;
  - en las primeras 30 piezas, casi como la v3: unas 2,75 [cálculo: tramos 8-15 y 16-23 enteros, y 6 de las 8 piezas del 24-31].
- **Cambia la llegada de la primera:** hoy cae siempre entre la 8 y la 15; con las reglas 4 puede llegar a la 21. Al novato (1,8 especiales por partida en la v3) le puede llegar más tarde el aviso de la dorada. Lo vuelve a medir C22.
- **El coste sin caché:** cada especial depende de la anterior, así que calcularla desde cero es O(n). 392 llamadas hasta el índice 400 tardan 48 ms [medido]. `estado()` la pide en cada fotograma (`simulacion.ts:450`), `puedeUsar` también (`:384`), y `datosDeDia` una vez por pieza (`principal.ts:238`). **Hace falta una caché por semilla** (I5).

### 2.9. Peso y rendimiento

- **JavaScript actual [medido]:** **93.339 B** con `gzip -9` (355.541 B sin comprimir) en un solo archivo. El README dice 93.029, una cifra anterior al último commit de `src/`. El CSS ocupa 29.486 B (7.196 con gzip).
- **Textos de la interfaz que lleva hoy el JavaScript [medido, extracción aproximada con `textos2.mjs`]:** unas 394 cadenas, 6,5 KB (2,5 KB con gzip). En el HTML, 90 textos y `aria-label`, 1,2 KB (0,7 KB con gzip).
- **Con dos diccionarios con claves,** de 25 a 30 KB sin comprimir y de 8 a 11 KB con gzip. Con el tutorial, los avisos, el anillo y el resto: **de 105 a 112 KB de 150** [supuesto, con este cálculo]. No hace falta cargar el inglés aparte.
- **Fotogramas:** el anillo es una transición de un trazo SVG por pieza, y los avisos son DOM. El coste por fotograma es despreciable [supuesto], siempre que la caché de especiales de I5 exista. Sin ella, `estado()` pasaría a ser O(n) por fotograma.

### 2.10. Duración de las pruebas

- **Hoy:**
  - `npm run e2e`, unos 26 min en local (README), con 237 pruebas que pasan;
  - CI de 5 min 6 s, con el trozo más largo en 4 min 46 s [comprobado];
  - `npm test`, 33 s, y `npm run check`, 37 s [medido].
- **El plan añade unos 70 requisitos de Playwright** [contados con `grep` en `tareas.md`].
- **Estimación:** a unos 6,6 s por ejecución (26 min entre 237) y con la mitad en dos proyectos, son de 100 a 120 ejecuciones más, de 11 a 13 min. **De 37 a 39 min en local y unos 7 min por trozo en el CI** [supuesto]. Cabe en el tope de 30 min.
- **Para recortarlo:** las pruebas que recorren los cinco tamaños fijan el viewport ellas mismas, así que ejecutarlas también en `movil` repite lo mismo. Que vayan solo en `escritorio`, salvo las que dependan del tacto (I15).

### 2.11. Alcance

- 32 tareas sobre un `principal.ts` de 1.353 líneas, con dos subsistemas nuevos (idioma e introducción), física (cemento) y reglas (reparto y días).
- La v3 tuvo vueltas del probador por carreras en las ayudas de prueba (24f1ac7).
- El bloque G toca todos los archivos con texto, así que es el que más fácilmente rompe e2e. Por eso conviene que la base (locale, siembra) esté desde el principio y que E, el de más riesgo, no quede para el final (I1, I2 e I8).

---

## 3. Coste gratuito

| Recurso | Consumo | Cálculo | Queda |
|---|---|---|---|
| GitHub Actions | 0 min de la cuota | El repositorio es público (`isPrivate: false`, comprobado hoy) y el CI lleva la guarda `if: !private`. Por ejecución: hoy 5 min 6 s (trozo más largo 4 min 46 s); con la v4, unos 7 min por trozo [supuesto, 2.10] | Los 92 a 244 min libres de la estrategia siguen intactos. Tope de 30 min por trabajo |
| Caché de Actions | Sin cambios | Ninguna dependencia nueva (R9) | — |
| Cloudflare Pages | 0 en esta fase; 1 subida directa tras la aprobación | `wrangler pages deploy` (README, líneas 90-98). La subida directa no usa compilaciones de Pages [supuesto]. `dist/` tiene 7 archivos y 489 KB; el más grande, el JS de 355.541 B | 500 compilaciones al mes, 20.000 archivos y 25 MiB por archivo: sobra |
| Supabase, D1, Workers, Resend y Expo | 0 | No se usan | Sin cambios |
| JavaScript para el jugador | De 93,3 a 105-112 KB con gzip [supuesto, 2.9] | Diccionarios: de 8 a 11 KB con gzip | De 38 a 45 KB hasta los 150 |
| `localStorage` | 52.607 B en el peor caso de la v3 (README), más unos 150 B (`idioma` y 7 avisos de unos 16 B) | — | ≈ 47 KB hasta los 100 KB |
| Uso del plan de Claude | Alto: 32 tareas. Cada vuelta de C22 cuesta unos 5 min de máquina (1 min 57 s + 72 s + 1 min 48 s, v3) | — | El orden de I8 adelanta lo que puede pedir vueltas |

**Bloqueantes de coste o de herramienta: ninguno.** No he descargado nada de fuera, así que no aplica `robots.txt`.

---

## 4. Cómo encajarlo mejor

1. **Base de las pruebas antes de tocar nada (C1):** `locale: "es-ES"` en el `use` general, y la siembra de I2 escrita ya en `e2e/ayudas.ts`, aunque al principio solo tenga «tutorial». Así cada bloque se prueba en las condiciones del CI.
2. **Riesgo primero:** 0 → **E** → A → B → C → D → F → G → H. El cemento (planck, interno), el reparto y las mediciones de C22 son lo que más vueltas puede pedir. A a D no dependen de E (I8).
3. **Cemento con `UMBRAL_CEMENTO` 0,15,** mejor que la colocada. Además, `findNewContacts` con conversión de tipo y una prueba que vigile que sigue existiendo (I4).
4. **Especiales con caché por semilla** (una lista de decisiones que crece hasta el índice pedido), así `especialDe` sigue siendo pura y O(1) amortizado (I5).
5. **Reutilizar:**
   - `ajustes.tutorialVisto` y `#aviso-toque` tal cual, para el aviso de la primera partida;
   - el componente `#aviso-especial` para los avisos de partida (como dice C25);
   - los paneles sobre la partida en pausa (`flujo.ts`) para «Cómo se juega» desde la pausa;
   - `iconoObjeto` y `DIBUJOS` (`tienda.ts:63-90`) para el corazón compartido (C5) y los dibujos del tutorial.
6. **Español en el HTML estático,** y reescribir solo si el idioma es otro (I12).
7. **Pruebas de maquetación de los cinco tamaños solo en `escritorio`** (I15).

---

## 5. Cambios al plan

Formato pegable. Cada cambio dice a qué tarea afecta.

### 5.1. Cumplimiento de la petición

| Punto de la petición | Tarea | Estado |
|---|---|---|
| Tienda: «Cemento: tienes 3» en las 3 pestañas | C2 | Cubierto |
| Congelador sin imagen | C3 | Cubierto. Causa medida: 24 px de alto (2.6) |
| Ajustes: «Torre Diaria · reglas 3» | C4 | Cubierto (`principal.ts:1153`) |
| Potenciadores a la derecha, uno encima de otro | C10 | Cubierto |
| Reloj: barra que gira hasta la vuelta completa, con sombra | C11 | Cubierto. Lectura V8: avanza por piezas, a saltos suaves. «Una barra que gire» puede entenderse como un giro continuo: a la revisión final |
| «Llega a 25 m para la Ciudad» no se distingue | C9 | Cubierto |
| Tarjetas del inicio más sencillas | C8 | Cubierto |
| Fin: sin «Copiar texto» y sin lo que sobra | C12 | Cubierto |
| Niveles: siempre el círculo; estrellas tras hacer el nivel; objetivo en la pausa | C13, C14 y C15 | Cubierto. Lectura V12: nivel a nivel. «Una vez hecho el nivel el primer nivel» admite «todos, tras el nivel 1»: a la revisión final |
| Niveles a pantalla completa en el ordenador | C16 | Cubierto |
| Niveles sin monedas, solo estrellas | C14 | Cubierto (`mapa.ts:129`, `index.astro:298-301`, `#fin-monedas`) |
| Paneles del reto y de la tienda, centrados | C7 | Cubierto (2.6) |
| Cemento al tocar, revisión de las tres especiales, más aleatorias por altura | C17, C18 y C19 | Cubierto. V14 se queda corto en una de cada 9 piezas (I4). V15, por número de pieza y no por metros, está bien razonado; la primera especial puede llegar a la pieza 21 (2.8). A la revisión final |
| Retos: sin días pasados | C20 y C21 | Cubierto |
| Pieza de la portada bajo el título | C6 | Cubierto (2.6, I10) |
| Vidas que parecen narices de cerdo | C5 | Cubierto |
| Idioma: que se pueda jugar en todos los países | C1 y C27 a C30 | Cubierto, con español, inglés y el día UTC con cuenta atrás |
| Introducción al principio y con cada novedad | C23 a C26 | Cubierto en parte. «Al principio» se lee como «antes de la primera partida» (V21). «Cada vez que aparezca alguna novedad» cubre los elementos del juego, pero no los cambios de esta versión para quien ya juega, que no sabrá por qué el calendario no le deja jugar días pasados (I17) |

### 5.2. Cambios numerados

- **I1. R17 y C1, cambiar.**
  - `locale: "es-ES"` en el `use` general de `playwright.config.ts` desde C1, no en C29 ni por proyecto. Lo heredan los 7 proyectos. `e2e/idioma.spec.ts` usa `test.use({ locale: "en-US" })`.
  - Motivo [medido]: en este equipo, el Chromium de Playwright da `navigator.language = "es"`, el idioma del sistema. En el runner de Ubuntu sería `en-US` [supuesto].
  - Hay que corregir la frase de R17, «el Chromium de Playwright (en-US)»: solo vale para el CI.
  - Requisito: «una prueba de `compilacion.spec.ts` comprueba que `navigator.language` empieza por `es` en los proyectos `escritorio` y `movil`».
- **I2. C24, cambiar la siembra de `e2e/ayudas.ts`.**
  - `preparar` añade un `addInitScript` que, en cada carga y **solo si no existen** ni `torre-diaria:progreso` ni `torre-diaria:resultado` ni `torre-diaria:libre`, escribe `{ version: 3, vistos: VISTOS_DE_PRUEBA }`.
  - `VISTOS_DE_PRUEBA` = «tutorial», los tres «objeto-…» y los tres «seccion-…». **Las especiales no van**, porque `especiales.spec.ts` prueba sus avisos.
  - `sembrarProgreso` añade `VISTOS_DE_PRUEBA` si el progreso sembrado no trae `vistos`.
  - Se puede desactivar con `preparar(page, FECHA, { introduccion: true })`.
  - **No se siembra `ajustes.tutorialVisto`,** porque `libre.spec.ts:150` prueba «Toca para soltar».
  - Cambia el requisito «Las e2e actuales pasan con la siembra por defecto» por «… pasan, salvo `especiales.spec.ts:100`, que pasa a comprobar solo los avisos de especiales de `vistos` (motivo en el commit)».
  - Sigue funcionando [comprobado leyendo]: la migración de la v1 (`progreso.spec.ts:5-35`, su script corre antes y escribe las claves de la v1) y `objetos.spec.ts:99` (borra y recarga: se vuelve a sembrar sin objetos).
  - Se hace en C1 o al empezar F, antes de que el tutorial exista.
- **I3. C24 y V20, aclarar.**
  - `#aviso-toque` («Toca para soltar») se queda como está, ligado a `ajustes.tutorialVisto` y al primer toque (`principal.ts:396`, `:1114-1116`). El tutorial usa su identificador «tutorial» en `vistos`, como dice C23.
  - Hay que corregir V20: «con una pestaña vieja abierta, puede volver a salir el tutorial» no es cierto. La v3 conserva los identificadores de `vistos` (`progreso.ts:144-146`, `:280`), y lo único que pierde es `ajustes.idioma` (`:226-235`).
  - Se añade: «si se vuelve a desplegar la v3, un día con `reglas: 4` muestra la medalla con `UMBRALES[3]` (`diarios.ts:45`) y la imagen con el reparto de la v3».
- **I4. C17, cambiar.**
  - El cemento, y con él lo que tiene debajo, pasa a piedra en el primer paso tras su primer contacto con la torre en que su velocidad lineal sea menor que `UMBRAL_CEMENTO` = 0,15 m/s y la angular menor que 0,15 rad/s, o en su colocada si llega antes. Nunca durante «asentando».
  - Al quedar estática, cuenta como colocada en el paso siguiente.
  - Motivo [medido, 1.455 piezas, días 1 a 30]: con la colocada (V14), la mediana es de 10 pasos, pero el 11,5 % tarda más de 30 y el máximo llega a 84 (1,4 s). Con 0,15, la mediana es de 3, el p90 de 11 y el 5,3 % pasa de 30, porque son piezas que resbalan.
  - Cambia el requisito «*a medir; objetivo ≤ 30 pasos*» por: «en las partidas fijadas de los días 1 a 30, la mediana ≤ 5 pasos y el p90 ≤ 15 entre el primer contacto del cemento y su cementado; se anotan las cifras en `mediciones.md`».
  - **Añadir, sobre planck:** «`findNewContacts` no está en `planck.d.ts`: se llama con una conversión de tipo documentada en `simulacion.ts`, y una prueba de Vitest falla si `typeof mundo.findNewContacts !== "function"`».
  - Coste medido: 9,3 µs, frente a 61-66 µs por paso.
  - Se deshace con poner `UMBRAL_CEMENTO = UMBRAL_QUIETA`. Va a la revisión final como nueva lectura de V14.
- **I5. C18, añadir.**
  - **Caché:** «`especialDe` guarda por semilla la lista de decisiones hasta el índice más alto pedido (como mucho 8 semillas). Vitest: 10.000 llamadas al azar hasta el índice 400 tardan < 50 ms, y dan lo mismo que sin caché». Motivo [medido]: sin caché, 392 llamadas cuestan 48 ms, y `estado()` la pide en cada fotograma (`simulacion.ts:450`).
  - **Valores:** `P` 0,14, `HUECO_MIN` 3 y `HUECO_MAX` 16 se confirman [medido: hueco medio de 8,33 y 45,8 % de tramos irregulares]. Se sube el requisito de «≥ 25 % de tramos con 0 o 2» a **≥ 35 %**, porque 25 % pasaría con un reparto casi fijo.
  - **Zonas:** se añade `e2e/especiales.spec.ts:68`. La búsqueda de una semilla con especiales en 8, 16 y 24 pasa a buscar las primeras dorada, pegajosa y cemento, porque con las reglas 4 esa combinación exacta sale en una de cada 13.000 semillas, más o menos [cálculo].
  - **Para C22:** «anotar en qué pieza sale la primera especial (mediana y máximo; con el plan, 12 y 21 [medido], frente a 8-15 en la v3)».
- **I6. C20 y C21, ampliar las zonas.**
  - Se añaden `e2e/pantallas.spec.ts` (la prueba de `:115`, «jugarlo es su oficial atrasado») y `retos.spec.ts:24` («Jugar el día #3»).
  - `arte.spec.ts:298` y `libre.spec.ts:194` abren `?reto=1.5` y solo miran el aviso. No deberían cambiar, pero se ejecutan.
  - Se añade: «la guarda de `registrarOficial` (`diarios.ts:111`) recibe `diaEmpezada` como hoy (`principal.ts:581`). Con `sePuedeJugar` solo para hoy, el oficial que cruza la medianoche se sigue guardando (`pantallas.spec.ts:177`, sin cambios)».
- **I7. C22, quitar** la frase «Si la simulación jugaba días atrasados, se quitan». `scripts/` no los juega (`grep atrasad scripts/` no da nada).
- **I8. Orden de los bloques, cambiar a 0 → E → A → B → C → D → F → G → H.**
  - E tiene la API interna de planck, el reparto y C22, con vueltas de medición de unos 5 min cada una. Es lo que puede pedir más vueltas o una decisión, y hay que verlo antes.
  - A a D no dependen de E.
  - C11 añade `estado().reloj` sin cambiar resultados, así que no toca las pruebas doradas.
- **I9. C3, cambiar el requisito.**
  - «En `main` falla» se demuestra con la altura: el congelador mide 114×24 frente a los 114×86 del reloj en 320×568, y 150×24 frente a 150×112 en 390×844 [medido].
  - La condición «`border-style` no es `dashed`» se queda, pero no falla en `main`: hoy da `solid` [medido].
- **I10. C6, cambiar «*Hueco en 1280×600 y en 320×568: a medir*»** por las cifras medidas sin el aviso del objetivo: 95, 158, 337, 308 y 131 px en 320×568, 360×640, 390×844, 1280×800 y 1280×600. La pieza mide de 33 a 46 px.
  - Se añade: «se mide también con `#inicio-siguiente` visible (progreso sembrado con una partida jugada); en 320×568 es probable que haga falta bajar el `max-height` del logo».
- **I11. C7, añadir.**
  - «Retos y Tienda dejan de anclarse arriba y abajo (hoy, a 107 px del borde de arriba y a 13 px del de abajo en los cinco tamaños [medido]). Su altura sale del contenido, con `max-height` igual a la zona menos 2 × 0,8rem».
  - «En 320×568 y 360×640, donde no caben, los dos márgenes son iguales (±8 px) y el panel se desplaza por dentro».
- **I12. C28, cambiar.**
  - Los textos fijos de `index.astro` se quedan en español en el HTML. Llevan su clave (`data-t`), y el módulo solo los reescribe si el idioma no es `es`.
  - Una regla de CSS, `html:not([data-idioma]) #juego { visibility: hidden }`, evita que en inglés se vea un instante el inicio en español. El módulo pone `data-idioma` en cuanto elige el idioma.
  - Se añaden dos requisitos:
    - «con `es-ES`, `dist/index.html` sigue teniendo «Jugar» y los `aria-label` de hoy (`compilacion.spec.ts`)»;
    - «con `en-US`, el primer `screenshot` tras `domcontentloaded` no contiene texto en español: el inicio está oculto o ya en inglés (`idioma.spec.ts`)».

    *El instante en español, sin la regla: a medir en C29, comparando `first-contentful-paint` con el momento en que se pone `data-idioma`.*
- **I13. C29, añadir:** «una sola función `aplicarIdioma()` en `principal.ts` repinta los textos fijos y llama a los `pintar*` de la pantalla activa, del lienzo y de los avisos». Así C30 encuentra los olvidos en un único sitio.
- **I14. R8 y C31, cambiar** la base de «93.029 bytes» a **93.339 B** (`dist/` de hoy, compilado tras el último commit de `src/`, medido con `gzip -9`).
  - Se añade una estimación de 105 a 112 KB [supuesto: de 8 a 11 KB de diccionarios con gzip].
  - Se mide en C1 (con los diccionarios casi vacíos), al cerrar G y en C31.
- **I15. Pruebas, cambiar la tabla y añadir una regla.**
  - Duraciones medidas en la tabla: `npm test`, **33 s** en local (465 pruebas; 7,9 s en el CI) y `npm run check`, **37 s** en local (unos 7 s en el CI).
  - Regla nueva: «las pruebas que recorren los cinco tamaños con `setViewportSize` van solo en `escritorio`, salvo que dependan del tacto».
  - Objetivo: `npm run e2e` ≤ 35 min en local y el trozo más largo del CI ≤ 10 min. *A medir en C31 (estimación: de 37 a 39 min sin la regla).* Si no se cumple, se pasa a 4 trozos en el CI, que no cuesta nada con el repositorio público.
- **I16. C23, añadir a la migración:** «el aviso «objeto-X» se lee como visto si `objetos.desbloqueados` ya incluye X (`objetos.ts:34`)». Quien ya usó el reloj en la v3 no necesita que se le explique. Las notas de sección no se marcan (I17).
- **I17. C25, añadir.**
  - La nota de Retos explica el cambio: «Cada reto se juega solo en su día. Los días pasados se pueden ver».
  - Como la migración no marca «seccion-retos», quien ya juega la ve una vez al entrar. Eso cubre «cada vez que aparezca alguna novedad» para el cambio que más le afecta.
  - Requisito: «con un progreso v3 sembrado (`partidas: 5`, sin «seccion-retos» en `vistos`), al abrir Retos se ve la nota con ese texto, y al recargar no» (Playwright).
- **I18. C12, añadir:**
  - «en el Chromium de Playwright, `navigator.share` no existe [medido]: el camino sin compartir es el de siempre en las e2e, y el que tiene compartir se simula con `addInitScript`»;
  - «`libre.spec.ts:190` lee `#tarjeta`, que deja de verse: pasa a leer el texto copiado».
- **I19. C22, añadir:**
  - «`UMBRALES[4]` entra en el mismo commit que `REGLAS = 4`: si falta, `UMBRALES[REGLAS]!.bronce` (`diarios.ts:35`) lanza un error al cargar y el juego no arranca»;
  - prueba de Vitest: «`UMBRALES[REGLAS]` existe y bronce < plata < oro».
- **I20. Bloqueantes tras la revisión final, añadir:** «desplegar poco después de las 00:00 UTC. Si no, el reto de ese día lo juegan unos con las reglas 3 y otros con las 4».
- **I21. Riesgos, corregir** «`principal.ts` (hoy, unas 1.270 líneas)»: son **1.353** [comprobado con `wc -l`].
- **I22. Decisiones para la revisión final, añadir:**
  - **I4:** el cemento se cementa con 0,15 m/s tras el contacto, no en la colocada.
  - **I12:** HTML en español y ocultar hasta elegir el idioma.
  - **I17:** la nota de Retos explica a quien ya juega que no hay días atrasados.
  - **Lecturas abiertas:** V8 (anillo por piezas), V12 (estrellas nivel a nivel), V15 (por pieza, no por metros) y V21 (tutorial antes de la primera partida).

### 5.3. Contradicciones con la realidad (no he editado la estrategia)

1. **R17 frente a este equipo.** El plan dice que Playwright va en `en-US`, pero aquí va en `es`, el idioma del sistema [medido]. Corrección: I1.
2. **V20, «puede volver a salir el tutorial»:** no pasa, porque la v3 conserva `vistos` (`progreso.ts:280`). Corrección: I3.
3. **C3, «`border-style` no es `dashed`… en `main` falla»:** en `main` da `solid` [medido]. Corrección: I9.
4. **C24, «para que las pruebas actuales no cambien»:** `especiales.spec.ts:100` cambia con cualquier siembra de `vistos`. Corrección: I2.
5. **Base de R8 (93.029 B):** hoy son 93.339 B [medido]. Corrección: I14.
6. **Estrategia, fila «CI de Torre Diaria»:** dice «unos 4 min, el trabajo más largo 4 min 7 s». La última ejecución en `main` (`42850915926`, 2026-11-10 16:04, verde) tardó 5 min 6 s, con el trozo 1 en 4 min 46 s [comprobado]. No cambia el coste (repositorio público), pero `documentador` debería poner la cifra de la v4 que mida C31, con la fecha.

---

**Riesgo grave ajeno al alcance:** ninguno.

## Fuentes

- Código, configuración y pruebas del proyecto, citados con `archivo:línea`. planck 1.5.1 en `node_modules/planck/dist/planck.mjs` y `planck.d.ts`.
- CI: `gh run list --limit 8`, `gh run view 42850915926` (trabajos, pasos y registro) y `gh repo view` (visibilidad).
- Mediciones: los scripts `contacto-limpio.mjs`, `umbral.mjs`, `reparto.mjs`, `pantalla.mjs`, `idioma.mjs` y `textos2.mjs`, en el directorio temporal de la sesión. Además, `npx vitest run`, `npx astro check` y `gzip -9` sobre `dist/_astro/`.
