# Pruebas de cuarta-version (probador, 2026-11-26)

Commit probado: 902df0d (rama `cuarta-version`, sin cambios durante la prueba). C32 (documentación) no evaluado.

## Veredicto: FALLA (solo por una intermitencia; ningún requisito falla de forma estable)

Hay un fallo intermitente en la suite completa (`compartir.spec.ts:147`, C12). Ningún fallo bloqueante. Todos los requisitos C1-C31 comprobados salvo lo de «Sin comprobar».

## Cifras

| Comprobación | Resultado |
|---|---|
| `npm test` | 39 archivos, 529 pruebas, todas pasan (29,6 s) |
| `npm run check` | 0 errores, 0 avisos, 3 hints |
| `npm run build` | correcto (1,6 s) |
| `npm run e2e` (433 tests, 2 hilos) | 309 pasan, 1 falla, 121 omitidos (por proyecto), 2 no corridos (rendimiento, por depender del fallo) — 22,0 min |
| `compartir.spec.ts` escritorio+móvil, `--repeat-each=5 --workers=1` | 115 pasan, 0 fallan (el test del fallo pasó 5/5 en escritorio) |
| Rendimiento, `--no-deps --workers=1` | escritorio mediana 16,0 / p95 17,0 ms (límite 17,5/25); móvil mediana 17,0 / p95 27,0 ms (límite 33): pasan |
| JS de `dist/` con gzip -9 | 102.113 B concatenado (≤ 150 KB, R8) |
| `dist/` | sin «Copiar texto», sin `style="` en index.html, sin PNG/JPG/MP3 |
| R2 | solo `simulacion.ts` (y sus pruebas) importa planck; `idioma.ts` sin navigator/window/Date |

## Requisitos

| Requisito | Cómo se comprobó | Resultado |
|---|---|---|
| C1-C4, C6-C9 (textos, tienda, congelador, versión, portada, paneles, tarjetas, próximo desbloqueo) | Vitest y e2e de la suite completa (tienda, inicio, pantalla, marcador) | Cumplen |
| C5 corazones | e2e marcador/pantallas en la suite | Cumple. La captura «HUD con 1 vida» no existe como archivo aparte (ver observaciones) |
| C10-C11 barra lateral y anillo del reloj | e2e objetos/csp/partida; capturas `*-partida-anillo.png` revisadas | Cumplen |
| C12 fin con lo esencial | Suite + prueba propia temporal en escritorio y móvil: libre, reto oficial y nivel muestran Otra vez/Partida libre/Siguiente nivel, Inicio/Mapa y Compartir (3) más «Descargar imagen» sin `navigator.share`; `#tarjeta` no visible; `dist/` sin «Copiar texto» | Cumple con la lectura del desarrollador (Descargar no cuenta). Ver observación 2. Intermitencia en `compartir.spec.ts:147`, ver Fallos |
| C13-C16 niveles desde el círculo, sin monedas, pausa con objetivo, mapa completo en escritorio | Suite (niveles.spec) + prueba propia: en el mapa no hay «Jugar nivel» y el nivel 1 se juega con círculo y «Jugar» | Cumplen |
| C17-C19 cemento, reparto, casos de especiales | Vitest (especiales-casos, simulacion, especiales) y especiales.spec | Cumplen |
| C20-C21 reto solo de hoy, cuenta atrás | Vitest y retos.spec/progreso.spec | Cumplen |
| C22 reglas 4 y mediciones | Vitest de umbrales; no reejecuté `medir:*` (ver Sin comprobar) | Sin comprobar las cifras de medición; Vitest pasa |
| C23-C26 avisos, tutorial, Ajustes | introduccion.spec en la suite + prueba propia: primer «Jugar» sin progreso va a `tutorial`, Escape empieza la partida y guarda «tutorial» en `vistos` | Cumplen |
| C25 reto oficial solo con avisos de especiales | especiales.spec (suite, pasa) | Cumple |
| C27-C30 idioma | Vitest + idioma.spec (suite) + pruebas propias: `fr-FR` sale en inglés (`<html lang="en">`, «Play»), el selector pone Español, persiste tras recargar y se guarda `ajustes.idioma = "es"`; `ca-ES` sale en español | Cumplen |
| C31 suite, JS, fotogramas, capturas | Ver cifras; 28 capturas existen en `capturas/` | Cumple (suite con 1 intermitencia) |
| R6, R11, R14 | csp.spec y búsquedas en `dist/` | Cumplen |

## Fallos

