# La historia de Torre Diaria

Sin texto ni voces con palabras: se entiende por lo que se ve y se oye.

## En una frase

Una caja quiere llegar a su casa. Una gaviota se lleva su etiqueta y, al perseguirla con sus amigas, descubre que hay muchas cajas perdidas como ella: antes de volver a casa, las ayudará a todas.

## Reglas

1. **Un objeto lo une todo:** la etiqueta con la casa. En cada escena se ve quién la tiene.
2. **Cada escena acaba con el motivo de la siguiente** y la siguiente empieza en esa misma imagen. Vistas seguidas son una sola película.
3. **Tres momentos por escena, en un solo plano:** llegan, pasa algo, queda claro adónde ir. Eran tres planos; desde que la historia se cuenta como un corto, la cámara no corta.
4. **Se resuelve apilando.** Las torres del juego son lo que hacen las cajas para llegar a los sitios.
5. **La gaviota es la guía:** su grito avisa de que está cerca, también antes de verla.
6. **Cada caja tiene su voz**, siempre la misma, y nunca dice palabras.

## Cómo está contada

Pedido por el usuario al ver la primera historia de la octava versión: que fuera más cinematográfica, sin saltos.

- **Plano secuencia:** cada escena es un mundo en metros por el que viaja una sola cámara, sin cortes ni fundidos. Sus planos cortos y largos son la lista `tomas` de `src/juego/escenas.ts`: segundo, punto que mira, metros que abarca a lo ancho e inclinación.
- **Paralaje:** se pinta por capas (`Cuadro.capa`, en `src/juego/cine.ts`), que se mueven más o menos según lo lejos que están, con bandas de cine y grano.
- **Iris y telón:** cada escena abre y cierra con un iris sobre lo que importa (1,5 s). Entre el juego y la historia, un telón redondo se cierra al entrar y se abre al salir, también al saltarla (0,42 s cada vez).
- **Música a los segundos:** está escrita para cada escena (`scripts/musica/escenas.py`); crece antes de los golpes y cambia con lo que pasa. Los segundos de la imagen y del sonido son los mismos: si se cambia uno, se cambia el otro.
- **Movimiento reducido:** viñetas quietas (lista `quietas`), sin telón ni iris.

A 2026-12-28 la música no se ha oído (solo se ha medido) y nada de esto se ha visto en un móvil real. Mientras el telón se abre tras saltar (0,4 s), el teclado ya actúa sobre el juego.

## Personajes

| Quién | Cómo es | Voz |
|---|---|---|
| Turquesa | La protagonista. Lleva la etiqueta de la casa | Media, curiosa |
| Amarilla | Regalo con lazo; el lazo le sirve de cuerda | Aguda y rápida |
| Rosa | Alta y tranquila | Media, cantarina |
| Morada | Maleta antigua con gafas; siempre de base | Grave y lenta |
| Gaviota | Parece la ladrona y acaba siendo la guía | Su grito |

## Capítulo 1: La etiqueta (Puerto a Glaciar)

| Escena | Qué pasa | Por qué se va al siguiente sitio |
|---|---|---|
| Puerto | La turquesa mira feliz la casa de su etiqueta. La gaviota se la quita y la tira al agua; las amigas se apilan y la sacan | La gaviota vuela hacia la ciudad y van detrás en tranvía |
| Ciudad | La gaviota se posa en lo alto. Hacen una torre y casi la tocan, pero echa a volar hacia las nubes | En la azotea hay un globo: suben en él |
| Nubes | Una tormenta sacude a todos y la gaviota suelta la etiqueta. La turquesa puede coger la etiqueta o a la gaviota, que se cae: salva a la gaviota | El viento se lleva la etiqueta y el globo hacia las montañas heladas |
| Glaciar | La gaviota las guía a su nido. Las etiquetas eran la manta de sus polluelos. Las cajas se apilan alrededor y les hacen un refugio | Agradecida, la gaviota le devuelve su etiqueta |
| Final | El nido está lleno de etiquetas de otras cajas perdidas. Al darles la vuelta y juntarlas forman un mapa: pasa por sitios nuevos y acaba en la casa | Siguen el camino, con la gaviota delante |

