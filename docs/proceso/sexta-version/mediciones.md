# Sexta versión: mediciones

Todas las cifras son de la nube (4 núcleos, Node 22). Las de estrellas y victorias son de simulación, sin tiempo real: no dependen del equipo. Los tiempos sí, y no se comparan con los del equipo del usuario.

## Bloque 1. Niveles

Cifras finales, con el nivel 7 de 1.5.

### 1.3 Umbrales de estrellas

`npm run medir:niveles -- --hilos=3`: 10 intentos por perfil en el Puerto, 20 en los demás; unos 45 s. Los umbrales de la tabla son los que propone el script (0 distintos, 0 fallos).

- **Una estrella:** en los 40 niveles hay una victoria posible con 0 estrellas (prueba en `niveles.test.ts`).
- **Tres estrellas del experto:** 10 de 10 en cada nivel del Puerto y 20 de 20 en los demás (mínimo pedido, 30 %).
- **Nivel 2:** `p2` pasa de 50 a 70. Con 50, `p1` quedaba en 40 y cuatro piezas mal puestas ya los dan: cualquier victoria habría tenido una estrella.

### 1.4 Puertas de los mundos

Diez recorridos del medio, con los mismos intentos de la tabla: pasa los niveles en orden, con las estrellas de su primera victoria, y repite los de menos estrellas si no le llegan.

| Puerta | Pide | Estrellas con las que llega | Partidas repetidas |
|---|---|---|---|
| Ciudad (tras el 10) | 15 de 30 | 24 a 28 | 0 en los 10 |
| Nubes (tras el 25) | 30 de 75 | 52 a 64 | 0 en los 10 |
| Glaciar (tras el 40) | 75 de 120 | 84 a 99 | 0 en los 10 |

Requisito: 3 niveles repetidos o menos en 8 de 10. No hace falta bajar ninguna. La del Glaciar está en `scripts/niveles.ts` (`PUERTA_GLACIAR`) hasta que exista el mundo.

Economía con las puertas y el 0 (J13): sin cambios de fondo respecto a la v5 y sin fallos.

**El novato, fuera del requisito:** puede quedarse parado en las puertas (6 carreras simuladas de 250 partidas, con la ayuda de 1.5). Llega a la Ciudad con 13 a 19 estrellas y la abre con 5 repeticiones como mucho. A las Nubes llega con 31 a 40: con 40, repitiendo los niveles menos jugados, dos carreras necesitan 37 y 70 partidas y otras dos no la abren en más de 90. Por eso la puerta de las Nubes pasa de 40, las del plan, a 30: con ella entran todas sin repetir.

### 1.5 Dificultad

**Nivel 7: 3 vidas y 1,4 m/s, no 2 y 1,6.** El novato, 20 intentos:

| Vidas | 1,2 m/s | 1,3 | 1,4 | 1,5 | 1,6 |
|---|---|---|---|---|---|
| 2 | 7 | 6 | 5 | 3 | 0 |
| 3 | 16 | 13 | **13** | 7 | 8 |

Con 2 vidas no llega a 4 de 10 ni a 1,2 m/s. En la medida normal (10 intentos): novato 7, medio 10, experto 10.

**Ayuda por derrotas.** Con 6 seguidas, la del plan (velocidad × 0,85) solo dejaba al novato en 3 de 20 o más en 12 de los 33 niveles del 8 al 40. Bajar la velocidad del nivel para todos haría fáciles los medios y rompería `REPARTO`. Se cambia solo la ayuda, en dos ajustes: la primera pieza va a 0,7 m/s como mucho y el viento, a la mitad. Pasan 29 de 33.

| Nivel | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Novato con ayuda, de 20 | 20 | 17 | 15 | 20 | 20 | 20 | 15 | 14 | 19 | 18 | 16 |

| Nivel | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Novato con ayuda, de 20 | 10 | 13 | 5 | 10 | 6 | 9 | **1** | 20 | 20 | 20 | 10 |

| Nivel | 30 | 31 | 32 | 33 | 34 | 35 | 36 | 37 | 38 | 39 | 40 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Novato con ayuda, de 20 | 6 | 14 | 4 | 5 | 3 | 9 | 5 | 5 | **0** | **1** | **1** |

