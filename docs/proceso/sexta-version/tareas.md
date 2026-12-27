# Sexta versión: tareas

Petición y decisiones D1 a D7: [`peticion.md`](peticion.md). Aquí no se repiten.

## Objetivo

Retos, niveles y mapa se entienden de un vistazo y casi sin texto. Hay motivos nuevos para volver: Glaciar, ventajas, álbum, regla de la semana y temporada, y el progreso se puede guardar en una copia.

## Fuera de alcance

- Servidor, cuentas, copia en la nube, medición anónima (sigue apagada), pagos y anuncios.
- Cambiar `REGLAS`, el reto diario, los umbrales del experto o los precios actuales.
- Mundo Fábrica, relevos y taller.

## Normas para todos los bloques

- **Sin opciones nuevas, la simulación queda idéntica.** Las pruebas doradas de `simulacion.test.ts` no se editan.
- **Guardado:** lo nuevo va en `torre-diaria:v6` (`Progreso.v6`), con las reglas de `v5`: se escribe v6, v5 y principal, y si algo falla se restauran las anteriores; sin principal, vacío. Una pestaña con la v5 no conoce la clave y no puede borrarla. En la principal solo van las monedas, `niveles` (también 41 a 55), `catalogo.comprados` y el tema y el escenario equipados: la v5 conserva identificadores que no conoce.
- **Texto:** español e inglés, el mínimo. Un símbolo lleva siempre `aria-label`. Sin `style="` ni otros orígenes (CSP).
- **Pruebas de cada bloque:** `npm test`, `npm run check` y solo las e2e que indica, con `npx playwright test <nombres> --project=escritorio --project=movil`. No se lanza la suite completa. Las pruebas que comprobaban lo retirado se cambian o se borran en el mismo bloque.
- Las cifras **«a medir»** se fijan con el script, se copian al código y se anotan en `mediciones.md` de esta carpeta, con la nota de que son de la nube.

### Contenido de `v6`

`mundos` (abiertos por herencia), `derrotas {nivel, seguidas}`, `tiendaVisto`, `cofres` y `semana.premiadas` (listas de los últimos 16), `semana {numero, marca, ultima}`, `equipado {gancho, estela, adorno}`, `temporada {id, contadores}`, `adornos`. Se define entero en 1.1, para no migrar entre bloques.

---

## Bloque 1. Lógica de niveles

Zonas: `src/logica/{progreso,niveles,funciones,logros,medida,misiones,ritmo,simulacion}.ts`, `scripts/{niveles,medir-niveles,economia}.ts`. Depende de: nada.

**1.1 Clave v6.** `CLAVE_V6`, `v6Vacio`, `normalizarV6` y escritura. Si la clave no existe, `mundos` se rellena con los que la regla vieja abría (`niveles[desde − 1] ≥ 1`); si existe, se respeta, y al primer guardado se escribe siempre.
- [ ] Un guardado real de la v5 se lee sin perder nada (prueba con una muestra v5, como `progreso-v4.muestra.ts`).
- [ ] La v5 lee y reescribe un guardado de la v6, y después la v6 conserva v6, `niveles` 41+ y compras (misma muestra).
- [ ] Un fallo al escribir cualquiera de las tres claves deja las tres como estaban.
- [ ] 365 días caben en 100 KB sumando las tres (prueba existente, ampliada).

**1.2 Cero estrellas.** `nivelPasado(p, n)` = existe `niveles[n]`. `registrarNivel` recibe si hubo victoria, y guarda 0. Pasan a mirar `nivelPasado`: `nivelDisponible`, `funcionAbierta`, `siguienteFuncion`, `medida.ts`, el logro `niveles-40` (cuenta solo del 1 al 40, mismo id) y `scripts/economia.ts`. Una derrota no guarda nada.
- [ ] Ganar con 0 estrellas abre el siguiente y da 0 monedas; repetir con 2 paga 2; un peor resultado no baja la marca.
- [ ] Pasar el 5, el 10 y el 25 con 0 abre misiones, guardar pieza y experto.
- [ ] `grep` de `estrellasGuardadas(` seguido de `>= 1`, `> 0` o `=== 0`: ningún uso como «pasado».

