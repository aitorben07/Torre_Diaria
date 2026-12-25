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
