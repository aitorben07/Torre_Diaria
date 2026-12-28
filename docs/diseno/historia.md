# La historia de Torre Diaria

Sin texto ni voces con palabras: se entiende por lo que se ve y se oye.

## En una frase

Una caja quiere llegar a su casa. Una gaviota se lleva su etiqueta y, al perseguirla con sus amigas, descubre que hay muchas cajas perdidas como ella: antes de volver a casa, las ayudará a todas.

## Reglas

1. **Un objeto lo une todo:** la etiqueta con la casa. En cada escena se ve quién la tiene.
2. **Cada escena acaba con el motivo de la siguiente** y la siguiente empieza en esa misma imagen. Vistas seguidas son una sola película.
3. **Tres planos por escena:** llegan, pasa algo, queda claro adónde ir.
4. **Se resuelve apilando.** Las torres del juego son lo que hacen las cajas para llegar a los sitios.
5. **La gaviota es la guía:** su grito avisa de que está cerca, también antes de verla.
6. **Cada caja tiene su voz**, siempre la misma, y nunca dice palabras.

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
2. Una mecánica nueva, como mucho.
3. Una escena de 15 a 20 s con las reglas de arriba. Empieza en la imagen con la que acabó la anterior.
4. Su tema de música y su ambiente (`scripts/musica/`).
5. Dos Cajas perdidas, puestas sobre algo del fondo.
6. Un lugar para la Tienda.

La escena `final` cierra el capítulo 1 y sale al pasar el nivel 55, haya o no más mundos. «Continuará» se queda siempre encima del último.

**Ritmo propuesto:** un escenario cada dos o tres meses, y entre medias solo temporadas de adornos y reglas de la semana, que no necesitan niveles.