**1.3 Tres umbrales.** `p1` en todos los niveles. En los de altura, piezas y altura con piezas, por puntos: `p1 = redondear(min(percentil 25 del medio al ganar, 0,8 · p2))`, a 50 (a 10 si `p2 ≤ 100`). En los de **puntos, combo y perfectos**, por **piezas colocadas** (`estrellasPor: "piezas"`, menos es mejor), porque ahí los puntos premian jugar peor o ya vienen dados: 3 estrellas, mediana del experto + 1; 2, mediana del medio (al menos 1 más); 1, percentil 75 del medio (al menos 2 más). Todo **a medir** con `medir:niveles`, que propone y compara los tres.
- [ ] En los 40 niveles, una victoria posible da 0 estrellas (prueba con una marca que cumple el objetivo sin llegar a `p1`).
- [ ] En 8, 16, 23, 30 y 37, ganar no da por sí solo 2 estrellas.
- [ ] El experto saca 3 estrellas en el 30 % o más de sus intentos, nivel a nivel (10 en Puerto, 20 en los demás).
- [ ] Un guardado con estrellas de la v5 conserva las suyas.

**1.4 Puertas.** Estrellas totales: **Ciudad 15** (de 30), **Nubes 40** (de 75), **Glaciar 75** (de 120); a medir. `mundoAbierto(p, mundo)`: hay estrellas, está en `v6.mundos` o tiene algún nivel del mundo pasado. El primer nivel de un mundo pide el anterior pasado y la puerta abierta. `medir:niveles` añade, sin más partidas, el recuento de estrellas del medio.
- [ ] El medio llega a cada puerta repitiendo 3 niveles o menos en 8 de 10 recorridos; si no, se baja la puerta de 5 en 5.
- [ ] Quien tenía el 10 o el 25 superado en la v5 entra en Ciudad o Nubes con cualquier número de estrellas, también tras guardar y recargar.
- [ ] Con 14 estrellas y el 10 pasado, el 11 está cerrado; con 15, abierto.

**1.5 Dificultad.** Nivel 7: 2 vidas y 1,6 m/s, 16 piezas. Desde el nivel 4, ayuda por derrotas seguidas en el mismo nivel (`v6.derrotas`): con 3, una vida más (máximo 3); con 6, además, velocidad × 0,85, sin caer entre 1,1 y 1,5 m/s si hay plataforma (se usa 1,1). Va en las opciones; ganar la pone a 0. En pantalla, solo el corazón de más.
- [ ] El novato gana el 7 en 4 de 10 o más, sin ayuda (a medir).
- [ ] Con la ayuda máxima, el novato gana cada nivel del 8 al 40 en 3 de 20 o más (a medir). Donde no llegue, se anota el nivel y se baja su velocidad, sin tocar el objetivo.
- [ ] El medio sigue en los mínimos de `medir:niveles`; la tabla `REPARTO` se cumple.

**1.6 Reloj de arena y plataforma.** Con el reloj activo y plataforma, si la velocidad queda entre 1,1 y 1,5 m/s, se usa 1,1. Sin reloj, nada cambia.
- [ ] Prueba con las tres plataformas y ritmos de 0 a 60: ninguna velocidad con reloj en ese tramo.
- [ ] En 10 vaivenes a 1,1 m/s, el punto de cruce se mueve 0,5 m o más.

**1.7 Cofre.** Al entregarlo se apunta el día en `v6.cofres`; un día apuntado no paga otra vez. Lo que llevaban las misiones al adelantar el reloj se sigue perdiendo: guardar varios días no compensa.
- [ ] Cobrar el día D, pasar a D+1, jugar, volver a D y completar: 1 cofre. Cobrar en D+1 adelantado y otra vez cuando llega D+1: 1.
- [ ] Adelantar 30 días y volver no bloquea los cofres de los días siguientes.

**Pruebas:** e2e `niveles mundos misiones progreso`; `npm run medir:niveles` (unos 3 min: lo fijan 20 intentos por nivel).

---

## Bloque 2. Pantallas

Zonas: `src/juego/{retos,mapa,pantallas,principal,inicio,introduccion,iconos}.ts`, `index.astro`, `estilos.css`, `textos/`, `avisos.ts`, `catalogo.ts`. Depende de: 1.

