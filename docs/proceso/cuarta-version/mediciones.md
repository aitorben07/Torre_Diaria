# Torre Diaria: cuarta versión. Mediciones

Medido el 2026-11-10 en este equipo (Windows 10, Node 24.18.0), con las reglas 4 ya completas: cemento al apoyarse (C17), reparto por pieza de las especiales (C18), revisión de las tres especiales (C19), `RESPIRO_CAIDA` 5 y `UMBRALES[4]` (C22).

## C17. Cemento al apoyarse

- **Regla:** el cemento pasa a piedra en el primer paso, tras tocar la torre, en que va a menos de `UMBRAL_CEMENTO` = 0,15 m/s y 0,15 rad/s (I4), o en su colocada si llega antes. Si se coloca por tiempo (`ESPERA_MAX`) aún deslizando, espera a frenar (C19).
- **Lo de debajo:** pasa a piedra con el mismo umbral de 0,15 (no con el de «quieta», 0,05). Con 0,05, al congelar el cemento sobre una torre que aún bajaba a 0,06-0,11 m/s, la pieza de debajo saltaba 9,5 mm en un paso, con la búsqueda de contactos, y hasta 24,7 mm sin ella (día 9, cemento en la 24). Con 0,15 y la búsqueda, 0 mm. Lo que va más deprisa queda pendiente y pasa a piedra en cuanto frena, sin soltar otra pieza.
- **Pasos entre el primer contacto y la piedra**, con el cemento del objeto en cada pieza (días 1 a 30, errores de puntería 0, 0,25 y 0,6 m, hasta 30 piezas; 1.950 cementos): **mediana 0, p90 0, p95 0**, máximo 144; 30 de 1.950 (1,5 %) pasan de 30 pasos, y son piezas que resbalan. El objetivo de I4 era mediana ≤ 5 y p90 ≤ 15. Lo comprueba `src/logica/especiales-casos.test.ts`.
- **`findNewContacts`:** existe en planck 1.5.1 pero no en sus tipos; se llama con una conversión y una prueba avisa si desaparece.
- **Coste:** `npm run medir`: 0,069 ms por paso con 10 piezas y 0,066 con 150; cociente 0,96 (límite, 2). Partida de 40 piezas: 480 ms de mediana.

## C18. Reparto de especiales (reglas 4)

- `P` 0,14, `HUECO_MIN` 3 y `HUECO_MAX` 16, como proponía el plan.
- 50 semillas × 400 piezas: huecos de 3 a 16, media entre 7 y 9 y ≥ 35 % de tramos de 8 piezas con 0 o 2 especiales o más (lo comprueba `especiales.test.ts`; impacto midió 8,33 y 45,8 %).
- **Primera especial, días 1 a 30:** mediana en la pieza 13,5, mínimo 8 y máximo 21 (v3: siempre entre la 8 y la 15).
- Las especiales de los días 1 a 30 con las reglas 3 son las mismas que antes (lista fijada en `especiales.test.ts`).

## C22. Duración y medallas (`npm run medir:duracion`, 1 min 15 s)

Con `RESPIRO_CAIDA` 4, el novato daba **59,8 s** de mediana (mínimo 60). Se sube a **5**, como recomendaba la v3.

| Perfil | Duración mediana | Puntos medianos | Especiales por partida | Al tope de 30 min |
|---|---|---|---|---|
| Novato | 65,7 s (60 a 150) | 520 | 1,6 (v3: 1,8) | 0 |
| Medio | 145,6 s (120 a 300) | 2.717,5 | 6,3 (v3: 6,1) | 0 |
| Experto | 257,4 s (240 a 720) | 7.242,5 | 14,4 (v3: 15,6) | 0 |

- **`UMBRALES[4]`**, con la regla de la v2 (redondeando a 50 hacia abajo): bronce = mediana del novato (520) → **500**; plata = mediana del medio (2.717,5) → **2.700**; oro = percentil 25 del experto (6.805, el 8.º de 30) → **6.800**.
- Con ellos: novato con bronce o más el **53 %** de los días, medio con plata o más el **50 %** y experto con oro el **80 %** (objetivo, 50 % o más).
- `UMBRALES[2]` y `[3]` no cambian: los días guardados conservan su medalla.

## C22. Niveles (`npm run medir:niveles`, 31 s)

- La regla de la v2 da otros `p2` y `p3` en cuatro niveles, que se cambian: nivel 4, de 800/900 a **750/800** (con 900 el experto no sacaba 3 estrellas nunca); nivel 7, de 750/1.000 a **800/1.050**; nivel 8, de 750/800 a **750/900**; nivel 9, de 850/900 a **850/950**. Las estrellas ya guardadas no se recalculan.
- Con los nuevos: `umbralesDistintos: 0` y `fallos: []`. El novato gana los niveles 1 a 5 en 9 de 10 o más (el 4, 9 de 10) y el medio cada nivel en 8 de 10 o más (el 9, 8 de 10). Mediana del medio al ganar: 31,9 s.

## C22. Economía (`npm run medir:economia`, 26 s)

