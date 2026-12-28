# Séptima versión: estudio

28 de diciembre de 2026. Solo estudio: no se toca el juego. Música, apertura de mundos, historia, niveles sueltos y nuevo orden de Retos, Misiones y Tienda. Va antes de «Juntos», que pasa a ser la versión 8.

## 1. Resumen

| Tema | Propuesta | Coste |
|---|---|---|
| Música | Una melodía propia del juego, con un arreglo distinto para cada mundo y con instrumentos grabados | 0; como alternativa, un mes de ElevenLabs (unos 6 USD) |
| Apertura de mundos | Recorrido de unos 6 segundos: subir al candado, abrirlo, apartar las nubes y ver los niveles nuevos | 0 |
| Historia | Las cajas son paquetes; la protagonista no sabe adónde va. Una escena corta y sin texto en cada mundo | 0 |
| Niveles sueltos | «Cajas perdidas»: dos por mundo, a un solo intento de vida. De premio, la caja rescatada | 0 |
| Orden | Inicio con Retos, Misiones y Niveles. A la Tienda se entra solo por las monedas | 0 |

![Boceto de Inicio, Retos, Misiones y mapa](boceto.jpg)

El boceto está montado sobre el juego publicado, con datos inventados.

## 2. Música

### Por qué suena simple

Hoy no hay ninguna grabación: cada nota la fabrica el navegador con un tono básico. Son 2 temas y 5 «instrumentos» para todo el juego. Ocupa 3,7 KB, pero nunca sonará a instrumental, por mucho que se mejore la partitura. Hay que pasar a **archivos de música grabada**.

### Qué la haría de autor

1. **Un motivo propio**: cuatro notas que suben, como piezas que se apilan (Do, Mi, Sol, La). Está en todos los temas, así que el juego se reconoce por él.
2. **Una instrumentación por mundo:**

| Mundo | Carácter | Instrumentos |
|---|---|---|
| Inicio y Puerto | Alegre, de muelle | Clarinete, acordeón, guitarra, contrabajo |
| Ciudad | Con ritmo, de paseo | Piano, contrabajo, batería con escobillas, trompeta con sordina |
| Nubes | Ligero, flotante | Flauta, arpa, cuerdas suaves |
| Glaciar | Amplio y frío | Celesta, oboe, trompa, violín, cuerdas |

3. **Que siga a la partida**, como ahora: una segunda capa entra al subir la torre o encadenar perfectos.

### Requisitos

- Bucle de 35 a 90 segundos, instrumental, sin corte al repetir y sin melodía agotadora.
- Unos 300 KB por cada 35-45 segundos (medido, AAC a 64 kbps). Con cuatro mundos, entre 1,2 y 2,5 MB: hoy todo el juego ocupa 0,8 MB. Por eso cada tema se descarga **solo al entrar en su mundo**, y mientras tanto se juega sin esperar.
- En memoria, un minuto en estéreo ocupa unos 20 MB: como mucho, un tema y su segunda capa a la vez, o en mono.
- AAC añade un silencio al principio y al final: hay que marcar el punto exacto del bucle.
- Los efectos están en Do mayor. Los temas van en Do mayor o La menor para no desafinar con ellos.
- Sin conexión, suena lo ya descargado. Los archivos los sirve la propia web, sin cambiar la seguridad de la página.
- El escenario elegido en la Tienda decide el tema en partida libre; en los niveles, su mundo.

### Con qué hacerla

| Opción | Resultado | Coste y permiso | Conexión con Claude |
|---|---|---|---|
| **A. Componerla aquí con instrumentos grabados** | Control total: motivo, capas y bucle exactos. Suena a buen teclado, no a músicos en directo | 0. Sonidos MuseScore General (MIT; hay que citarlos) | Ninguna: ya funciona |
| **B. ElevenLabs Music** | Lo más parecido a una grabación real. El motivo no se controla del todo | Starter, 6 USD al mes, 30.000 créditos, unos 900 por minuto: unos 33 minutos. Uso comercial salvo cine, TV, radio y «Studio Games» | Clave guardada en el entorno y permiso de red para su dirección |
| C. Google Lyria | Parecido a B | Entre 0,08 y 0,10 USD por canción | Clave guardada; su dirección ya está permitida. Uso comercial sin aclarar por Google |
| D. Suno | Muy buena calidad | De pago para uso comercial | **No se puede**: no tiene acceso oficial abierto. Habría que hacerla en su web y subirla |
| E. Midify y Music Generator (complementos) | Parecido a A | Sin comprobar | Se instalan desde Claude; no aportan más que A |

- El **conector de ElevenLabs** del directorio es de agentes de voz. No está confirmado que haga música: por eso se propone la clave.
- Los términos de ElevenLabs distinguen «Indie Game» (menos de 500.000 USD ingresados por el juego) de «Studio Game». El nuestro sería lo primero, pero otra página suya define «Studio Game» como juego comercializado en más de una plataforma. **Antes de Google Play o de cobrar, confirmarlo por escrito.**

