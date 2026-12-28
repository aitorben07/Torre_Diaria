# Escalar Torre Diaria: estudio

Fecha: 2026-12-25. Es una propuesta: no se ha cambiado el juego.

## 1. Conclusión

1. **Hoy el contenido se acaba en unas dos semanas.** Es lo primero que hay que resolver.
2. **Más niveles no basta.** 100 niveles son poco más de una hora de victorias. Lo que sostiene meses es lo que se renueva solo: retos, obra semanal, relevos entre jugadores y colección.
3. **La mejor idea de colaboración son los relevos:** la torre que dejas al acabar es la base desde la que empieza otra persona. Encaja con el juego, no necesita chat ni moderación y cabe en el plan gratuito.
4. **Se puede llegar a Android por 25 USD, una vez.** iPhone cuesta 99 USD al año y tiene más riesgo de rechazo: conviene esperar.
5. **Orden recomendado:** contenido y desbloqueos, renovación semanal, colaboración y, por último, Google Play.

## 2. Punto de partida

| Qué | Hoy | Cuánto dura |
|---|---|---|
| Niveles | 10 | 5,6 min sumando la mediana de cada victoria del jugador medio (tabla de la v3) |
| Temas | 5 de pago | Jugador medio: completos el día 13; experto: el día 7 |
| Escenarios | 3 | El último, con 50 m o 7 días de racha |
| Objetos de ayuda | 3 | Desbloqueados a las 6 partidas |
| Reto diario | 1 al día | No se acaba, pero siempre se juega igual |
| Otros jugadores | Solo enlaces para retar | — |

Son cifras de jugadores simulados. No hay ninguna medición con personas ni sabemos cuántas vuelven.

