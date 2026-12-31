# Torre Diaria

Juego web de apilar piezas con un solo toque. Al abrir la página se ve la pantalla de inicio, con el logo y «Jugar»: las piezas van de lado a lado y hay que soltarlas sobre la torre. Acertar de lleno da perfectos y combos; cada caída cuesta una vida. Aparte hay un reto diario con las mismas piezas para todos, 55 niveles con estrellas en cuatro mundos (con viento, plataforma móvil, hielo, grúa que se balancea, balcones, bichos, jefes y dos torres), una historia en dibujos, Cajas perdidas, misiones, logros, un reto experto, una regla de la semana, una temporada de invierno, piezas especiales, objetos de ayuda y una tienda de objetos, temas, escenarios, ganchos y estelas que se ganan jugando, con música para los menús y para cada escenario, y sonidos de cada lugar. Se puede instalar y jugar sin conexión. Cualquier resultado se comparte con una imagen generada y un enlace para retar a un amigo. Se juega sin registrarse, en el móvil o en el ordenador, en español o en inglés (según el navegador, con un ajuste para cambiarlo).

No hay servidor ni ranking compartido: todo el progreso se guarda en el navegador. Está publicado en Cloudflare Pages: https://torre-diaria.pages.dev/ (desde el 2026-11-09). Este README describe la **duodécima versión** (física con inercia y balcones; reglas 5), sin publicar a 2026-12-31 (su estado, en [`estado.md`](docs/proceso/duodecima-version/estado.md); el de la novena a la undécima, en [el suyo](docs/proceso/undecima-version/estado.md)); la publicada es la [octava](docs/proceso/octava-version/estado.md). El código está en GitHub (`aitorben07/Torre_Diaria`, público).

Diseño completo en [`docs/diseno/diseno-juego.md`](docs/diseno/diseno-juego.md) (la tercera versión, en su apartado 10; la cuarta, en el 11, la quinta, en el 12, la sexta, en el 13, la séptima, en el 14, la octava, en el 15, de la novena a la undécima, en el 16, y la duodécima, en el 17), plan de anuncios (sin implementar) en [`docs/diseno/anuncios.md`](docs/diseno/anuncios.md) y tienda, vídeos y pagos (solo interfaces) en [`docs/diseno/tienda-y-pagos.md`](docs/diseno/tienda-y-pagos.md). El proceso de cada versión está en `docs/proceso/`.

## Cómo se juega

- **Inicio:** siempre al abrir, con el logo arriba: «TORRE» sobre «DIARIA» como letras apiladas, la «O» es la pieza con ojos que cuelga del gancho y las dos «I» son pilas de piezas (SVG en el HTML, sin imágenes; el favicon sale de la misma geometría en `src/juego/logo.ts`). Detrás se mece una pieza sobre el muelle. «Jugar» empieza una partida libre; debajo, las fichas «Retos», «Misiones» y «Niveles», y arriba las monedas (solo con el símbolo de la moneda; abren la Tienda) y la rueda de Ajustes. Con el foco en «Jugar», Espacio o Intro no sueltan ninguna pieza. La pieza que se mece queda por debajo del título. Las fichas muestran la racha y las estrellas; hay un punto en Retos si falta el reto de hoy o el experto, en Misiones si queda el cofre de hoy, y junto a las monedas cuando se puede pagar algo que antes no; ya no hay «Próximo desbloqueo» ni mensajes de «te faltan» (sexta versión, para quitar texto).
- **Primera partida y avisos:** la primera vez que se empieza una partida, en cualquier modo, sale la primera escena de la historia (ver Historia; también a quien ya jugaba) y después un tutorial de tres pantallas («Siguiente», «Jugar» y «Saltar»; Escape salta) y la partida no corre mientras tanto. Después, la primera vez que aparece cada novedad (reloj, cemento, corazón de «¿Seguir?», las tres especiales, viento, plataforma, hielo y guardar pieza) sale un aviso corto bajo el marcador que no para la partida; los de viento, plataforma, hielo y guardar son un símbolo y tres palabras como mucho. Las notas de Retos, Niveles y Tienda y los avisos de misiones y reto experto se quitaron en la sexta. La grúa, los balcones, cada bicho, el jefe y las dos torres tienen también su aviso, con símbolo y una frase corta. Los avisos los dice la mascota, la caja turquesa de la historia, que además explica el tutorial y celebra o anima al acabar (con movimiento reducido, quieta). En el reto oficial solo salen los avisos de especiales. Ajustes tiene «Cómo se juega» (el tutorial otra vez) y «Volver a ver los avisos».
- **Un toque** (o Espacio o Intro) suelta la pieza que cuelga, que **no se recoloca**: sigue desde donde está, con su inclinación, su velocidad y su giro (duodécima versión; antes caía recta). Vuela en parábola, puede resbalar al caer y volcar. Al quedarse quieta aparece la siguiente. No hay línea de puntos que marque dónde va a caer.
- **Inercia y pesos:** la pieza cuelga de un péndulo, así que frena en los extremos y corre por el centro. Cada bulto tiene su densidad (el cartón pesa poco y el baúl, mucho; `src/logica/bultos.ts`), que cambia la inercia, el viento, el paso de la grúa y el golpe. Los kilos se ven en una etiqueta junto al gancho.
- **Equipaje:** en los temas sin textura propia (como Riso) cada pieza se dibuja como un bulto según su forma (maleta, baúl, caja, regalo, tubo, bolsa…), a veces con pegatina. No cambia la forma física, pero sí el peso (ver «Inercia y pesos»).
- **Velocidad:** la primera pieza tiene una velocidad nominal de 1,3 m/s y cada pieza soltada la sube 0,025 hasta 3,4. La carga avanza de media la mitad de la nominal, algo más o menos según el peso, así que la primera tarda unos 3 s en llegar al centro. Con un combo de 5 o más va un 8 % más deprisa; cada caída da un respiro (5 piezas menos de subida). Los valores, en `src/logica/ritmo.ts` y `simulacion.ts`.
- **Pausa:** el botón del HUD, Escape o P (y al cambiar de pestaña). En libre, niveles, semana y Cajas perdidas: «Seguir», «Ajustes» e «Inicio»; en el reto oficial, el experto y sus repeticiones, sin «Inicio».
- **Vidas:** se empieza con 3, dibujadas como corazones (la perdida, vacía). Si algo cae de la plataforma, se pierde una vida, se retira lo caído y se sigue con lo que quede en pie. Sin vidas, fin.
- **Precisión:** se mide donde la pieza se queda, respecto al centro de la que tiene debajo (o de la base). A 0,18 m o menos es un **perfecto** (desde la pieza 100, a 0,08 m) y a 0,35 m o menos, un **bueno**. Sin imán: la pieza no se mueve de donde cae.
- **Puntos:** 10 por pieza colocada; un perfecto suma 10 × el combo (perfectos seguidos, hasta ×5); un bueno, 5; cada 5 m de altura nueva, 50; los bichos, lo suyo (ver Bichos). Cada 5 perfectos seguidos dan una vida (como mucho 3). Lo ganado no se resta al caer. Ejemplos en `docs/diseno/diseno-juego.md`, apartado 2.3.
- **Base cementada:** como mucho hay 12 piezas con física; las de abajo se vuelven piedra, así que una partida larga no se derrumba entera.
- **Piezas especiales (reglas 4):** desde la pieza 8, con 3 a 16 piezas entre una y la siguiente y el tipo elegido por la semilla, igual para todos (en los días 1 a 30 la primera sale entre la pieza 8 y la 21, mediana 13,5). Con las reglas 3 (días ya jugados), una en cada tramo de 8 piezas. **Dorada:** puntos ×2 y +10 monedas al colocarla. **Pegajosa:** se queda unida a lo que toca. **Cemento:** al apoyarse en la torre y ir a menos de 0,15 m/s y 0,15 rad/s, ella y lo de debajo se vuelven piedra; si se coloca por tiempo aún deslizando, espera a frenar. La primera vez de cada una sale un aviso de 2,5 s sin parar la partida. En los niveles, desde el 4.
- **Objetos de ayuda** (solo en libre y niveles, nunca en el reto diario): **reloj de arena** (las 5 piezas siguientes a ×0,6), **cemento** (la pieza que cuelga pasa a ser de cemento) y **corazón** («¿Seguir?» con 1 vida al perder la última, una vez por partida y solo en la libre). Se desbloquean tras 2, 4 y 6 partidas, con 2 de regalo, y se compran en la Tienda (120, 180 y 250 monedas; como mucho 9 de cada uno). No salen en el reto experto. El reloj y el cemento van en una barra a la derecha de la partida, uno encima de otro; el botón del reloj lleva un anillo que da la vuelta entera según se acaban sus 5 piezas. Con 0, «+» abre la Tienda con la partida en pausa.
- **Viento** (niveles 11 a 25, algunos de las Nubes y del Glaciar, el reto experto y la semana): es una fuerza que empuja la pieza mientras vuela, más cuanto más ligera y alta; la que cuelga se inclina hacia donde sopla y una flecha junto al gancho lo marca. A la torre ya posada no la mueve. Las 2 primeras piezas caen sin viento y después cambia cada 3.
- **Plataforma móvil** (niveles 8, 21, 26 a 40, 49, 53 y 55, el reto experto y la semana): va y viene con suavidad, como un barco. La pieza en el aire no la sigue; al tocarla, el rozamiento la arrastra, y la torre nota los frenazos. La regla que evitaba que pieza y base fueran a la par con el reloj de arena se quitó: con la física nueva no hace falta.
- **Hielo** (niveles 41 a 55 y la semana): algunas piezas, según la semilla, resbalan; llevan brillo y copo. Las dos primeras nunca son de hielo (`src/logica/hielo.ts`).
- **Grúa que se balancea** (niveles): un segundo balanceo, más corto, que suma velocidad e inclinación a la carga; al soltar, se conservan (`src/logica/movimiento.ts`).
- **Balcones** (niveles; sustituyen a los paquetes con globo de la décima): a la izquierda de la torre hay algo del lugar (faro, edificio, islotes o acantilado) con balcones, y en cada uno espera una de las amigas de la historia. Cuando la torre llega a su lado salta a bordo, y se gana al recogerlas a todas.
- **Dos torres** (niveles): dos bases más pequeñas; la pieza las cruza en cada pasada y se gana cuando las dos llegan a los metros pedidos. Una pieza que se caiga, o que quede haciendo puente entre las dos, quita una vida. En todos los niveles, la barra de objetos va en fila sobre el agua (o al lado de la columna, si la pantalla es ancha) para no tapar la carga.
- **Bichos** (solo en la libre y en los niveles; nunca en el reto diario, el experto, la semana ni las Cajas perdidas). Salen de la semilla y se aplastan soltando la siguiente pieza encima. Puntos y esperas, en `src/logica/bichos.ts`:
  - **Despistado:** se posa a un lado de la pieza de arriba; aplastarlo da 50 puntos y, si no, se va.
  - **El que pica:** avisa con «¡!» y, con dos piezas colocadas sin aplastarlo, tira la última (sin quitar vida). Aplastarlo da 40.
  - **Bandada:** se anuncia a un lado y, al colocar la pieza, la empuja un poco; un perfecto la espanta y da 20.
  - **Jefe:** aguanta varios golpes (40 puntos cada uno y 200 más al vencerlo); tras cada golpe se retira, manda a su bandada y vuelve. Pica como el anterior.
  - **En la libre:** despistado desde los 5 m, el que pica desde los 12, bandada desde los 18 y un jefe cada 25 m (3 golpes).
  - **Cada lugar tiene los suyos:** gaviotas en el Puerto (el que pica es un pájaro carpintero), mosquitos en la Ciudad, loros en las Nubes y frailecillos en el Glaciar. En la libre manda el escenario equipado.
