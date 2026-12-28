# Séptima versión: estado

Estado: en curso
Actualizado: 2026-12-28T12:32Z
Rama: claude/fervent-bohr-zr2aa2
Paso actual: aprobada por el usuario el 2026-12-28 para pasar a `main` y publicar
Siguiente paso: el usuario sube el zip a Cloudflare; después, comprobar la web publicada. La revisa con las copias de `scripts/copias-revision.ts`.
Decisiones tomadas:
- El usuario aprobó el [estudio](estudio.md) con los cambios de música e historia que recoge `tareas.md`.
- `analista-impacto` no se lanza: el impacto en datos y servicios está en `tareas.md` y no hay servicios ni coste nuevos.
- Los temas de las Cajas perdidas son solo aspecto: no dan ventaja.
- La música no se ha podido escuchar aquí: solo se ha medido. La tiene que oír el usuario.

## Comprobado

- Vitest: 706 de 706. `npm run check`: sin errores.
- Pasada completa de navegador (`npm run e2e:ci`), una vez: 419 pasan, 21 fallan y 233 no aplican. Los 21 fallos eran pruebas que no contaban con lo nuevo; corregidas y repetidas, pasan.
- `revisor` sobre `71eada4`: cambios necesarios (1 bloqueante, 4 importantes, 7 menores). Corregidos todos menos la documentación, que es de `documentador`.
- Música: tras diez cambios de mundo quedan 2 pistas vivas de 20 abiertas (antes no se paraba ninguna).
- Cajas perdidas (`npm run medir:perdidas`): el medio rescata entre 0,2 y 0,3 y el experto, siempre.
- `probador`: falla (2 importantes, 2 medios, 1 menor), todos de aspecto: textos cortados en móvil apaisado, amigas fuera de cuadro en la Ciudad, globo cortado, nombre del Puerto tapado y estrellas de las cajas poco legibles. Corregidos y mirados en imagen; 73 pruebas afectadas de escritorio y 3 de móvil, bien. No se ha lanzado una segunda vuelta de `probador`.
- Sin comprobar: cómo suena la música, un móvil real y la dificultad de las cajas con personas.