## Capítulo 2: Las cajas perdidas (los escenarios nuevos)

Cada etiqueta del nido es la dirección de una caja perdida. **Un escenario nuevo es una etiqueta:** llegan al sitio, encuentran a su dueña, le resuelven un problema apilando y ella se une o se queda en su casa. El orden propuesto, que puede cambiar mientras no se haya publicado:

| Escenario | Etiqueta y dueña | Problema | Cómo se sale de allí | Mecánica posible |
|---|---|---|---|---|
| Bosque | Un árbol; una caja de madera que hace de nido | De noche se pierde el camino; se apilan para llegar a las luciérnagas | Un río baja hacia tierras secas | Piezas con hojas que caen y estorban |
| Desierto | Un cactus; una caja de fruta | El oasis está tras un muro de arena | La tormenta de arena las levanta hacia el humo de un volcán | La base se hunde poco a poco |
| Volcán | Una llama; una caja de fuegos artificiales | Hay que cruzar la lava | Sus cohetes las lanzan al mar | Sacudidas cada varias piezas |
| Fondo del mar | Una concha; un cofre | El cofre no abre y dentro está la última pieza del mapa | Una burbuja sube a la superficie, frente a la casa | Las piezas caen flotando |
| Casa | La de la turquesa | Final de verdad. Solo se hace si se decide cerrar la historia | | |

La casa está siempre al final del mapa: se puede añadir cualquier parada antes sin contradecir nada. Las **Cajas perdidas** del mapa son las dueñas de esas etiquetas que aún no tienen escenario.

## Añadir un escenario

Cada uno trae lo mismo y se puede publicar solo:

1. 15 niveles nuevos (`scripts/generar-niveles.ts`) y su puerta de estrellas.
2. Una mecánica nueva, como mucho. Además, su bicho (`especieDe`, en `src/juego/fauna.ts`) y el dibujo de sus dos bases.
3. Una escena de unos 27,5 a 30 s con las reglas de arriba (cómo, justo debajo). Empieza en la imagen con la que acabó la anterior.
4. Su tema de música y su ambiente (`scripts/musica/`).
5. Dos Cajas perdidas, puestas sobre algo del fondo.
6. Un lugar para la Tienda.

Para añadir la escena:

1. En `src/musica/voces.json`, lo que dice cada caja: `[segundo, quién, sílabas, tono]` bajo el nombre de la escena (de ahí sale `NombreEscena`). Una caja nueva necesita además su voz en `scripts/musica/sonidos.py` y su dibujo y duración de sílaba en `src/juego/reparto.ts`.
2. En `src/juego/escenas.ts`, la escena (`dura`, `tomas`, `golpes`, `foco`, `quietas` y `pintar`) y su entrada en `ESCENAS`.
3. En `scripts/musica/escenas.py`, una función `historia_<nombre>` que dure lo mismo (96 pulsos por minuto: un compás son 2,5 s), con `_iris` y `hablan`, añadida a `ESCENAS`. Después, `python3 scripts/musica/generar.py historia-<nombre>` (qué hay que instalar, en el [README](../../README.md)).
4. Cuándo sale sola: en `src/juego/mapa.ts` (al abrirse un mundo) o `src/juego/principal.ts`.
5. `npm test`: `escenas.test.ts` y `escenas-saltos.test.ts` comprueban que la cámara y los personajes no den saltos.

La escena `final` cierra el capítulo 1 y sale al pasar el nivel 55, haya o no más mundos. «Continuará» se queda siempre encima del último.

**Ritmo propuesto:** un escenario cada dos o tres meses, y entre medias solo temporadas de adornos y reglas de la semana, que no necesitan niveles.