- **Guardar pieza** (al completar el nivel 10): botón en la barra derecha o tecla G. Aparta la pieza que cuelga o la cambia por la guardada, una vez por pieza soltada. Sale en la libre, en los niveles desde el 11, en el reto experto y en la semana; nunca en el reto diario, los niveles 1 a 10 ni las Cajas perdidas.
- **Funciones por nivel:** al pasar el 5 se abren las misiones; el 10, guardar pieza; el 25, el reto experto. Quien ya los había completado las tiene al abrir.

## Modos

- **Partida libre** («Jugar» y «Otra vez»): una semilla nueva cada vez y sin límite, con bichos. Cuenta para el récord, las monedas y los escenarios por altura.
- **Retos** (ficha «Retos» del inicio): a la vista, el reto de hoy (con la racha en corto) y la regla de la semana, cada uno con lo que hay que hacer y lo que se gana. El reto experto, si está abierto, va dentro del de hoy y se puede jugar después de él. El símbolo de calendario de la cabecera cambia a la racha: los días que lleva, lo siguiente que da (a los 3, 7, 14, 30, 100 o 365 días), los congeladores y su compra, y el calendario (la flecha regresa); la ficha de un día sale al tocarlo. El calendario tiene todos los días desde el 2026-11-05 (día 1). El primer intento de cada día es el oficial y da medalla por puntos y monedas; el de hoy suma racha. Con las reglas 5: bronce 800, plata 1.650 y oro 2.250. Los días jugados con las reglas 4 (500, 2.700 y 6.800), las 3 (450, 2.600 y 6.750) o con las 2 (550, 2.400 y 4.000) conservan su medalla con los umbrales de entonces. **Solo se juega el reto de hoy:** un día pasado sin jugar queda deshabilitado, uno jugado solo se puede ver (resultado, «Compartir» y «Descargar imagen») y el de hoy, si ya está jugado, se repite sin que cuente. Los días atrasados guardados con la v3 conservan su medalla y sus monedas. La tarjeta de hoy muestra la cuenta atrás hasta la medianoche UTC. Un congelador (200 monedas, como mucho 2) salva la racha si falta un día. El día cambia a medianoche UTC.
- **Misiones** (ficha «Misiones» del inicio; las del día se abren al pasar el nivel 5): su pantalla tiene las de hoy, los adornos de invierno y los logros, plegados. Son tres al día, las mismas para todos (una corta, una de habilidad y una larga). Cuenta lo jugado ese día, también antes de abrirlas; las repeticiones de un reto, no. Al completar las tres se entrega solo un **cofre** de 100 monedas y un objeto (rota por día); si ese objeto está sin desbloquear o al máximo, 160 monedas. El día cobrado queda apuntado, así que mover el reloj no lo paga dos veces.
- **Reto experto** (al pasar el nivel 25; se abre cada día tras jugar el reto de hoy): una partida al día igual para todos, con 3 vidas, 1,5 m/s, guardar pieza y sin objetos. La mecánica rota: viento, plataforma o las dos. No suma racha ni toca el reto diario. El primer intento da las monedas de la partida más 10, 20, 40 o 60 (sin medalla, bronce, plata u oro). Umbrales (`src/logica/experto.ts`):

  | Mecánica | Bronce | Plata | Oro |
  |---|---|---|---|
  | Viento | 350 | 850 | 1.450 |
  | Plataforma | 450 | 1.550 | 1.900 |
  | Las dos | 500 | 1.450 | 2.000 |

  Son los de las reglas 5 (2026-12-31). Los intentos guardados con las reglas 4 conservan los suyos.

- **Regla de la semana** (en Retos; siempre abierta): partida propia con una regla que cambia cada lunes a las 0:00 UTC, la misma para todos y con intentos sin límite. Rotan seis: viento, hielo, plataforma móvil, deprisa, viento y hielo, y una vida. Sin objetos ni ventajas, con guardar pieza. Paga monedas como la libre, cuenta para misiones y estadísticas y **no toca récords, reto diario ni racha**. Al llegar a la meta de puntos de la regla (300 a 800, en `src/logica/semana.ts`) da **300 monedas**, una vez por semana.
- **Niveles** (ficha «Niveles» del inicio): 55 niveles en cuatro mundos, **Puerto** (1 a 10), **Ciudad** (11 a 25, con viento), **Nubes** (26 a 40, con plataforma móvil y a veces viento) y **Glaciar** (41 a 55, con hielo y a veces viento o plataforma). Cada pocos niveles hay algo nuevo, que primero sale solo y después se mezcla (tabla de abajo).
  - **Puertas:** la Ciudad pide 15 estrellas en total, las Nubes 30 y el Glaciar 45, además de pasar el nivel anterior. Quien ya podía jugar Ciudad o Nubes antes de haber puertas no se queda fuera.
  - **Mapa:** se lee de abajo arriba y solo llega hasta los mundos abiertos; encima, un banco de nubes con candado y las estrellas reunidas de las que pide («12/15»; con todas reunidas, la puerta se marca como completa hasta que se pasa el nivel anterior). Con los cuatro mundos abiertos, las nubes dicen «Continuará». El fondo es un paisaje continuo por mundo. Arriba, «Volver», las estrellas y las monedas.
  - **Apertura de un mundo:** la primera vez que se puede entrar, el camino sube hasta su puerta, se cuentan las estrellas, se abre el candado, se apartan las nubes, sale su escena y el camino baja por los niveles nuevos. Un toque salta el movimiento (no la escena, que tiene su propio salto). Con movimiento reducido, solo la escena. Tras «Siguiente nivel», acaba con la ventana del nivel abierta.
  - **Entrar:** se toca el círculo del nivel; su ventana da el objetivo, los símbolos de lo que trae (viento, plataforma, hielo, grúa, balcones, dos torres y bichos) y «Jugar».
  - **Estrellas:** se puede pasar un nivel con **0 estrellas** y se abre el siguiente; una derrota no guarda nada. Los de puntos, combo y perfectos dan las estrellas por piezas usadas (menos es mejor); los demás, por puntos. Los requisitos (una fila por cada estrella) solo se ven cuando ya se ha pasado, en la ventana y en el fin. En el fin, si se pasa y la puerta siguiente está cerrada, el botón principal es «Mapa». El fin de un nivel no enseña monedas (se siguen ganando).
  - **Ayuda:** desde el nivel 4, tras 3 derrotas seguidas en el mismo nivel, una vida más (máximo 3); tras 6, además, la primera pieza va a 0,7 m/s como mucho, y el viento y el balanceo de la grúa, a la mitad. Ganar la quita.
  - Los niveles 1 a 3 empiezan a 1,1 m/s y no tienen especiales. Todos los valores, en `src/logica/niveles.ts`.
  - **Novedades** (hasta la novena, los jefes pedían llegar a unos metros; desde la décima son batallas):

  | Novedad | Se estrena | Niveles que la llevan |
  |---|---|---|
  | Balcones | 4 | 4, 9, 15, 23, 27, 43, 49 |
  | Grúa que se balancea | 6 | 6, 9, 17, 19, 23, 29, 38, 45, 49 |
  | Bicho despistado | 7 | 7, 16, 22, 30, 35, 37, 39, 44, 51 |
  | Base móvil | 8 | 8, 21, 26 a 40, 49, 53, 55 |
  | Jefe | 10 | 10, 25, 40, 55 |
  | Viento | 11 | 11 a 25, 38, 40, 47, 49, 51, 55 |
  | El que pica | 14 | 14, 22, 30, 36, 37, 44, 47, 51, 54 |
  | Bandada | 18 | 18, 25, 33, 36, 40, 48, 52 |
  | Dos torres | 20 | 20, 24, 34, 39, 50, 54 |
  | Hielo | 41 | 41 a 55 |

  | Jefe (último de su mundo) | Golpes | Vidas | Además |
  |---|---|---|---|
  | 10 (Puerto) | 3 | 3 | — |
  | 25 (Ciudad) | 4 | 3 | viento y bandada |
  | 40 (Nubes) | 4 | 2 | viento, base móvil y bandada |
  | 55 (Glaciar) | 5 | 2 | viento, base móvil y hielo |

- **Cajas perdidas** (en el mapa, junto a los niveles 4, 8, 16, 22, 30, 36, 46 y 52, cada una sobre algo del fondo, con un ramal desde el nivel): ocho niveles sueltos, dos por mundo. Se abren con 10, 20, 30, 40, 60, 75, 95 y 115 estrellas, con su mundo ya empezado; una vez rescatada, se puede repetir siempre. Una vida, sin especiales, objetos, ventajas ni guardar pieza; no dan monedas ni estrellas, no cuentan para las misiones y no cierran el paso. Cada una da un aspecto de piezas, y las ocho, además, el **Tesoro**. La dificultad la comprueba `npm run medir:perdidas`, que pide que el jugador medio simulado rescate del 15 al 35 % y el experto, el 70 % o más (ajustadas a la física nueva; ver Mediciones). Valores en `src/logica/perdidas.ts`.

## Historia

Cinco escenas dibujadas, sin texto: una gaviota se lleva la etiqueta de la casa de la caja turquesa, y ella y sus tres amigas van detrás. Cada escena es un solo plano secuencia, con la cámara viajando entre planos cortos y largos y fondos por capas, y acaba donde empieza la siguiente; las cajas «hablan» sin palabras y mueven la boca a la vez, y cada escena lleva su música con sus golpes y los sonidos del lugar. El guion, los personajes y lo que traerá cada escenario nuevo, en [`docs/diseno/historia.md`](docs/diseno/historia.md).

| Escena | Cuándo sale sola | Duración |
|---|---|---|
| Puerto (presentación) | Antes de la primera partida | 30 s |
| Ciudad | Al abrirse ese mundo en el mapa | 30 s |
| Nubes, Glaciar | Al abrirse ese mundo en el mapa | 27,5 s cada una |
| Final | Al abrir el mapa con los 55 niveles pasados (y la primera ya vista) | 30 s |

- **Saltar:** botón «Saltar», Escape o un toque en cualquier sitio (pasados 0,7 s).
- **Repetir:** en Ajustes, «Ver la historia» pone seguidas las escenas ya vistas (sale cuando se ha visto la primera; saltar corta todas). En el mapa, tocando el nombre de un mundo abierto; el final, tocando «Continuará» si ya se ha visto. Quien ya había visto una escena en la séptima no la verá sola otra vez.
- **Entrada y salida:** un telón redondo se cierra sobre el juego y se abre al acabar o saltar; además, cada escena abre y cierra con un iris. Mientras se abre tras saltar (0,4 s), el teclado ya actúa sobre el juego (limitación conocida).
- Con movimiento reducido, viñetas quietas, sin telón ni iris.
- Desde la novena, el proyector y los dibujos de las escenas van en un archivo de JavaScript aparte que se descarga con `import()` al volver al inicio, antes de necesitarlo, para no engordar lo que se carga al abrir.
- **Dónde está cada cosa:** el guion (cámara y acción), en `src/juego/escenas.ts`; cámara, capas y trazos, en `cine.ts`; los personajes, en `reparto.ts`; reloj, telón y saltos, en `historia.ts`; lienzo, bandas e iris, en `proyector.ts`; lo que dice cada caja, en `src/musica/voces.json`.
- A 2026-12-28 la música de las escenas no se ha oído (solo medida) y no se han visto en un móvil real.

