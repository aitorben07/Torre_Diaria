# Pruebas de la quinta versión (bloque I)

Probado el 2026-12-25 y 26 sobre `95e8b92`. Durante las pruebas entró `63a04f3`, que solo cambia `estado.md`: no hubo que repetir nada. Cifras en [`mediciones.md`](mediciones.md).

## Veredicto: FALLA

Por el requisito de fotogramas de D1 en móvil emulado. Lo demás comprobado cumple.

## Requisitos

| Requisito | Cómo se comprobó | Resultado |
|---|---|---|
| A: sin opciones nuevas todo da lo mismo | `git diff main` de las pruebas (ningún valor dorado editado); 54 partidas de reto, libre y niveles 1 a 10 iguales a las de `main`; `medir:duracion` idéntico | cumple |
| A: determinismo, perfecto con viento, 0,25 «bueno» y 0,55 «normal», plataforma, `guardar()`, especial guardada | `npm test` | cumple |
| A: pantalla igual que `jugar` | `mundos.spec.ts` | cumple |
| B: guardado anterior sin perder nada | Guardados escritos con el código de `main` (vacío, medio con 5, con 10, avanzado), en Vitest y en navegador, escritorio y móvil | cumple |
| B: una v4 guardando en medio no borra `v5` ni repite cobros | Vitest temporal con el código real de `main` | cumple |
| B: `v5` corrupto | Siete formas en Vitest; en navegador, abrir y jugar sin errores | cumple |
| B: funciones abiertas con 5 y 10, Ciudad y Nubes, 365 días ≤ 100 KB | `npm test`; v4 en navegador | cumple |
| C: niveles 1 a 10 idénticos y requisitos de `medir:niveles` | Comparación con `main` y `medir:niveles` de los tres mundos | cumple |
| C: objetivos variados por mundo | `npm test` | cumple |
| C: `medir:niveles` cerca de un minuto | 18, 67 y 80 s | cumple (Nubes, algo larga) |
| D: nivel 11 y 26, flecha, mapa, barra a 320, reto clásico sin guardar | e2e completa; capturas | cumple |
| D: **p95 ≤ 25 ms en escritorio y ≤ 33 en móvil con viento y plataforma** | Seis medidas en móvil, dos en escritorio | **FALLA** en móvil (fallo 1) |
| D2: guardar con botón y tecla G | e2e y recorrido | cumple |
| E: misiones, cofre y logros una vez, con dos pestañas y recargando | e2e, Vitest y recorrido propio con dos pestañas | cumple |
| E: experto separado del clásico, cambio de día en su día | e2e y recorrido con el reloj pasando la medianoche | cumple |
| E: medallas, fin con 3 botones, temas de racha | `medir:experto`, e2e, `npm test`, capturas de partida | cumple |
| E: temas Coral, Aurora, Cometa y Medianoche legibles | Capturas en los niveles 10, 25 y 39, móvil | cumple |
| F: economía y precios sin cambios | `medir:economia`; precios comparados con `main` | cumple |
| G: sin red, versión nueva, sin recargar a media partida, `sw-baja.js`, instalar, manifiesto, CSP | `instalable`, `compilacion` y `csp` en la e2e; vistos `og.png` e icono adaptable | cumple |
| H: apagada, sin interruptor ni petición, nada del servidor en `dist/`, sin otros dominios | `medicion.spec.ts`; revisión de `dist/`; peticiones vigiladas en el recorrido | cumple |
| H: validación del servidor, una petición al día, errores, cuerpo | `npm test` y `medicion.spec.ts` | cumple |
| H: funciona en local sin cuenta (`wrangler pages dev`) | No se repitió | sin comprobar |
| I: `check`, unitarias, tamaño, mediciones | Ver `mediciones.md` | cumple |
| I: suite e2e completa en verde | 571 más 4 de rendimiento | **FALLA** (fallos 1 y 2) |

## Fallos

### 1. Fotogramas en móvil emulado con viento y plataforma (media; incumple D1)

- Pasos: `npx playwright test rendimiento --project=rendimiento-movil --no-deps --workers=1 --repeat-each=6`.
- Esperado: p95 ≤ 33 ms.
- Obtenido: nivel 40, 31, 34, 35, 36, 34 y 37 (1 de 6 dentro); reto experto, 33, 31, 34, 34, 40 y 34 (2 de 6, con una prueba temporal); libre, 29, 30, 30, 29, 32 y 36 (5 de 6).
- Causa probable: equipo de 2 núcleos, con carga del 26 al 44 %, y algo más de dibujo que en la libre (unos 4 ms de diferencia). En escritorio va sobrado (18 ms). Falta medirlo en un móvil real.
- Efecto: `npm run e2e` no queda en verde en este equipo. El CI no mide fotogramas.

### 2. Dos e2e de misiones agotan el tiempo dentro de la suite (menor; intermitente)

- `misiones.spec.ts:61` y `:96`, escritorio, en el trozo 2 de 6: `page.evaluate` sin respuesta hasta los 60 y 120 s.
- Solas pasan: 2 de 2 y, repetidas con dos hilos, 8 de 8 (de 6 a 53 s cada una).
- Causa probable: parones del equipo. En CI no hay reintentos.

### 3. A 320 px el botón de guardar tapa el final de «PERFECTO ×2» (menor)

