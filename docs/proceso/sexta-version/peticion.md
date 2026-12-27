# Petición (2026-12-27)

El usuario pide, en este orden: A) cambios de pantallas y niveles, B) revisar lo pendiente de la v5, C) la versión 6 del estudio (`../escalado/estudio.md`, apartado 9). Al final, una sola pasada completa de pruebas; si falla algo, se repite **solo lo que falla**. Después, subirlo a Cloudflare para probarlo él (lo ha autorizado; lo hace el coordinador, no los agentes).

## A. Lo que pide

1. **Retos:** hay demasiadas cosas y textos y no se entiende. Acceso claro a los retos, las misiones diarias, los hitos, la racha y el experto. Fuera los mensajes del tipo «ya puedes comprar», «te faltan N monedas» o «próximo desbloqueo»: ensucian todo el juego.
2. **Tienda:** bien como está. Valorar que piezas y lugares den alguna ventaja, para querer comprar más.
3. **Niveles, mecánicas:** «Con viento» escrito no gusta: un símbolo (la manga de viento que ya sale en el mapa). Al empezar un nivel nuevo, casi sin texto.
4. **Estrellas:** también un mínimo para la primera. Se puede pasar un nivel con 0 estrellas y se abre el siguiente.
5. **Requisitos de estrellas:** ahora van en una fila y no se entienden. Uno por línea: dibujo de 1, 2 y 3 estrellas con su requisito.
6. **Mundos cerrados:** no se ven todos los niveles de primeras. Con X estrellas se abre el mundo siguiente. Entre mundos, una separación (nubes, candado) que no deja pasar.
7. **Fondo del mapa:** mejor hecho e integrado, no dibujos desperdigados.

## Decisiones del coordinador (tómalas como hechas)

- **D1. Retos, tres pestañas.** *Hoy*: racha en una línea corta, tarjeta del reto con su botón, las tres misiones con icono y barra que llevan a un cofre, y debajo dos accesos compactos: Semana (C3) y Experto (cerrado: solo candado y «Nivel 25»). *Racha*: días, calendario, congeladores y su compra, e hitos de racha como un camino. *Metas*: temporada (C4) y logros. Sin frases explicativas permanentes.
- **D2.** «Próximo desbloqueo» y «Ya puedes comprar» desaparecen de Inicio, Retos y el fin. Un punto en la tarjeta de la Tienda basta. Los avisos de novedad se reducen a lo imprescindible.
- **D3. Ventajas = el «equipo» de la v6.** No se crea otro sistema: cada tema de pago o de racha y cada lugar da una ventaja pequeña, con icono y una frase corta en la Tienda. Solo en la libre y en los niveles; **nunca** en el reto diario, el experto ni la semana. Van en las opciones de la partida, para poder repetirla. Sin ellas, la simulación queda idéntica (`REGLAS` 4 y los días jugados no cambian). Se mide que no rompan ni los niveles ni la economía.
- **D4. Cero estrellas:** `niveles[n] = 0` significa «pasado sin estrellas». Todo lo que hoy mira «≥ 1 estrella» como completado pasa a mirar si está pasado. Nadie pierde estrellas. `p1` sale de `medir:niveles`.
- **D5. Requisitos:** se siguen viendo solo cuando el nivel ya se ha pasado (decisión anterior del usuario, y ahora pide poco texto al empezar).
- **D6. Mundos:** puerta por estrellas totales, alcanzable por el jugador medio simulado sin repetir demasiado. **Quien ya había entrado en un mundo no se queda fuera.** El mapa solo llega hasta la puerta: banco de nubes, candado y «N/X» con estrella.
- **D7. Rama única:** `claude/fervent-bohr-zr2aa2`.

## B. Pendiente de la v5 (`../quinta-version/estado.md`)

Nivel 40 lento en móvil emulado; reloj de arena que lleva la pieza a 1,3 m/s con plataforma; el primer aviso tapa la plataforma; en los niveles de puntos ganar ya da 2 estrellas (medir las estrellas de otra forma, p. ej. piezas usadas); novato atascado en el 7 y casi sin ganar desde el 14; cofre que se cobra dos veces adelantando el reloj. Cada punto se arregla o se explica por qué no.

## C. Versión 6

1. **Glaciar:** niveles 41 a 55 con piezas de hielo que resbalan, su lugar y su tramo de mapa. Generados y medidos con los simuladores.
2. **Álbum ampliado:** más temas, ganchos y estelas. Sin subir los precios actuales.
3. **Regla de la semana:** partida propia con una regla que cambia cada lunes (viento, hielo, plataforma…), mejor marca de la semana y un premio por semana. No toca récords ni el reto diario.
4. **Primera temporada:** «Invierno», 8 piezas decorativas que se ganan jugando y podrán volver otro año.
5. **Copia del progreso:** sin servidor. Guardar una copia en un archivo o texto y recuperarla en otro navegador, validando lo que se lee y pidiendo confirmación antes de sustituir. La copia en un servidor necesita la cuenta del usuario, una base de datos y revisar la privacidad: queda como decisión suya.

Todo en español e inglés, sin peticiones a otros dominios y con el progreso actual intacto.