1. **Intermitente, menor.** `e2e/compartir.spec.ts:147` (C12, imagen PNG de un resultado fijado, escritorio). Falló una vez en la suite completa: `Error: download.path: canceled` en `descargarCon` (`compartir.spec.ts:48`). Pasos: `npm run e2e` con 2 hilos. Esperado: la descarga termina y el PNG tiene 1080×1350. Obtenido: la descarga se cancela. Repetido solo (`--repeat-each=5 --workers=1`, escritorio y móvil): 5/5 pasan. Causa probable: la misma que el `compartir.spec.ts:93` que ya conocía el desarrollador, descarga cancelada de Playwright con el equipo cargado (con otra prueba a la vez). Es la segunda prueba de descargas que cae de forma distinta entre tandas: conviene fijar la espera de la descarga o ejecutar este archivo con un hilo. No muestra un fallo de producto en las 5 repeticiones.

No hay otros fallos. Como la intermitencia dejó sin ejecutar los dos proyectos de rendimiento en `npm run e2e` (dependen del resto), los corrí aparte como pedía el encargo.

## Hallazgo conocido: «Récord» tapado por el reloj en móvil

En `movil-partida-anillo.png` la rótulo de la línea de récord (dibujada en el lienzo, a la derecha) queda tapado por el botón del reloj cuando el récord coincide con esa altura. **No incumple ningún requisito**: C10 pide que la barra no se cruce con la pieza que cuelga, el combo, la meta del nivel ni el aviso de especial, y no nombra la línea de récord; C28 solo exige que «Récord» sea texto traducible. Es una observación estética menor (solo ocurre cuando la línea de récord pasa a la altura de la barra) y se anota para la revisión final.

## Observaciones (no obligan a otra vuelta)

1. El rótulo «Récord» tapado, arriba.
2. El nivel ganado enseña 4 botones visibles en un navegador sin `navigator.share` (Siguiente nivel, Mapa, Compartir, Descargar imagen). C12 dice «nivel ganado: ≤ 3» sin exceptuar «Descargar imagen», pero lo dice expresamente solo para libre. El desarrollador lo documentó (estado.md) como decisión. Si se lee de forma estricta, sería un incumplimiento menor.
3. C5 pedía capturas del HUD con 3 y con 1 vida; solo hay una captura con 3 corazones (`*-partida-anillo.png`), no una con 1 vida.
4. `npm run e2e` tarda 22 min, dentro del límite de 35.

## Sin comprobar

- Cifras de `npm run medir:duracion`, `medir:niveles`, `medir:economia` y `medir` (C22): no las reejecuté; me basé en `mediciones.md` y en las pruebas Vitest, que pasan.
- Lectura del inglés por una persona, el tutorial entendido por jugadores y fotogramas en móvil real: no automatizable (el propio plan lo reserva a la revisión final).
- Firefox y WebKit (`e2e:motores`), no pedidos.

## Limpieza

Los servidores y navegadores los arrancó y cerró Playwright. Al acabar no hay procesos de pruebas míos y los puertos 4329 y 4330 no tienen escuchas (solo conexiones en TIME_WAIT). El archivo temporal `e2e/zz-prueba-temporal.spec.ts` se borró. No toqué código de la aplicación.

## Vuelta 2 (commits b07a5d9, b3e09e9, 49e5f8a)

**Veredicto: APROBADO** (los cinco arreglos comprobados; sin fallos).

| Arreglo | Cómo se comprobó | Resultado |
|---|---|---|
| C11 anillo al 100 % con la 5.ª pieza cayendo y oculto al colgar la 6.ª | e2e/objetos.spec.ts, escritorio y móvil | Pasa |
| C25/C26 un aviso no pisa a otro ni se marca visto sin mostrarse | e2e/introduccion.spec.ts, escritorio y móvil. Mutación local: quité las dos guardas `avisoVisible()` de principal.ts y la prueba nueva (línea 148) falló en escritorio (el aviso del cemento pisa al del reloj); restaurado con `git checkout` | Pasa; la prueba detecta el fallo anterior |
| Tutorial que cruza medianoche UTC | flujo.test.ts dentro de `npm test` | Pasa |
| «Jugar otra vez (no cuenta)» tras medianoche | e2e/retos.spec.ts, escritorio y móvil | Pasa |
| Captura con 1 vida | Vista de movil-partida-1-vida.png: un corazón lleno y dos vacíos | Correcta |

Cifras: `npm test` 531/531 (39 archivos); `npm run check` 0 errores, 0 avisos, 3 hints; `npm run build` correcto. E2E (objetos, introduccion, retos, especiales, idioma, limites; escritorio y móvil): 95 pasan, 23 omitidas por proyecto (pruebas solo de un proyecto), 0 fallan, 7,2 min.

Observación (menor, ya anotada): en la captura móvil el rótulo «Récord» queda tapado por el botón del reloj. No afecta a ningún requisito de esta vuelta.

No repetido: suite e2e completa, proyectos demo, rendimiento, firefox y webkit.

Limpieza: no quedan procesos ni puertos míos; las e2e usan el servidor de Playwright, que se cierra solo. Rama en 49e5f8a al empezar; el árbol quedó limpio tras restaurar la mutación.

