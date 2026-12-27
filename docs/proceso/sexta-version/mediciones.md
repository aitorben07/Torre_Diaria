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
