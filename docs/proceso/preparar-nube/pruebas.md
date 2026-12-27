# Prueba en la nube (2026-12-27)

El juego se puede probar entero en la nube y se pueden subir cambios. Los dos problemas encontrados, el arranque de las pruebas de navegador y el permiso para subir, están resueltos.

| Paso | Resultado | Tiempo |
|---|---|---|
| Primer intento de `git fetch` | Falla con error 403: faltaba enlazar GitHub | – |
| `git fetch`, con GitHub enlazado | Correcto | 3,3 s |
| `scripts/preparar-nube.sh` | Correcto, sin «FALLO» | 4,3 s |
| `npm run check` | 0 errores, 0 avisos, 3 sugerencias | 5,7 s |
| `npm test` | 652 pasan | 6,6 s |
| `csp` en escritorio, sin cambios | **Falla** antes de abrir el navegador | 2,3 s |
| `csp` en escritorio, con la variable | 2 pasan | 18,8 s |
| `npm run e2e:ci` completa, con la variable | 385 pasan, 190 se saltan, 0 fallan | 13 min 32 s |
| Agentes de `.claude/agents/` | Los 6 aparecen disponibles | – |
| Primer `git push` a `preparar-nube` | **Falla** con error 403: la aplicación de Claude para GitHub no tiene acceso al repositorio | 0,4 s |
| `git push`, con la aplicación instalada | Correcto | – |
| `csp` en escritorio, tras el arreglo y sin la variable | 2 pasan | 18,8 s |
| `demo`, tras el arreglo y sin la variable | 7 pasan | 21,2 s |
| Hook de inicio en una sesión nueva, ya en `main` | Salta sin «FALLO»: Node 22.24.0 y Chrome 159.0.8154.112 | – |

## Entorno

- `CLAUDE_CODE_REMOTE=true` y `CHROME_PATH=/usr/bin/google-chrome`.
- Node 22.24.0, que cumple el mínimo. También está instalado Node 24.24.0 en `/opt/node24`; no se ha usado.
- Chrome 159.0.8154.112, 4 núcleos y 15 GB de memoria.
- `navigator.share` no existe en ese Chrome: el caso de «Copiado» pasa.

## Resuelto: `astro preview` pasaba a segundo plano

Error: `Process from config.webServer exited early.`

Astro 7.4.5 detecta que lo lanza un agente de IA y deja `astro preview` en segundo plano. El comando termina y Playwright cree que el servidor se ha cerrado. Le ocurría solo al primer servidor de `playwright.config.ts`, porque los otros dos ya llevaban `--ignore-lock`, que lo evita.

Arreglo: el primer servidor lleva también `--ignore-lock`. La suite completa se midió antes, con `ASTRO_PREVIEW_BACKGROUND=1` delante del comando; ya no hace falta.

## Sin comprobar

- La suite completa tras el arreglo, en la nube: solo se han repetido `csp` y `demo`. En el CI de `main` (7b7e860) pasa entera.
- El funcionamiento de los agentes: no se han lanzado.
- Las pruebas de rendimiento, Firefox y WebKit.
