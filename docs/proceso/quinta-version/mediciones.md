# Mediciones del bloque I (probador, 2026-12-25 y 26)

Código de `95e8b92` (`63a04f3` solo cambia `estado.md`). Equipo: i5-7200U, 2 núcleos y 4 hilos, Windows 10, con otras sesiones abiertas (carga en reposo del 26 al 44 %). De una batería en una.

## medir:niveles

| Mundo | Duración | Fallos del script | Mediana del medio al ganar |
|---|---|---|---|
| Puerto (10 intentos) | 18 s | ninguno | 31,9 s |
| Ciudad (20) | 67 s | ninguno | 32,8 s |
| Nubes (20) | 80 s | ninguno | 38,7 s |

- Experto: gana el 100 % y saca 3 estrellas el 100 % en los 40 niveles.
- Novato en 11, 12, 13, 26, 27 y 28: 20, 15, 19, 17, 20 y 17 de 20 (de 75 a 100 %).
- Medio, niveles 11 a 40: de 20,6 a 70,8 s; jefes, 96,2 s (25) y 113,2 s (40).
- Ciudad: 6 fáciles, 6 medios y 3 difíciles (19, 22, 25). Nubes: 4, 7 y 4 (31, 34, 38, 40). Sin dos difíciles seguidos.
- `p2` y `p3` de la tabla iguales a los propuestos en los 40.

## medir:economia (56 s, sin fallos)

| Perfil | Plan | 1.ª compra (min) | Artículos el día 7 | Catálogo completo (día) | Monedas al día |
|---|---|---|---|---|---|
| Novato | temas / objetos / vídeos | 6,7 / 6,7 / 1,6 | 2 / 2 / 3 | 41 / 41 / 29 | 614 / 614 / 854 |
| Medio | temas / objetos / vídeos | 3,2 / 5,6 / 2,5 | 4 / 3 / 4 | 20 / 21 / 17 | 1.271 / 1.288 / 1.511 |
| Experto | temas / objetos / vídeos | 4,5 / 4,5 / 4,5 | 5 / 5 / 5 | 10 / 11 / 9 | 2.661 / 2.682 / 2.901 |

Logros atrasados (30 y 100 días): novato 300 y 1.050; medio 900 y 1.150; experto 1.250 y 1.500. Tope: 2.100.

## medir:experto (40 s, sin fallos)

| Perfil | Mediana de puntos (viento / plataforma / ambas) | Bronce | Plata | Oro |
|---|---|---|---|---|
| Novato | 262,5 / 370 / 345 | 57 % | 0 % | 0 % |
| Medio | 1.647,5 / 1.785 / 1.935 | 100 % | 57 % | 0 % |
| Experto | 7.000 / 7.250 / 6.855 | 100 % | 100 % | 80 % |

Umbrales propuestos iguales a los del código. Diferencia máxima entre mecánicas: 41 %.

## medir:duracion

v5: 63 s. `main` (`f84c0a8`, en un worktree temporal ya borrado): 64 s. Las tres líneas de resultados son idénticas salvo `tiempoS`.

| Perfil | Segundos (mediana) | Piezas | Puntos | Monedas |
|---|---|---|---|---|
| Novato | 65,7 | 19 | 520 | 47,5 |
| Medio | 145,6 | 56 | 2.717,5 | 154 |
| Experto | 257,4 | 125 | 7.242,5 | 371,5 |

## Rendimiento (p95 en ms, 20 s por medida)

Móvil emulado con CPU ×4, límite 33 ms; seis medidas de cada, por parejas (carga antes de cada pareja: 37, 29 y 35 %).

| Partida | Medidas | Dentro |
|---|---|---|
| Libre | 29, 30, 30, 29, 32, 36 | 5 de 6 |
| Nivel 40 (viento y plataforma) | 31, 34, 35, 36, 34, 37 | 1 de 6 |
| Reto experto (viento y plataforma) | 33, 31, 34, 34, 40, 34 | 2 de 6 |

Escritorio, límite 25 ms: libre 18 y 17; nivel 40, 18 y 18; experto, 18 y 18.

## Baterías y tamaños

| Qué | Resultado | Tiempo |
|---|---|---|
| `npm run check` | 0 errores, 0 avisos, 3 sugerencias | 37 s |
| `npm test` | 649 de 649 (49 archivos) | 42 s |
| e2e `escritorio`, `movil` y `demo` (571), en 6 trozos | 380 pasan, 189 se saltan por diseño, 2 fallan por tiempo | 9,7 + 9,1 + 8,3 + 3,3 + 3,6 + 3,7 = 37,7 min |
| JavaScript de `dist/` con gzip | 113 KB (límite 150) | |
| `og.png` | 108.628 bytes (límite 300 KB) | |

**CI:** con 3 trabajos, juntando los trozos de dos en dos, saldrían en este equipo unos 18, 11 y 8 minutos, más la instalación. Caben en el tope de 30 minutos sin repartir en más. Es una estimación: no se ha ejecutado el flujo en GitHub.

## Vuelta 1 de correcciones (probador, 2026-12-27, código de `2410286`)

### Rendimiento (p95 en ms, 20 s por medida)

Móvil emulado con CPU ×4, límite 33 ms, por parejas. Carga antes y después de cada pareja: 40 y 34 %, 31 y 34 %, 42 y 41 %.

| Partida | Medidas | Medianas | Dentro |
|---|---|---|---|
| Libre | 26, 26, 26, 26, 25, 24 | 17, 17, 18, 17, 17, 17 | 6 de 6 |
| Nivel 40 | 28, 29, 36, 33, 34, 33 | 17, 18, 22, 18, 20, 19 | **4 de 6** |
| Reto experto | 29, 32, 32, 29, 30, 28 | 17, 19, 18, 18, 18, 18 | 6 de 6 |

Nivel 40 repetido solo, fuera de la cuenta: 31 (carga 30 y 38 %). Escritorio, límite 25 ms: libre 18, nivel 40 18, experto 17.

### Baterías

| Qué | Resultado | Tiempo |
|---|---|---|
| `npm run check` | 0 errores, 0 avisos, 3 sugerencias | |
| `npm test` | 652 de 652 (49 archivos) | 34 s |
| e2e `escritorio`, `movil` y `demo` (575), en 6 trozos | 385 pasan, 190 se saltan, 0 fallan | 4,4 + 6,9 + 4,6 + 7,6 + 4,9 + 6,1 = 34,5 min |
