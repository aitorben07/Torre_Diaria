# Octava versión: tareas

Petición del usuario al revisar la séptima (2026-12-28), resumida: música genérica fuera de las partidas y buenas transiciones al empezar; sonidos propios de cada lugar; replantear cómo están las Cajas perdidas en el mapa; quitar el símbolo de la tienda en las monedas; calendario con símbolo y Retos más simple; historia con hilo conductor, mejor sonido y cajas que «hablan»; decidir el papel de los escenarios futuros.

## Requisitos

### A. Música y ambiente
- A1. Un tema propio y neutro (`menu`) en todas las pantallas fuera de la partida, mapa incluido.
- A2. Al empezar una partida, el menú se apaga y el tema del escenario entra por su principio. Si aún no ha llegado, el menú sigue bajo: nunca hay un corte en silencio. «Otra vez» no lo reinicia.
- A3. Pausa y vuelta, por donde iba. Al acabar, sigue bajo; al salir, vuelve el menú.
- A4. Ambiente de cada lugar en pista aparte, que se oye con claridad: olas, gaviotas y sirena; coches, claxon y tranvía; viento y pájaros; hielo y ventisca. En el mapa suena el del mundo que se mira, con el tema del menú.
- A5. Nada se descarga con la música apagada; lo sonado se oye sin conexión.

### B. Historia
- B1. La de [`historia.md`](../../diseno/historia.md): cinco escenas enlazadas, con la etiqueta y la gaviota.
- B2. Cada golpe visible tiene su sonido, y se oye el lugar.
- B3. Las cajas hablan sin palabras, con una voz fija cada una, y mueven la boca a la vez.
- B4. En Ajustes, «Ver la historia» pone seguidas las escenas ya vistas.
- B5. Siguen valiendo saltar, repetir y movimiento reducido.

### B bis. La historia, como un corto
Petición del usuario (2026-12-28), al ver la historia de la octava: el argumento ya se entiende; ahora, más cinematográfica, con transiciones de entrada y de salida, sin saltos dentro de cada escena, con planos cortos y largos, fondos y detalles más cuidados (como la cuerda del globo al desatarse) y el sonido acorde a la pieza.
- B6. Cada escena es un solo plano secuencia: la cámara viaja, se acerca y se aleja, sin cortes ni fundidos.
- B7. Un telón redondo se cierra sobre el juego al entrar y se abre al salir, también al saltarla. Cada escena abre y cierra con un iris sobre la imagen que la une con la siguiente.
- B8. Fondos por capas con profundidad, luz y primer término; bandas de cine y algo de grano.
- B9. Los objetos hacen lo que se ve que hacen: el cabo se suelta vuelta a vuelta, el lazo se desata y tira, la tela se rasga y tapa, las huellas se quedan.
- B10. Música y sonidos escritos para esos segundos: crece antes de los golpes, calla justo antes y cambia con lo que pasa. Los golpes coinciden con la imagen.
- B11. De 320 px de ancho a escritorio y en apaisado se ve quién hace qué. Con movimiento reducido, viñetas quietas sin telón ni iris.

### C. Cajas perdidas en el mapa
- C1. Cada una está sobre algo del fondo de su mundo, más grande y sin pasarela.
- C2. Se ve cómo se llega desde el camino, y no tapan niveles, estrellas ni carteles (de 320 px a escritorio).

### D. Monedas y Retos
- D1. Las monedas del inicio, solo con el símbolo de la moneda.
- D2. El calendario se abre con su símbolo, en la cabecera de Retos.
- D3. Retos deja a la vista lo de hoy y lo de la semana, y cada cosa dice qué hay que hacer y qué se gana.

### E. Límites
- E1. JavaScript por debajo de 150 KB comprimido; `REGLAS = 4` y pruebas doradas, igual; sin cambios en el guardado.

## Impacto y riesgos
- Sin servicios, costes ni datos nuevos: no hace falta `analista-impacto`.
- Los archivos de música crecen: se descargan de uno en uno y solo al sonar.
- Quien ya vio las escenas de la séptima no las verá solas otra vez: están en Ajustes.
