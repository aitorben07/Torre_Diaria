# Notas de desarrollo para los bloques siguientes

## Hecho: A y B (cdd94cd a b173ab3)

582 pruebas unitarias pasan, 0 errores de tipos, 58 e2e de escritorio pasan. Guardado de 365 días: 80,2 KB.

**Simulación**
- Todas las x van en coordenadas de la plataforma, también `colgada.x`: la pantalla suma `estado().plataforma` a la torre y a la pieza que cuelga.
- `estado()` añade `viento` (con signo; positivo, a la derecha), `punteria`, `plataforma` y `guardada`; el evento `soltada`, `destino`.
- `Partida.guardar()` y `puedeGuardar()`; `Ayuda.tipo` admite `"guardar"`.
- `resultado().indices` puede no ser creciente si se guardó una pieza: no usar `aTramos`.
- **Niveles con plataforma:** las tres variantes tardan 8 s en ir y volver, igual que la pieza a 1,3 m/s. A esa velocidad la fase no cambia y esperar otra vuelta no ayuda: evitarla.

**Guardado**
- `Progreso.v5` vive en `torre-diaria:v5`. Cobrar siempre en un solo `Guardado.cambiar`: marca en `v5`, monedas en la principal.
- «Juega el reto de hoy» no tiene contador: se deduce de `diarios`.
- Redondear la altura del experto a 3 decimales, como `diarios.ts`.
- Nadie escribe aún `primerDia`; al hacerlo cambia la e2e «solo se escribe torre-diaria:progreso».

**Avisos conocidos**
- El inicio ya anuncia «Misiones diarias» y «Guardar pieza»: no publicar la rama antes de D y E.
- En el choque con piezas inclinadas el primer contacto puede superar 1 m/s de lado, con o sin viento.
- Un `v5` corrupto se lee vacío y volvería a pagar los logros (caso aceptado).

## Hecho: C y D (86093b3 en adelante)

**Niveles (`src/logica/niveles.ts`)**
- `MUNDOS`, `mundoDe(numero)`, `nivelesDe(mundo)` y `NIVEL_GUARDAR` (11). `Nivel` lleva `mundo`, `viento?` y `plataforma?`; `mundoCompleto(p, mundo)` pide el mundo.
- Los niveles nuevos salen de `node scripts/generar-niveles.ts --mundo=ciudad|nubes`, que escribe los válidos en un archivo temporal según salen; se eligen y se copian a mano. Cambiar la física o los objetos de la secuencia obliga a repetir `npm run medir:niveles -- --mundo=…` (Ciudad, 93 s; Nubes, 117 s; Puerto, 24 s).
- Los mundos nuevos se miden con 20 intentos y el Puerto con 10. El medio gana entre el 45 y el 55 % de los difíciles (19, 22, 25, 31, 34, 38 y 40), y el novato simulado casi ninguno desde el 14: **para F1**, no suponer que todos los perfiles completan niveles nuevos cada día; las victorias medidas están en la salida de `medir:niveles`.

**Pantalla**
- El botón de guardar sale en cualquier partida con `opciones.guardar`, también en un modo nuevo: **para el reto experto (E)** basta con pasar `guardar: true`; el reloj y el cemento siguen solo en la libre y los niveles. Se anota en `data-ayudas` y funciona con la G.
- La flecha, las rayas de aire y la plataforma salen solas de `estado()`. Para otra partida con plataforma, `empezar` ya llama a `lienzo.ponerSueloMovil(opciones.plataforma !== undefined)`.
- `escenarioALaVista(modo)` decide el escenario de la partida y de su imagen: en los niveles desde el 11, el de su mundo; en lo demás, el equipado. Si el experto lleva uno propio, va ahí.
- Atributos para las pruebas en `#juego`: `data-viento`, `data-punteria` (dónde soltar), `data-desvio` (el de la última soltada), `data-plataforma` y `data-escenario`; en `#lienzo`, `data-flecha` (`derecha,2`). Las ayudas de e2e apuntan a `data-punteria`.

**Avisos**
- `misiones` y `experto` se marcan vistos al anunciarlos, en el fin de su nivel o en la nota del inicio (`#nota-inicio`). **Si E quiere una nota propia en Retos, no puede fiarse de esos dos**: queda un identificador libre hasta el tope de 16.
- `guardar` se marca al explicarlo: en la primera partida con el botón o en la nota del inicio.
- La nota del inicio y el fin de los niveles 5 y 25 ya anuncian «Misiones diarias» y «Reto experto»: no publicar antes de E.