## Vuelta 3 (commit 8ceffb6, retoques del fin, y suite e2e completa)

**Veredicto: APROBADO** (los tres requisitos comprobados en Chromium; sin fallos).

| Requisito | Cómo se comprobó | Resultado |
|---|---|---|
| 1. Fin con 3 botones como mucho («Usar» no cuenta); nunca «Compartir» y «Descargar imagen» a la vez; con sinPermiso la sustituye y conserva el foco; en el siguiente fin vuelve «Compartir» | e2e completa (compartir.spec, pantalla.spec, pantallas.spec, libre.spec). Además, fines reales en un archivo temporal, en español e inglés y en los cinco tamaños: libre, reto, nivel ganado y nivel perdido, antes y después del sinPermiso activando «Compartir» con el teclado. En reto y nivel (ganado y perdido), siguiente fin jugado de verdad; el de la libre lo cubre compartir.spec (escritorio) | Pasa: 3 botones en todos, foco en «Descargar imagen», tras descargar el foco vuelve al principal y en el siguiente fin sale «Compartir» |
| 2. Ningún texto de botón del fin cortado (es y en; 320×568, 360×640, 390×844, 768×1024, 1280×800) | pantalla.spec y los fines reales de arriba (sin recorte ni desplazamiento horizontal o vertical del panel). Mutación local: quité `min-width: max-content` de `#fin .acciones button` | Pasa. Sin el arreglo fallan las dos pruebas: es-ES, «Compartir» cortado 2 px en 1280×800; en-US, panel con 21 px de desplazamiento horizontal en 768×1024. La prueba en inglés sí detecta el fallo |
| 3. El rótulo «Récord»/«Best» no se cruza con la barra lateral ni con las marcas de metros | marcador.spec en es-ES y en-US, cinco tamaños; capturas propias en 320×568 y 390×844 con el récord a la altura de la barra (español) | Pasa |

Cifras:

- `npm run check`: 0 errores, 0 avisos, 3 hints (126 archivos).
- `npm test`: 531/531 en 39 archivos (51,33 s).
- `npm run e2e` completo, una vez, 2 hilos, sin otra tanda de Playwright a la vez: 445 pruebas, 320 pasan, 125 omitidas, 0 fallan, 22,7 min. No hizo falta repetir ninguna.
- Fotogramas: escritorio mediana 16,0 ms y p95 18,0 ms; móvil con CPU ×4 mediana 18,0 ms y p95 29,0 ms.

Observación (menor, no es de estos tres requisitos): en 320×568, la libre con récord nuevo y objeto nuevo deja bajo el panel 85 px con «Compartir» y 31 px con «Descargar imagen» (en inglés, 118 y 64), y en la captura en español la torre queda tapada. Solo ocurre en esa pantalla tan baja.

Sin comprobar: el `NotAllowedError` real de Safari (se simula); Firefox y WebKit (`e2e:motores`, no pedidos); un móvil real (los fines propios se midieron en Chromium de escritorio cambiando el tamaño de la ventana).

Durante la tanda, otra sesión hizo el commit 5b55929, que solo toca README.md, docs/diseno y estado.md; el código probado es el de 8ceffb6. Limpieza: CSS restaurado con `git checkout -- src/estilos.css`, archivo temporal `e2e/zz-probador-temporal.spec.ts` borrado, y sin procesos de pruebas ni escuchas en 4329 y 4330.

## Arreglo del CI (commit 2c3b53e, vía corta)

- **Veredicto:** APROBADO.

| Requisito | Cómo se comprobó | Resultado |
|---|---|---|
| 1. El fin de nivel no se desplaza a lo ancho durante las estrellas (320×568, 360×640, 390×844, 768×1024, 1280×800; es y en) | Prueba temporal: animación recorrida de 10 en 10 ms y vigilancia por fotograma de la animación real; escritorio y móvil. Sin la regla nueva (anulada en la página) salen 21 px en 768×1024 y 1280×800 | Pasa: 0 px |
| 2. `overflow-x: clip` no estropea nada | Capturas a 500, 900, 1250 ms y al acabar (ganado con 3 estrellas) y al acabar (perdido); posiciones en reposo idénticas con y sin la regla. Revisada una muestra de las capturas | Pasa |
| 3. Pruebas C10 y de pantalla | Diff: C10 solo añade la espera; pantalla comprueba además el primer fotograma y mide igual con las animaciones acabadas | Pasa |

Cifras: `pantalla.spec.ts` 19 pasan y 11 omitidas; `objetos.spec.ts` 19 pasan y 11 omitidas (escritorio y móvil, 1 hilo); propias 8/8. No se repitieron `npm test`, `check` ni la suite completa (la pasa el CI). Sin comprobar: Firefox, WebKit y un móvil real. Prueba temporal borrada; sin escuchas en 4329 y 4330.
