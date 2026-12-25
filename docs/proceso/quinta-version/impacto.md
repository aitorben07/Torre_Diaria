# Impacto de la quinta versión

Analizado el 2026-12-25 sobre `f639a97`. **Veredicto: adelante con A a G, con los cambios de abajo. H se programa, pero no se despliega** hasta que decida el usuario. No hay nada BLOQUEANTE para desarrollar. **BLOQUEANTE para publicar H:** medir por defecto sin consentimiento, y la cuota compartida.

## Qué se ve afectado

- **Guardado:** `progreso.ts:192` (`normalizar` reconstruye el objeto y pierde lo que no conoce), `:348` (un solo `setItem`), `:384` (`cambiar` relee y escribe).
- **Modos:** `principal.ts:372`, `:445`, `:469-481` y `:567` tratan como reto clásico todo lo que no es «libre» ni «nivel». Sin tocarlos, el experto saldría como «RETO #N» en la imagen y en el texto.
- **Física:** `simulacion.ts:352` (`soltar`), `:526` (`xColgada`), `:358` y `:527` (el índice decide tolerancia y lado).
- **Publicación:** `public/_headers`, `playwright.config.ts`, `compilacion.spec.ts:14` y `:73`, `csp.spec.ts:7` (aplica a todo cualquier cabecera del archivo, sin mirar la ruta).
- **Otros proyectos:** el disparador de App_Noticias, por la cuota de Workers de la cuenta.

## Comprobado con mediciones

| Qué | Resultado |
|---|---|
| Primer contacto tras soltar (40 piezas, una semilla) | Pasos 36 a 37: caben los 30 pasos de desvío |
| Viento de ±0,25 y ±0,55 m con perfil triangular | Desvío final a ≤ 0,001 m del previsto; repetido, da lo mismo |
| Velocidad lateral en el primer contacto | 0,067 m/s, **igual que sin viento**: «sin velocidad lateral» no se cumple ni hoy |
| 365 días de experto (estimación con el formato del plan) | Principal, 52 KB; `v5`, 29 KB. Con copia, **110 KB: supera el tope de 100**. Sin copia, 81 KB |
| Filas escritas en D1 (miniflare 4, local) | Tabla normal con clave compuesta: 2 al insertar y 1 al actualizar. `WITHOUT ROWID`: 1 y 1 |
| JavaScript | 102,8 KB con gzip: quedan unos 47 KB. Se suponen de 15 a 25 KB más |
| `medir:niveles` con 10 niveles | 24 s: 15 niveles, unos 36 s más lo que añada la mecánica |

## Riesgos

1. **Guardado.** La copia no duplica premios en el caso normal, pero sí si falla su escritura y después guarda una v4: vuelve una copia vieja. También puede revivir datos si se borra la principal y la crea una v4. Son dos fuentes para lo mismo.
2. **Service worker, archivos envenenados.** No hay `404.html`: Pages responde con `index.html` y 200 a un archivo que no existe. Se podría guardar HTML como si fuera JavaScript.
3. **Service worker, volver atrás.** Por lo mismo, si se despliega la v4 sin `sw.js`, `/sw.js` devuelve HTML, el navegador lo rechaza y **el service worker viejo sigue instalado**. Con la red primero, el daño queda en el modo sin conexión y las redes lentas.
4. **Abuso de `/api/medida`.** Cada petición rechazada también gasta cuota: bastan 1,2 por segundo durante un día para agotar 100.000 y parar el disparador de App_Noticias hasta las 00:00 UTC. `Origin` se falsifica fuera del navegador. No he encontrado un freno gratuito en `pages.dev` (supuesto: las reglas de límite piden dominio propio).
5. **Privacidad.** Las Directrices 2/2023 del CEPD (v2.0, puntos 33, 44 y 53) incluyen el código que envía datos guardados en el navegador **o derivados de ellos**. La guía de medición de audiencia de la AEPD (enero de 2024) solo exime una lista cerrada; retención y nivel pendiente no figuran y, fuera de la lista, pide consentimiento. Que sea anónimo no basta. No es asesoría legal.

## Coste gratuito

| Recurso (por cuenta y día) | Por jugador | Con 1.000 | Con 5.000 |
|---|---|---|---|
| 100.000 peticiones a Functions y Workers | 1 | 1 % | 5 % |
| 100.000 filas escritas en D1 | 2 | 2 % | 10 % |

- Tope por filas: unos 50.000 jugadores al día. D1 crece como mucho 442 filas diarias (401 + 41). CPU: validar 256 bytes y dos sentencias debería quedar lejos de 10 ms (a medir en el primer despliegue).
- Los archivos estáticos son gratis e ilimitados **si no invocan Functions**. Con `functions/` y sin `_routes.json` propio, conviene no fiarse del generado: mantener H3.
- El service worker, el manifiesto y las imágenes no gastan cuota.

## Cambios al plan

**Imprescindibles**