## Economía y tienda

Una sola moneda, que se gana jugando: 1 por pieza colocada, +1 por perfecto, +5 por cada 5 m y +10 por cada dorada colocada en las partidas libres y el reto; el reto diario oficial da de 15 a 100 según la medalla más 10 por día de racha (hasta 7); cada estrella nueva de nivel, 20, y cada mundo con todo a 3 estrellas, 200 una vez. Repetir un nivel sin mejorar no da nada. Además están el cofre de las misiones, el premio del reto experto, el de la semana (ver Modos), las ventajas de monedas y los logros.

**Logros** (en Misiones): se pagan solos y una vez, también lo conseguido antes de la quinta versión. 100 monedas por 1.000 piezas, 500 perfectos, 50 m, combo de 15, racha de 7 o 10 cofres; 250 por 10.000 piezas, 5.000 perfectos, 100 m, 100 retos diarios, 10 oros, 40 niveles pasados o 55 niveles pasados (2.350 en total). Las estrellas completas de cada mundo son solo insignia.

La **Tienda** (antes Colección) abre siempre en **Objetos** (reloj, cemento, corazón y congelador de racha) y tiene además:

- **Piezas**, 22 temas. Con monedas: Riso (gratis), Madera 450, Caramelo 1.470, Neón 2.520, Tiza 3.000, Mármol 3.780, Oro 7.000, Medianoche 9.000, Vidriera 11.000 y Volcán 14.000. No se venden: por mejor racha, Coral (30 días), Aurora (100) y Cometa (365); por las Cajas perdidas, Faro y Marinero (Puerto), Ladrillo y Periódico (Ciudad), Algodón y Globo (Nubes), Escarcha y Pingüino (Glaciar) y, con las ocho, Tesoro.
- **Escenarios**, 4: Puerto (gratis), Ciudad (25 m en libre o racha de 3), Nubes (50 m o 7) y Glaciar (75 m o 14).
- **Grúa**: ganchos (Clásico 0, Ancla 800, Imán 1.600, Mano 2.600, Garra 4.000, Corona 6.000) y estelas (Ninguna 0, Puntos 1.000, Burbujas 2.000, Chispas 3.500, Arcoíris 6.000). Solo cambian el dibujo.

**Ventajas:** cada tema salvo Riso y los nueve de las Cajas perdidas, y cada escenario, dan una pequeña, con icono y pocas palabras en la Tienda. Se suman la del tema y la del escenario **equipados**, solo en la libre y en los niveles; nunca en el reto diario, el experto ni la semana. Las de monedas solo se cobran en la libre. Valores en `src/logica/ventajas.ts`.

| Tema | Ventaja | Tema o escenario | Ventaja |
|---|---|---|---|
| Madera | resbala menos | Coral | vida cada 4 perfectos |
| Caramelo | un «bien» da 10 puntos | Aurora | el reloj frena 7 piezas |
| Neón | el combo no acelera | Cometa | perfecto a 0,20 m |
| Tiza | «bien» a 0,40 m | **Puerto** | +3 monedas con 30 piezas o más |
| Mármol | 7 piezas de respiro tras caer | **Ciudad** | viento un 15 % más flojo |
| Oro | +5 monedas por dorada | **Nubes** | velocidad máxima 3,2 m/s |
| Medianoche | perfecto a 0,19 m | **Glaciar** | el hielo resbala menos |
| Vidriera | +1 moneda cada 5 perfectos | | |
| Volcán | cada 5 m, 70 puntos | | |

**Temporada de invierno** (en Misiones): del 1 de diciembre al último día de febrero (UTC), todos los años. Jugando se ganan 8 adornos (Copo, Bufanda, Farol, Chocolate, Pino, Trineo, Muñeco de nieve y Estrella; condiciones en `src/logica/temporada.ts`), que se ven al pie de la torre en la libre y en el inicio. No cambian la partida. Los contadores empiezan de cero cada temporada; lo ganado se queda.

**Pagos y vídeos con premio: solo interfaces.** En la web no se cobra nada, no hay vídeos y no se ve ningún botón de vídeo, de compra con dinero ni la pestaña Monedas. El diseño (paquetes `monedas-1000`, `monedas-3000`, `monedas-8000` y `pack-ayudas`; 60 monedas por vídeo cada 4 h; 1 objeto al día con vídeo; «Ver vídeo» en «¿Seguir?») está programado y probado con implementaciones simuladas, y se puede ver en la **compilación de demostración** (`npm run build:demo`, abajo), que no se despliega. Lo que haría falta para activarlo está en `docs/diseno/tienda-y-pagos.md`, apartado 7.

## Ajustes, sonido y música

Ajustes (rueda del inicio o «Ajustes» en la pausa): **Música**, **Sonidos** y **Vibración** (solo si el navegador vibra) por separado, créditos y licencias con la privacidad, «Idioma» (Automático, Español o English), «Ver la historia» (ver Historia), «Cómo se juega», «Volver a ver los avisos», **«Guardar copia» y «Recuperar copia»** (ver Guardado) e **«Instalar el juego»** (solo si el navegador lo ofrece; en iPhone e iPad explica cómo hacerlo; no sale si ya está instalado). Chromium no enseña su propio aviso de instalar: queda este botón. La aplicación instalada en iPhone empieza con el progreso a cero. La versión de las reglas («Versión N») está al final de «Créditos y licencias». Los efectos reducidos siguen al sistema (`prefers-reduced-motion`).

**Idioma:** español e inglés. En «Automático» se usa la primera lengua del navegador que sea de la familia del español (español, catalán, gallego o euskera; se lee en español) o inglés; si no hay ninguna de ellas, inglés. Al cambiarlo en Ajustes, la página entera se repinta sin recargar (una partida en pausa sigue donde estaba) y se guarda en `ajustes.idioma`. Los textos están en `src/logica/textos/es.ts` y `en.ts`. El inglés no lo ha leído ninguna persona: solo lo cubren las pruebas.

Los efectos se sintetizan con WebAudio. La música es propia y va en archivos MP3 (`src/musica/`). Hasta la sexta versión también se sintetizaba y no había archivos de audio; el usuario pidió música adaptada a cada escenario, con sonidos del lugar.

- **Menú:** un tema propio en todas las pantallas fuera de la partida, mapa incluido. Al volver a él sigue por donde iba.
- **Partida:** el tema del escenario (Puerto, Ciudad, Nubes y Glaciar) empieza por su principio, con dos pistas en bucle: la base y una segunda que entra con la altura (5 m), el combo (2 y, entera, 4) o la velocidad (2,6 m/s) y baja con cada caída. «Otra vez» no lo reinicia; al acabar sigue más bajo.
- **Ambiente:** pista aparte con los sonidos del lugar (olas, gaviotas y sirena; coches, claxon y tranvía; viento y pájaros; ventisca y hielo). Suena el de la partida, el del escenario equipado en los menús y, en el mapa, el del mundo que se mira; fuera de la partida, más bajo.
- En pausa, con un panel sobre la partida o con la pestaña oculta, se para todo. El botón «Música» apaga también los ambientes.
- **Carga:** cada archivo se descarga solo cuando hace falta (o un poco antes) y nunca con la música apagada; se juega sin esperarlo, y mientras llega sigue bajo lo que sonaba. Lo descargado suena sin conexión (ver «Cómo funciona sin conexión»).
- **Rehacerla:** la componen los scripts de Python de `scripts/musica/` (fuera de Astro y TypeScript porque graban con FluidSynth y ffmpeg), con los instrumentos de MuseScore General (MIT): temas en `generar.py`, ambientes en `ambientes.py`, música de las escenas en `escenas.py` y sonidos fabricados y voces en `sonidos.py`. Hace falta `apt install fluidsynth musescore-general-soundfont ffmpeg` y `pip install mido numpy`; después, `python3 scripts/musica/generar.py [nombre…]` (sin nombres, todo; por ejemplo, `menu` o `ambiente-puerto`). Comando tomado del propio script, sin ejecutar al documentar. Si cambia lo que dura un tema o un ambiente, hay que cambiar `DURACION` en `src/juego/musica.ts`; los golpes de las escenas van al segundo con `src/juego/escenas.ts` (cómo añadir una, en [`historia.md`](docs/diseno/historia.md)).

## Compartir

Al acabar cualquier partida (libre, reto, reto experto, semana, nivel o Caja perdida), y en la ficha de un día jugado en Retos, se genera una **imagen PNG de 1080×1350** con la torre real (hasta 40 piezas; el resto, «+N»), los puntos, los datos de la partida y el dominio, con el tema y el escenario equipados (en los niveles desde el 11, el de su mundo).

- **Compartir:** si el navegador admite compartir archivos, se envían la imagen y el texto; si solo admite texto, el texto. Sin compartir del sistema, «Compartir» copia el texto con el enlace y dice «Copiado». «Descargar imagen» sale en la ficha de un día jugado (Retos) si no se pueden compartir archivos; en el fin de partida, solo en lugar de «Compartir» cuando compartir no tiene permiso (nunca los dos a la vez). Ya no hay «Copiar texto» ni miniatura de la imagen.
- **Pantalla de fin:** solo el resultado (altura y récord, o el sello de récord), lo propio del modo (medalla, estrellas o monedas), las novedades si las hay y tres botones: el principal (Otra vez, Siguiente nivel…), volver (Inicio o Mapa; cuando el principal ya es «Mapa», no sale) y «Compartir» (o «Descargar imagen» en su lugar, ver «Compartir»). Los botones no cortan su texto: si no caben en la fila, bajan a otra.
- **Texto, sin emojis:** `Torre Diaria #16: 1.240 puntos, 18,4 m, racha de 5 días.` / `¿Me superas? https://<origen>/?reto=16.1240`. En libre: `Torre Diaria: 2.310 puntos y 27,1 m en partida libre.` / `¿Me superas? https://<origen>/?libre=a1b2c3.2310`. En un nivel: `Torre Diaria: nivel 3 con 3 estrellas.` / `Juega en https://<origen>/`. En el reto experto (solo desde su fin): `Torre Diaria, reto experto #16: 1.800 puntos y 20,1 m.` / `¿Me superas? https://<origen>/`, sin `?reto=`. En la semana, `Torre Diaria, semana «Viento»: 1.800 puntos y 20,1 m.` con el mismo enlace. En una Caja perdida, `Torre Diaria: ¡caja perdida rescatada!` (o `Torre Diaria: una caja perdida espera su rescate.`) / `Juega en https://<origen>/`.
- **Enlaces:** `?reto=<día>.<puntos>` abre el aviso del reto de ese día (si no se ha jugado, es su intento oficial). `?libre=<código>.<puntos>` (código de 1 a 7 caracteres `[0-9a-z]`) hace jugar la misma partida libre del amigo. Los dos aceptan puntos hasta 999.999, miden 20 caracteres como mucho y, si no encajan en el formato, se ignoran. El origen sale de `location.origin`. La única dirección fija es la de la imagen de vista previa (`og:image`, `imagenEnlace` en `src/pages/index.astro`), porque debe ser completa: si cambia el dominio, se cambia ahí.

## Guardado