**2.1 Limpieza de textos.** Fuera `siguienteObjetivo`, `desbloqueoPorRacha`, `pintarDesbloqueo` y sus nodos (`inicio-siguiente`, `racha-siguiente`), las notas de Retos, Niveles y Tienda, y `nota-inicio`. Un punto en la tarjeta de la Tienda si algo sin comprar cuesta entre `tiendaVisto` y las monedas; al abrir la Tienda, `tiendaVisto` pasa a ser el precio más alto que se podía pagar. En el fin, una sola línea de novedad (prioridad: logro, cofre, escenario u objeto). Los ids de `AVISOS` retirados se conservan sin mostrarse; «hielo» ocupa el hueco 16, el último.
- [ ] Ni en Inicio, ni en Retos, ni en el fin aparece «te faltan», «puedes comprar» ni «desbloqueo», en los dos idiomas.
- [ ] El punto sale con monedas suficientes, se va al abrir la Tienda y no vuelve con las mismas monedas.

**2.2 Avisos en partida.** Los de viento, plataforma, hielo y guardar: símbolo y 3 palabras como mucho. Todos van bajo el marcador, no sobre la torre.
- [ ] A 320×568 y 390×844, la caja del aviso no corta la plataforma ni la pieza que cuelga.

**2.3 Retos: Hoy, Racha y Metas** (D1).
- *Hoy*, de arriba abajo: llama y número de racha; tarjeta del reto (título, medalla o botón «Jugar», y la cuenta atrás como reloj y tiempo); misiones (icono, barra y «12/40», con un cofre al final de las tres); y dos accesos iguales, Semana y Experto. La Semana se oculta hasta el bloque 5. Experto cerrado: candado y «Nivel 25». Misiones cerradas: candado y «Nivel 5».
- *Racha*: número de días, copos de los congeladores y su compra; camino horizontal de hitos 3, 7, 30, 100 y 365 con el dibujo de lo que dan; calendario y ficha del día elegido, que solo aparece al tocar un día.
- *Metas*: temporada (bloque 5) y logros con icono, barra y premio.
- [ ] «Hoy» tiene 40 palabras visibles o menos y cabe sin desplazarse a 390×844, con todo abierto y con todo cerrado.
- [ ] Desde Inicio se llega a jugar el reto, el experto y a las misiones en 2 toques o menos.
- [ ] Repetir el reto, compartir un día jugado y cambiar de día a medianoche siguen funcionando.
- [ ] A 320 px, en los dos idiomas, ningún texto se corta ni desborda.

**2.4 Ventana y fin de nivel.** Título, objetivo, símbolos de mecánica (manga de viento, bloque con dos flechas, copo) y «Jugar». Si ya se ha pasado (D5), tres filas: 1, 2 y 3 estrellas dibujadas, su requisito («850 puntos» o «En 12 piezas») y marca si está logrado. En el fin, las mismas tres filas en lugar de una sola línea; con 0 estrellas se celebra igual y se ve «Siguiente nivel». Si la puerta siguiente está cerrada, el botón principal es «Mapa».
- [ ] Nivel sin pasar: no hay requisitos ni palabras de mecánica a la vista. Pasado con 0: tres filas, ninguna marcada.
- [ ] Las tres filas están una debajo de otra (cajas comparadas) a 320, 390 y 1280 px.
- [ ] «Con viento» y «Plataforma móvil» solo quedan en `aria-label`.

**2.5 Mapa por mundos.** `mapa.ts` crea solo los niveles de los mundos abiertos y ajusta el sendero y los tramos a esa altura. Encima, en 13 rem, la puerta: banco de nubes de lado a lado que tapa el final del camino, candado y «12/15» con estrella. No es un botón y no hay nada detrás. Al abrirse, las nubes se apartan una vez (1 s; sin animación con efectos reducidos). El contador de arriba pasa a ser estrellas de los mundos visibles.
- [ ] Jugador nuevo: 10 niveles en el DOM y una puerta; con 15 estrellas y el 10 pasado, 25; sin puerta tras el Glaciar.
- [ ] No se puede desplazar más allá de la puerta; el lector de pantalla lee «Ciudad, cerrada: 12 de 15 estrellas».

