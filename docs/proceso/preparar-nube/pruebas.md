# Prueba en la nube (2026-12-27)

El juego se puede probar entero en la nube, con dos problemas: las pruebas de navegador no arrancan sin una variable añadida a mano, y la primera subida a GitHub falló por falta de permiso.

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

## Entorno

- `CLAUDE_CODE_REMOTE=true` y `CHROME_PATH=/usr/bin/google-chrome`.
- Node 22.24.0, que cumple el mínimo. También está instalado Node 24.24.0 en `/opt/node24`; no se ha usado.
- Chrome 159.0.8154.112, 4 núcleos y 15 GB de memoria.
- `navigator.share` no existe en ese Chrome: el caso de «Copiado» pasa.

## Pendiente: `astro preview` pasa a segundo plano

Error: `Process from config.webServer exited early.`

Astro 7.4.5 detecta que lo lanza un agente de IA y deja `astro preview` en segundo plano. El comando termina y Playwright cree que el servidor se ha cerrado. Le ocurre al primer servidor de `playwright.config.ts`; los otros dos llevan `--ignore-lock`, que lo evita. El servidor queda abierto: se para con `npx astro preview stop`.

Para medir se ha usado `ASTRO_PREVIEW_BACKGROUND=1` delante de cada comando de Playwright, sin cambiar archivos. Es una variable interna de Astro. Un arreglo posible, sin probar, es añadir `--ignore-lock` también al primer servidor.

## Sin comprobar

- El hook de inicio al abrir la sesión: no está en `main`, así que el script se lanzó a mano.
- El funcionamiento de los agentes: no se han lanzado.
- Las pruebas de rendimiento, Firefox y WebKit.