Todo va en `localStorage`, en cuatro claves. La principal es `torre-diaria:progreso`, con versión (3): monedas, temas y escenarios, récord libre, retos diarios (con la versión de las reglas de cada día), racha, estrellas de los niveles, ajustes de música, sonidos y vibración, estadísticas y partidas terminadas, y desde la v3 también los objetos de ayuda, las horas de los vídeos con premio, las compras con dinero (`{ id, producto, monedas, fecha }`, las 50 últimas) y los avisos ya vistos (`vistos`: las especiales, desde la v4 el tutorial y las novedades, y desde la v5 las mecánicas y las funciones; 16 de un máximo de 16, el tope de la v4: no cabe ninguno más).

**Quinta versión (`torre-diaria:v5`):** lo nuevo (día de la primera partida, misiones, cofres, logros pagados, reto experto y el permiso de medición) va en una segunda clave, para que una pestaña con la v4 no lo borre. La versión sigue en 3. Las monedas y los objetos ganados siguen en la principal, y las estrellas de los niveles, en `niveles` (0 es «pasado sin estrellas»).

**Sexta versión (`torre-diaria:v6`):** mundos heredados, derrotas seguidas, lo visto en la Tienda, días de cofre cobrados, la semana, gancho, estela y adorno en uso, temporada y adornos ganados. Aparte por el mismo motivo: una pestaña con la v5 no la conoce y no puede borrarla. Las monedas, `niveles` (también 41 a 55), las compras y el tema y escenario equipados siguen en la principal.

**Séptima versión (`torre-diaria:v7`):** escenas de la historia vistas o saltadas, cajas rescatadas y, desde la décima, los avisos ya vistos de las novedades (`avisos`, porque `vistos` está en su tope), aparte por el mismo motivo. Si falta o está corrupta, se lee vacía: las escenas y esos avisos vuelven a salir y se pierden las cajas rescatadas y sus temas.

- Se escriben `v7`, `v6`, `v5` y la principal, en ese orden (`v5`, `v6` y `v7` solo si cambian; `v6`, también si no existe); si una falla, las cuatro quedan como estaban. Así un fallo a medias puede perder un premio, pero no pagarlo dos veces.
- Si falta la principal o está corrupta, `v5`, `v6` y `v7` se dan por vacíos.
- Si falta `torre-diaria:v6` o está corrupta, se rehace heredando Ciudad y Nubes según los niveles 10 y 25.
- Si falta `torre-diaria:v5` o está corrupto, `v5` se lee vacío y lo demás se conserva: se pierden misiones, cofres y reto experto, y los logros ya conseguidos se vuelven a pagar (caso aceptado).
- Los `id` de `LOGROS` no se pueden cambiar: se volverían a pagar.
- La prueba de `src/logica/progreso.test.ts` exige que 365 días quepan en 100 KB sumando las cuatro.
- **Copia del progreso** (Ajustes): «Guardar copia» crea `torre-diaria-AAAA-MM-DD.json` (versión 2 del formato; las de la 1 se siguen leyendo) con las cuatro partes y una suma (CRC-32) que detecta archivos dañados, no trampas; se comparte o se descarga. «Recuperar copia» (solo con Ajustes abierto desde el inicio) admite 1 MB como mucho, valida campo a campo y antes de **sustituir** (nunca suma) compara estrellas, monedas y racha. El permiso de medición no viaja. Sin probar en un móvil real.


**Cuarta versión:** la versión del guardado sigue en 3; solo se añade `ajustes.idioma` (`"auto"`, `"es"` o `"en"`; ausente o raro se lee como `"auto"`) y los avisos nuevos en `vistos`. Quien ya jugó en la v3 (`tutorialVisto` o alguna partida) se lee con el tutorial visto y con los avisos de los objetos que ya tenía; las notas de Retos, Niveles y Tienda sí le salen una vez.

**Migración de la v2:** solo se añaden campos, así que un guardado v2 se lee entero y se completa con los valores por defecto (la música queda apagada si el sonido lo estaba; las partidas terminadas parten de las libres jugadas). Volver a la v2 lee el guardado v3, pero al guardar borra los campos nuevos. Cada día guarda los índices de sus piezas como tramos (`"0-11,13-40"`) y la imagen de un día pasado se rehace con la semilla. Cada guardado relee la clave antes de escribir, así que dos pestañas no se pisan las monedas. Si el almacenamiento falla (modo privado, cuota), el juego funciona sin guardar.

**Migración de la v1:** si no hay progreso v2 ni v3, el día jugado con la v1 (clave `torre-diaria:resultado`) se marca como jugado con las reglas anteriores, en piezas, sin medalla, monedas ni racha; no se convierten puntos. También se migran el récord libre y el aviso visto de `torre-diaria:libre`. Las claves de la v1 no se borran.

## Uso

Necesita Node 22.23.4 o posterior, el mínimo de Astro (probado con Node 24.18.0 y npm 11.16.0).

```sh
npm ci                                  # instalar
npx playwright install chromium         # navegador de las pruebas e2e (una vez)
npm run dev                             # servidor de desarrollo
npm test                                # pruebas de la lógica (Vitest)
npm run check                           # comprobación de tipos (astro check)
npm run build                           # compila a dist/
npm run build:demo                      # compilación de demostración en dist-demo/ (no se despliega)
npm run preview                         # sirve dist/
npm run e2e                             # pruebas en Chromium de escritorio, móvil y demostración (Playwright)
npm run e2e:motores                     # prueba informativa en Firefox y WebKit (no bloquea)
npm run medir                           # tiempo de jugar() y coste por paso en Node
npm run medir:duracion                  # duración, puntos y medallas con jugadores simulados
npm run medir:economia                  # ritmo de monedas y compras
npm run medir:niveles                   # comprueba los 55 niveles y propone los umbrales de estrellas (-- --mundo=puerto|ciudad|nubes|glaciar, --hilos=3)
npm run medir:ventajas                  # cuánto suben puntos y monedas las ventajas
npm run medir:semana                    # mide las metas de la regla de la semana
node scripts/copias-revision.ts <carpeta>   # copias de guardado para revisar escenas, mundos y cajas sin jugar niveles
npm run medir:experto                   # comprueba las medallas del reto experto
npm run medir:perdidas                  # comprueba la dificultad de las Cajas perdidas
python3 scripts/musica/generar.py       # rehace la música (ver «Ajustes, sonido y música»)
node scripts/generar-niveles.ts --mundo=ciudad   # propone niveles (puerto, ciudad, nubes o glaciar); los elegidos se copian a mano a niveles.ts
node scripts/generar-imagenes.ts        # redibuja los iconos y og.png de public/ (solo si cambia el logo)
CAPTURAS=1 npx playwright test e2e/capturas.spec.ts --project=escritorio   # capturas para revisar
```

`npm run e2e` compila y sirve `dist/` en el puerto 4329, `dist-demo/` en el 4330 (proyecto `demo`, solo escritorio) y `dist-medicion/` en el 4331 (solo para `medicion.spec.ts`), y corre con 2 hilos. Las e2e bloquean el service worker, salvo las que lo prueban. Las pruebas de fotogramas (`e2e/rendimiento.spec.ts`) van en dos proyectos aparte (`rendimiento-escritorio` y `rendimiento-movil`) que corren al final y de uno en uno, porque en paralelo con el resto la carga del equipo falsea la medida; con la variable `CI` se saltan. Para las pruebas, el contenedor `#juego` expone su estado en atributos `data-*` (`estado`, `modo`, `fase`, `x`, `objetivo`, `toques`, `puntos`, `altura`, `semilla`, `opciones`, `nivel`, `estrellas`…). Las piezas que una prueba quiere tirar o centrar se sueltan con un `pointerdown` lanzado dentro de la página, porque un toque desde Playwright llega cientos de milisegundos tarde con carga; la partida completa de `e2e/partida.spec.ts` y las pruebas de entrada usan toques y teclas reales. `npm run e2e:motores` necesita `npx playwright install firefox webkit`.

### Compilación de demostración

`npm run build:demo` (`astro build --mode demo --outDir dist-demo`) compila igual que la web, pero con pagos y vídeos simulados: una banda fija dice «Demostración: no se cobra nada y los vídeos son de prueba», la Tienda tiene la pestaña Monedas con paquetes de prueba (la compra abre «Pago simulado» con «Pagar» y «Cancelar»), los objetos muestran «≈ X,XX €» y «Gratis con vídeo», y «¿Seguir?» ofrece «Ver vídeo» (un vídeo de prueba de 3 s). Se elige con `import.meta.env.MODE`, así que `dist/` no lleva nada de esto (lo comprueba `e2e/compilacion.spec.ts`). Para verla: `npm run build:demo` y `npx astro preview --outDir dist-demo`. **No se despliega nunca.**

### CI

`.github/workflows/pruebas.yml` ejecuta `npm ci`, `npm run check`, `npm test` y `npm run build` en un trabajo, y las e2e (solo Chromium, `npm run e2e:ci`: las de `npm run e2e` sin los proyectos `rendimiento-*`, que en CI se saltan) repartidas en 3 trabajos a la vez con `--shard=N/3` (cada uno compila lo suyo), en cada pull request y al subir a `main`, con caché de npm y de Chromium, `concurrency` que cancela la ejecución anterior de la misma rama y un tope de 30 minutos por trabajo. Solo corre si el repositorio es público (`if: ${{ !github.event.repository.private }}`): en GitHub Actions los repositorios públicos no gastan cuota, pero uno privado sí. Si el repositorio pasa a privado, los trabajos no se ejecutan.

### Trabajar en la nube

Una sesión de Claude Code en la nube sigue el mismo proceso que en el equipo: las normas están en [`CLAUDE.md`](CLAUDE.md), el proceso y los requisitos (Node y Chrome) en [`docs/proceso/PROCESO.md`](docs/proceso/PROCESO.md) y las herramientas y límites gratuitos en [`docs/estrategia.md`](docs/estrategia.md). Al abrirla, `scripts/preparar-nube.sh` instala las dependencias; fuera de la nube no hace nada. Los agentes de `.claude/agents/` son copias: se regeneran con `npm run copiar:agentes`. Publicar se sigue haciendo desde el equipo.

### Desplegar en Cloudflare Pages (a mano)

Proyecto `torre-diaria` (Pages clásico, rama de producción `main`, subida directa sin Git), creado el 2026-11-09 con `wrangler pages project create torre-diaria --production-branch main --force`; el `--force` solo hizo falta al crearlo. Para cada nueva versión:

```sh
npm run build
npx wrangler pages deploy dist --project-name torre-diaria
```

Sin ordenador: comprime el contenido de `dist/` en un zip y súbelo en Cloudflare, en Deployments → Create deployment → Production (así se publicó la sexta). Desde una sesión en la nube `wrangler` no puede: el proxy cambia la clave temporal con la que sube los archivos y Cloudflare responde `8000013`.

Requiere iniciar sesión en Cloudflare con la cuenta del propietario (`wrangler` no es dependencia del proyecto: `npx` lo descarga). `public/_headers` pone la CSP (todo de `'self'`, sin orígenes externos ni `'unsafe-inline'`; `img-src` admite además `data:` por el favicon en SVG) y las demás cabeceras de seguridad. La imagen para compartir no necesita nada más: se dibuja en un `<canvas>` y se descarga con un enlace `blob:` temporal. La quinta versión se despliega igual, solo `dist/`: `medicion/` no se sube. Comprobado tras el primer despliegue: la web responde 200 con la CSP de `public/_headers`, carga sin errores de consola y se puede jugar.

### Quitar el service worker

Desde la quinta versión, `npm run build` escribe `dist/sw.js` (plantilla en `scripts/sw.js`), que guarda la página en cada navegador para jugar sin conexión. Si da problemas, o si se vuelve a una versión anterior a la quinta, hay que publicar en su lugar `scripts/sw-baja.js`, que borra esa copia y se da de baja sin tocar el progreso:

```sh
npm run build                                # la versión que se quiera publicar
cp scripts/sw-baja.js dist/sw.js             # al volver a una versión vieja, cópialo antes: allí no existe
npx wrangler pages deploy dist --project-name torre-diaria
```

- **Toda vuelta a una versión sin service worker se despliega así.** No uses a solas el botón de volver atrás de Cloudflare: sin `sw.js`, Pages responde con la página a `/sw.js`, el navegador la rechaza y el service worker viejo sigue instalado.
- Déjalo publicado: cada navegador lo quita cuando vuelve a entrar, a veces a la segunda visita.
- Mientras tanto se ve la versión publicada, porque la página va primero a la red; la copia vieja solo sale sin conexión o si la red tarda más de 3 s.
- Para volver a tenerlo basta con desplegar un `npm run build` normal.

Lo comprueba `e2e/instalable.spec.ts`.

**Volver de la séptima a la sexta:** despliegue normal, porque la sexta ya tiene `sw.js` (sin probar). La sexta no toca `torre-diaria:v7`, que sigue ahí al volver; no lee las copias de la versión 2 (dice que son de una versión más nueva), y la caché de música se queda en el navegador sin usarse.

**Volver de la sexta a la quinta** (según [`impacto.md`](docs/proceso/sexta-version/impacto.md)): es un despliegue normal, porque la quinta ya tiene `sw.js`. No se pierde nada: los niveles pasados con 0 estrellas se ven sin pasar, los temas nuevos como Riso y el Glaciar como Puerto, y al volver a la sexta está todo.

**Volver a la cuarta versión** (`f84c0a8`, sin `sw.js`). Desde Git Bash, en la rama que tenga la quinta:

```sh
cp scripts/sw-baja.js ../sw-baja.js        # antes de cambiar: la v4 no lo tiene
git switch --detach f84c0a8
npm ci && npm run build
cp ../sw-baja.js dist/sw.js
npx wrangler pages deploy dist --project-name torre-diaria --branch main   # sin --branch, fuera de main sería una vista previa
git switch -
```

Esta secuencia no se ha ejecutado. El progreso no se pierde: la v4 no toca `torre-diaria:v5`, que sigue ahí al volver a la v5.

### Cómo funciona sin conexión

- `sw.js` guarda `/` y `_astro/` (sin los MP3), todo junto al instalarse o nada, y nunca al navegar. Ni `/api/`, ni el manifiesto ni los iconos pasan por él.
- La música va en una caché aparte (`musica-torre-diaria`): cada archivo se guarda la primera vez que se descarga, se conserva entre versiones y se borra cuando ninguna lo usa. `sw-baja.js` también la borra.
- La página va primero a la red; si falla o tarda más de 3 s, sale la copia.
- Al publicar otra versión, el service worker nuevo se activa solo. La página se recarga una vez y solo en el inicio, sin nota a la vista y sin `?reto=` ni `?libre=`. Se conservan la copia nueva y la anterior.
- La versión sale del contenido (`scripts/service-worker.ts`), y el service worker no se instala si la página servida es de otra versión (a mitad de un despliegue).
- Instalable con `public/manifest.webmanifest` y sus iconos; `public/og.png` es la imagen de vista previa de los enlaces.

## Medición anónima (apagada y sin publicar)

Está programada, pero en lo que se publica no hay interruptor, petición ni servidor: `MEDICION_ACTIVA` (`src/juego/medicion.ts`) solo es cierta en la compilación de prueba (`--mode medicion`). Encendida, y solo con permiso, enviaría una vez al día los días desde la primera partida, el nivel pendiente y sus derrotas. El servidor, `_routes.json`, `wrangler.jsonc` y la migración están en [`medicion/`](medicion/); la consulta, en `scripts/retencion.sql`.

Los pasos para activarla están en [`desarrollo.md`](docs/proceso/quinta-version/desarrollo.md) («Para activar la medición más adelante»), y los riesgos, en [`impacto.md`](docs/proceso/quinta-version/impacto.md). Antes falta:

- **Decidir:** publicarla con permiso (datos parciales) o esperar asesoría legal, y aceptar que un abuso de `/api/medida` agote la cuota diaria de Workers de la cuenta, que usan otros proyectos.
- **Aprobación y cuenta del propietario** para crear la base D1 y desplegar.
- **Comprobar:** que `wrangler.jsonc` no cambia la configuración actual de Pages, la consulta con la base remota, que `/` no invoca Functions y que una vista previa no escribe en la base.

## Estructura

- `src/logica/`: lógica pura, sin navegador. `semilla.ts` (fecha UTC, número de día, generador y código de partida libre), `piezas.ts` (secuencia), `simulacion.ts` (física con planck, vidas, objetivos de nivel, especiales, ayudas y `jugar(semilla, toques, opciones)`), `ritmo.ts` (curva de velocidad v3), `especiales.ts`, `hielo.ts`, `movimiento.ts` (péndulo, grúa y base móvil), `bultos.ts` (qué bulto es cada pieza y cuánto pesa), `puntuacion.ts` (puntos, combo y vidas), `niveles.ts`, `bichos.ts` (cuándo viene cada bicho y sus puntos), `ventajas.ts`, `semana.ts`, `temporada.ts`, `perdidas.ts`, `copia.ts`, `viento.ts`, `funciones.ts`, `misiones.ts`, `logros.ts`, `experto.ts`, `premios.ts`, `medida.ts`, `economia.ts`, `diarios.ts` (medallas por versión de reglas y racha), `catalogo.ts`, `objetos.ts` (objetos de ayuda), `tienda.ts` (productos de dinero y acreditación), `recompensas.ts` (política de vídeos con premio), `progreso.ts` (guardado v3, `v5`, `v6`, `v7` y migración), `tarjeta.ts`, `reto.ts` (enlaces `?reto=` y `?libre=`) `registro.ts` (lectura de la v1), `avisos.ts` (avisos vistos), `idioma.ts` (elegir idioma) y `textos/` (diccionarios `es.ts` y `en.ts`).
- `src/juego/`: pantalla. `flujo.ts` (máquina de estados pura de las pantallas, con las pantallas `tutorial` e `historia`), `principal.ts` (une todo con el DOM), `inicio.ts` (pantalla de inicio), `idioma.ts` (idioma de la página y `tx`), `introduccion.ts` (tutorial y avisos), `bucle.ts` (paso fijo), `dibujo.ts` (lienzo), `equipaje.ts` (las piezas como bultos), `fauna.ts` (bichos en pantalla), `balcones.ts` (los balcones y quien espera), `cajas.ts` (las amigas), `mascota.ts`, `efectos.ts`, `sonido.ts` y `haptica.ts` (jugosidad), `musica.ts`, (música), `historia.ts`, `proyector.ts`, `escenas.ts`, `cine.ts` y `reparto.ts` (la historia; `proyector.ts` y `escenas.ts` se cargan aparte), `misiones.ts` (pantalla Misiones), `filas.ts`, `logo.ts`, `temas.ts` (paleta, temas y escenarios), `pantallas.ts` (HUD, pausa, «¿Seguir?» y fin), `retos.ts`, `mapa.ts` (niveles), `grua.ts` (ganchos y estelas), `adornos.ts`, `copia.ts` y `tienda.ts` (la Tienda, antes Colección), `imagen.ts` y `compartir.ts` (imagen PNG y compartir), `pestanas.ts`, `instalacion.ts` (service worker e instalar), `medicion.ts` (apagada), `anuncios.ts` y `pagos.ts` (interfaces sin proveedor) y `demo.ts` (solo en la compilación de demostración).
- `src/pages/index.astro` y `src/estilos.css`: la única página. `src/componentes/`: los dibujos del mapa. `src/musica/`: los MP3 y las voces de las escenas (`voces.json`).
- `e2e/`: pruebas de Playwright. `scripts/`: jugadores simulados, mediciones, generadores (`musica/`, la música), service worker, `planck-ligero.ts` (quita de lo compilado las uniones de planck que el juego no usa, para que el JavaScript quepa bajo el tope; solo queda `WeldJoint`, `node_modules` no se toca y la compilación falla si planck cambia por dentro), consulta de la medición, copia de los agentes y preparación de la nube. `medicion/`: servidor de la medición, sin publicar. `public/`: cabeceras, fuentes, manifiesto e imágenes.

## Anuncios

No hay anuncios ni pagos. `src/juego/anuncios.ts` define la interfaz `Anuncios` y `anunciosNulos`, que no hace nada; las llamadas (`partidaEmpieza`, `partidaPara` e `intersticial` al pulsar «Otra vez» o «Siguiente nivel») salen de las transiciones del flujo y se prueban con Vitest. Los vídeos con premio (monedas, objeto y «seguir») tienen botón solo si `disponible("recompensado")`: en la web, nunca. `src/juego/pagos.ts` hace lo mismo con los pagos (`pagosNulos`). No hay SDK, ni peticiones a otros orígenes, ni botones de anuncio o de compra con dinero. La compilación elige la implementación con `PUBLIC_PLATAFORMA` (solo existe la web) y, en la demostración, con `import.meta.env.MODE`. El plan está en `docs/diseno/anuncios.md` y `docs/diseno/tienda-y-pagos.md`.

## Por qué estas herramientas

- **Astro sin React (D1 de la v1, S13).** La interfaz es un lienzo y unos pocos paneles; React añadiría peso sin necesidad. Astro compila a una página estática para Cloudflare Pages.
- **planck para la física (D2).** Box2D en TypeScript (MIT), fijado a la versión exacta `1.5.1` y solo importado por `src/logica/simulacion.ts`; las pruebas doradas fallan si una actualización cambia los resultados.
- **Bricolage Grotesque** (OFL-1.1) empaquetada desde npm: solo los subconjuntos latino y latino extendido del eje de peso. Licencia en `dist/fuentes/OFL.txt`.
- **Efectos sintetizados con WebAudio y música en MP3** (ver «Ajustes, sonido y música»). Lo que se ve en el juego se dibuja en canvas, SVG o CSS. Hasta la quinta versión `dist/` no llevaba imágenes de mapa de bits; ahora lleva cinco PNG (iconos y `og.png`), obligatorios para instalar y para la vista previa del enlace (lista cerrada en `e2e/compilacion.spec.ts`).
- **GitHub Actions (S21):** gratis en repositorios públicos.

## Limitaciones y lo que no se ha comprobado