**2.6 Fondo integrado.** Se quitan todos los dibujos sueltos (`.nube`, `.globo`, `.gaviota`, `.isla`, `.cometa`, `.manga`, `.faro` colocados por porcentaje). Una subida continua en cuatro capas:
1. **Cielo:** degradado por mundo; cada uno empieza con el color exacto en que acaba el de abajo.
2. **Lejos:** silueta de lado a lado, sin contorno y con poco contraste, repetida cada 26 rem (4 filas, un ciclo del zigzag).
3. **Primer plano:** masas con contorno de tinta que **nacen del borde** y llenan el hueco que deja el camino: por la izquierda en las filas donde el nivel está al 76 %, y por la derecha donde está al 24 %, hasta el 45 % del ancho; en las filas centrales, el 12 % como mucho. Las crea `mapa.ts` por fila con `<use>` de un `<symbol>`, 3 variantes por mundo. En escritorio, la misma masa se prolonga hasta el borde de la ventana.
4. **Camino y niveles**, como ahora.

| Mundo | Cielo (abajo a arriba) | Lejos | Primer plano | Hacia el siguiente |
|---|---|---|---|---|
| Puerto | papel, amanecer, tarde | mar y colinas | muelle con barco, casas en ladera, faro sobre su roca, grúa | la ladera acaba en los primeros tejados |
| Ciudad | tarde, rosa, violeta | edificios con ventanas | fachadas, azoteas con depósito, manga de viento sujeta a una azotea | las antenas entran en el banco de nubes |
| Nubes | violeta, azul claro | cúmulos planos | columnas de nube unidas al borde, isla con árbol apoyada en ellas | nubes cada vez más blancas y con hielo |
| Glaciar | azul claro, azul noche | picos nevados | paredes de hielo, cueva, pinos nevados, bandera en la cima | aurora sobre el jefe |

La transición es una franja de 8 rem centrada en el límite, detrás del camino, con el borde ondulado de nubes y el nombre del mundo.
- [ ] Ningún dibujo flota: cada masa del primer plano toca un borde lateral del mapa (caja), y ninguna corta un nivel ni sus estrellas a 320, 390 y 1280 px.
- [ ] En cada límite, los dos cielos tienen el mismo color (valores calculados).
- [ ] El mapa completo tiene 90 nodos SVG de fondo o menos y se abre en 300 ms o menos (mediana de 5, escritorio).
- [ ] Capturas de los 4 mundos y de una puerta, en móvil y escritorio, para la revisión.

**Pruebas:** e2e `retos niveles mundos misiones experto inicio pantallas introduccion idioma arte`.

---

## Bloque 3. Ventajas y álbum

Zonas: `src/logica/{catalogo,simulacion,puntuacion,ritmo,viento,economia}.ts`, `ventajas.ts` (nuevo), `src/juego/{tienda,temas,dibujo,principal,imagen}.ts`, `scripts/economia.ts`. Depende de: 1 y 2.

**3.1 Ventajas** (D3). `ventajasDe(tema, escenario)` da un objeto de números que va en `OpcionesPartida.ventajas`; con el valor de siempre, el campo no se escribe. Se suman la del tema y la del lugar **equipados**, aunque el nivel se dibuje en su mundo.

| Tema | Ventaja | Tema o lugar | Ventaja |
|---|---|---|---|
| Riso | ninguna | Coral | vida cada 4 perfectos, no 5 |
| Madera | rozamiento 0,9, no 0,8 | Aurora | el reloj frena 7 piezas, no 5 |
| Caramelo | un bueno da 10 puntos, no 5 | Cometa | perfecto de 0,19 m |
| Neón | el combo no acelera | Tiza (nuevo) | bueno de 0,40 m, no 0,35 |
| Mármol | tras caer, 7 piezas de respiro, no 5 | Vidriera (nuevo) | 1 moneda cada 5 perfectos |
| Oro | dorada, 15 monedas, no 10 | Volcán (nuevo) | cada 5 m, 70 puntos, no 50 |
| Medianoche | perfecto de 0,175 m, no 0,16 | **Puerto** | 3 monedas por partida libre |
| **Ciudad** | viento un 15 % más flojo | **Nubes** | velocidad máxima 3,2, no 3,4 |
| **Glaciar** | el hielo resbala la mitad | | |

