# Sexta versión: impacto

Los cambios J1 a J16 mandan sobre [`tareas.md`](tareas.md). **BLOQUEANTE: ninguno.** La estrategia no necesita cambios.

## Qué se ve afectado

- **Guardado:** `src/logica/progreso.ts` (`leerClave` 406, `escribirProgreso` 458, `Guardado.cambiar` 508). Todo cobro de `principal.ts` pasa por ahí.
- **«Pasado» como ≥ 1 estrella:** `niveles.ts:183` y `:215`, `funciones.ts:20` y `:28`, `logros.ts:50`, `medida.ts:22`, `mapa.ts:170`, `:175`, `:227` y `:232`, `scripts/economia.ts:137` y `:149`.
- **Cobros:** `principal.ts:687-805`, `economia.ts`, `misiones.ts:112-160`.
- **Simulación:** `simulacion.ts:382-428` y `:662`, `ritmo.ts`, `puntuacion.ts`, `viento.ts`.
- Sin trabajos programados ni servicios nuevos.

## Comprobado

| Qué | Resultado |
|---|---|
| Tamaño con 365 días (caso de la prueba actual) | principal 52,6 KB + v5 28,9 KB + v6 lleno, unos 0,8 KB = **82 KB**; caben en 100 KB y en la copia de 1 MB |
| La v5 lee, cobra una partida libre y reescribe un guardado con `niveles {2: 0, 41: 2}`, compras y equipados desconocidos | lo conserva todo y no toca `torre-diaria:v6` |
| Copia preparada para hacer daño (858 KB, 10.999 días con `"0-9999"`) | se lee en 1 s; el tope de 1 MB basta |
| La v5 guarda un 0 en `niveles` | nunca (`registrarNivel` sale antes): un 0 solo lo escribe la v6 |
| Semana `floor((día + 2) / 7)` | cambia en lunes (el día 5 es el lunes 2026-11-09) |
| Pagos con dinero | apagados en la web (`pagosNulos`); solo en pruebas y demo |

**Vuelta atrás a la v5:** segura. Quien pasó un nivel con 0 estrellas lo ve sin pasar hasta sacar 1; los temas nuevos se ven como Riso y el Glaciar, como Puerto. Al volver a la v6 está todo.

## Cambios al plan

### Guardado (bloque 1)

- **J1. Restaurar una clave que no existía.** `Almacen` solo tiene `getItem` y `setItem` (`registro.ts:10`): si v6 no existía y falla la principal, no se puede dejar como estaba. Añadir `removeItem` y guardar los tres textos anteriores (o `null`) antes de escribir. Orden: v6, v5, principal. Al restaurar, intentar las tres aunque falle una. Probar el fallo en cada una de las tres, con v6 ausente y con v6 presente.
- **J2. v6 se escribe siempre que no exista,** aunque sea igual a la vacía. Copiar la regla de v5 («solo si cambia», línea 466) abriría las puertas a un jugador nuevo: al pasar el 10, la clave seguiría ausente y se tomaría por heredado. Prueba: jugador nuevo, primer guardado, pasa el 10 con menos de 15 estrellas, recarga: Ciudad cerrada.
- **J3. Herencia con lista fija:** solo `ciudad` (nivel 10) y `nubes` (nivel 25), nunca recorriendo `MUNDOS`; si no, el Glaciar se abriría a quien tenga el 40. Guardar v6 al abrir la página si hay principal y falta v6, para fijar la herencia cuanto antes. Una v6 ilegible cuenta como ausente: mejor abrir una puerta de más que cerrar una ganada.
- **J4. Cofres cobrados por una pestaña con la v5.** Al leer, si `v5.misiones.cofre` es `true`, su `dia` se añade a `v6.cofres`. Cubre también el cofre de hoy cobrado antes de actualizar. `quedanMisiones` y `contarPartida` miran las dos cosas: la marca y la lista.
- **J5. Listas de 16 por orden de cobro, no por número.** Con 16 días o semanas futuros guardados, conservar los mayores tiraría el actual al momento, y la semana, que no tiene otra marca, pagaría en cada partida. Al validar: `slice(-16)`, sin ordenar. Aceptado: con más de 16 adelantos seguidos se puede volver a cobrar; sin servidor no se evita.
- **J6. Identificadores con prefijo:** `gancho-ancla`, `estela-chispas`… `comprados` es una sola lista para todos los tipos. Máximo 24 letras minúsculas, cifras y guiones (`esId`): sin tildes ni eñes. Equipar algo que no se tiene da lo inicial, como `equipado()`.
- **J7. `vistos` queda lleno:** 15 avisos y «hielo» son 16, el tope de la v4 y la v5. Ningún aviso más en esa lista: Semana, Temporada y puertas, sin aviso o en `v6`.
- **J8. `registrarNivel` con 0:** guarda si hay victoria y no existe la clave; el `mejor === antes` actual lo descartaría. Pasar de 0 a 2 paga 40 monedas. La medición (apagada) admite hasta el nivel 41: subir `TOPES.nivel` a 56 en `medicion/functions/api/medida.ts`, sin publicar nada.