- Ver `capturas/320x568-es-nivel-viento.png`. El aviso de la primera vez tapa además la plataforma unos segundos. Ya anotado para la revisión final.

## Observaciones

- Los jefes no son los del plan (25: 15 m y 40: 18 m, con 3 vidas): decisión anotada en `estado.md`.
- Los tres hallazgos menores de `revisor` no se han reproducido aquí.

## Sin comprobar

- `wrangler pages dev` con D1 local.
- Instalar en Android o iPhone reales, Safari y Firefox (`e2e:motores` no se ejecutó) y la vista previa del enlace en WhatsApp.
- Fotogramas en un móvil real y el flujo de CI en GitHub.
- La diversión y dificultad de los 30 niveles con personas.

## Limpieza

Sin servidores ni navegadores propios vivos y los puertos 4329 a 4331 libres. Borrados las pruebas temporales y el worktree de `main`. Detuve por su PID un `cat` mío que se quedó esperando entrada. No se cambió código ni pruebas, ni se marcó ninguna casilla (`tareas.md` no tiene).

## Vuelta 1 de correcciones (2026-12-27)

Probado sobre `2410286`. Después entraron `ebea38e` y `166b1e1`, que solo cambian `estado.md`.

### Veredicto de la vuelta: FALLA

Solo por fotogramas: el nivel 40 en móvil emulado da 4 de 6 dentro de 33 ms y el criterio acordado es 5 de 6. Todo lo demás comprobado cumple. El veredicto de la primera vuelta, arriba, queda como registro.

| Requisito | Cómo se comprobó | Resultado |
|---|---|---|
| `check` y unitarias | `npm run check`; `npm test` | cumple (0 errores; 652 de 652) |
| e2e de `escritorio`, `movil` y `demo` | Los 575 casos, en 6 trozos, con una configuración temporal igual a la normal salvo el primer puerto (4359) y `--ignore-lock` | cumple (385 pasan, 190 se saltan por diseño, 0 fallan) |
| La instalación sin conexión rechaza un `/` de otra versión y se completa después | `instalable` y dos pruebas temporales con la v1 ya instalada (`sw.js` nuevo con página vieja y al revés): sigue la v1 y luego se actualiza; sin red abre la nueva | cumple |
| Las misiones vuelven a hoy al corregir un reloj adelantado | `misiones`; prueba temporal sin `visibilitychange` a media partida: la partida se anota en el día futuro y al ir al inicio pasa a hoy, con lo hecho | cumple |
| Cruce de medianoche | Prueba temporal, con y sin `visibilitychange`: la partida cuenta ayer y las misiones de hoy siguen a 0 | cumple |
| «PERFECTO» no queda bajo la barra a 320 px | Posición de cada texto pintado, es y en, 2 y 3 botones, densidad 1 y 2, combos hasta ×10: borde derecho máximo 245,8 px, barra en 250,2; borde izquierdo mínimo 3,9 px | cumple |
| El dibujo se ve como en `95e8b92` | Lienzo de las dos compilaciones con el mismo reloj de fotogramas: libre y niveles 14 y 30, móvil y escritorio, densidad 1, 2 y 3, al ensanchar y estrechar; 120 pares, como mucho 2,4 % de píxeles distintos (texto corrido por la barra) | cumple; vistos a ampliación algunos pares, sin bordes, saltos ni borrosidad |
| Las e2e de misiones aceleradas comprueban lo mismo | Diff: solo se añaden `acelerar` y el cierre de la segunda pestaña ya usada; ninguna comprobación cambia | cumple |
| D1: p95 ≤ 33 ms en móvil emulado (5 de 6) | 6 medidas por partida (`mediciones.md`) | **FALLA** en el nivel 40; libre y experto cumplen |
| D1: p95 ≤ 25 ms en escritorio | Una pasada | cumple |

### Fallos

1. **Fotogramas del nivel 40 en móvil emulado (media; incumple D1).** `npx playwright test rendimiento -g fotogramas --project=rendimiento-movil --no-deps --workers=1 --repeat-each=2`, tres veces. Esperado: 5 de 6 medidas con p95 ≤ 33 ms. Obtenido: 28, 29, 36, 33, 34 y 33 (4 de 6). Repetido solo una vez: 31. Las otras dos partidas cumplen 6 de 6. Causa probable: margen casi nulo en este equipo de 2 núcleos (carga del 30 al 42 %); la medida de 36 tuvo además la mediana en 22 ms, propio de un parón de carga. Falta un móvil real.

### Observaciones

- Con trampas de reloj (adelantar un día, jugar y volver) se pierde lo de las misiones que hubiera antes de adelantar y se puede volver a cobrar el cofre. Visto en el código, no ejecutado; la corrección al recargar ya se comportaba así antes de esta vuelta.

### Sin comprobar

- La orden nueva de `scripts/retencion.sql`, ni con D1 local ni remota.
- `e2e:motores` (Firefox y WebKit), móvil real, instalación en Android o iPhone y el CI.
- El dibujo en movimiento a ojo: se compararon fotogramas sueltos. Temas de piezas distintos del inicial, no comparados.

### Limpieza

Borrados la configuración y las pruebas temporales y el worktree de `95e8b92`. Sin procesos `node` ni navegadores de pruebas vivos y los puertos 4329 a 4359 libres. No se cambió código ni pruebas del proyecto.