Las monedas extra no pasan por la simulación. En la Tienda, icono y una frase de 6 palabras como mucho.
- [ ] Reto diario, experto y semana: `data-opciones` nunca lleva `ventajas`, con todo equipado.
- [ ] Con Riso y Puerto, `data-opciones` es igual que en la v5; `jugar` con las opciones de pantalla repite una partida con ventajas.
- [ ] Mejor combinación frente a ninguna, medio, 30 partidas: puntos medianos +15 % o menos, monedas al día +15 % o menos (a medir; si se pasa, se recorta la ventaja). Ningún nivel baja más de 2 victorias de 20.

**3.2 Álbum.** Pestaña nueva «Grúa» en la Tienda, con ganchos y estelas; solo cambian el dibujo.

| Tipo | Artículos y precio |
|---|---|
| Temas | Tiza 3.000, Vidriera 11.000, Volcán 14.000 |
| Ganchos | Clásico 0, Ancla 800, Imán 1.600, Mano 2.600, Garra 4.000, Corona 6.000 |
| Estelas | Ninguna 0, Puntos 1.000, Burbujas 2.000, Chispas 3.500, Arcoíris 6.000 |

- [ ] Los precios anteriores no cambian (prueba con la tabla de la v5).
- [ ] Se compra una vez, se equipa y sigue al recargar; lo comprado sobrevive a una pestaña con la v5.
- [ ] Contraste de los tres temas con `PARES_TEXTO` y pruebas de `temas.test.ts`.
- [ ] `medir:economia`, a 120 días: novato, primera compra en 12 min o menos; medio, de 4 a 8 artículos el día 7, los temas de la v5 entre el día 10 y el 30 si solo compra temas, y todo el catálogo entre el 45 y el 90; experto, todo no antes del 21 (a medir; solo se mueven precios nuevos).

**Pruebas:** e2e `tienda objetos arte partida libre compartir`; `npm run medir:economia` (menos de 1 min).

---

## Bloque 4. Glaciar y rendimiento

Zonas: `src/logica/{simulacion,niveles,catalogo,logros}.ts`, `scripts/{generar-niveles,niveles}.ts`, `src/juego/{dibujo,temas,mapa}.ts`, `e2e/rendimiento.spec.ts`. Depende de: 1, 2 y 3.

**4.1 Hielo.** Opción `hielo: { cada, friccion }`: una de cada `cada` piezas, según la semilla, es de hielo; la primera, desde la pieza 3. Rozamiento 0,05 (la mezcla de planck da 0,2 con una pieza normal). Una especial nunca es de hielo; el cemento la fija. Se mide antes de generar niveles: con `cada: 2` y 30 partidas por perfil, las victorias del medio deben bajar 10 puntos o más en un nivel de altura; si no, la pieza que no cae perfecta recibe 0,6 m/s, al tocar, en el sentido del vaivén.
- [ ] Sin la opción, doradas intactas; con ella, repetible con `jugar`.
- [ ] La pieza de hielo se distingue antes de soltarla sin depender del color (brillo y copo).

**4.2 Niveles 41 a 55.** 41 a 43 enseñan el hielo (`cada: 4`, sin otra mecánica); 44 a 49, `cada: 3`; 50 a 55, `cada: 2`. Viento en 47, 51 y 54; plataforma en 49 y 53; las dos y hielo en el jefe, 55 (16 m, 3 vidas). 46 y 50, de respiro. Los propone `generar-niveles.ts --mundo=glaciar`.
- [ ] `medir:niveles -- --mundo=glaciar` sin fallos: requisitos de `fallosDeMundo`, reparto 4 fáciles, 7 medios y 4 difíciles, y el novato gana 41 a 43 en 12 de 20 o más.
- [ ] Con la ayuda de 1.5, el novato gana cada uno en 3 de 20 o más.

**4.3 Lugar y mapa.** Escenario «Glaciar»: 75 m en la libre o racha de 14. Tramo de mapa de 2.6. Logros `estrellas-glaciar` (insignia) y `niveles-55` (250 monedas).
- [ ] Los 15 niveles se ven y se juegan; puerta con 75 estrellas; los logros antiguos no se vuelven a pagar.