**Recomendación:** escuchar las dos muestras de la opción A (Puerto y Glaciar). Si convencen, seguir con A. Si no, un mes de B con el motivo como guía, y cancelar.

Las muestras se rehacen con `muestras-musica.py`. Están comprobadas en duración, volumen y repetición, pero **Claude no puede oírlas**: el juicio es del usuario.

## 3. Apertura de un mundo

Hoy las nubes se apartan en 1,2 segundos y solo sobre el primer nivel; es fácil no verlo. Propuesta:

| Paso | Segundos | Qué se ve |
|---|---|---|
| 1 | 0-1,2 | El mapa sube solo desde el nivel recién pasado hasta el candado |
| 2 | 1,2-2,2 | Las estrellas vuelan al candado y el contador llega a 15/15 |
| 3 | 2,2-3,2 | El candado se abre y las nubes se apartan |
| 4 | — | La escena de la historia (apartado 4) |
| 5 | 3,2-6 | El mapa baja desde lo alto del mundo nuevo, enseñando sus niveles, hasta el primero |

- Salta tanto con «Siguiente nivel» como con «Mapa» o al entrar en Niveles más tarde. Tras «Siguiente nivel», termina con la ventana del nivel abierta.
- Un toque lo salta. Se ve una vez. Con movimiento reducido, se muestra directamente el final.
- **Cuándo:** las estrellas pueden llegar antes de pasar el último nivel del mundo (15 estrellas se consiguen en el nivel 5). En ese momento el candado se marca como completo, y el recorrido se guarda para cuando se pueda entrar de verdad. Enseñar un mundo al que no se puede pasar sería peor.
- El mapa ya guarda qué mundos se han visto abrir. Hay que cuidar la fluidez: es la pantalla con más dibujos.

## 4. Historia

### La idea

**Cada caja es un paquete y lleva una pegatina con su destino.** La de la caja turquesa, la protagonista, se mojó al caer de un barco y no se lee. Cada mundo le devuelve un trozo: el dibujo del sitio siguiente. Así que viaja, y en cada sitio las cajas que conoce hacen una torre para que pueda pasar.

Sirve porque explica el juego (se apilan para llegar más lejos), usa lo que ya hay (cajas con ojos y pegatinas) y **no necesita final**: cada mundo nuevo es otro trozo de pegatina.

| Momento | Escena | Quién se une |
|---|---|---|
| Primera vez | Una grúa descarga un barco. La caja turquesa cae al agua y sale con la pegatina borrada. Al secarse, se ve una ventana encendida | — |
| Ciudad (nivel 11) | Desde la torre se ven los edificios. Reparten todas las cajas menos ella: nadie sabe adónde va. En la pegatina asoma una nube | La amarilla, que ya llegó a su destino pero se aburre |
| Nubes (nivel 26) | Suben por encima de los tejados. El viento se lleva un trozo de pegatina y hay que seguirlo. Aparece un copo | La rosa, que tiene miedo a las alturas |
| Glaciar (nivel 41) | Encuentran cajas dormidas en el hielo, de un envío antiguo, y las despiertan. Todas tienen la misma pegatina borrada | La morada, la más vieja |
| Fin del Glaciar (nivel 55) | La turquesa no es la única. Bajo el hielo, la pegatina enseña una chimenea. «Continuará» | — |

La pregunta de fondo, sin responder: **¿quién envió las cajas sin destino?**

### Mundos siguientes

| Mundo | Trozo de historia | Novedad en el juego |
|---|---|---|
| Fábrica (ya prevista) | Donde se imprimen las pegatinas; la máquina está parada | Piezas frágiles |
| Selva | Un almacén abandonado comido por las plantas | Lianas que unen dos piezas |
| Desierto | Un camión parado entre dunas | Suelo que se hunde con el peso |
| Fondo del mar | El barco del que cayó la turquesa | Las piezas caen despacio y flotan |
| Feria | Las cajas sin destino eran premios | Piezas que giran |
| Luna | Desde arriba se ve toda la ruta: dibuja una forma | Poca gravedad |

Cada novedad cambia la física, así que exige pruebas propias. No entran en esta versión.

### Cómo hacer las escenas

| Opción | A favor | En contra |
|---|---|---|
| **A. Animadas con los dibujos del juego** | Mismo estilo, nítidas, pocos KB, sin conexión, se cambian fácil | Movimiento sencillo, de recortable |
| B. Vídeo generado con Canva (ya conectado) o Runway | Más espectacular | Estilo distinto al del juego, personajes que cambian entre planos, varios MB por escena, gasta el límite mensual de Canva |
| C. Rive | Animación profesional | Su reproductor pesa cerca de 1 MB (dato de un artículo): más que el juego entero |

**Recomendación: A**, con 3 o 4 viñetas de 8 a 12 segundos, sin texto, que se saltan con un toque y se vuelven a ver desde el nombre del mundo. **Canva** sirve para bocetos previos y para un vídeo de promoción, no dentro del juego.

El JavaScript está en 130,8 KB de los 150 que admite la prueba. Las escenas se cargan aparte, pero cuentan: objetivo, menos de 10 KB entre todas.