- **Duodécima versión** (2026-12-31): la física nueva y los balcones, sin probar en un móvil real ni con personas, y sin medir fotogramas en el equipo del usuario.
- **Novena a undécima versión** (2026-12-31): sin probar en un móvil real ni con personas (los bichos, la grúa y las dos torres, incluidos), y sin medir fotogramas.
- **Octava versión** (2026-12-28): la música, los ambientes y las voces nuevos faltan por escuchar (Claude no puede; los tiene que oír el usuario), y no se ha probado en un móvil real.
- **Sexta versión sin probar con personas o en un móvil real** (2026-12-28; lista al día en [`estado.md`](docs/proceso/sexta-version/estado.md)).
- **Perder adrede paga algo más que jugar normal** (simulado el 2026-12-31, ya en la quinta): con 25 o 30 piezas, menos de un 3 % más de monedas por minuto. `npm run medir:economia` termina con código 1 por esto.
- **Niveles y ayuda:** el novato simulado gana menos de 3 de 20 veces los niveles 19, 21, 23, 24, 25, 31, 35, 40, 45, 46, 48 (ninguna), 49 y 52; con toda la ayuda, 7 o más de 20 (2026-12-31; simulado, no con personas).
- **Fondo del mapa:** `e2e/niveles.spec.ts` le pone un tope de 135 nodos SVG (110 hasta la séptima; subió por los rincones de las Cajas perdidas), 50 de ellos del mapa. El recuento actual no se ha medido al documentar.
- **Duración, dificultad y economía sin probar con personas.** Todas las cifras salen de jugadores simulados, que en la v1 duraban el doble que las partidas reales. En los niveles, las estrellas pueden quedar difíciles o fáciles con personas.
- **Fluidez del nivel 40 en móvil, pendiente de comprobar en el equipo del usuario.** En la quinta era irregular allí (4 de 6 medidas dentro de 33 ms). La sexta pinta menos (copia la plataforma y las piezas posadas en píxeles enteros y, si la media de 60 fotogramas pasa de 24 ms, baja el lienzo táctil a 1 píxel por píxel CSS), pero la nube no reproduce la lentitud. Se comprueba con `npx playwright test rendimiento --project=rendimiento-movil --no-deps --workers=1`.
- **Dificultad de los niveles 11 a 55 sin jugar por personas.** Las cifras son de jugadores simulados (ver [`mediciones.md`](docs/proceso/sexta-version/mediciones.md)).
- **Reloj del equipo adelantado:** el cofre ya no se cobra dos veces, pero adelantarlo, jugar y volver sigue perdiendo lo que llevaban las misiones.
- **Fotogramas sin medir en un móvil real.** Solo con Chromium de escritorio y emulando un Pixel 7 con la CPU 4 veces más lenta; en headless el lienzo se pinta por software en el hilo principal, así que la emulación es más pesimista que un móvil con GPU. En pantallas táctiles el lienzo usa como mucho 1,25 píxeles por píxel CSS (desde la v3; antes 1,5; la sexta puede bajarlo a 1), así que en móviles de alta densidad se ve algo menos nítido que en escritorio. Las pruebas fijan la fecha con `page.clock`, que también sustituye `requestAnimationFrame` por temporizadores: los fotogramas se miden con ese reloj.
- **Sonido en iPhone:** con el interruptor de silencio, WebAudio no suena; y como el `AudioContext` se abre justo después del primer gesto, el sonido puede empezar en el segundo toque. iOS no vibra.
- **Compartir sin probar en dispositivos reales.** Las pruebas simulan `navigator.share` y `navigator.canShare`. En Safari, si compartir llega tarde respecto al toque, da `NotAllowedError` y se ofrece descargar la imagen (en el fin, en lugar de «Compartir»).
- **Igualdad entre pantalla y Node** solo en el mismo navegador y con partidas cortas: planck usa `Math.sin`, `Math.cos` y `Math.atan2`, que pueden diferir en el último decimal entre motores (y entre Chrome y Node). Por eso las pruebas comparan la altura con 9 decimales. En otros navegadores la misma secuencia de toques puede dar otra puntuación.
- **En los niveles 1, 2, 3 y 5** (lentos y cortos) el medio simulado saca 3 estrellas siempre (2026-12-31).
- **Partidas más cortas que el objetivo** (reto diario simulado, 2026-12-31): el medio dura 113 s (se buscaba de 120 a 300) y el experto 141 s (de 240 a 720). Ver Mediciones.
- **Reglas 3 en lo ya publicado:** los enlaces `?reto=` y `?libre=` compartidos con la v2 comparan puntos de reglas distintas (el enlace no lleva versión). Con la v4 ya no se juegan ni se repiten días pasados (los de la v2 y la v3 solo se ven), así que eso solo afecta a los enlaces. Recargar la página durante el reto oficial lo reinicia sin que cuente (viene de la v2).
- **Economía:** en la medida de la sexta el novato simulado no completaba el álbum en 120 días; el 2026-12-31 lo completa (ver Mediciones).
- **Pagos y vídeos sin proveedor:** solo se ven en la compilación de demostración. Lo comprado solo viviría en `localStorage` (sin restaurar compras) y harían falta cuentas, precios y asesoría (`docs/diseno/tienda-y-pagos.md`).
- **En la primera visita**, la música no suena hasta el primer toque (política de reproducción automática).
- **Sin comprobar a mano la tercera versión** (partidas con la música, si las especiales se entienden sin el aviso y si «¿Seguir?» molesta): lo anota el probador en `docs/proceso/tercera-version/pruebas.md`. El CI de GitHub con la v3 pasó el 2026-11-10 en unos 4 min (3 trozos de e2e en paralelo, el más largo 4 min 7 s; R17 ≤ 20 min cumplido).
- **El progreso se pierde si se borran los datos del navegador** (sin servidor no se puede evitar). Los navegadores integrados de WhatsApp o Instagram guardan su propio progreso.
- **Quinta versión sin comprobar:** móvil real, Safari, Firefox (`e2e:motores` no se ejecutó), instalar en Android o iPhone, la vista previa del enlace en WhatsApp y el CI en GitHub.
- **Sin comprobar:** Firefox (Windows no deja ejecutarlo en este equipo), Safari en iPhone y navegadores Android reales. El CI en GitHub se comprobó con la v2: la primera ejecución (2026-11-09, push a `main`) pasó en 7 min 47 s, con un tiempo máximo de 30 minutos; con la v3 y las e2e en 3 trozos pasó el 2026-11-10 en unos 4 min (el primer intento falló por una carrera en una ayuda de prueba, `soltarA`, corregida en 24f1ac7).
- Sin ranking ni servidor. La interfaz va en español e inglés; con cualquier otro idioma del navegador sale en inglés.
- **Cuarta versión sin comprobar a mano** (2026-11-26): el inglés leído por una persona, si el tutorial y los avisos se entienden, y la barra lateral en un móvil real. Con el equipo cargado, `compartir.spec.ts` falla a veces con `download.path: canceled` (repetido solo, pasa). Corregido el 2026-12-25: el rótulo «Récord» (en inglés, «Best») va a la izquierda de la línea, tras las marcas de metros, donde la barra no lo tapa, y el fin ya no muestra cuatro botones (antes «Descargar imagen» no contaba en el tope de tres).
- **Reglas 4 en lo ya publicado:** quien ya juega pierde los días atrasados, el cemento actúa antes y las especiales salen en otras piezas; los enlaces `?reto=` y `?libre=` de la v3 comparan puntos de reglas distintas.

## Segunda fase: ranking compartido

No está hecha. Haría falta una base D1 y Pages Functions en Cloudflare, y decidir sobre nombres y moderación. Sin registro, cualquier puntuación enviada se puede falsificar, salvo que el servidor vuelva a simular la partida con `jugar(semilla, toques, opciones)`. Eso no cabe tal cual en 10 ms de CPU por petición (límite de un Worker gratuito): una partida de 40 piezas tarda unos 640 ms en Node. Además, ni un Worker con V8 reproduce al bit una partida de Chrome, así que habría que validar con margen.

## Mediciones

Salvo la sexta (nube), en el equipo Windows con Node 24.18.0 y Chromium de Playwright. Las cifras caducan: repítelas con el comando indicado tras cambiar el código.

### Duodécima versión (2026-12-31, en la nube)

Jugadores simulados con la física nueva; no sustituyen a probar con personas.

- **Reto diario** (`npm run medir:duracion`, días 1 a 30):

  | Perfil | Duración mediana | Piezas | Puntos | Bronce o más | Plata o más | Oro |
  |---|---|---|---|---|---|---|
  | novato | 88 s | 27 | 847,5 | 67 % | 0 % | 0 % |
  | medio | 113 s | 36 | 1.595 | 100 % | 50 % | 17 % |
  | experto | 141 s | 50 | 2.362,5 | 100 % | 87 % | 57 % |

  El novato está en su objetivo de duración (60 a 150 s); el medio (120 a 300) y el experto (240 a 720) quedan por debajo.
- **Reto experto** (`npm run medir:experto`): novato con bronce o más el 60 % de los días, medio con plata o más el 63 % y experto con oro el 50 %. El script propone otros umbrales en parte de las mecánicas (por ejemplo, plata de «Las dos», 1.450 frente a 1.000) y por eso termina con código 1.
- **Semana** (`npm run medir:semana`, 30 semanas por regla): llega a la meta del 50 al 63 % de las veces el novato y del 87 al 100 % el medio.
- **Niveles** (`npm run medir:niveles`): los cuatro mundos sin fallos y las tres puertas bien. Solo el nivel 17 tiene un umbral distinto del propuesto (220 puntos para 1 estrella; propone 200). El Glaciar se repitió tras ajustarlo.
- **Cajas perdidas** (`npm run medir:perdidas`, 100 intentos; cifras de [`estado.md`](docs/proceso/duodecima-version/estado.md), no repetidas al documentar): el medio rescata del 20 al 33 % y el experto, el 72 % o más.
- **Economía** (`npm run medir:economia`, 120 días; 10, 15 y 25 min al día; plan «temas»):

  | Perfil | Monedas al día | Primera compra | Artículos el día 7 | Catálogo completo |
  |---|---|---|---|---|
  | novato | 785 | 2,9 min | 3 | día 69 |
  | medio | 1.200 | 3,3 min | 4 | día 44 |
  | experto | 1.927 | 4,9 min | 5 | día 27 |

- **Tamaño del JavaScript**, con gzip de nivel 9 sobre el `dist/` compilado tras el último cambio de `src/`: al abrir (el `.js` de la página y `sw.js`), **146.166 bytes** (tope: menos de 153.600); con la historia, **164.573** (tope: menos de 184.320). Se repite con `npm run build` y `npx playwright test compilacion -g "150 KB" --project=escritorio`.
- **Pruebas:** según `estado.md`, Vitest 767 de 767 y Playwright 446 de 446 (esta, antes de la revisión); no repetidas al documentar.

### Novena a undécima versión (2026-12-31, en la nube)

- **Tamaño del JavaScript**, con gzip de nivel 9 sobre un `dist/` compilado tras el último cambio de `src/`: al abrir (el `.js` de la página y `sw.js`), **144.134 bytes** (tope: menos de 153.600); en total, **162.541 bytes** (tope: menos de 184.320), con los 18.407 de la historia en su archivo aparte. Se repite con `npm run build` y `npx playwright test compilacion -g "150 KB" --project=escritorio`.
- **Niveles** (`npm run medir:niveles`): los cuatro mundos sin fallos, 0 umbrales distintos de los de la tabla y las tres puertas bien (según [`estado.md`](docs/proceso/undecima-version/estado.md); no repetido al documentar). Desde la décima se pide una mediana al ganar de 20 a 120 s en el Puerto y, en los demás mundos, de 15 a 120 s por nivel (jefes, de 25 a 150), porque los niveles son más cortos y variados (`scripts/niveles.ts`). Los tiempos de la nube no se comparan con los del equipo del usuario.

### Octava versión (2026-12-28, en la nube)

- **Música:** los 18 MP3 de `src/musica/` suman 7.367.958 bytes; el menú, 0,63 MB; cada escenario (base y segunda pista), de 0,74 a 1,17 MB; cada ambiente, de 0,43 a 0,49 MB, y cada escena, de 0,23 a 0,26 MB. Con la historia en plano secuencia (mismo día), los 18 suman 7.768.278 bytes y cada escena, de 0,31 a 0,33 MB. Se repite con `wc -c src/musica/*.mp3`.
- **Tamaño del JavaScript** (2026-12-28): 150.894 bytes (tope: 153.600), sumando cada `.js` de `dist/` (incluido `sw.js`) comprimido con gzip de nivel 9, como lo mide `e2e/compilacion.spec.ts`. Medido sobre un `dist/` posterior al último cambio de `src/`, sin recompilar. Se repite con `npm run build` y `npx playwright test compilacion -g "150 KB" --project=escritorio`.
- Los fotogramas de esta versión no se han medido al documentar.