**Rendimiento**
- En móvil emulado el nivel 40 está justo en el límite de 33 ms: en seis medidas seguidas del código final, el p95 dio 31, 31, 33, 34, 34 y 41 (tres dentro y tres fuera). La libre, con el mismo equipo, da 29-33. **Para E y F**: no añadir nada que se pinte en cada fotograma; lo fijo va a una imagen, como `dibujarSueloMovil` y `tiraDeNubes`.

- **Vuelta 1 de correcciones (2026-12-27).** Lo que más pesaba era trazar en cada fotograma las letras de «PERFECTO», las olas y las lomas de nubes, más mezclar el fondo entero. Ahora van en imagen (`imagenTexto`, `crearTira`) y el lienzo del fondo es opaco. p95 en móvil emulado, seis medidas: libre 26, 26, 25, 27, 28, 26; nivel 40, 36, 30, 32, 33, 30, 33; experto 27, 30, 30, 29, 36, 28. Lo que queda es casi fijo: copiar el fondo, entregar el lienzo y componer la página.
- Probado y descartado por no mejorar o ir peor: el lienzo principal opaco y los ojos y cada onda en su propia imagen.

- **Vuelta 2 (2026-12-27): mejora pequeña; el nivel 40 no cumple el criterio de 5 de 6.** Quitado: `getBoundingClientRect` en cada fotograma, el vaivén de «Toca para soltar» y la transición de los botones de objetos. Alternando antes y después, el p95 del nivel 40 pasa de 34, 29, 29, 30, 29, 29 a 32, 29, 29, 27, 28, 29 ms. Medida final (límite 33): libre 27, 26, 26, 28, 25, 26; nivel 40 30, 28, **37**, **39**, 29, 29; experto 28, 30, 27, 25, 31, 29; escritorio 18, 18, 19.
  - El escenario Nubes no parece la causa: con el del Puerto, el pintado baja unos 0,1 ms por fotograma, dentro del ruido.
  - Algunas partidas van lentas enteras (mediana 20-22 ms en vez de 17) sin que el equipo vaya más despacio ni la página trabaje más por fotograma (5,6 ms; las rápidas, 5,2-5,65). No se sabe qué lo provoca; se supone que el trabajo está justo en el límite del ritmo de la pantalla. Alternando, salió en 2 de 10 del nivel 40 y en 0 de 10 del experto; antes de estos cambios también salió en el experto.
  - Coste que queda por fotograma, con CPU ×4 y la traza puesta: 2,3-2,5 ms de pintar el lienzo y 1,4-1,5 ms de código. Descartado: el fondo en un lienzo aparte debajo, que sale más caro.

## Hecho: E y F (76c0f50 en adelante)

**Lógica**
- `premiarPartida(antes, cobrada, dia, partida)` (`premios.ts`) suma misiones, cofre y logros. Va dentro del mismo `Guardado.cambiar` que cobra la partida y solo si la partida es nueva: cualquier modo que cobre debe llamarla ahí.
- Lo hecho en el día cuenta aunque las misiones estén cerradas; el cofre solo se entrega con ellas abiertas. No cuentan las repeticiones. Una partida cuenta en el día en que empezó.
- Los `id` de `LOGROS` no se pueden cambiar: se volverían a pagar. Las estrellas de los mundos no se guardan, se deducen.
- **`primerDia` (para H):** se decide una sola vez, con la primera partida de esta versión. Alguien nuevo, ese día; quien ya jugaba, su primer reto guardado; quien jugaba sin ningún reto, 0 para siempre («no se sabe»): H no debe tratarlo como nuevo.
- Al abrir la página, `corregirDiaMisiones` trae a hoy las misiones y `primerDia` si el reloj estaba adelantado, y se pagan los logros atrasados con una nota en `#nota-inicio`. No se ha usado el identificador de aviso libre.

**Reto experto (`experto.ts`)**
- Umbrales por mecánica, porque las medianas del novato difieren un 41 %. Si cambian la física o `REGLAS`, añadir una entrada a `UMBRALES_EXPERTO` con lo que proponga `npm run medir:experto` (40 s).
- El intento guardado está en `v5.experto[dia]`. Se comparte desde su fin, no desde la ficha de Retos.