## 5. Niveles sueltos: «Cajas perdidas»

- **Dos por mundo, ocho en total**, en los huecos a los lados del camino y unidos a él por una pasarela.
- Se abren con estrellas y con su mundo abierto. Propuesta: 10 y 20 en Puerto, 30 y 40 en Ciudad, 60 y 75 en Nubes, 95 y 115 en Glaciar (el máximo es 165). Así las estrellas sirven para algo más que las puertas.
- **O se pasa o no**: una vida, sin ayudas ni objetos, sin estrellas. Se repite cuando se quiera y no bloquea nada.
- Usan reglas que ya existen, combinadas: solo piezas estrechas, viento con plataforma móvil, una altura con piezas contadas. Las reglas de la partida no cambian.
- Dificultad: que los pase entre el 15 y el 35 % de los intentos de un jugador con práctica, medido con el simulador antes de publicarlos.

**Premio: la caja rescatada, no monedas.** Se convierte en un aspecto de pieza que no se vende, aparece en el Álbum y se queda junto a su nivel en el mapa. Las monedas ya se ganan en todas partes, descuadrarían la Tienda y no se recuerdan. Con las ocho, una caja dorada.

## 6. Retos, Misiones y Tienda

### Qué no funciona

- «Retos» mezcla lo que se **juega** (reto, semana, experto) con lo que se **cumple solo** (misiones, invierno, logros).
- Monedas y Tienda abren lo mismo y ocupan dos sitios.
- «Invierno» no dice qué es: del 1 de diciembre al 28 de febrero, jugar da 8 adornos para el pie de la torre. Nada más. Está en «Metas», entre logros, y sin explicar.

### Propuesta

| Sitio | Contiene |
|---|---|
| **Retos** (lo que se juega) | Reto de hoy, racha con acceso al calendario, reto de la semana y experto. Sin pestañas |
| **Misiones** (lo que se gana jugando) | Las tres de hoy con su cofre, adornos de invierno y logros |
| **Niveles** | El mapa |
| **Monedas** | La Tienda, con una bolsa junto a la cifra. Desaparece la tarjeta de Tienda |

- Invierno pasa a llamarse **«Adornos de invierno»**, con una frase, la fecha de fin y solo el siguiente por ganar. Fuera de temporada no sale.
- Los logros se quedan en una línea que se despliega.
- El punto rojo de Misiones sale solo con un cofre por abrir.
- Quedan tres tarjetas, como hoy. El estudio de escalado pedía no añadir fichas al inicio: no se añade ninguna, se cambia una.

**Si aun así parece demasiado:** quitar Invierno entero (los adornos ganados se conservan). Es lo que menos se entiende. No conviene quitar las misiones, que son el motivo para volver cada día.

## 7. Orden de trabajo

| Lote | Contenido | Por qué ahí |
|---|---|---|
| 1 | Retos, Misiones y Tienda | Es lo que no convence hoy y no depende de nada |
| 2 | Apertura de mundos | Prepara el sitio de las escenas |
| 3 | Música | Independiente; espera a que se elija la opción |
| 4 | Historia y escenas | Usa los lotes 2 y 3 |
| 5 | Cajas perdidas | Los niveles hay que medirlos con calma |

Se guarda aparte lo nuevo (escenas vistas y cajas rescatadas), sin tocar el progreso actual, y se incluye en la copia.

## 8. Decisiones del usuario

| Decisión | Recomendación |
|---|---|
| Música: ¿valen las muestras? | Escucharlas; si no, un mes de ElevenLabs |
| Historia de la caja sin destino | Sí |
| Escenas con los dibujos del juego o con vídeo | Con los dibujos del juego |
| Premio de los niveles sueltos | Caja rescatada, sin monedas |
| Orden nuevo de Inicio | Como en el boceto |
| Invierno | Mantenerlo explicado; si no, quitarlo |

## 9. Sin comprobar

- Los precios y permisos vienen de resúmenes de búsqueda de las páginas oficiales, que no se han podido abrir desde aquí. Se confirman antes de pagar.
- El permiso de lo generado con Canva dentro de un juego.
- El peso de las escenas y la fluidez del recorrido en un móvil modesto.
- Los umbrales de estrellas y la dificultad de los niveles sueltos.

Fuentes: [términos de música de ElevenLabs](https://elevenlabs.io/music-terms), [términos del modelo](https://elevenlabs.io/eleven-music-model-specific-terms), [precios de ElevenLabs](https://elevenlabs.io/pricing), [precios de Gemini](https://ai.google.dev/gemini-api/docs/pricing), [duda abierta sobre el uso comercial de Lyria](https://discuss.ai.google.dev/t/commercial-monetized-use-of-lyria-4-generated-audio-gemini-api-paid-tier/215106), [Suno y su acceso para programas](https://www.digitalmusicnews.com/2026/07/03/suno-is-opening-an-api-partner-program/), [derechos de Suno](https://help.suno.com/en/articles/9601665), [comparación de Rive y Lottie](https://www.issoh.co.jp/md/tech/4461).