### Séptima versión (2026-12-28, en la nube)

- **Música:** los 13 MP3 de `src/musica/` suman 4.652.100 bytes; cada escenario (base y segunda pista), de 0,74 a 1,17 MB. Se repite con `wc -c src/musica/*.mp3`.
- El tamaño del JavaScript y los fotogramas de esta versión no se han medido al documentar.

### Sexta versión (2026-12-27 y 28, en la nube)

Todo en [`mediciones.md`](docs/proceso/sexta-version/mediciones.md): niveles y puertas (`npm run medir:niveles`), ventajas (`npm run medir:ventajas`), semana (`npm run medir:semana`), economía y temporada (`npm run medir:economia`), peso y fotogramas. Los tiempos de la nube no se comparan con los del equipo del usuario.

### 2026-12-27 (quinta versión)

El detalle está en [`mediciones.md`](docs/proceso/quinta-version/mediciones.md) y [`pruebas.md`](docs/proceso/quinta-version/pruebas.md). Equipo: i5-7200U (2 núcleos), Windows 10.

- **Pruebas** (2026-12-27): `npm test`, 652 pruebas en 49 archivos, todas pasan; `npm run check`, 0 errores. La última e2e completa (vuelta 1 de correcciones, antes de los últimos cambios de dibujo; `escritorio`, `movil` y `demo` en 6 trozos): 385 pasan, 190 se saltan y 0 fallan, 34,5 min en total.
- **Tamaño** (2026-12-27, `npm run build` y `gzip -9 -c` del `.js`): **113.706 bytes** (tope: 150 KB). `public/og.png`, 108.628 bytes (tope: 300 KB).
- **Fotogramas** (2026-12-27, p95 en ms, 20 s por medida, móvil emulado con CPU ×4, límite 33): libre 27, 26, 26, 28, 25, 26; nivel 40, 30, 28, 37, 39, 29, 29; reto experto 28, 30, 27, 25, 31, 29. Escritorio (límite 25): 18 a 19. Se repite con `npx playwright test rendimiento -g fotogramas --project=rendimiento-movil --no-deps --workers=1 --repeat-each=2`.
- **Niveles** (2026-12-25, `npm run medir:niveles`): Puerto 18 s, Ciudad 67 s y Nubes 80 s, sin fallos. El experto gana y saca 3 estrellas siempre en los 40; el medio tarda de 20,6 a 70,8 s en los niveles 11 a 40 (jefes: 96,2 y 113,2 s).
- **Reto experto** (2026-12-27, `npm run medir:experto`, 37 s): novato con bronce o más el 57 % de los días, medio con plata o más el 57 % y experto con oro el 80 %. Los umbrales propuestos coinciden con los del código.
- **Economía** (2026-12-27, `npm run medir:economia`, sin fallos; incluye niveles, misiones, experto y logros). Plan «temas», 45 días:

  | Perfil | Monedas al día | Primera compra | Artículos el día 7 | Catálogo completo |
  |---|---|---|---|---|
  | novato | 614 | 6,7 min | 2 | día 41 |
  | medio | 1.271 | 3,2 min | 4 | día 20 |
  | experto | 2.661 | 4,5 min | 5 | día 10 |

- **Duración** (2026-12-25, `npm run medir:duracion`): las mismas cifras que la cuarta versión.

### 2026-11-26 (cuarta versión)

El detalle está en `docs/proceso/cuarta-version/mediciones.md` y `pruebas.md`. Mismo equipo (Windows 10, Node 24.18.0).

- **Pruebas:** `npm test`, 531 pruebas en 39 archivos, todas pasan (25,97 s, comprobado el 2026-11-26); `npm run check`, 0 errores (probador, 2026-11-26). `npm run e2e` (suite completa tras el bloque G, 2026-11-26): 23 min 6 s, 308 pasan, 121 se saltan y 2 fallan (uno arreglado en el código y otro, `compartir.spec.ts`, una descarga cancelada con el equipo cargado; pasa repetido solo); en la ejecución del probador (22,0 min) falló otra vez un solo test de `compartir.spec.ts`, de forma intermitente. Las 95 e2e de los cinco arreglos finales pasan (probador, vuelta 2). Antes de desplegar (2026-12-25), suite completa en local sin fallos (320 pasan, 125 se saltan, 22,7 min) y CI en verde en unos 7 min. Se repite con `npm run e2e`.
- **Tamaño (`npm run build` y `gzip -9 -c` del `.js`):** el JavaScript de `dist/` ocupa **102.311 bytes con `gzip -9`** el 2026-11-26 tras las correcciones (en el cierre del bloque G eran 102.168 y el probador midió 102.113; v3: 93.339; tope: 150 KB). Los diccionarios `es.ts` y `en.ts` miden unos 4,2 KB cada uno con gzip (238 claves).
- **Fotogramas** (`--project=rendimiento-escritorio --project=rendimiento-movil --no-deps --workers=1`, con la barra lateral y el anillo): escritorio, mediana 16,0 ms y p95 17,0 ms (≤ 17,5 y ≤ 25); móvil con CPU ×4, mediana 17,0 ms y p95 27,0 ms (≤ 33; v3: 31). Sin medir en un móvil real.
- **Cemento al apoyarse (C17):** entre el primer contacto y la piedra, mediana 0 pasos, p90 0 y p95 0 (1.950 cementos, días 1 a 30), y 30 de 1.950 (1,5 %) pasan de 30 pasos. Coste (`npm run medir`): 0,069 ms por paso con 10 piezas y 0,066 con 150; partida de 40 piezas, 480 ms de mediana.
- **Duración y medallas (C22, `npm run medir:duracion`, 1 min 15 s):** con `RESPIRO_CAIDA` 5 y las reglas 4 el novato da una mediana de **65,7 s** (60 a 150), el medio **145,6 s** y el experto **257,4 s**; puntos medianos 520, 2.717,5 y 7.242,5. Con `UMBRALES[4]` (500, 2.700 y 6.800): novato con bronce o más el **53 %** de los días, medio con plata o más el **50 %** y experto con oro el **80 %**. Especiales por partida: 1,6, 6,3 y 14,4.
- **Niveles (C22, `npm run medir:niveles`, 31 s):** `p2`/`p3` nuevos en el 4 (750/800), 7 (800/1.050), 8 (750/900) y 9 (850/950); sin fallos. El novato gana los niveles 1 a 5 en 9 de 10 o más y el medio cada nivel en 8 de 10 o más; mediana del medio al ganar, 31,9 s.
- **Economía (C22, `npm run medir:economia`, 26 s):** el experto gana unas 2.506 monedas al día y con el Oro a 6.300 completaba el catálogo el día 6 (se pedía no antes del 7), así que el Oro pasa a 7.000: ahora el experto completa el día 7, el medio el 13 (con objetos, el 15; con vídeos, el 11) y el novato el 29. Primera compra del novato, 10,3 min; el medio tiene 3 temas el día 7. Los scripts no simulan días atrasados.
- **Capturas:** 28 PNG en `docs/proceso/cuarta-version/capturas/` (`CAPTURAS=1 npx playwright test e2e/capturas.spec.ts --project=escritorio -g "cuarta versión"`).

### 2026-11-10 (tercera versión)

El detalle, con las variantes probadas, está en `docs/proceso/tercera-version/mediciones.md`.

- **Pruebas:** `npm test`, 464 pruebas en 35 archivos, todas pasan (comprobado de nuevo el 2026-11-10; el detalle de `mediciones.md` anotó 454 antes de las últimas pruebas); `npm run check`, sin errores. `npm run e2e`, 237 pasan y 84 se saltan (capturas y pruebas de un solo proyecto: teclado, solo táctil o solo escritorio), en unos **26 min** con 2 hilos (25 min 49 s y 26 min 54 s en las dos últimas ejecuciones, las dos sin fallos). En CI no se ha medido aún (R17 pide ≤ 20 min allí).
- **Tamaño (`npm run build` y `gzip -9 -c` de cada `.js`):** el JavaScript de `dist/` ocupa **93.029 bytes con `gzip -9`** (v2: 79.889; presupuesto: 150 KB); planck son unos 54,8 KB de ellos. Sin imágenes ni audio.
- **Fotogramas (A2 y D4, proyectos `rendimiento-*` de `npm run e2e`, 20 s jugando sola con la música sonando):** escritorio 1280×800, mediana 16 ms y p95 18 ms (límites 17,5 y 25); móvil (Pixel 7) con la CPU 4 veces más lenta y el lienzo a 1,25 píxeles por píxel CSS, mediana 17 a 18 ms y **p95 31 ms** al final de `npm run e2e` en tres ejecuciones (límite 33). Con el lienzo a 1,5 píxeles por píxel CSS, el móvil daba de 32 a 34 ms (35 a 36 al final de `npm run e2e`); un perfil con la traza de DevTools mostró el coste repartido en el pintado del lienzo por software, y con 1,25 da de 29 a 31 ms (`npx playwright test --project=rendimiento-movil --no-deps --workers=1`, cuatro vueltas). **Sin medir en un móvil real.**
- **Guardado (C1, `src/logica/progreso.test.ts`):** 365 días de partidas largas de experto con los tres objetos al máximo y 50 compras, **52.607 bytes** (límite 100 KB). Un guardado v2 se lee entero (pruebas de «guardado v3 con migración aditiva»).
- **Coste por paso con especiales (`npm run medir`):** 0,097 ms por paso tras la pieza 10 y 0,014 ms tras la 150 (cociente 0,14; límite 2). Partida de 40 piezas: mediana de 400 ms.
- **Duración y medallas (L1, `npm run medir:duracion`, días 1 a 30, 1 min 57 s):** con las reglas 3 y las especiales; los jugadores simulados no usan objetos.

  | Perfil | Primera pieza | Entre piezas (1 a 10) | Décima pieza | Duración | Puntos | Especiales por partida |
  |---|---|---|---|---|---|---|
  | novato (±180 ms) | 2,02 s | 2,63 s | 29,1 s | **60,1 s** | 485 | 1,8 |
  | medio (±90 ms) | 1,98 s | 2,48 s | 24,9 s | **145,1 s** | 2.640 | 6,1 |
  | experto (±40 ms) | 2,00 s | 2,45 s | 24,9 s | **261,8 s** | 7.102,5 | 15,6 |

  Objetivos: primera pieza en el centro en ≤ 2,0 s, ≤ 2,6 s entre piezas para el medio y las duraciones de la v2 (novato de 60 a 150 s: queda a 0,1 s del mínimo). Medallas de las reglas 3 (bronce 450, plata 2.600, oro 6.750): novato con bronce o más el **60 %** de los días, medio con plata o más el **57 %** y experto con oro el **77 %**.
