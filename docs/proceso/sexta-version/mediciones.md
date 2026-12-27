# Sexta versión: mediciones

Todas las cifras son de la nube (4 núcleos, Node 22). Las de estrellas y victorias son de simulación, sin tiempo real: no dependen del equipo. Los tiempos sí, y no se comparan con los del equipo del usuario.

## Bloque 1. Niveles

### 1.3 Umbrales de estrellas

`npm run medir:niveles -- --hilos=3`: 10 intentos por perfil en el Puerto, 20 en los demás; unos 45 s. Los umbrales de la tabla son los que propone el script (0 distintos, 0 fallos).

- **Una estrella:** en los 40 niveles hay una victoria posible con 0 estrellas (prueba en `niveles.test.ts`).
- **Tres estrellas del experto:** 10 de 10 en cada nivel del Puerto y 20 de 20 en los demás (mínimo pedido, 30 %).
- **Nivel 2:** `p2` pasa de 50 a 70. Con 50, `p1` quedaba en 40 y cuatro piezas mal puestas ya los dan: cualquier victoria habría tenido una estrella.