**No cumplido: niveles 25 (1 de 20), 38 (0), 39 (1) y 40 (1).** Son dos jefes, uno con dos mecánicas y otro con tope de piezas. Más lento no basta (el 40, 0 de 20 también a 0,8 m/s); haría falta tocar el objetivo. Están en `SIN_LLEGAR` (`scripts/niveles.ts`): `medir:niveles` falla si se suma otro.

El medio cumple sus mínimos en los 40 y `REPARTO` sigue igual (Ciudad 6, 6 y 3; Nubes 4, 7 y 4).

**Economía** (`medir:economia`, sin fallos): con la ayuda, el novato pasa 29 niveles en 45 días (antes, 6) y abre el reto experto el día 43 (antes, nunca).

| Perfil | 1.ª compra (min) | Artículos el día 7 | Catálogo (día) | Monedas al día |
|---|---|---|---|---|
| Novato | 6,7 | 2 | 44 | 554 |
| Medio | 3,2 | 4 | 20 | 1.269 |
| Experto | 4,5 | 5 | 10 | 2.661 |

### 1.6 Reloj de arena con plataforma

Con el reloj, ninguna velocidad queda entre 1,1 y 1,5 m/s (ritmos de 0 a 60, tres plataformas). En 10 vaivenes a 1,1 m/s, el cruce se mueve más de 0,5 m con las tres; a 1,3 m/s, menos de 0,1 m. Las doradas no cambian.

## Bloque 2: pantallas y mapa

Medido en la nube: los tiempos no se comparan con los del equipo del usuario.

| Requisito | Límite | Medida |
|---|---|---|
| Palabras visibles en Hoy, a 390 × 844 (por empezar, a medias y jugado; en inglés) | 40 | 23, 27 y 32; 25 |
| Alto de Hoy a 390 × 844, sin desplazar | 844 px | de 423 a 668 px |
| Nodos SVG del fondo del mapa completo (3 mundos), con los dibujos que repite | 90 | 90 |
| Abrir el mapa completo en escritorio, mediana de 5 | 300 ms | 28 ms (de 22 a 34) |

Los 90 nodos son 29 de los tramos y las masas, 8 del pie y 53 de los dibujos (`DibujosMapa.astro`): **un mundo más pasa del límite** (unos 10 nodos en el mapa, más sus dibujos).

## Bloque 3: ventajas y álbum

Medido en la nube. Las cifras de juego salen de partidas simuladas y no dependen del equipo; los tiempos, sí.

### 3.1 Ventajas

`npm run medir:ventajas`: jugador medio, 30 partidas libres por combinación (13 temas × 3 lugares), frente a Riso sin ventaja de lugar (3.057,5 puntos medianos y 1.282 monedas al día).

| Requisito | Límite | Peor caso |
|---|---|---|
| Puntos medianos | +15 % | +14,96 % (Cometa, con los tres lugares) |
| Monedas al día | +15 % | +6,2 % (Oro y Puerto) |
| Victorias que pierde un nivel | 2 de 20 | ninguno, tras el repaso |

**Recortadas.** El Cometa da el perfecto a 0,172 m, no a 0,19 (subía los puntos un 29,8 %), y Medianoche a 0,165, no a 0,175 (9 %; ahora, 2,8 %). El Cometa queda pegado al límite con las 30 partidas del requisito; con 150 sube un 14,2 % y con 400, un 12,1 %.

**Niveles.** Con 20 intentos, Madera y Neón parecían perder 3 o 4 victorias en los niveles 18, 22, 25, 37 y 40. Es azar: con 300 intentos, ninguno pierde más de 0,4 de cada 20. Por eso la medida repasa con 300 los que bajan.

### J12: monedas del Puerto

Monedas por minuto (30 partidas) al jugar normal y al dejarse caer con unas piezas justas. Entre paréntesis, sin las 3 monedas del Puerto. Con el premio desde 30 piezas:

| Perfil | Normal | 10 piezas | 15 | 25 | 30 |
|---|---|---|---|---|---|
| Novato | 45,5 (45,2) | 40,7 | **46,4** (46,4) | 45,4 | 45,4 (45,2) |
| Medio | 64,7 (63,6) | 54,3 | **66,5** (66,5) | **69,2** (69,2) | **69,2** (67,1) |
| Experto | 85,9 (85,2) | 54,4 | 66,6 | 71,9 | 74,7 (72,5) |