Con las reglas 4 el experto gana unas 2.506 monedas al día (v3: 2.428) y **completaba el catálogo el día 6** (requisito: no antes del 7). Se sube el **Oro de 6.300 a 7.000** (la opción más fácil de deshacer: un precio). Con él:

| Requisito | Valor | ¿Cumple? |
|---|---|---|
| Novato: primera compra en ≤ 12 min | 10,3 min | Sí |
| Medio: 3 a 6 temas el día 7 | 3 | Sí (en el borde, como en la v3) |
| Medio: catálogo completo entre los días 10 y 30 | día 13 | Sí |
| Experto: no completa antes del día 7 | día 7 | Sí (en el borde) |
| Con objetos, el medio completa entre los días 10 y 30 | día 15 | Sí |
| Con vídeos, el medio no completa antes del día 10 | día 11 | Sí |
| Una partida mediana del medio da para un reloj | 152 ≥ 120 | Sí |

El novato completa el día 29 (con vídeos, el 20). `scripts/` no simula días atrasados.

## Peso del JavaScript (R8, I14), 2026-11-26

`dist/` compilado tras el bloque G (parte 1, C27), medido con `gzip -9` sobre todos los `.js`: **98.246 B** (base de la v3: 93.339 B; tope: 150 KB). Los diccionarios `textos/es.ts` y `textos/en.ts` miden 1.722 B y 1.542 B con gzip (fuente). Al cerrar el bloque G entero (C28-C30), con todos los textos de la pantalla en los diccionarios, el idioma automático y el selector: **102.168 B** con `gzip -9` (un solo `.js`; +8.829 B sobre la v3, 68 % del tope). Los diccionarios miden ya 4.195 B (`es.ts`) y 4.110 B (`en.ts`) con gzip (fuente, 238 claves cada uno). Los textos de la demostración van aparte (`src/juego/textos-demo.ts`) y no llegan a `dist/` (R14).

## Suite e2e y fotogramas (C31, parcial), 2026-11-26

- `npm run e2e` tras C27: 27 min 14 s (18:32 a 18:59), 290 pasan, 113 se saltan (solo escritorio o solo táctil, I15) y 6 fallan: `csp.spec` y `partida.spec` pulsaban «Copiar» (ya no existe, C12) y `limites.spec` no contaba con el tutorial (con el almacenamiento bloqueado no se puede sembrar). Arreglados y repetidos solos: pasan. Los 2 de rendimiento no corrieron (dependen de los anteriores) y se repitieron aparte.
- Fotogramas (`--project=rendimiento-escritorio --project=rendimiento-movil --no-deps --workers=1`): escritorio, mediana 16,0 ms y p95 19,0 ms (≤ 17,5 y ≤ 25); móvil con CPU ×4, mediana 17,0 ms y p95 31,0 ms (≤ 33; v3: 31 ms). Con la barra lateral y el anillo del reloj.
- Capturas (C31), 2026-11-26: `CAPTURAS=1 npx playwright test e2e/capturas.spec.ts --project=escritorio -g "cuarta versión"` (1,7 min) deja 28 PNG en `docs/proceso/cuarta-version/capturas/`, en 390×844 y 1280×800: inicio, Tienda (Objetos), Ajustes con el idioma, Retos, partida con corazones y el anillo del reloj, fin de libre, de reto y de nivel, mapa, ventana del nivel 4, pausa del nivel y, en inglés, inicio, tutorial y Retos.

## Suite completa tras el bloque G (C31), 2026-11-26

- `npm run e2e`: 23 min 6 s (20:06 a 20:29), 308 pasan, 121 se saltan (solo escritorio, solo táctil o solo un proyecto, I15) y 2 fallan; los 2 de rendimiento no corrieron (dependen de los anteriores). Por debajo del objetivo de 35 min de I15.
  - `tienda.spec.ts:92` («en 320 px el texto de cada pestaña cabe»): buscaba `.pestanas button` y encontraba también los tres botones del idioma de Ajustes, que usaban esa clase. Arreglado en el código: el selector de idioma tiene su clase (`idiomas-botones`) con el mismo aspecto.
  - `compartir.spec.ts:93` (imagen de un nivel): `download.path: canceled` con el equipo cargado; repetida sola, pasa. No se ha tocado.
  - Repetidas tras el arreglo, en escritorio: `compartir.spec.ts:93`, `tienda.spec.ts`, `idioma.spec.ts` y `arte.spec.ts`: 26 pasan.
- Fotogramas (`--project=rendimiento-escritorio --project=rendimiento-movil --no-deps --workers=1`, 1,4 min): escritorio, mediana 16,0 ms y p95 17,0 ms (≤ 17,5 y ≤ 25); móvil con CPU ×4, mediana 17,0 ms y p95 27,0 ms (≤ 33). Pasan.
- Duraciones: `npm test` 28 s (529 pruebas en 39 archivos), `npm run check` 27 s (0 errores), `npm run build` 8,7 s.
- JavaScript de `dist/` con `gzip -9`: 102.168 B (sin cambios tras el arreglo de la clase).
