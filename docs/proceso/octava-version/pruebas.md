# Octava versión: pruebas de la historia como un corto (B5 a B11 y E1)

Segunda y última vuelta, sobre `c253e61`, en la nube. La primera (`7846609`) dio FALLA en B11 y en los golpes del Final (B10).

## Veredicto: APROBADO salvo: B10 (de oído)

Los tres fallos de la primera vuelta están arreglados.

## Requisitos

| Requisito | Cómo se comprobó | Resultado |
| --- | --- | --- |
| B5 saltar, repetir, movimiento reducido | `historia.spec.ts` en móvil (2 pasan, 8 solo de escritorio); guion propio: saltar con Escape tras 0 a 900 ms y volver a entrar desde Ajustes, y luego jugar | Cumplido |
| B6 plano secuencia | Primera vuelta; ahora, la prueba nueva `escenas-saltos.test.ts` (Vitest del desarrollador) | Cumplido |
| B7 telón e iris | Primera «Jugar» en los cuatro tamaños: la pieza colgada sigue mientras se cierra el telón | Cumplido |
| B8 capas, bandas y grano | Primera vuelta | Cumplido |
| B9 objetos | Primera vuelta; cabo de la Ciudad repasado | Cumplido |
| B10 música y golpes | La imagen de los golpes del Final ya se ve. El sonido no se ha oído | Sin comprobar |
| B11 de 320 px a escritorio | Capturas a 320x568, 390x844, 844x390 y 1280x800 en los tramos cambiados de Final, Ciudad, Nubes y Glaciar | Cumplido |
| E1 límites | Primera vuelta | Cumplido |

Otras pruebas, en escritorio: `partida.spec.ts` (6 pasan).

No se repitieron: Vitest, `check` y los e2e de escritorio `historia`, `musica` y `compilacion` (ya pasados por el desarrollador sobre este código), ni `especiales`, `niveles`, `csp`, `instalable` y motores.

## Fallos

Ninguno.

## Observaciones

- Final en vertical, 2,5 a 5 s: la gaviota se ve, pero cortada por la cola en el borde derecho; la primera etiqueta roza el borde izquierdo (2,6 s y desde 5 s).
- Final, 10 a 12,5 s: en apaisado y escritorio las cajas salen por arriba; en vertical, la cuarta tarjeta queda cortada a la derecha (12 a 12,5 s).
- Ciudad, 24,3 s en 320: la amarilla, en primer plano, asoma cortada por la izquierda.

## Sin comprobar

- El sonido de oído (B10): timbres, silencios previos y que acompañe lo que pasa.
- Móvil real, Safari y Firefox.
- Fotogramas por segundo (no comparables en la nube).

No quedan procesos, servidores ni puertos ocupados por estas pruebas.
