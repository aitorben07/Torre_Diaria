Estado: en pruebas
Actualizado: 2026-12-31T18:00Z
Rama: claude/fervent-bohr-zr2aa2
Paso actual: revisión aprobada (vuelta 2, sin hallazgos obligatorios); esperando la revisión y el permiso del usuario para fusionar y publicar
Siguiente paso: probador y revisor, documentador y revisión del usuario
Decisiones tomadas:
- Los balcones van solo a la izquierda: a la derecha los tapaba el botón de guardar.
- Las piezas que se tocan se frenan un poco (`AMORTIGUA`): sin eso la torre temblaba y andaba sola. Al aire no se frena nada.
- La carga cruza a la mitad de la velocidad nominal: con inercia hay que calcular dónde caerá, no solo cuándo pasa.
- Umbrales medidos otra vez: reto (800, 1.650 y 2.250), experto y semana. Los días ya jugados conservan los suyos.
- Una pieza que falla con la torre muy alta ya no cuenta como colocada mientras aún cae (fallo anterior a esta versión).
- Ventajas: con 30 partidas, el Neón y la Madera parecían dar demasiados puntos; con 300, un 5 % y un 1 %. Siguen igual, y la medida repasa los casos dudosos.
- Fuera la regla que evitaba que la pieza y la base móvil fueran a la par: con la física nueva ya no hace falta.
- Revisión, vuelta 1: la calidad del cemento se medía contra el centro de la base, y el viento seguía empujando una pieza posada si otra caía. Corregido, con pruebas.
- Cajas perdidas ajustadas otra vez: con la física nueva el jugador medio rescataba del 2 al 20 %. Ahora, del 20 al 33 % (experto, 72 % o más; 100 intentos).
- Medidas en la nube: cuatro mundos sin fallos y las tres puertas bien. Economía: solo sigue el fallo ya conocido de perder adrede con 25 o 30 piezas (menos de un 3 % más por minuto).
- Playwright antes de la revisión: 446 de 446. Vitest después: 767 de 767.
- Prueba independiente: física continua al soltar en 648 sueltas por caso; encontró que el botón de guardar tapaba la carga, textos encimados y una prueba de la semana sin margen. Corregido.
- Revisión, vuelta 2 (`d7fb4b1`): aprobada. Hechos los opcionales de la barra (en fila abajo en los niveles), la meta de la semana de plataforma (550) y los textos. Se deja: la marca de la semana no guarda con qué reglas se hizo; si se publica a mitad de semana, la marca vieja se compara con la meta nueva hasta el lunes, sin tocar monedas.
- Sin probar: móvil de verdad, personas y fotogramas en el equipo del usuario.
