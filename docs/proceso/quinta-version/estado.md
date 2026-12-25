Estado: en curso
Actualizado: 2026-12-25T21:02:09+01:00
Rama: quinta-version
Paso actual: desarrollador, bloques E y F (en marcha); A, B, C y D terminados
Siguiente paso: desarrollador con G y H; luego I con probador. Interfaces en desarrollo.md
Decisiones tomadas:
- Alcance: fila «5. Más juego» del estudio, apartado 9 (../escalado/estudio.md)
- Las funciones nuevas no entran en el reto diario clásico: van al reto experto
- No se crea la base D1 ni se despliega nada hasta la revisión final
- Diseño, números y orden de bloques A a I: tareas.md
- Impacto: sus cambios mandan sobre los bloques (tareas.md, «Cambios tras el análisis de impacto»)
- La medición se programa, pero no se publica con la v5 y solo enviaría datos con permiso
- Jefes más suaves que el plan: nivel 25 de 15 m y nivel 40 de 18 m, los dos con 3 vidas
- No publicar antes de terminar E: el juego ya anuncia las misiones y el reto experto
Pendiente para la revisión final:
- Rendimiento del nivel 40 en móvil emulado: 3 de 6 medidas dentro de 33 ms de p95. Falta un móvil real
- El novato simulado casi no gana desde el nivel 14 (sin contar objetos ni guardar pieza)
- El reloj de arena puede acercar la pieza a 1,3 m/s con plataforma, la velocidad que había que evitar
- En los niveles de puntos, ganar ya da 2 estrellas
- A 320 px la barra pisa parte de «PERFECTO»; el primer aviso tapa la plataforma unos 3 s
