# Octava versión: pruebas de la historia como un corto (B5 a B11 y E1)

Probado sobre `7846609`, en la nube (`git diff 1a670a9..HEAD`).

## Veredicto: FALLA

Falla B11 (y con él los golpes del Final en B10). B10 queda además sin comprobar de oído.

## Requisitos

| Requisito | Cómo se comprobó | Resultado |
| --- | --- | --- |
| B5 saltar, repetir, movimiento reducido | `historia.spec.ts` en móvil (2 pasan, 8 solo de escritorio); guion propio con teclas, toques y saltar enseguida. El escritorio lo ejecutó el desarrollador | Cumplido |
| B6 plano secuencia | Diferencia entre fotogramas cada 33 ms en las cinco escenas, a 390x844 y 844x390: solo destacan los relámpagos | Cumplido |
| B7 telón e iris | Guion propio a 390x844 y 1280x800: el telón se cierra y se abre, también al saltar; las teclas no hacen nada mientras se cierra; capturas del iris | Cumplido |
| B8 capas, bandas y grano | Capturas | Cumplido |
| B9 objetos | Capturas: cabo vuelta a vuelta, lazo, tela, huellas | Cumplido |
| B10 música y golpes | Duración y volumen de los cinco `mp3` en los golpes; imagen en esos segundos | FALLA en el Final apaisado (fallo 1); de oído, sin comprobar |
| B11 de 320 px a escritorio | Capturas a 320x568, 390x844, 844x390 y 1280x800; viñetas quietas a 320 y 844x390 | FALLA (fallos 1 a 3) |
| E1 límites | JavaScript: 147 565 bytes con gzip (144,1 KB); `REGLAS = 4`; `src/logica` sin cambios | Cumplido |

Otras pruebas, en escritorio: `partida` y `especiales` (10 pasan, 2 saltadas), `niveles`, `csp` e `instalable` (44 pasan). `motores.spec.ts` se ejecutó en Chromium con una configuración temporal, ya borrada: mismos puntos que Node en 5 de 5 y alturas iguales salvo del decimal 13 en adelante, como avisa el README.

## Fallos

1. **Grave. Final, 2,5 a 5 s, en apaisado y escritorio (844x390 y 1280x800): las cuatro etiquetas caen fuera de la imagen.** Reproducir: ver el final a 1280x800 y mirar el segundo 3,8. Esperado: la gaviota reparte las etiquetas y se ven caer en la nieve, con su golpe. Obtenido: suenan los golpes de 3,125, 3,75 y 4,375 y no hay ninguna etiqueta; de la gaviota solo asoma la cabeza. Con movimiento reducido, la viñeta de 2,9 s tampoco las tiene. Causa probable: las etiquetas están a `y = -1.55` y la cámara de 2,6 a 4,3 s solo llega hasta unos -0,75 en apaisado. Entre 10 y 11 s, en 844x390, salen además cortadas por abajo.
2. **Grave. Ciudad, 18,6 a 19,5 s, en apaisado y escritorio: no se ve a ninguna caja.** Esperado: la amarilla asoma por la cesta (la idea del globo) y se ve a la gaviota irse. Obtenido: ciudad vacía, medio globo y la gaviota cortada por el borde de arriba. En vertical sí se ve. Causa probable: la cámara sube a `y = 14.6` en el segundo 19.
3. **Medio. En vertical (320 y 390), la gaviota del Final queda fuera mientras reparte** (3,2 a 4,4 s: solo el pico o nada) y las primeras etiquetas salen cortadas por la izquierda (2,5 a 3,2 s). No se ve quién las reparte.

## Observaciones (no obligan a otra vuelta)

- Glaciar, duda (11 a 12,5 s), vertical: la etiqueta de la casa sale cortada por la derecha.
- Glaciar, muro (13,75 a 14,4 s), 320: la amarilla y la rosa asoman cortadas por la izquierda.
- Ciudad 2 a 4 s y Puerto 8 s en 844x390, y Nubes 2 a 5 s: la gaviota queda cortada o fuera.
- Final 12,5 a 18,1 s: el camino solo se ve por tramos y, en apaisado, cortado por abajo.
- «Saltar», en apaisado, pisa la esquina de abajo de la imagen; no tapa nada importante.
- Mientras el telón se abre tras saltar (0,4 s), las teclas ya actúan sobre el juego: Espacio suelta una pieza casi a ciegas.

## Sin comprobar

- El sonido de oído (B10): timbres, silencios previos y que acompañe lo que pasa.
- Móvil real, Safari y Firefox (`e2e:motores` no se puede: solo hay Chromium).
- Fotogramas por segundo (no comparables en la nube).

No quedan procesos ni servidores de estas pruebas: los cerraron los propios guiones y Playwright.