**Pantalla**
- Retos: cada parte de `#retos-panel` dice en `data-de` en qué pestañas se ve. `#ficha` es la misma en Hoy y en Calendario. Las pestañas de Retos y de la Tienda comparten `pestanas.ts`. En las e2e, `abrirCalendario`, `sembrarV5` y `leerV5`.
- El fin enseña como mucho dos novedades (`elegirNovedades`); lo que no cabe se paga igual y se ve en Retos o en la Tienda. `data-ganadas` sigue siendo solo lo de la partida, sin cofre ni logros.
- **Para G4:** la nota del inicio puede llevar a la vez funciones nuevas y logros atrasados; no añadirle otra cosa.
- Nada nuevo se pinta en cada fotograma.

**Economía**
- `simular` usa un `Progreso` real y las funciones del juego. El novato simulado se queda en el nivel 7 (0 de 10 victorias) y no abre el experto. Por logros atrasados se cobran entre 300 y 1.500 monedas en los casos simulados; el tope es 2.100.
- `medir:niveles` y `medir:experto` juegan en dos hilos (`scripts/reparto.ts`). En este equipo, de 2 núcleos: Ciudad 70 s (antes 87), Nubes 81 (antes 118), Puerto 18, experto 39.

## Hecho: G y H (266b321 en adelante)

**Imágenes y metadatos**
- `node scripts/generar-imagenes.ts` dibuja los cinco PNG de `public/` desde `logo.ts`; se ejecuta a mano si cambia el logo. La única dirección fija es `imagenEnlace`, en `index.astro`.

**Service worker**
- `scripts/service-worker.ts` escribe `dist/sw.js` (plantilla: `scripts/sw.js`) y `<meta name="version-web">`, solo en la compilación normal. Guarda `/` y `_astro/`; los iconos, el manifiesto y `/api/` no pasan por él.
- Al activarse conserva su copia y la de la versión anterior, para las páginas viejas abiertas. En la primera visita la página aún no pasa por el service worker (sin `clients.claim()`), pero ya tiene cargado lo que necesita.
- `src/juego/instalacion.ts` recarga solo si la versión activada no es la de la página, con el inicio a la vista, sin nota del inicio y una vez por versión (`torre-diaria:recarga`, en `sessionStorage`).
- Todas las e2e van con `serviceWorkers: "block"`; `instalable` y una de `csp` lo permiten y usan `e2e/servidor.ts`, que imita a Pages (cabeceras, y la página con un 200 en lo que no existe). La «otra versión» es una copia de `dist/` con otro JavaScript, no una segunda compilación de Astro.

**Medición: apagada y sin publicar**
- `MEDICION_ACTIVA` (`src/juego/medicion.ts`) solo es cierta con `astro build --mode medicion`, la compilación de `medicion.spec.ts` (`dist-medicion/`, puerto 4331, tercer servidor de Playwright). En `dist/` no queda ni el interruptor ni la petición.
- Qué se envía, en `src/logica/medida.ts`. Usa `primerDiaDe` (`premios.ts`): si da 0, no se envía. En alguien nuevo fija `primerDia` al empezar la partida.
- Las derrotas solo se cuentan con permiso.
- Probado en local el 2026-12-25 con wrangler 4.177.0 y D1 local: 204 y suma lo válido; 405, 403, 400 y 413 en lo demás.

**Para activar la medición más adelante** (con la aprobación del usuario y las dudas de `impacto.md` resueltas)
1. `npx wrangler pages download config torre-diaria` en una carpeta aparte y comparar con `medicion/wrangler.jsonc`: una vez en la raíz, manda sobre el panel.
2. `npx wrangler d1 create torre-diaria-medidas`.
3. Copiar `medicion/functions/`, `medicion/migraciones/` y `medicion/wrangler.jsonc` a la raíz, y `medicion/_routes.json` a `public/`. Poner el identificador de la base en `wrangler.jsonc`.
4. `npx wrangler d1 execute torre-diaria-medidas --remote --file=migraciones/0001.sql`.
5. Poner `MEDICION_ACTIVA` en `true`. Así aparecen el interruptor y el nuevo texto de privacidad.
6. Ajustar las pruebas que exigen lo contrario: la última de `medicion/medida.test.ts`, la de `compilacion.spec.ts`, la primera de `medicion.spec.ts` y la de `inicio.spec.ts` sobre la privacidad y los interruptores. Las demás e2e deben responder 204 a `/api/medida`.
7. Compilar, desplegar y comprobar que `/api/medida` responde 204, que `/` no invoca Functions y que una vista previa no escribe en la base.
8. Para apagarla: `MEDICION_ACTIVA` en `false` y desplegar sin `functions/` ni `_routes.json`.

Consulta: `scripts/retencion.sql`, con la orden de su cabecera (`--command`; con `--remote --file` no salen las filas). Probada solo con D1 local: comprobarla en la base remota al activar la medición.