**4.4 Nivel 40 lento.** Primero una traza de 20 s del nivel 40 y otra de la libre, con el coste por parte del dibujo, en `mediciones.md`. Se corrige lo que la traza señale. Además, resolución adaptable: en táctil, si la media de 60 fotogramas pasa de 24 ms, el lienzo baja de 1,25 a 1 píxel por píxel CSS hasta el fin de la partida.
- [ ] Móvil emulado, 6 medidas de 20 s de los niveles 40 y 55: p95 de 33 ms o menos en 5 de 6. Se mide también el código de la v5 en la misma sesión de la nube: la mediana nueva no puede ser mayor.
- [ ] Si no se cumple, se anota la causa medida y se deja como pendiente, sin más vueltas.

**Pruebas:** e2e `mundos niveles arte tienda especiales`; medidas de fotogramas aparte, con `--project=rendimiento-movil --no-deps --workers=1`.

---

## Bloque 5. Semana, temporada y copia

Zonas: `semana.ts`, `temporada.ts` y `copia.ts` (nuevos, en `src/logica/`), `src/juego/{retos,flujo,principal,dibujo}.ts`, Ajustes en `index.astro`, `scripts/economia.ts`, `README.md`, `docs/diseno/diseno-juego.md`. Depende de: 1 a 4.

**5.1 Regla de la semana.** Número de semana: `floor((día + 2) / 7)`; cambia el lunes a las 0:00 UTC. Semilla `semana|<fecha del lunes>`, intentos sin límite, modo `reto` (sin objetos ni ventajas) y guardar pieza. Rotan 6 reglas:

| Resto de 6 | Regla | Opciones |
|---|---|---|
| 0 | Viento | fuerza 0,4 |
| 1 | Hielo | `cada: 2` |
| 2 | Plataforma | 0,6 m a 0,3 m/s, primera pieza a 1,5 m/s |
| 3 | Deprisa | primera pieza a 2,0 m/s |
| 4 | Viento y hielo | fuerza 0,25 y `cada: 3` |
| 5 | Una vida | 1 vida |

Paga monedas como la libre y cuenta para misiones y estadísticas. Premio: **300 monedas**, una vez por semana, al llegar a la meta de puntos de su regla (mediana del novato, a 50; a medir con 30 partidas por regla). En Retos: símbolo de la regla, mejor marca y barra hasta la meta. Siempre abierta.
- [ ] El domingo 2026-12-27 y el lunes 28 dan semanas distintas; del lunes al domingo, la misma semilla.
- [ ] No cambian `libre.record`, `libre.alturaRecord`, `diarios`, la racha ni el experto.
- [ ] El premio se cobra una vez, también adelantando y atrasando el reloj; la misma partida no se paga dos veces.

**5.2 Temporada de invierno.** Del 1 de diciembre al último día de febrero (UTC), todos los años; `id` = `invierno-<año de diciembre>`. Los contadores empiezan a 0 cada temporada; lo ganado se queda. Son **adornos**: uno equipado, dibujado al pie de la torre en la libre y en el inicio, sin efecto en la física.

| Adorno | Cómo se gana | Adorno | Cómo se gana |
|---|---|---|---|
| Copo | 1 partida | Pino | 3 cofres |
| Bufanda | 100 piezas | Trineo | 15 m en una partida |
| Farol | 3 retos diarios | Muñeco de nieve | 600 piezas |
| Chocolate | 50 perfectos | Estrella de hielo | 10 retos diarios |

En Metas: los 8 dibujos en rejilla; al tocar uno, su condición o «Usar». Fuera de temporada se ven los ganados, y los demás en gris con «Vuelve en diciembre».
- [ ] Cada adorno se gana justo al llegar a su cifra; el 1 de marzo no se gana nada; el diciembre siguiente se pueden ganar los que falten.
- [ ] El medio consigue los 8 en 10 a 30 días (a medir en `medir:economia`).

