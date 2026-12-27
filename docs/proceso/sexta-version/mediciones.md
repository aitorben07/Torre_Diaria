# Sexta versión: mediciones

Todas las cifras son de la nube (4 núcleos, Node 22). Las de estrellas y victorias son de simulación, sin tiempo real: no dependen del equipo. Los tiempos sí, y no se comparan con los del equipo del usuario.

## Bloque 1. Niveles

### 1.3 Umbrales de estrellas

`npm run medir:niveles -- --hilos=3`: 10 intentos por perfil en el Puerto, 20 en los demás; unos 45 s. Los umbrales de la tabla son los que propone el script (0 distintos, 0 fallos).

- **Una estrella:** en los 40 niveles hay una victoria posible con 0 estrellas (prueba en `niveles.test.ts`).
- **Tres estrellas del experto:** 10 de 10 en cada nivel del Puerto y 20 de 20 en los demás (mínimo pedido, 30 %).
- **Nivel 2:** `p2` pasa de 50 a 70. Con 50, `p1` quedaba en 40 y cuatro piezas mal puestas ya los dan: cualquier victoria habría tenido una estrella.

### 1.4 Puertas de los mundos

Diez recorridos del medio, con los mismos intentos de la tabla: pasa los niveles en orden, con las estrellas de su primera victoria, y repite los de menos estrellas si no le llegan.

| Puerta | Pide | Estrellas con las que llega | Partidas repetidas |
|---|---|---|---|
| Ciudad (tras el 10) | 15 de 30 | 21 a 27 | 0 en los 10 |
| Nubes (tras el 25) | 40 de 75 | 49 a 62 | 0 en los 10 |
| Glaciar (tras el 40) | 75 de 120 | 81 a 97 | 0 en los 10 |

Requisito: 3 niveles repetidos o menos en 8 de 10. No hace falta bajar ninguna. La del Glaciar está en `scripts/niveles.ts` (`PUERTA_GLACIAR`) hasta que exista el mundo.

Economía con las puertas y el 0 (J13): sin cambios de fondo respecto a la v5 y sin fallos.