Otras tres carencias:
- **El progreso puede perderse.** Solo vive en el navegador. Safari puede borrarlo tras 7 días de uso sin entrar en la web; la web instalada en la pantalla de inicio está exenta ([WebKit](https://webkit.org/tracking-prevention/)).
- **No se puede instalar** como aplicación: faltan el manifiesto, los iconos y el modo sin conexión.
- **Los enlaces compartidos salen sin imagen** en WhatsApp y redes (no hay `og:image`).

## 3. Más niveles

**Se pueden generar y validar automáticamente.** He probado 60 niveles al azar con los simuladores del proyecto, 10 partidas por perfil:

| Resultado | Niveles |
|---|---|
| Válidos (el medio gana 4 o más de 10, el experto 7 o más, y duran de 20 a 120 s) | **35 de 60** |
| De ellos, fáciles / medios / difíciles | 26 / 6 / 3 |
| Descartados por demasiado difíciles | 21 |
| Descartados por duración | 4 |

La prueba tardó 4 min 11 s, así que 100 niveles válidos saldrían en unos 12 min de cálculo. La duración mediana es de 42 s: **100 niveles son unos 70 min de victorias**, más los reintentos.

La prueba también enseña el límite: cambiar solo números da niveles fáciles y parecidos. **Cada mundo necesita una mecánica propia.**

| Mundo | Niveles | Mecánica nueva |
|---|---|---|
| Puerto | 1 a 10 (los actuales, sin tocar) | — |
| Ciudad | 11 a 25 | Viento que empuja la pieza al caer, con una flecha que avisa |
| Nubes | 26 a 40 | Plataforma que se mueve despacio |
| Glaciar | 41 a 55 | Piezas de hielo que resbalan |
| Fábrica | 56 a 70 | Piezas frágiles que se rompen si reciben mucho peso |

Cada mundo acaba en un jefe y combina lo aprendido antes. Después, un mundo nuevo de 15 niveles al mes o cada dos meses. La generación propone y los simuladores filtran, pero alguien debe jugar cada nivel antes de publicarlo.

## 4. Funciones que se desbloquean

Recomiendo que la llave sea **el nivel del mapa**, sin añadir otra barra de experiencia. Cada cosa tiene así un papel: los niveles abren funciones, las estrellas abren premios de colección y las monedas compran.

| Al completar | Se desbloquea | Dónde se usa |
|---|---|---|
| Nivel 5 | **Misiones del día** (3 cortas) | Libre, niveles y reto |
| Nivel 10 | **Guardar pieza**: apartas una y la recuperas después | Niveles siguientes, libre y reto experto |
| Nivel 15 | **Relevos** (apartado 6) | Modo propio |
| Nivel 25 | **Reto experto**: segundo reto diario, con las mecánicas de los mundos | Todos los días |
| Nivel 40 | **Equipo**: eliges una ventaja antes de jugar, como un perfecto más ancho | Niveles y libre |
| Nivel 55 | **Taller**: crear niveles para otros | Comunidad |

**El reto diario actual no cambia:** sigue siendo igual para todos. Si las funciones entraran en él, quien lleva más tiempo tendría ventaja y las puntuaciones dejarían de compararse. Las novedades van al reto experto.

Técnicamente, cada mecánica entra como opción de partida desactivada por defecto. Así no cambian las reglas 4 ni los días ya jugados.

## 5. Motivos para volver

| Plazo | Motivo | Estado |
|---|---|---|
| Cada día | Reto y racha | Ya existe |
| Cada día | 3 misiones («haz 10 perfectos», «usa un cemento») con un cofre de contenido conocido | Nuevo |
| Cada semana | Obra común (apartado 6) y una regla especial, como «semana del viento» | Nuevo |
| Cada mes | Colección de temporada: 8 piezas decorativas que se ganan jugando y vuelven otro año | Nuevo |
| Meses | Álbum: temas, escenarios, ganchos, estelas y melodías; objetivo, de 60 a 80 artículos | Hoy hay 9 |
| Meses | Logros largos: 10.000 piezas, 100 días, todas las estrellas de un mundo | Nuevo |
| Meses | Hitos de racha: 7, 30, 100 y 365 días, con un objeto único | Hoy se queda en 7 |

La racha está justificada: Duolingo publica que quien llega a 7 días tiene 2,4 veces más probabilidad de volver al día siguiente ([Duolingo](https://blog.duolingo.com/how-duolingo-streak-builds-habit)). Es una correlación, no prueba la causa.

**Economía:** el jugador medio gana 1.113 monedas al día y el catálogo cuesta 15.220. Para que las monedas duren 6 meses hace falta un catálogo de unas 200.000, contando también objetos y congeladores. No conviene subir los precios actuales, sino añadir artículos y dar parte solo por estrellas, logros o temporadas.

**Lo que no haría:** energía que obliga a esperar, cajas de azar, premios que desaparecen para siempre o ventajas de pago. Cansan, y las cajas de azar añaden problemas legales.

## 6. Colaboración sin contacto directo

Nadie habla con nadie ni ve datos de otra persona. Los nombres los genera el juego («Grúa Azul 27»), sin texto libre, así que no hace falta moderar mensajes.

### A. Relevos (recomendada, la primera)

1. Acabas una partida y pulsas «Dejar mi torre». Se guardan sus últimas 12 piezas.
2. Otra persona la recibe como base y sigue construyendo.
3. Cuando alguien sube sobre tu torre, ganas monedas y lees «Tu torre ha ayudado a 3 personas: +42 m».
4. La cadena crece: «Torre de 9 manos, 187 m».

Es viable porque se guarda **la posición de cada pieza**, no la partida. Al recibirla, las piezas son de piedra y no se mueven, así que da igual que otro navegador calcule la física algo distinta. Cada torre ocupa unos 400 bytes.

### B. Obra común de la semana

Los metros de todos los retos diarios suman a un edificio compartido: un faro, un puente, una noria. Al llegar a cada meta, **todos** los que han aportado reciben el premio. La meta se ajusta a los jugadores de la semana anterior para que siempre sea alcanzable.

### C. Taller de niveles

Eliges objetivo, piezas, velocidad y mecánica, y solo puedes publicarlo si lo superas tú. Otros lo juegan y votan con «Me ha gustado». Los mejores pasan al «Nivel de la comunidad» del día. A la larga da niveles sin fin, pero exige muchos jugadores: iría al final.

### D. Gracias y regalos

Un toque para dar las gracias a quien dejó la torre, y un objeto de regalo al día para alguien al azar. Es un añadido pequeño a A.

La idea de fondo está probada en Death Stranding: los jugadores dejan construcciones que ayudan a otros, sin contacto y solo con reacciones positivas ([PC Gamer](https://pcgamer.com/quiet-co-operation-with-other-players-makes-death-stranding-special)).

### Riesgos

- **Pocos jugadores al principio.** El juego incluiría torres de partida propias, presentadas como «Torre del juego», nunca como si fueran de personas.
- **Trampas.** El servidor no puede volver a simular una partida en los 10 ms del plan gratuito. Se comprueban límites razonables, se limita el premio diario y no hay clasificación mundial.
- **Sin conexión.** Todo lo demás debe seguir funcionando.

### Coste

| Límite gratuito | Uso estimado por jugador y día | Jugadores diarios que caben |
|---|---|---|
| 100.000 peticiones al día, compartidas con tus otros Workers | 7 | Unos 14.000 |
| 100.000 filas escritas al día en D1, contando índices | 10 | Unos 10.000 |
| 500 MB por base de datos | 10 KB por copia del progreso | Unas 50.000 copias |

Al pasar el límite diario fallan las peticiones hasta la medianoche UTC; no se cobra nada. Planificaría para 5.000 jugadores diarios. El plan de pago empieza en 5 USD al mes ([Pages Functions](https://developers.cloudflare.com/pages/functions/pricing/), [D1](https://developers.cloudflare.com/d1/platform/pricing/), [límites de D1](https://developers.cloudflare.com/d1/platform/limits/)). El uso por jugador es una estimación mía.

## 7. Que se pueda descargar

| Paso | Coste | Notas |
|---|---|---|
| **Web instalable** (Android, iPhone y ordenador) | Gratis | Icono, pantalla completa y modo sin conexión |
| **Google Play** | 25 USD, una vez ([Google](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en)) | Una cuenta personal nueva necesita **12 personas probando 14 días seguidos** antes de publicar ([Google](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)) |
| **App Store** | 99 USD al año ([Apple](https://developer.apple.com/programs/whats-included/)) | Apple rechaza aplicaciones que solo envuelven una web ([foro de Apple](https://developer.apple.com/forums/thread/806726)). Falta saber cómo trata a los juegos |

- **Para Google Play** usaría una actividad web de confianza: abre el mismo juego a pantalla completa y se actualiza al desplegar la web ([Chrome](https://developer.chrome.com/docs/android/trusted-web-activity/quick-start)). Se sale de la tabla de herramientas, que dice Expo; el motivo es no rehacer ni duplicar un juego que ya es web.
- **El dominio se decide antes de Google Play.** La aplicación queda ligada a él y el progreso se guarda por dominio. `torre-diaria.pages.dev` sirve y es gratis.
- **En iPhone**, la web instalada tiene su propio almacenamiento, separado de Safari: hace falta pasar el progreso al instalarla.

## 8. Lo que falta aunque no lo hayas pedido

1. **Copia del progreso** con un código de recuperación, sin correo ni contraseña. Quien lleva 100 días y pierde todo no vuelve.
2. **Medición anónima.** Cuántos vuelven al día siguiente, a los 7 y a los 30, y en qué nivel se atascan. Sin identificar a nadie: el juego solo envía «hoy es mi día 7». Requiere actualizar el texto de privacidad.
3. **Pruebas con 5 a 10 personas** antes de fabricar mucho contenido. Toda la dificultad actual sale de simulaciones.
4. **Imagen al compartir el enlace.** La colaboración necesita jugadores y este es el canal más barato.
5. **Aviso diario:** más adelante. Necesita permiso, servidor y un programador externo, porque los crons de Cloudflare no funcionan en esta cuenta.
6. **Privacidad y menores.** Antes de guardar datos en un servidor o publicar en tiendas hay que revisar la política de privacidad, el borrado de datos y la edad del público. Conviene asesoría legal.

**Referencia para saber si funciona.** La mediana de los juegos móviles retiene cerca del 22 % al día siguiente, el 4 % a los 7 días y el 0,7 % a los 30; el 10 % mejor, un 40 %, 12 % y 4 % (GameAnalytics, a través de [fuentes secundarias](https://investgame.net/news/pdf/2026-01-27-2026-mobile-pc-benchmarks_compressed/)). Propongo como objetivo 30 %, 10 % y 3 %.

## 9. Plan por versiones

| Versión | Contenido | Servidor | Coste |
|---|---|---|---|
| **5. Más juego** | Mundos Ciudad y Nubes (30 niveles, total 40), viento y plataforma móvil, misiones, guardar pieza, reto experto, logros e hitos de racha, web instalable, imagen al compartir y medición anónima | Mínimo: solo contadores | 0 |
| **6. Volver cada semana** | Glaciar, equipo, álbum ampliado, regla semanal, primera temporada y copia del progreso | Copias | 0 |
| **7. Historia** | Música por mundos, apertura de mundos, historia con escenas, niveles sueltos y nuevo orden de Retos, Misiones y Tienda ([estudio](../septima-version/estudio.md)) | No | 0 |
| **8. Juntos** | Relevos, gracias y obra común | Completo | 0 |
| **9. Google Play** | Publicación en Android; Fábrica y taller si hay jugadores suficientes | — | 25 USD |

Entre versiones se miran los datos. **Si tras la 5 vuelve menos del 5 % a los 7 días**, conviene mejorar la partida y el comienzo antes de construir lo social.

Los relevos se abrirían en el nivel 15, pero su función llega en la versión 8: hasta entonces no se anuncian.

**Alternativa:** adelantar los relevos a la versión 5 y dejar un solo mundo nuevo. Es lo más original del juego, pero con pocos jugadores se notaría vacío.

## 10. Lo que se mantiene de tus decisiones

- Los días pasados no se juegan.
- Los niveles enseñan solo estrellas, sin monedas.
- El fin de partida tiene como mucho tres botones: «Dejar mi torre» solo saldría en el modo Relevos.
- El inicio sigue sencillo: misiones y obra común van dentro de «Reto de hoy», sin más fichas.
- Cada función nueva se explica la primera vez con un aviso corto.
- Todo sale en español y en inglés.
- El progreso, las estrellas y las compras actuales se conservan.

## 11. Decisiones tuyas

| Decisión | Recomendación |
|---|---|
| Por dónde empezar | Versión 5 como está en el apartado 9 |
| ¿Las funciones nuevas entran en el reto diario? | No: en un reto experto aparte |
| ¿Google Play? | Sí, en la versión 9 y con 12 personas ya localizadas |
| ¿Anuncios o pagos? | No hasta tener datos de cuánta gente vuelve |

## 12. Lo que no se ha comprobado

- Ninguna mecánica nueva está probada: viento, plataforma móvil, hielo y piezas frágiles podrían no resultar divertidas o complicar la física.
- La prueba de niveles usó solo las mecánicas actuales y no está guardada en el proyecto.
- Las cifras de retención y las condiciones de Apple para juegos vienen de fuentes secundarias.
