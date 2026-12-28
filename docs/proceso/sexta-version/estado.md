Estado: terminado
Actualizado: 2026-12-28T10:31:43+00:00
Rama: claude/fervent-bohr-zr2aa2
Paso actual: publicada en Cloudflare Pages el 2026-12-28 (despliegue bf0e8de8; el anterior, de la v5, 657d3206). Comprobado: archivos idénticos a los compilados, cabeceras y carga sin errores
Siguiente paso: ninguno aquí. En el equipo del usuario, `mejorador-agentes` con las lecciones de abajo. Lo que el usuario pide cambiar (Retos, invierno, Tienda) va en la séptima versión
Decisiones tomadas:
- Petición y decisiones D1 a D7: peticion.md. Plan: tareas.md. Impacto aceptado entero (J1 a J16): impacto.md manda sobre tareas.md
- El usuario pide no repetir las pruebas: la suite completa una vez al final, y después solo lo que falle
- El usuario autoriza subirlo a Cloudflare al acabar; la red de la nube lo bloquea hoy, el permiso se pide al final
- Puertas: Ciudad 15, Nubes 30 (no 40: el novato simulado podía quedarse atascado), Glaciar 45 (con 60, 2 de 12 carreras de novato no la abrían)
- Nivel 7 con 3 vidas y 1,4 m/s; ayuda tras 6 derrotas, 0,7 m/s y medio viento (tareas.md decía otra cosa: no bastaba)
- Fondo del mapa: con el Glaciar, el límite pasa de 90 a 110 nodos en total y se añade uno de 50 para los del propio mapa (hoy 37); abrirlo tarda 28 ms de 300
- Metas acogerá la temporada; Semana irá en Hoy, junto a Experto
- Tienda: fuera «Ya puedes comprarlo», «Te faltan N», «Tuyo» y «Desbloqueado» (queja del usuario; ya lo dice el botón). Repetir sus capturas en el bloque 5
- Fin: el escenario o tema nuevo va antes que los logros; con la racha de 7, el logro tapaba «Nuevo escenario: Nubes»
- Puerto: 3 monedas desde 30 piezas (10 favorecía las partidas cortas)
- Lugar Glaciar: 75 m o racha de 14 días
- README y diseño los pone al día documentador, después de las pruebas
Pendiente para la revisión final:
- Nivel 40 lento: se pinta un 23 % menos, pero la nube no reproduce la lentitud; comprobar en el equipo del usuario (`npx playwright test rendimiento --project=rendimiento-movil --no-deps --workers=1`)
- Mapa: 110 de 110 nodos, sin margen
- Niveles 54 y 55: el novato, con toda la ayuda, gana 5 y 3 de 20. Repitiendo siempre el nivel con menos estrellas, 2 de 6 novatos se quedaban en 14 de 15 ante la Ciudad
- J12 sin cumplir: perder adrede con 25 o 30 piezas le da al jugador medio 69,2 monedas/min frente a 64,7 (novato 46,4 frente a 45,5). Ya pasaba en la v5; arreglarlo es cambiar lo que paga cada partida. `medir:economia` acaba con código 1 por esto
- Novato simulado, con toda la ayuda: no llega a ganar 3 de 20 en los niveles 25, 38, 39 y 40 (1, 0, 1 y 1)
- Copia: guardar y recuperar, sin probar en un móvil real (sobre todo iPhone). Antes de activar pagos, resolver J15 (compras con dinero al recuperar una copia)
- Inicio en móvil: los botones tapan casi todo el adorno; en la partida se ve entero
Lecciones:
- Revisar el código antes de la pasada completa evita repetirla tras las correcciones
- Al cambiar cuántos artículos hay en una pantalla, buscar en todos los e2e los recuentos fijos: `progreso.spec.ts` no estaba en las pruebas del bloque
- Cloudflare desde la nube: `wrangler` no puede subir a través del proxy; entregar un zip y que el usuario lo suba en el panel. No pedirle un token para esto
