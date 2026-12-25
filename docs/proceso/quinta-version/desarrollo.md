# Notas de desarrollo para los bloques siguientes

## Hecho: A y B (cdd94cd a b173ab3)

582 pruebas unitarias pasan, 0 errores de tipos, 58 e2e de escritorio pasan. Guardado de 365 días: 80,2 KB.

**Simulación**
- Todas las x van en coordenadas de la plataforma, también `colgada.x`: la pantalla suma `estado().plataforma` a la torre y a la pieza que cuelga.
- `estado()` añade `viento` (con signo; positivo, a la derecha), `punteria`, `plataforma` y `guardada`; el evento `soltada`, `destino`.
- `Partida.guardar()` y `puedeGuardar()`; `Ayuda.tipo` admite `"guardar"`.
- `resultado().indices` puede no ser creciente si se guardó una pieza: no usar `aTramos`.
- **Niveles con plataforma:** las tres variantes tardan 8 s en ir y volver, igual que la pieza a 1,3 m/s. A esa velocidad la fase no cambia y esperar otra vuelta no ayuda: evitarla.

**Guardado**
- `Progreso.v5` vive en `torre-diaria:v5`. Cobrar siempre en un solo `Guardado.cambiar`: marca en `v5`, monedas en la principal.
- «Juega el reto de hoy» no tiene contador: se deduce de `diarios`.
- Redondear la altura del experto a 3 decimales, como `diarios.ts`.
- Nadie escribe aún `primerDia`; al hacerlo cambia la e2e «solo se escribe torre-diaria:progreso».

**Avisos conocidos**
- El inicio ya anuncia «Misiones diarias» y «Guardar pieza»: no publicar la rama antes de D y E.
- En el choque con piezas inclinadas el primer contacto puede superar 1 m/s de lado, con o sin viento.
- Un `v5` corrupto se lee vacío y volvería a pagar los logros (caso aceptado).

## Hecho: C y D (86093b3 en adelante)

**Niveles (`src/logica/niveles.ts`)**
- `MUNDOS`, `mundoDe(numero)`, `nivelesDe(mundo)` y `NIVEL_GUARDAR` (11). `Nivel` lleva `mundo`, `viento?` y `plataforma?`; `mundoCompleto(p, mundo)` pide el mundo.
- Los niveles nuevos salen de `node scripts/generar-niveles.ts --mundo=ciudad|nubes`, que escribe los válidos en un archivo temporal según salen; se eligen y se copian a mano. Cambiar la física o los objetos de la secuencia obliga a repetir `npm run medir:niveles -- --mundo=…` (Ciudad, 93 s; Nubes, 117 s; Puerto, 24 s).
- Los mundos nuevos se miden con 20 intentos y el Puerto con 10. El medio gana entre el 45 y el 55 % de los difíciles (19, 22, 25, 31, 34, 38 y 40), y el novato simulado casi ninguno desde el 14: **para F1**, no suponer que todos los perfiles completan niveles nuevos cada día; las victorias medidas están en la salida de `medir:niveles`.

**Pantalla**
- El botón de guardar sale en cualquier partida con `opciones.guardar`, también en un modo nuevo: **para el reto experto (E)** basta con pasar `guardar: true`; el reloj y el cemento siguen solo en la libre y los niveles. Se anota en `data-ayudas` y funciona con la G.
- La flecha, las rayas de aire y la plataforma salen solas de `estado()`. Para otra partida con plataforma, `empezar` ya llama a `lienzo.ponerSueloMovil(opciones.plataforma !== undefined)`.
- `escenarioALaVista(modo)` decide el escenario de la partida y de su imagen: en los niveles desde el 11, el de su mundo; en lo demás, el equipado. Si el experto lleva uno propio, va ahí.
- Atributos para las pruebas en `#juego`: `data-viento`, `data-punteria` (dónde soltar), `data-desvio` (el de la última soltada), `data-plataforma` y `data-escenario`; en `#lienzo`, `data-flecha` (`derecha,2`). Las ayudas de e2e apuntan a `data-punteria`.

**Avisos**
- `misiones` y `experto` se marcan vistos al anunciarlos, en el fin de su nivel o en la nota del inicio (`#nota-inicio`). **Si E quiere una nota propia en Retos, no puede fiarse de esos dos**: queda un identificador libre hasta el tope de 16.
- `guardar` se marca al explicarlo: en la primera partida con el botón o en la nota del inicio.
- La nota del inicio y el fin de los niveles 5 y 25 ya anuncian «Misiones diarias» y «Reto experto»: no publicar antes de E.

**Rendimiento**
- En móvil emulado el nivel 40 está justo en el límite de 33 ms: en seis medidas seguidas del código final, el p95 dio 31, 31, 33, 34, 34 y 41 (tres dentro y tres fuera). La libre, con el mismo equipo, da 29-33. **Para E y F**: no añadir nada que se pinte en cada fotograma; lo fijo va a una imagen, como `dibujarSueloMovil` y `tiraDeNubes`.