1. **B1: `v5` solo en `torre-diaria:v5`, sin copia en la principal.** En memoria sigue siendo `Progreso.v5`. La v4 no conoce esa clave y no puede borrarla: sobra la recuperación. `cambiar` lee las dos, escribe `v5` primero (solo si cambió) y luego la principal; si esta falla, restaura el `v5` anterior. Así un fallo a medias pierde un premio, no lo duplica. Si la principal falta o es ilegible, `v5` empieza vacío. Pruebas: falla la primera escritura, falla la segunda, dos pestañas v5, una v4 guardando en medio y vuelta a la v4. Tope: 100 KB sumando las dos.
2. **B1: no subir `MAX_VISTOS`.** 10 + 5 avisos son 15 y caben en los 16 de hoy.
3. **A1 y A3: el viento va por turno,** no por índice en la secuencia; si no, guardar una pieza cambiaría el viento. El lado y la tolerancia, también por turno. Prueba dorada con viento y guardar a la vez.
4. **A1: cambiar el requisito** «sin velocidad lateral» por «≤ 0,1 m/s en el primer contacto y desvío a ≤ 0,02 m». El evento `soltada` debe llevar también la x de destino. `soltar()` sin opciones no debe tocar velocidades: así las doradas no cambian.
5. **E3: el experto como modo propio** en `DatosImagen`, `etiquetaModo`, `nombreImagen`, `datosTarjeta` y `cobrar`. Prueba: imagen y texto dicen «reto experto» y nunca llevan `?reto=`. La física sigue con `modo: "reto"`, que ya impide objetos y seguir. La imagen se hace con `formas`, así que viento, plataforma y orden de guardado no la afectan.
6. **G3: caché cerrada por versión.** Se llena solo al instalar, entera o nada, y nunca al navegar: guardar ahí el HTML nuevo lo mezclaría con el JavaScript viejo. Al instalar, pedir con `cache: "reload"` y rechazar respuestas que no sean 200, vengan redirigidas o sean `text/html` (salvo `/`). Al activar, borrar solo cachés `torre-diaria-*` anteriores.
7. **G3: `skipWaiting()` al instalar, sin `clients.claim()`.** Más simple que activar a petición, y seguro aquí: hay un solo JavaScript y ya está cargado. La página llama a `registration.update()` al volver a la vista y, si se instaló otra versión, recarga una vez, solo en el inicio y sin `?reto=` ni `?libre=` en la dirección (recargar abriría el reto otra vez).
8. **G3: salida de emergencia como archivo probado,** `scripts/sw-baja.js`, no solo texto: borra sus cachés y se da de baja. Regla para el README: **toda vuelta a una versión sin service worker se despliega con ese archivo como `dist/sw.js`**; no usar el botón de volver atrás de Cloudflare a solas. Una e2e pasa de la v5 a esa versión.
9. **H: fuera del despliegue de la v5.** `wrangler pages deploy` sube `functions/` si existe donde se ejecuta, aunque `MEDICION_ACTIVA` esté apagada, y dejaría abierta una ruta que gasta cuota sin dar nada. Guardar servidor, `_routes.json` y `wrangler.jsonc` en `medicion/`, y copiarlos a su sitio solo al activarla. `MEDICION_ACTIVA = false`.
10. **H4: interruptor apagado por defecto** y envío solo si la persona lo enciende. Es lo prudente y se deshace con una constante. Rechazar no quita nada del juego. El texto actual, «Todo se guarda solo en este navegador» (`es.ts:255`, `en.ts:249`), cambia a la vez que se active, no antes. `primerDia` puede guardarse ya: no sale del navegador.
11. **H2: `wrangler.jsonc`.** Con `pages_build_output_dir` pasa a mandar sobre el panel, que deja de poder editar esos campos. Antes de activarlo: `npx wrangler pages download config torre-diaria` en una carpeta aparte y comparar. No subirlo con un identificador inventado. Declarar `env.preview` sin la base real, para que las vistas previas no escriban en producción. Sin base o con error de D1, responder 204 sin reintentos.

**Opcionales**

12. **G3: quitar la cabecera de `/sw.js`.** Pages ya sirve `max-age=0, must-revalidate`; registrar con `updateViaCache: "none"`. La CSP no cambia: `script-src` y `default-src 'self'` cubren service worker y manifiesto.
13. **D1: congelar el desplazamiento** de las piezas que ya han caído al agua, para que no sigan a la plataforma.
14. **C3 y E3: con la torre inclinada, viento 0,40 y plataforma 0,8 m,** el punto de suelta puede salir del vaivén (±2,6 m) parte del tiempo. Comprobar en la selección que siempre vuelve a ser alcanzable.
15. **F: los logros pagan hasta 2.100 monedas de golpe** a quien ya jugaba. Contarlo en `medir:economia` como caso aparte. Con Medianoche el catálogo pasa de 15.220 a 24.220 monedas; estimo al medio cerca del día 16 y al experto en el 8 o después (a medir en F1). El novato pasaría del día 29 a cerca del 35.
16. **H5: contar la vuelta solo de quien llegue tras activar la medición;** de los anteriores solo se vería a los que siguen jugando.

## Dudas para el usuario

1. ¿Medición solo con permiso (recomendado, con datos parciales) o esperar asesoría legal? Mientras tanto se publica sin ella.
2. ¿Aceptas que un abuso de `/api/medida` pueda parar un día el disparador de App_Noticias? Si no, H no se despliega en esta cuenta.
3. ¿Quién juega los 30 niveles antes de publicar?

## Fuentes y lo no comprobado

Cloudflare: [D1](https://developers.cloudflare.com/d1/platform/pricing/) (un índice suma una fila; no menciona claves primarias, de ahí la medición local), [rutas](https://developers.cloudflare.com/pages/functions/routing/), [wrangler en Pages](https://developers.cloudflare.com/pages/functions/wrangler-configuration/), [subida directa](https://developers.cloudflare.com/pages/get-started/direct-upload/), [archivos](https://developers.cloudflare.com/pages/configuration/serving-pages/). Privacidad: [CEPD 2/2023](https://www.edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf), [AEPD](https://www.aepd.es/guias/guia-cookies-analiticas-externas.pdf).

Sin comprobar: la configuración actual del proyecto en el panel, el consumo real de Workers en la cuenta, si las vistas previas heredan la base sin `env.preview`, y la dificultad de los niveles nuevos. La plataforma se ha revisado en el código, no simulado.