**No cumplido: perder adrede paga más que jugar normal al medio (hasta un 7 %) y, con 15 piezas, al novato (2 %).** No viene del Puerto: sin él también pasa, por el pago de los hitos y las primeras piezas. Con el premio desde 10 piezas, el Puerto lo empeoraba (medio, 15 piezas: 70,9 frente a 64,7; novato, 50,2 frente a 47,9), así que **sube a 30**. Ningún umbral lo arregla: habría que tocar lo que paga cada partida, fuera de este bloque. No cuenta lo que se tarda en volver a empezar: con 3 s por partida, al novato deja de compensarle y al medio le queda hasta un 6 %. `medir:economia` sale con código 1 por esto.

### 3.2 Álbum

`npm run medir:economia`, a 120 días, con los precios del plan sin mover ninguno:

| Perfil | 1.ª compra (min) | Artículos el día 7 | Álbum entero (día) | Temas de la v5, si solo compra temas (día) | Monedas al día |
|---|---|---|---|---|---|
| Novato | 6,7 (≤ 12) | 4 | no llega | 49 | 558 |
| Medio | 3,2 | 6 (4 a 8) | 62 (45 a 90) | 22 (10 a 30) | 1.298 |
| Experto | 4,5 | 9 | 30 (≥ 21) | 11 | 2.668 |

Entre paréntesis, el requisito: se cumplen todos. La medida tarda 45 s (límite, 1 min), con las partidas libres repartidas en dos hilos; en uno, 80 a 89 s.

## Bloque 4: Glaciar y rendimiento

Medido en la nube: los tiempos y fotogramas **no se comparan** con los del equipo del usuario. Las cifras de juego salen de partidas simuladas y no dependen del equipo.

### 4.1 Hielo

Nivel de 10 m con 2 vidas, 30 partidas del jugador medio, una pieza de hielo de cada 2 y fricción 0,05: a 1,7 m/s gana 18 en lugar de 28 (−33 puntos; el requisito es −10). A 1,4 m/s no se nota: 30 y 30.

### 4.2 Niveles 41 a 55

`npm run medir:niveles`: los 55 cumplen, con los umbrales de estrellas propuestos. En el Glaciar, 4 fáciles, 7 medios y 4 difíciles. El novato gana 15, 20 y 18 de 20 en los niveles 41 a 43, los de aprender. Con toda la ayuda, del 41 al 55: 20, 20, 20, 19, 18, 17, 16, 17, 7, 18, 14, 16, 13, 5 y 3.

**La puerta es de 45 estrellas, no de 60.** En 12 carreras simuladas, el novato llega al 40 con 42 a 57 estrellas:

| Puerta | Partidas repetidas hasta abrirla |
|---|---|
| 60 | de 13 a 912; dos carreras no la abren en 1.500 |
| 50 | hasta 93, y una 282 |
| **45** | 0 en 11 carreras y 7 en la otra |

El medio llega con 84 a 99. Las carreras repiten el nivel menos repetido; si repiten siempre el de menos estrellas, 2 de 6 se atascan ya en la puerta de la Ciudad con 14 de 15.

### 4.3 Mapa y lugar

| Requisito | Límite | Medida |
|---|---|---|
| Nodos SVG del fondo, con los dibujos | 110 | **110, sin margen** |
| Nodos del propio mapa | 50 | 47 |

Ventaja del Glaciar (el hielo resbala menos), `medir:ventajas -- --equipo=+glaciar`: como mucho, +15,0 % de puntos (Cometa, 14,96 %, igual que con los otros lugares) y +5,9 % de monedas (límite, 15 %). Tras el repaso, ningún nivel pierde victorias de más. `medir:economia` da lo mismo que en el bloque 3 salvo unas monedas al día (medio, 1.304; experto, 2.674), y sigue saliendo con código 1 solo por J12.

### 4.4 Nivel 40 lento

**Traza, antes de tocar nada** (Pixel 7 emulado, CPU ×4, 20 s). Manda pintar el lienzo por software (`Commit`): unos 7 de 12 ms por fotograma. El JavaScript son 3 y los estilos, 0,1. Coste por parte del dibujo, sin frenar la CPU, en ms por fotograma:

| Parte | Libre | Nivel 40 | Nivel 40, después |
|---|---|---|---|
| Copia del fondo | 0,33 a 0,41 | 0,37 a 0,45 | 0,34 |
| Piezas (unas 9 imágenes) | 0,36 a 0,44 | 0,35 a 0,47 | 0,17 |
| Plataforma móvil | 0 | **0,10 a 0,13** | 0,03 |
| Trazos de tinta | 0,17 a 0,20 | 0,18 a 0,21 | 0,18 |
| Total | 1,06 a 1,26 | 1,21 a 1,50 | 0,90 |

**Causa.** El 40 pinta un 20 a 25 % más que la libre, y cerca de la mitad de esa diferencia es una sola imagen: la plataforma móvil, que caía entre píxeles y volteada, así que se suavizaba píxel a píxel (unas 10 veces más caro que copiarla). A las piezas posadas les pasaba lo mismo por giros que no se ven. No lo trajo la sexta versión: la v5 cuesta igual.

**Arreglo**, solo en pantallas táctiles: la plataforma y las piezas posadas se copian en píxeles enteros. Además, si la media de 60 fotogramas pasa de 24 ms, el lienzo baja de 1,25 a 1 píxel por píxel CSS hasta el fin de la partida.

| Medida, alternando versiones | v5 | Antes | Después |
|---|---|---|---|
| Pintado (`Commit`), nivel 40, mediana de 3 medianas | 5,4 ms | 5,6 ms | **4,3 ms** |
| Pintado, nivel 55 | | 5,5 ms | **4,3 ms** |
| p95, nivel 40, 6 medidas (límite 33) | 19, 20, 18, 18, 19, 17 | 18, 19, 19, 21, 17, 18 | 19, 18, 19, 19, 17, 18 |
| p95, nivel 55, 6 medidas | | 19, 18, 23, 21, 18, 18 | 18, 18, 18, 19, 18, 17 |
| Mediana de fotograma | 16 ms | 16 ms | 16 ms |
| Media con CPU ×9, nivel 40, 3 medidas | 19,0, 18,9, 21,5 | 19,5, 21,8, 27,0 | 18,8, 18,8, 20,1 (bajó a 1 píxel) |

Se cumple, 6 de 6 en los dos niveles, pero **aquí también se cumplía antes**: este equipo no reproduce los 28 a 36 ms del nivel 40 en el del usuario. Está medido que ahora se pinta menos; que allí baje de 33 ms falta comprobarlo.

## Bloque 5

### 5.1 Regla de la semana

`npm run medir:semana` (30 semanas por regla y perfil, 54 s). La meta es la mediana del novato, a 50 hacia abajo; por perfil, la mediana de puntos de cada perfil.

| Regla | Meta | Novato | Medio | Experto |
|---|---|---|---|---|
| Viento | **350** | 353 | 1.763 | 7.063 |
| Hielo | **350** | 380 | 3.178 | 7.075 |
| Plataforma móvil, más deprisa | **400** | 415 | 1.958 | 6.975 |
| Deprisa | **300** | 310 | 728 | 7.125 |
| Viento y hielo | **400** | 433 | 2.430 | 6.885 |
| Una vida | **250** | 273 | 2.900 | 6.870 |

### 5.2 y 5.4 Temporada y economía

`npm run medir:economia`, ya con la semana y la temporada. El plan «invierno» empieza a jugar el 1 de diciembre.

| Cifra | Límite | Novato | Medio | Experto |
|---|---|---|---|---|
| Días para los 8 adornos | medio, de 10 a 30 | 10 | **10** | 10 |
| Premios de la semana en 120 días (18 semanas) | | 18 | 18 | 18 |
| Monedas al día | | 597 | 1.352 | 2.721 |
| Primera compra | novato, 12 min | **2,2 min** | 4,5 | 4,5 |
| Artículos el día 7 | medio, de 4 a 8 | 4 | **7** | 10 |
| Temas de la v5, solo temas | medio, del 10 al 30 | 46 | **21** | 10 |
| Todo el álbum | medio, del 45 al 90; experto, no antes del 21 | no llega | **60** | **29** |

Los 8 adornos no pueden llegar antes de 10 días: uno pide 10 retos diarios. Sale con código 1 solo por J12, como antes, sin fallos nuevos.

### 5.3 Copia y peso

Una copia con 365 retos jugados ocupa 69 KB (tope, 1 MB). El JavaScript, comprimido y con `sw.js`, son **130 KB** (límite, 150).