- **Niveles (L2, `npm run medir:niveles`, 72 s):** cada perfil juega cada nivel 10 veces. El novato gana los niveles 1 a 5 en 9 o 10 de 10; el medio gana cada nivel en 8 de 10 o más; el experto saca 3 estrellas siempre. Mediana de duración de las partidas ganadas por el medio, **31,7 s** (objetivo de 30 a 120).

  | Nivel | Objetivo | Vidas | Velocidad | p2 | p3 | Novato: ganadas | Medio: ganadas, 3 estrellas y s al ganar |
  |---|---|---|---|---|---|---|---|
  | 1 | Coloca 5 piezas | 3 | 1,1 | 150 | 200 | 10 | 10, 10, 14,5 s |
  | 2 | Llega a 3 m | 3 | 1,1 | 50 | 100 | 10 | 10, 10, 11,7 s |
  | 3 | Haz 4 perfectos | 3 | 1,1 | 50 | 100 | 10 | 10, 10, 11,8 s |
  | 4 | Coloca 14 piezas | 3 | 1,5 | 800 | 900 | 9 | 10, 4, 33,2 s |
  | 5 | Haz un combo de 4 | 3 | 1,0 | 50 | 100 | 9 | 10, 10, 12,6 s |
  | 6 | Llega a 8 m | 2 | 1,7 | 800 | 850 | 1 | 10, 9, 46,3 s |
  | 7 | Coloca 16 piezas | 1 | 1,8 | 750 | 1.000 | 0 | 9, 1, 38,6 s |
  | 8 | Consigue 750 puntos | 3 | 1,6 | 750 | 800 | 0 | 10, 2, 42,3 s |
  | 9 | Llega a 10 m en 18 piezas | 3 | 1,7 | 850 | 900 | 0 | 8, 3, 39,6 s |
  | 10 (jefe) | Llega a 14 m | 2 | 1,6 | 1.200 | 1.250 | 0 | 9, 9, 87,3 s |

- **Economía (L3, `npm run medir:economia`, 45 días, 1 min 48 s), con los temas ×1,5:** con las monedas de las doradas. Plan «temas»: como en la v2; «objetos»: el medio compra 1 objeto al día y el experto 2; «vídeos»: 4 vídeos de monedas al día (solo en la simulación: en la web no hay vídeos).

  | Perfil | Plan | Monedas al día | Primera compra | Temas el día 7 | Catálogo completo |
  |---|---|---|---|---|---|
  | novato | temas | 519 | **10,1 min** (objetivo ≤ 12) | 2 | día 29 |
  | medio | temas | 1.113 | 6,8 min | **3** (objetivo 3 a 6) | **día 14** (objetivo 10 a 30) |
  | medio | objetos | 1.113 | 8,8 min | 3 | día 16 (objetivo 10 a 30) |
  | medio | vídeos | 1.353 | 4,7 min | 4 | **día 11** (objetivo: no antes del 10) |
  | experto | temas | 2.428 | 4,6 min | 5 | **día 7** (objetivo: no antes del 7) |

  Monedas por partida libre mediana del medio: 155; un reloj cuesta 120. Con los precios de la v2 el medio completaba el día 9, el experto el 4 y el medio con vídeos el 8: la revisión final subió los temas ×1,5 (Madera 450, Caramelo 1.470, Neón 2.520, Mármol 3.780, Oro 6.300).
- **Música (D4):** `programar` cuesta de 0,03 a 0,13 ms de media por fotograma. JavaScript de la música y sus partituras, unos 3,7 KB con gzip.

Las secciones siguientes son de la segunda versión (reglas 2) y se dejan como referencia.

### 2026-11-09 (bloques E a H)

- **Pruebas:** `npm test`, 284 pruebas en 24 archivos, todas pasan. `npm run e2e`, 169 pasan y 33 se saltan (capturas, pruebas de un solo proyecto y de teclado), en unos 15 minutos con 2 hilos.
- **Tamaño (`npm run build`, y `gzip -9 -c` de cada archivo):** el JavaScript de `dist/` ocupa 312.454 bytes y **79.889 bytes con `gzip -9`** (presupuesto: 150 KB); el CSS, 17.841 bytes (4.865 con gzip); fuentes sin cambios (60.012 bytes). Sin imágenes ni audio.
- **Fotogramas (A2, `npm run e2e`, proyectos `rendimiento-*`, 20 s jugando sola):** escritorio 1280×800, mediana 16 ms y p95 de 17 a 18 ms (límites 17,5 y 25); móvil (Pixel 7) con la CPU 4 veces más lenta, mediana de 16 a 20 ms y **p95 de 26 a 31 ms** en cinco ejecuciones con el lienzo a 1,5 píxeles por píxel CSS (objetivo 33 ms). Con 2, el mismo móvil daba 35 ms (medido el 2026-11-08 por el coordinador), por eso en táctil se limita a 1,5. **Sin medir en un móvil real.**
- **Imagen para compartir (F1, `e2e/compartir.spec.ts`):** PNG de 1080×1350 de unos 215 KB (217.767 y 219.376 bytes en las dos capturas de `docs/proceso/segunda-version/capturas/`) (límite 600 KB).
- **Niveles (E2, `npm run medir:niveles`, 20 s):** cada perfil juega cada nivel 10 veces con errores distintos. `p3` es la mediana de puntos del experto al ganar y `p2` la del medio, redondeadas a 50 hacia abajo; si empatan, `p2` queda 50 por debajo. Por debajo de unos 1,8 m/s el medio simulado (90 ms de error) hace siempre perfecto y empata con el experto, así que del nivel 4 en adelante la pieza empieza a 1,6-1,8 m/s y los objetivos son más largos que en el Anexo 1 (para que la mediana de duración no baje de 30 s). Sin fallos: el novato gana los niveles 1 a 5 en 7 de 10 o más; el medio gana todos en 9 o 10 de 10 salvo el jefe (6 de 10); el experto saca 3 estrellas siempre. El medio saca 3 estrellas siempre en los niveles 1, 2, 3, 5 y 8 y en 3 o 4 de 10 en los demás. Mediana de duración de las partidas ganadas por el medio, **30,7 s** (de 16 s en el nivel 5 a 53 s en el jefe; objetivo de 30 a 120 s). Para que hubiera hueco entre dos umbrales, el nivel 3 pide 4 perfectos (no 2) y el 5 un combo de 4 (no de 3).

  | Nivel | Objetivo | Vidas | Velocidad | p2 | p3 | Novato: ganadas | Medio: ganadas, 3 estrellas, puntos y duración al ganar |
  |---|---|---|---|---|---|---|---|
  | 1 | Coloca 5 piezas | 3 | 0,9 | 150 | 200 | 10 | 10, 10, 200 puntos, 21,4 s |
  | 2 | Llega a 3 m | 3 | 0,9 | 50 | 100 | 10 | 10, 10, 140, 17,4 s |
  | 3 | Haz 4 perfectos | 3 | 0,9 | 50 | 100 | 10 | 10, 10, 140, 17,4 s |
  | 4 | Coloca 12 piezas | 3 | 1,7 | 600 | 650 | 7 | 10, 4, 625, 32,0 s |
  | 5 | Haz un combo de 4 | 3 | 1,0 | 50 | 100 | 9 | 10, 10, 140, 16,0 s |
  | 6 | Llega a 8 m | 2 | 1,7 | 650 | 750 | 0 | 9, 3, 650, 39,4 s |
  | 7 | Coloca 12 piezas | 1 | 1,8 | 550 | 650 | 0 | 10, 3, 583, 33,3 s |
  | 8 | Consigue 600 puntos | 3 | 1,6 | 550 | 600 | 1 | 10, 10, 610, 30,6 s |
  | 9 | Llega a 10 m en 18 piezas | 3 | 1,7 | 850 | 900 | 0 | 9, 4, 855, 39,6 s |
  | 10 (jefe) | Llega a 14 m | 2 | 1,6 | 1.050 | 1.100 | 0 | 6, 4, 1.133, 52,7 s |

### 2026-11-08 (bloques A, C y D)

- **Medallas del reto diario (D1, `npm run medir:duracion`, días 1 a 30, 74 s):** umbrales bronce 550, plata 2.400 y oro 4.000 (medianas del novato y del medio y percentil 25 del experto, redondeados a 50 hacia abajo). Novato con bronce o más el **63 %** de los días; medio con plata o más el **57 %**; experto con oro el **73 %** (objetivo: 50 % o más cada uno).
- **Ritmo de la economía (C5, `npm run medir:economia`, 45 días, 26 s):** cada día el reto diario y partidas libres hasta los minutos del plan (novato 10, medio 15, experto 25; sin misiones ni niveles), comprando el tema más barato que falte.

  | Perfil | Monedas al día | Primera compra | Temas el día 7 | Catálogo completo |
  |---|---|---|---|---|
  | novato | 404 | **10,9 min** de juego (objetivo ≤ 12) | 2 | día 25 |
  | medio | 751 | 8 min | **3** (objetivo 3 a 6) | **día 14** (objetivo 10 a 30) |
  | experto | 1.404 | 5,4 min | 5 | **día 7** (objetivo: no antes del 7) |

- **Guardado (C1, `src/logica/progreso.test.ts`):** progreso vacío, 393 bytes; 365 días de partidas largas de experto, **47.125 bytes** (límite 100 KB).
- **Fuentes (A1, `e2e/compilacion.spec.ts`):** 60.012 bytes en dos `.woff2` (presupuesto 80 KB); en español solo se descarga el latino, 41.344 bytes (límite 45 KB).
- **Audio:** abrir el `AudioContext` tarda de 0,4 a 6 s en este equipo; por eso se crea justo después del primer gesto y las pruebas que no prueban el sonido usan uno mudo.

### 2026-11-06 (bloque B)

- **Duración y puntos (B4, `npm run medir:duracion`, días 1 a 30):** jugadores simulados que sueltan cada pieza la primera vez que pasa por el objetivo, con un error de tiempo uniforme fijado por semilla. Ninguna partida llega al tope de 30 minutos.

  | Perfil | Error | Duración mediana (rango) | Piezas | Puntos | Monedas |
  |---|---|---|---|---|---|
  | novato | ±180 ms | **83,2 s** (48,9 a 115,7) | 19 | 567,5 | 38,5 |
  | medio | ±90 ms | **169,8 s** (113,5 a 202,1) | 49 | 2.430 | 112 |
  | experto | ±40 ms | **302,3 s** (110,6 a 370,3) | 105,5 | 5.435 | 231 |

  Objetivos: novato de 60 a 150 s, medio de 120 a 300 s, experto de 240 a 720 s. Para llegar se ajustaron velocidad inicial (1,0 m/s), aumento (0,03 por pieza), tope (3,4 m/s) y tolerancia del perfecto (0,16 m). **Sin comprobar con personas.**
- **Coste por paso con el cementado (B3, `npm run medir`):** 0,068 ms por paso tras la pieza 10 y 0,069 ms tras la 150 (cociente 1,01; límite 2). Partida de 40 piezas: mediana de 640 ms.

## Licencias

Las dependencias directas son MIT o Apache-2.0, y la fuente, OFL-1.1. La música se graba con los instrumentos de MuseScore General (MIT; su licencia va en `public/musica/LICENCIA.txt`). En el árbol completo (`npm query "*"`) no hay GPL ni AGPL. Las licencias que no son MIT/ISC/BSD/Apache son de herramientas de compilación que no llegan a `dist/`: `lightningcss` (MPL-2.0), `lru-cache`, `sax` y `common-ancestor-path` (BlueOak-1.0.0), `mdn-data` (CC0-1.0), `tslib` (0BSD) y `@img/sharp-win32-x64` (Apache-2.0 AND LGPL-3.0-or-later, opcional de Astro). Lo que llega a `dist/` es código y música propios, planck (MIT) y Bricolage Grotesque (OFL-1.1).