### Simulación (bloques 1, 3 y 4)

- **J9. Qué cambia sin opción nueva.** El 1.6 sí cambia las partidas con reloj de arena y plataforma, aunque no lleven opciones nuevas. Solo pasa en niveles: el reto y el experto no admiten objetos, así que `REGLAS` sigue en 4 y los días jugados no cambian. Antes de tocar `simulacion.ts`, fijar con el código actual otras tres doradas: experto con viento y plataforma, nivel con guardar pieza, y libre con reloj, cemento y seguir.
- **J10. Azar del hielo aparte:** generador propio (`<semilla>|hielo|…`, como el viento) y ligado al índice de la pieza, para que guardarla no la cambie. No puede consumir números de la secuencia ni de las especiales. Valores por defecto con `??`, sin multiplicar por 1 ni recalcular nada en el camino sin ventajas.
- **J11. Aclarar ventajas.** Cometa solo cambia la tolerancia de 0,16; desde la pieza 100 sigue en 0,08. Oro: la dorada enseña «+10» desde la simulación (`simulacion.ts:689`), así que la pantalla debe sumar las monedas extra en el aviso y en el fin, y cobrarlas una vez en `cobrarLibre`. En los niveles, las ventajas de monedas no pagan nada, como hoy las doradas.

### Economía (bloque 3)

- **J12. Puerto paga solo con 10 piezas colocadas o más.** Es el lugar inicial de todos: 3 monedas por cualquier partida premiarían perder enseguida y repetir. El 10 queda **a medir**: en `medir:economia`, repetir partidas cortas no puede dar más monedas por minuto que jugar normal; si las da, se sube.
- **J13. `scripts/economia.ts` debe conocer las puertas y el 0.** La línea 137 busca «0 estrellas»: repetiría siempre un nivel pasado con 0 y saltaría puertas. Debe jugar el primer nivel disponible sin pasar y, con la puerta cerrada, repetir los de menos estrellas. Hacerlo en el bloque 1; si no, las cifras de 3.2 y 5.4 no valen.

### Copia, semana y temporada (bloque 5)

- **J14. Recuperar la copia:**
  - Usa la misma escritura de J1, no otra. Se valida todo en memoria antes de escribir nada.
  - Solo desde Ajustes abierto en Inicio: Ajustes también se abre con una partida en pausa (`flujo.ts:235`), que se perdería o se cobraría sobre la copia.
  - `suma` se calcula sobre `JSON.stringify` del objeto sin `suma`, con las claves en orden fijo. Rechazar también `progreso.version` mayor que 3.
  - Si faltan v5 o v6 en el archivo, se rechaza: con v6 vacía se perderían las puertas.
  - El permiso de medición y sus contadores son los **de este navegador**, no `false`.
  - Con una copia de un día posterior a hoy se aplican `corregirDiaMisiones` y `corregirReloj`, que ya corren al recargar.
  - La ventana enseña la racha con `rachaDeHoy`: una copia antigua puede tenerla ya rota.
- **J15. Duplicados al recuperar.** Se sustituye todo, nunca se suma: volver atrás devuelve las monedas pero quita lo comprado y lo cobrado, y no hay ganancia en el mismo navegador. Copiar el progreso a otro navegador es el uso previsto. Excepción futura: si se activan los pagos, una copia antigua borraría compras con dinero; antes de activarlos habrá que conservar las transacciones que falten. Anotarlo en `src/juego/pagos.ts`, sin construirlo.
- **J16. Reloj en semana y temporada.** Las dos usan `min(diaEmpezada, hoy)`, como `premiar` (`principal.ts:664`). Si `semana.numero` o `temporada.id` no son los actuales, también si son futuros, marca y contadores empiezan a 0; `premiadas` y `adornos` se quedan. La partida de la semana no pasa por `cobrarLibre`, que toca récord y `ultimaCobrada`: suma monedas, `sumarEstadisticas` y `premiarPartida` en un solo `cambiar`, con `semana.ultima` contra el cobro doble.

## Riesgos que quedan

| Riesgo | A quién | ¿Se deshace? |
|---|---|---|
| Pasar el 10 o el 25 en una pestaña con la v5 cuando v6 ya existe: la puerta pide estrellas | Rarísimo: el service worker recarga esas pestañas | Sí, con estrellas |
| Recuperar una copia equivocada pisa el progreso actual | Quien confirma sin mirar | No, salvo que guardase antes otra copia: la ventana compara los dos |
| Partidas en una pestaña con la v5 no cuentan para temporada ni semana | Hasta que se recargue | No, pérdida mínima |
| Con ventajas, el récord libre y los enlaces `?libre=` no son del todo comparables | Quien compite con amigos | Aceptado en el plan |

**Coste gratuito:** solo un despliegue más en Pages (500 al mes) y el CI de siempre, sin cuota en un repositorio público.

**Supuesto, sin comprobar:** muchos navegadores no comparten archivos `.json` con `navigator.share`; `canShare` dará `false` y se descargará, como ya hace `compartir.ts` con la imagen. La e2e debe cubrir la descarga.
