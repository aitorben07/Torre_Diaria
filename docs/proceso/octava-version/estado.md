Estado: pendiente de aprobación del usuario
Actualizado: 2026-12-28T17:42Z
Rama: claude/fervent-bohr-zr2aa2
Paso actual: revisión final, con la historia como un corto (B6 a B11)
Siguiente paso: con el permiso del usuario, fusionar en `main` y publicar.
Decisiones tomadas:
- Plan y diseño: `tareas.md` y `docs/diseno/historia.md`.
- Sin `analista-impacto`: no cambian datos, servicios, costes ni seguridad.
- El ambiente se oye entero en el mapa y de fondo en los demás menús.
- El reto experto se juega después del de hoy.
- Para no pasar de 150 KB, la compilación deja fuera las uniones de planck que el juego no usa (`scripts/planck-ligero.ts`).
Pruebas:
- Una pasada completa: 444 bien, 240 saltadas y 1 fallo de la propia prueba, corregido. Tras los arreglos de `revisor` y `probador`, solo se repitió lo afectado, y pasa.
- Historia como un corto: dos vueltas (`pruebas.md`); Vitest, 768 de 768, y los e2e afectados, sin fallos.
Sin comprobar:
- Cómo suena todo: solo se han medido los niveles.
- En un móvil real.