**5.3 Copia del progreso.** En Ajustes, «Guardar copia» y «Recuperar copia». Archivo `torre-diaria-AAAA-MM-DD.json`: `{ formato: "torre-diaria", version: 1, fecha, progreso, v5, v6, suma }`, con `suma` CRC-32 del resto, para detectar archivos dañados (no evita trampas). Se comparte como archivo si el navegador puede; si no, se descarga. Al leer: 1 MB como mucho, formato, versión y suma; después pasa por `normalizar`, `normalizarV5` y `normalizarV6`. El permiso de medición y sus contadores no se copian. Antes de sustituir, una ventana compara estrellas, monedas y racha de lo actual y de la copia, con «Sustituir» y «Cancelar» (el foco, en «Cancelar»). Se escriben las tres claves y se recarga.
- [ ] Copia hecha y recuperada en otro contexto del navegador: progreso igual, salvo la medición.
- [ ] Archivo roto, de otra aplicación, con la suma cambiada, de más de 1 MB o de una versión mayor: mensaje corto y nada cambia.
- [ ] Cancelar o un fallo al escribir dejan las tres claves idénticas.
- [ ] Un valor raro dentro de una copia válida se ignora campo a campo y no crea nodos HTML.

**5.4 Cierre.** Economía con semana y temporada (mismos límites de 3.2), README, diseño y créditos de la versión.
- [ ] JavaScript de `dist/` por debajo de 150 KB con `gzip -9` (v5: 113.706 bytes); `dist/` sin archivos de imagen nuevos.

**Pruebas:** e2e `retos progreso inicio idioma csp compilacion`, más `semana` y `copia` (nuevos).

---

## Prueba final (una sola vez)

`npm test` (8 s), `npm run check`, `npm run build` y `npm run e2e:ci` (unos 25 min con 2 hilos). Después, solo se repite lo que falle: `npx playwright test <archivo> -g "<nombre>" --project=<proyecto>`. Los fotogramas son los de 4.4 y no se repiten.

## Impacto y riesgos

- **Datos guardados** (hace falta `analista-impacto`): clave nueva, `0` como «pasado», puertas heredadas y sustitución del progreso al recuperar una copia.
- **Dos versiones abiertas:** una pestaña con la v5 trata el 0 como «sin pasar» (cierra el siguiente, no borra nada), no apunta sus cofres en `v6.cofres` y dibuja Riso en lugar de un tema nuevo.
- **Física:** ventajas, hielo y ayuda tocan `simulacion.ts`; las doradas protegen lo ya jugado.
- **Enlaces `?libre=`:** las dos personas pueden llevar ventajas distintas; la comparación es algo menos justa. Se acepta.
- **Tamaño del cambio en pruebas:** los bloques 2 y 3 obligan a rehacer muchas e2e de textos y mapa.
- Sin servicios externos, coste ni tareas programadas nuevas.

## Decisiones

| Decisión | Motivo |
|---|---|
| Clave aparte `torre-diaria:v6` | Una pestaña con la v5 borraría campos nuevos dentro de `v5` |
| Niveles 41 a 55 y compras, en la principal | La v5 ya los conserva; así estrellas y monedas se guardan juntas |
| Las puertas heredadas se guardan al llegar | Quien superó el 10 pero no jugó el 11 ya tenía acceso; no se deduce después |
| El Glaciar pide puerta a todos | Es nuevo: nadie había entrado |
| Estrellas por piezas también en combo y perfectos | En el 5, ganar ya daba 3 estrellas siempre: no habría un mínimo real |
| Ayuda tras 3 y 6 derrotas | Arregla el atasco del novato sin rebajar 30 niveles ni a los demás |
| Riso sin ventaja; Puerto, solo monedas | El juego inicial sigue idéntico y se cumple D3 |
| Ventajas sin nivel mínimo (el estudio proponía el 40) | D3 las liga a tener el tema o el lugar |
| Copia solo en archivo, no como texto | Puede ocupar decenas de KB: no se copia bien a mano |
| Semana siempre abierta y con intentos sin límite | Menos candados y textos; el premio es único |
| No se guarda lo que llevaban las misiones al mover el reloj | Caso raro; se cierra solo el cobro doble |

**BLOQUEANTE:** ninguno para construir. El despliegue lo hace el coordinador, con la autorización de `peticion.md`. La copia en un servidor queda fuera, como decisión del usuario.
