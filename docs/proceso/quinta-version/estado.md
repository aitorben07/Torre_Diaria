Estado: en curso
Actualizado: 2026-12-27T18:15:02+01:00
Rama: quinta-version
Paso actual: documentador (en marcha)
Siguiente paso: pedir la revisión final al usuario; tras su respuesta, mejorador-agentes
Decisiones tomadas:
- Alcance: fila «5. Más juego» del estudio, apartado 9 (../escalado/estudio.md)
- Las funciones nuevas no entran en el reto diario clásico: van al reto experto
- No se crea la base D1 ni se despliega nada hasta la revisión final
- Diseño, números y orden de bloques A a I: tareas.md
- Impacto: sus cambios mandan sobre los bloques (tareas.md, «Cambios tras el análisis de impacto»)
- La medición se programa, pero no se publica con la v5 y solo enviaría datos con permiso
- Jefes más suaves que el plan: nivel 25 de 15 m y nivel 40 de 18 m, los dos con 3 vidas
- Medallas del experto por mecánica, medidas; tema Medianoche a 9.000 monedas
- El usuario acepta la fluidez actual del nivel 40 en móvil emulado (2026-12-27); conviene probarlo en su móvil antes de publicar
Pendiente para la revisión final:
- Rendimiento del nivel 40 en móvil emulado: 3 de 6 medidas dentro de 33 ms de p95. Falta un móvil real
- El novato simulado casi no gana desde el nivel 14 (sin contar objetos ni guardar pieza)
- El reloj de arena puede acercar la pieza a 1,3 m/s con plataforma, la velocidad que había que evitar
- En los niveles de puntos, ganar ya da 2 estrellas
- A 320 px la barra pisa parte de «PERFECTO»; el primer aviso tapa la plataforma unos 3 s
- «Awards» como nombre inglés de Logros («Achievements» no cabe a 320 px)
- El novato simulado se queda en el nivel 7 y completa el catálogo el día 41 (antes, 28); nunca abre el experto
- El reto experto se comparte solo desde su fin, no desde la ficha de Retos
- Chromium ya no enseña su propio aviso de instalar: solo queda el botón de Ajustes (se quita con una línea)
- Sin comprobar: instalar en Android o iPhone reales, Safari, Firefox y la vista previa del enlace en WhatsApp
Pendiente para probador y documentador:
- Rendimiento del experto con viento y plataforma en móvil; temas Coral, Aurora, Cometa y Medianoche vistos en partida
- medir:niveles: Ciudad 70 s y Nubes 81 s, algo más del minuto buscado
- README y docs/diseno/ describen aún el catálogo anterior
- README: aún dice que dist/ no lleva imágenes, que no hay og:image y que no hay dirección fija en el código
Revisor: APROBADO, commit revisado 95e8b92. Hallazgos abiertos, los tres menores:
- scripts/sw.js: la copia sin conexión puede mezclar la página de una versión con el JavaScript de otra durante un despliegue. Arreglo: rechazar `/` si no lleva VERSION, con una e2e. Corregir antes de publicar
- principal.ts y misiones.ts: si el reloj se corrige con la página abierta, las misiones se paran hasta recargar. Arreglo: corregirDiaMisiones cuando actualizarHoy() cambie el día
- scripts/retencion.sql: la orden con --file quizá no enseñe las filas; usar --command y comprobarlo al activar la medición
Probador: FALLA sobre 95e8b92, solo por fotogramas (detalle en pruebas.md y mediciones.md):
- Móvil emulado, p95 con límite de 33 ms: nivel 40, 1 de 6; experto con viento y plataforma, 2 de 6; libre, 5 de 6. Escritorio, 18 ms
- Menor: misiones.spec.ts:61 y :96 agotan el tiempo con carga; el CI no tiene reintentos
- Menor: a 320 px el botón de guardar tapa el final de «PERFECTO ×2»
Vuelta 1 de correcciones, terminada (574cf53 a 2410286): los tres hallazgos del revisor y los tres del probador, corregidos
- Fotogramas en móvil emulado: libre 6 de 6, nivel 40 5 de 6, experto 5 de 6. Margen justo: puede fallar alguna vez en este equipo
Probador sobre la vuelta 1 (2410286): todo pasa (652 unitarias, 385 e2e, 0 fallos) salvo el nivel 40 en móvil emulado, 4 de 6 medidas (criterio, 5 de 6). Libre 6 de 6 y experto 6 de 6
- Menor, sin ejecutar: adelantar el reloj un día, jugar y volver permite cobrar otra vez el cofre del día y pierde lo que llevaban las misiones. Se anota para la revisión final
Vuelta 2 (6a8c987, f3f5044): nivel 40 en móvil emulado, 4 de 6 (30, 28, 37, 39, 29, 29 ms); media hora antes, 6 de 6 con el mismo código. Libre 6 de 6 y experto 6 de 6; escritorio, 18-19 ms
- El escenario Nubes no es la causa; hay partidas lentas enteras sin causa conocida
- Cambio visible: «Toca para soltar» se queda quieto
- Tras 6a8c987: check, 652 unitarias, arte y mundos (28) y objetos, partida e introducción (51), sin fallos. La suite completa es de la vuelta 1
