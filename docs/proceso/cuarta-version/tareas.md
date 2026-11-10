# Torre Diaria: cuarta versión. Tareas

Plan del 2026-11-10. Rama `cuarta-version` (desde `main`, 1c2649c). Base: la petición literal (`peticion.md`), el `README.md`, `docs/proceso/tercera-version/tareas.md` y `mediciones.md`, y el código leído hoy: `src/pages/index.astro`, `src/estilos.css`, `src/juego/{principal,pantallas,tienda,retos,mapa,inicio,dibujo,flujo}.ts`, `src/logica/{catalogo,diarios,especiales,simulacion,progreso,semilla,tarjeta,niveles}.ts`, `playwright.config.ts`, `package.json`, `e2e/ayudas.ts` y planck 1.5.1 (`node_modules/planck/dist/planck.mjs`).

**No he podido ejecutar nada** (este papel no tiene consola): las causas de los fallos visuales salen de leer el código y se marcan como «probable». Cada una se confirma primero con una prueba que falle en `main`.

## Objetivo

El juego se entiende desde la primera partida (tutorial corto y avisos de cada novedad) y se puede jugar en inglés o en español. La pantalla es más limpia: tienda, inicio, fin, mapa de niveles y barra de objetos más sencillos. Además, las piezas especiales actúan al momento y el reto diario solo se juega el día que toca.

## Fuera de alcance

- Más idiomas que español e inglés, textos de derecha a izquierda y traducir el nombre «Torre Diaria» (es la marca: se queda igual en el logo y en la imagen).
- Revisar el inglés con un hablante nativo: va a la revisión final.
- Cambiar la hora de cambio del reto: el día sigue cambiando a medianoche UTC (Decisión V18).
- Desbloquear las especiales por metros de altura en lugar de por número de pieza (Decisión V15).
- Ranking, servidor, cuentas, pagos y vídeos reales: siguen como en la v3.
- Más niveles o mundos, y misiones.
- Desplegar en Cloudflare Pages: se propone en la revisión final.
- Traducir la `<meta name="description">` y el `og:` (HTML estático, solo para buscadores): siguen en español.

## Requisitos globales (se comprueban al cerrar cada bloque)

Siguen los R1 a R15 de la v3 (`docs/proceso/tercera-version/tareas.md`, líneas 48 a 62). En resumen:

- R1, todo en verde: `npm test`, `npm run check` y `npm run build` en cada bloque; `npm run e2e`, al final.
- R2, determinismo: sin `Math.random` ni reloj en `simulacion.ts`, y solo `simulacion.ts` importa `planck`.
- R3, pantalla igual a Node: lo comprueba `e2e/partida.spec.ts`.
- R4, pruebas doradas: si cambian, el commit dice por qué.
- R5, `textContent` para lo que llega de fuera.
- R6, CSP sin cambios: sin `style="` en `dist/index.html` y `public/_headers` igual.
- R7, solo el mismo origen y sin errores de consola.
- R8, JavaScript ≤ 150 KB con gzip.
- R9, sin dependencias nuevas.
- R10, el juego funciona aunque falle el almacenamiento.
- R11, sin imágenes de mapa de bits ni audio en `dist/`.
- R12, ningún botón de vídeo o pago en la web.
- R13, reto diario sin objetos.
- R14, sin código de demostración en `dist/`.
- R15, botones de 44×44 px o más, a los que se llega con Tab y con foco visible, y sin desplazamiento horizontal en 320×568, 360×640, 390×844, 1280×800 y 1280×600. Estos son los «cinco tamaños» de este plan.

Nuevos:

- [ ] R16. **Textos nuevos en los dos idiomas.** Desde C1, todo texto nuevo de este cambio va al módulo de textos, con su versión en español y en inglés. Prueba: la comparación de claves de C1 y el recorrido en inglés de C30.
- [ ] R17. **Las e2e no cambian de idioma solas.** Desde C29, `playwright.config.ts` fija `locale: "es-ES"` en los proyectos actuales: sin eso, el Chromium de Playwright (en-US) pondría el juego en inglés y fallarían todas las pruebas que buscan textos. Prueba: `npm run e2e`.

## Orden de los bloques

**0** (módulo de textos) → **A** (arreglos visibles) → **B** (barra de objetos) → **C** (fin) → **D** (niveles) → **E** (reglas 4: especiales y reto diario) → **F** (introducción) → **G** (idioma) → **H** (mediciones y cierre).

- **0 va primero** para que los textos nuevos de A a F nazcan ya en el módulo, en los dos idiomas (R16). G solo pasa los textos que ya existían.
- **A a D** son cambios de pantalla, sin tocar las reglas.
- **E junta todo lo que cambia los resultados** (cemento y reparto de especiales): las pruebas doradas cambian una sola vez y `REGLAS` sube a 4 una sola vez.
- **F va antes que G** para que el tutorial y los avisos nazcan traducidos.
- **G va al final de lo visual**: así cada texto se pasa al módulo una sola vez, ya con su forma definitiva.
- **La suite e2e completa tarda unos 26 min** (README, 2026-11-10), así que solo se pide en H. En cada tarea van las pruebas acotadas, y en cada bloque, `npm run check` y `npm test`.

---

## Bloque 0. Base de los textos

### C1. Módulo de textos y formatos por idioma

- `src/logica/idioma.ts`, puro:
  - `type Idioma = "es" | "en"`;
  - `elegirIdioma(lenguas: readonly string[]): Idioma`, que se usa en C29;
  - `t(idioma, clave, valores?)`, con interpolación y plural (`uno`/`otros`);
  - `formatearNumero(n, idioma)` y `formatearAltura(m, idioma)`.
- Diccionarios `src/logica/textos/es.ts` y `en.ts` con las mismas claves. El tipo del de inglés sale de las claves del español, así que `npm run check` falla si falta una.
- Formatos a mano, como hoy (`tarjeta.ts:16-24`): `Intl` en español no separa los números de 4 cifras. Español: «1.240» y «3,4 m». Inglés: «1,240» y «3.4 m».
- Las funciones de hoy (`formatearNumero` de `tarjeta.ts`…) quedan como envoltorios con `"es"` por defecto: no cambia ningún texto actual.

Zonas: `src/logica/idioma.ts` y `src/logica/textos/` (nuevos), `src/logica/tarjeta.ts`, pruebas nuevas.

Depende de: nada.

Requisitos comprobables:
- [ ] Números: `formatearNumero(1240, "es")` da «1.240» y en `"en"` da «1,240». También 999, 123.456, 999.999 y -1240. Prueba: Vitest.
- [ ] Alturas: `formatearAltura(3.44, …)` da «3,4 m» y «3.4 m». Con 0 o `NaN`, «0,0 m» y «0.0 m». Prueba: Vitest.
- [ ] Plural: `t("es", "puntos", { n: 1 })` da «1 punto» y con `n: 2`, «2 puntos». En inglés, «1 point» y «2 points». Prueba: Vitest.
- [ ] Los dos diccionarios tienen exactamente las mismas claves. Prueba: Vitest compara las listas, y `npm run check` falla si se borra una clave del inglés (comprobarlo una vez a mano y anotarlo en el commit).
- [ ] `idioma.ts` no usa `navigator`, `window` ni `Date`, y lo cubre la búsqueda de R2. Prueba: `src/proyecto.test.ts` ampliada.
- [ ] Las pruebas actuales pasan sin cambiar ninguna de sus esperas. Prueba: `npm test`.

---

## Bloque A. Arreglos visibles

### C2. Tienda: quitar «Cemento: tienes 3» de debajo de las tarjetas

De dónde sale: `#tienda-mensaje` (`index.astro:381`), escrito por `cambiarTienda` (`principal.ts:791-798`, con el texto de `:815` y `:830`). No se borra al cambiar de pestaña, así que sigue en Objetos, Piezas y Escenarios.

Qué hacer:
- Comprar y equipar dejan de escribir un mensaje visible: el «Tienes N» de la tarjeta ya lo dice.
- Como respuesta visual, la tarjeta comprada late (clase de animación; sin ella con movimiento reducido).
- El mensaje sigue solo para lectores de pantalla (`role="status"` y `.solo-lectores`) y se vacía al cambiar de pestaña y al cerrar.
- Los mensajes de la pestaña Monedas (solo en la demo: «Sin vídeo completo no hay premio», «Pago pendiente de confirmar») se siguen viendo, pero solo en esa pestaña.

Zonas: `src/juego/principal.ts` (`cambiarTienda`), `src/juego/tienda.ts`, `index.astro`, `estilos.css`, `e2e/tienda.spec.ts`.

Depende de: nada.

Requisitos comprobables:
- [ ] Tras comprar un cemento teniendo 2, en ninguna de las tres pestañas hay un texto visible con «tienes» fuera de `#articulos`. Prueba: Playwright en escritorio y móvil.
- [ ] La tarjeta del cemento dice «Tienes 3» y tiene `data-tienes="3"`. Prueba: Playwright.
- [ ] El estado para lectores lleva el texto de la compra, su caja mide ≤ 1×1 px y al cambiar de pestaña queda vacío. Prueba: Playwright.
- [ ] En la demo, el mensaje del vídeo cancelado se ve en Monedas y desaparece al pasar a Objetos. Prueba: Playwright, proyecto `demo`.

### C3. Tienda: la imagen del congelador de racha no se ve

Causa probable:
- `iconoObjeto` pone al SVG la clase del objeto, `congelador` (`tienda.ts:85`).
- La regla `.congelador` de las casillas de Retos (`estilos.css:917-924`) le da 1,5rem de alto, un borde de rayas y fondo.
- Con el relleno de 0,5rem de `svg.objeto-dibujo` (`estilos.css:1119-1127`), al dibujo le quedan unos 4 px de alto.

Qué hacer: primero la prueba que falla en `main`. Después, el SVG de la Tienda lleva otra clase, o la regla de las casillas se limita a `.congeladores .congelador`.

Zonas: `src/juego/tienda.ts`, `estilos.css`, `e2e/tienda.spec.ts`.

Depende de: nada.

Requisitos comprobables:
- [ ] En la pestaña Objetos, en 390×844 y 1280×800, la caja del SVG del congelador mide lo mismo que la del reloj (±1 px de ancho y de alto) y su `border-style` no es `dashed`. En `main` falla, y el commit dice en qué. Prueba: Playwright.
- [ ] El `path.hielo` ocupa ≥ 50 % del ancho de su SVG. Prueba: Playwright (`boundingBox`).
- [ ] Las casillas de congeladores de Retos siguen midiendo 24×24 px y con rayas si están vacías. Prueba: Playwright.
- [ ] Captura de la pestaña Objetos en 390×844 en `docs/proceso/cuarta-version/capturas/`. Prueba: existe.

### C4. Ajustes: «Torre Diaria · reglas 3»

Es la versión de las reglas, escrita en `principal.ts:1153` dentro de `#ajustes-version`. No dice nada a quien juega. Sale de la vista principal de Ajustes y pasa al final de «Créditos y licencias» como «Versión N», con `N = REGLAS`.

Zonas: `principal.ts`, `index.astro`, `e2e/inicio.spec.ts:245`.

Depende de: C1.

Requisitos comprobables:
- [ ] Al abrir Ajustes no se ve ningún texto con «reglas» ni con «Torre Diaria ·». Prueba: Playwright.
- [ ] Con «Créditos y licencias» abierto se lee «Versión» seguido del valor de `REGLAS`. Prueba: Playwright.

### C5. Vidas: corazones en lugar de «narices de cerdo»

Hoy cada vida es un rectángulo rosa redondeado con dos puntos oscuros (`estilos.css:163-205`), y se parece a un hocico. Pasan a ser corazones en SVG, con la misma ruta que el corazón de la Tienda (`tienda.ts:73`, a una constante compartida): relleno rosa, borde de tinta y sombra desplazada. La vida perdida queda vacía, con el borde de rayas. Se conservan las animaciones de romperse y volver, `aria-label` y `destinoVida`.

Zonas: `index.astro` (`#vidas`), `src/juego/pantallas.ts` (`pintarHud`, que crea los iconos), `estilos.css`, `src/juego/tienda.ts`.

Depende de: nada.

Requisitos comprobables:
- [ ] Cada `.vida` contiene un SVG cuyo `path` tiene la `d` del corazón compartido, y su `::before` y su `::after` tienen `content: none`. Prueba: Playwright.
- [ ] Con 2 vidas de 3: dos llenas y una `.perdida` con otro relleno, y `aria-label="2 vidas"`. Prueba: Playwright.
- [ ] Con 999.999 puntos, en 320×568, la caja de `#vidas` no se cruza con la de `#hud-puntos`. Prueba: `e2e/marcador.spec.ts`.
- [ ] Capturas del HUD con 3 y con 1 vida en 390×844. Prueba: existen.

### C6. Portada: la pieza que se mece, por debajo del título

Hoy la pieza del inicio cuelga a media altura de lo visible (`ALTURA_PIEZA = 0.5`, `inicio.ts:14`), y su cable sale de lo alto del lienzo (`dibujo.ts:1568`), así que cruza el logo.

Qué hacer:
- `principal.ts` pasa a `estadoDeInicio` el hueco libre entre el borde inferior del logo y lo más alto de `#inicio-siguiente` o `#inicio-jugar`, y la pieza se centra en ese hueco.
- El cable empieza en el borde inferior del logo.
- El lienzo expone en `data-inicio-pieza` la caja, en píxeles CSS, de la pieza con su gancho, y en `data-inicio-cable` el y de arriba del cable. Son solo para las pruebas.

Zonas: `src/juego/inicio.ts`, `inicio.test.ts`, `principal.ts` (`escenaInicio`), `dibujo.ts` (`dibujarColgada`), `e2e/inicio.spec.ts`.

Depende de: nada.

Requisitos comprobables:
- [ ] En los cinco tamaños, y en tres momentos del vaivén (los dos extremos y el centro), la caja de la pieza con su gancho empieza ≥ 8 px por debajo del logo y acaba ≥ 8 px por encima de «Jugar» (o del aviso del objetivo cercano). Prueba: Playwright con `data-inicio-pieza`.
- [ ] El cable empieza en el borde inferior del logo o más abajo. Prueba: Playwright con `data-inicio-cable`.
- [ ] `estadoDeInicio(t, hueco)` centra la pieza en el hueco y nunca la baja de `pieza.alto`. Prueba: Vitest.
- [ ] Si en algún tamaño el hueco es menor que la pieza con el gancho, el commit lo dice y se reduce la altura máxima del logo (`max-height`, `estilos.css:2042`) hasta que quepa. *Hueco en 1280×600 y en 320×568: a medir.*

### C7. Paneles de Retos, Tienda y Ajustes, centrados

Hoy todos los paneles empiezan debajo del hueco del HUD (`top: calc(var(--alto-hud) + 0.8rem)`, `estilos.css:443-447`). En el inicio el HUD está oculto, así que sobran unos 6rem por arriba.

Qué hacer:
- Abiertos desde el inicio, los tres paneles se centran en vertical en la zona.
- Abiertos sobre una partida en pausa (la Tienda desde «+» o los Ajustes desde la pausa), se centran en lo que queda bajo el HUD.
- El fin y la pausa no cambian: el fin deja la cima visible (`reservarTarjeta`).

Zonas: `estilos.css` (`.panel` y reglas con `data-debajo`), `e2e/pantalla.spec.ts`.

Depende de: nada.

Requisitos comprobables:
- [ ] Desde el inicio, en los cinco tamaños, la diferencia entre el margen de arriba y el de abajo de Tienda, Retos y Ajustes respecto a la zona es ≤ 8 px. Prueba: Playwright.
- [ ] Sobre una partida en pausa, el panel no se cruza con `#hud`, y sus márgenes de arriba (desde el borde inferior del HUD) y de abajo difieren ≤ 8 px. Prueba: Playwright.
- [ ] Retos en 320×568, más alto que la pantalla, se desplaza dentro del panel, y se llega a su primer y a su último botón. Prueba: Playwright.
- [ ] Las pruebas actuales del fin y de la pausa siguen pasando. Prueba: `e2e/pantallas.spec.ts` y `e2e/pantalla.spec.ts`.

### C8. Tarjetas del inicio (racha, niveles y tienda), más sencillas

Hoy cada tarjeta tiene cabecera con icono y cifra, nombre y una línea de estado: «Sin jugar» o los puntos, «Nivel N», «Objetos y piezas» (`index.astro:134-158`, `pantallas.ts:236-252`, `estilos.css:2222-2291`).

Pasan a tener un icono grande centrado, el nombre debajo y como mucho una insignia:
- **Reto de hoy:** la racha si es mayor que 0, y el punto rosa si hoy está sin jugar.
- **Niveles:** el total de estrellas.
- **Tienda:** nada.

El detalle completo se mantiene en `aria-label`.

Zonas: `index.astro`, `pantallas.ts` (`pintarInicio`), `estilos.css`, `e2e/inicio.spec.ts`.

Depende de: C1.

Requisitos comprobables:
- [ ] No hay `.tarjeta-estado`, y en el inicio no se ven «Sin jugar», «Nivel N» ni «Objetos y piezas». Prueba: Playwright.
- [ ] Con racha 0 no hay insignia de racha. Sin jugar hoy hay `.punto`, y jugado no. Prueba: Playwright con progreso sembrado.
- [ ] Las tres tarjetas miden lo mismo (±1 px de ancho y alto) y el nombre está centrado. Prueba: Playwright.
- [ ] En 320×568 ningún texto se corta (`scrollWidth ≤ clientWidth`), y en 360×640 el inicio entero cabe sin desplazamiento vertical. Prueba: Playwright.
- [ ] El `aria-label` del reto dice el día, si está jugado o no y la racha; el de niveles, el nivel siguiente y las estrellas. Prueba: Playwright.

### C9. Los «próximos desbloqueos» se reconocen como tales

Textos como «Llega a 25 m para la Ciudad» o «Te faltan 270 monedas para Madera» (`catalogo.ts:115-124`) salen sueltos en `#inicio-siguiente`, en `#fin-siguiente` y en `#racha-siguiente` de Retos, sin nada que diga qué son.

Qué hacer:
- `siguienteObjetivo` devuelve un objeto: tipo (tema o escenario), nombre, condición y si ya se puede.
- La pantalla lo pinta siempre con el mismo componente: icono de candado (o de llave si ya se puede), etiqueta visible «Próximo desbloqueo» (o «Ya puedes comprar») y debajo «Ciudad: llega a 25 m». Con borde de rayas, para que se lea como algo pendiente.
- En Retos se ve igual: «Próximo desbloqueo · Ciudad: racha de 3».
- En el fin ya no sale (C12).

Zonas: `src/logica/catalogo.ts` y `catalogo.test.ts`, `pantallas.ts`, `retos.ts`, `index.astro`, `estilos.css`.

Depende de: C1.

Requisitos comprobables:
- [ ] Los casos de `catalogo.test.ts:120-124` dan el tipo, el nombre y la condición esperados. Prueba: Vitest.
- [ ] En el inicio (desde la segunda vez que se ve) y en Retos, el aviso tiene la clase común, un icono SVG y la etiqueta delante del texto. Prueba: Playwright.
- [ ] En 320×568 ocupa dos líneas como mucho y no desborda. Prueba: Playwright.

---

## Bloque B. Barra de objetos

### C10. Objetos en el lateral derecho, uno encima de otro

Hoy la barra va abajo y centrada, en fila (`estilos.css:363-381`). Pasa al lateral derecho de la columna de juego, en columna (reloj arriba, cemento debajo), a la altura de la torre y por debajo de la pieza que cuelga. Se quita la regla que subía el aviso de especial para no taparla (`estilos.css:379-381`).

El lienzo expone en `data-colgada-caja` la caja, en píxeles CSS, de la pieza que cuelga con su gancho. Es solo para las pruebas.

Zonas: `estilos.css`, `index.astro`, `dibujo.ts` (dato de pruebas), `e2e/objetos.spec.ts`.

Depende de: nada.

Requisitos comprobables:
- [ ] Con los dos objetos, en 360×640, 390×844 y 1280×800: los dos botones tienen el mismo centro en x (±1 px), el reloj queda encima del cemento, y el borde derecho de la barra está a ≤ 16 px del borde derecho de la columna (toda la pantalla en el móvil; la columna 9:16 en escritorio). Prueba: Playwright.
- [ ] En las piezas 1 y 15, y en los dos extremos y el centro del vaivén, la barra no se cruza con `data-colgada-caja` en 360×640 ni en 390×844. Prueba: Playwright. *Si a 3,6rem no cabe, los botones bajan hasta un mínimo de 2,75rem (44 px).*
- [ ] Las cajas de la barra no se cruzan con el combo, la meta del nivel ni el aviso de especial. Prueba: Playwright.
- [ ] R15 en los botones de la barra. Prueba: Playwright.
- [ ] `e2e/objetos.spec.ts` sigue pasando, porque lo que hacen los botones no cambia. Prueba: la misma.

### C11. Reloj de arena: anillo que da la vuelta hasta que se acaba

- La `Partida` expone en su estado cuántas piezas le quedan al reloj (`reloj: { quedan, total }`, con `total = RELOJ_PIEZAS = 5`) y `principal.ts` lo escribe en `data-reloj`.
- El botón del reloj lleva un anillo en SVG que se va llenando: el arco recorrido es `(total − quedan) / total` de la vuelta y llega a la vuelta entera cuando se acaba el efecto.
- Entre pieza y pieza el arco avanza con una transición de unos 300 ms. Con movimiento reducido, sin transición.
- Lleva sombra al estilo Riso: el mismo trazo desplazado 2 o 3 px, en tinta.
- Al colgar la primera pieza ya sin reloj, el anillo desaparece.
- El arco se cambia con atributos SVG o con clases, nunca con `style="` en el HTML (R6).

Zonas: `src/logica/simulacion.ts` (estado), `principal.ts`, `pantallas.ts` (`pintarBarraObjetos`), `index.astro`, `estilos.css`, pruebas.

Depende de: C10.

Requisitos comprobables:
- [ ] Tras usar el reloj, `estado().reloj.quedan` es 5 y baja 1 con cada pieza soltada hasta 0. `jugar` con la misma ayuda da lo mismo. Prueba: Vitest (R3).
- [ ] Al usarlo, `data-reloj="5"` y el anillo se ve con el arco a 0 (±1 % de la circunferencia). Tras soltar 2 piezas, `data-reloj="3"` y el arco al 40 % (±2 %). Al colgar la 6.ª pieza, el anillo no se ve. Prueba: Playwright.
- [ ] El anillo tiene un segundo trazo de sombra, en color tinta y desplazado 2 o 3 px. Prueba: Playwright (estilo calculado) y captura en 390×844 con el anillo a medias.
- [ ] Con `reducedMotion: "reduce"`, `transition-duration` del arco es `0s`. Prueba: Playwright.
- [ ] R6: `e2e/csp.spec.ts` pasa.

---

## Bloque C. Pantalla de fin

### C12. Fin con lo esencial

Hoy (`index.astro:194-240`, `pantallas.ts:377-427`) el fin puede llevar:
- título, número, altura y récord;
- objetivo y estrellas del nivel;
- sello de récord, medalla y monedas;
- escenario nuevo con muestra y «Usar»;
- objeto nuevo, comparación con el amigo y siguiente objetivo;
- hasta cinco botones de acción;
- una zona de compartir con la miniatura de la imagen, el texto de la tarjeta, «Compartir», «Descargar imagen» y «Copiar texto».

**Se queda:**
- **El resultado:** título, número y unidad, y una línea con la altura y el récord (o el sello «¡Nuevo récord!» en su lugar).
- **Lo propio de cada modo:** la medalla en el reto; las estrellas y «Superado»/«Sin superar» en el nivel; las monedas ganadas salvo en los niveles (C14); la comparación con el amigo si viene de su enlace.
- **Las novedades, solo si las hay,** en una línea cada una: el escenario nuevo con «Usar» (sin muestra) y el objeto nuevo.
- **Los botones:** el principal (Otra vez, Siguiente nivel, Repetir o Partida libre), uno para volver (Inicio; en los niveles, Mapa) y «Compartir».
  - **Con `navigator.share`:** comparte la imagen y el texto. Si solo admite texto, comparte el texto y aparece «Descargar imagen», como hoy.
  - **Sin `navigator.share`:** «Compartir» copia el texto (con el enlace) y avisa «Copiado», y se ofrece «Descargar imagen».

**Se quita, y por qué** (para la revisión final):
- **«Copiar texto»:** lo pide el usuario, y su función queda dentro de «Compartir» cuando no hay compartir del sistema.
- **El texto de la tarjeta (`#tarjeta`):** ya va en lo que se comparte, y en pantallas bajas ya estaba oculto (`estilos.css:1968-1991`).
- **La miniatura de la imagen:** ocupa media tarjeta y la hoja de compartir del sistema ya la enseña. La imagen se sigue generando al mostrar el fin, para no esperar al compartir.
- **La muestra del escenario nuevo:** basta con el nombre y «Usar».
- **El siguiente objetivo y la siguiente medalla:** el próximo desbloqueo se ve en el inicio (C9). Dos avisos de futuro en el fin restan al resultado.
- **«Partida libre» y el «Repetir» secundario de los niveles:** se llega a los dos desde el mapa y desde el inicio.

Zonas: `index.astro`, `pantallas.ts` (`pintarFin`), `principal.ts` (`mostrarFin`, compartir), `src/juego/compartir.ts`, `estilos.css`, `e2e/pantallas.spec.ts`, `compartir.spec.ts`, `libre.spec.ts` y `niveles.spec.ts`.

Depende de: C9 (el objetivo pasa al inicio).

Requisitos comprobables:
- [ ] Tras `npm run build`, `dist/` no contiene «Copiar texto». En el fin no se ven ni `#tarjeta` ni la miniatura. Prueba: búsqueda de texto y Playwright.
- [ ] Botones visibles en `#fin`:
  - libre: ≤ 3, más «Descargar imagen» sin compartir archivos;
  - nivel ganado: ≤ 3 (Siguiente nivel, Mapa, Compartir);
  - nivel perdido: ≤ 3;
  - reto oficial: ≤ 3.

  Prueba: Playwright en escritorio y móvil, con `navigator.share` simulado y sin él.
- [ ] Sin `navigator.share`, «Compartir» escribe en el portapapeles el texto de `generarTarjeta` y muestra «Copiado». Con archivos, envía la imagen y el texto. Prueba: `e2e/compartir.spec.ts` adaptada.
- [ ] En 360×640 y en 390×844, el fin cabe sin desplazamiento vertical en tres casos: libre con récord nuevo y monedas, reto con medalla y nivel con estrellas. En los tres, la cima de la torre queda por debajo del panel. Prueba: Playwright.
- [ ] Espacio e Intro, pasados 700 ms, siguen haciendo la acción principal. Prueba: las pruebas actuales.
- [ ] La imagen PNG sigue saliendo de 1080×1350 y ≤ 600 KB. Prueba: `e2e/compartir.spec.ts`.

---

## Bloque D. Niveles

### C13. A cada nivel se entra siempre desde su círculo

- Se quita «Jugar nivel N» del mapa (`index.astro:343`, `mapa.ts:75` y `:131`): un nivel solo empieza tocando su círculo y «Jugar» en su ventana.
- «Siguiente nivel», en el fin, deja de empezar el nivel (`principal.ts:478-489`, `flujo.ts:168-170`): abre el mapa centrado en el siguiente con su ventana abierta, para leer el objetivo antes de jugar. El intersticial de anuncios sigue en esa acción.
- El mapa abierto desde el fin vuelve con «Volver» al inicio, no al fin ya visto: el fin de un nivel ya no tiene «Inicio» (C12).

Zonas: `index.astro`, `src/juego/mapa.ts`, `flujo.ts` y `flujo.test.ts`, `anuncios.test.ts`, `principal.ts`, `e2e/niveles.spec.ts`.

Depende de: C12.

Requisitos comprobables:
- [ ] En el mapa no hay ningún botón «Jugar nivel». Prueba: Playwright.
- [ ] Desde el fin de un nivel ganado, `siguienteNivel` lleva a `niveles`, con la orden de abrir la ventana del nivel siguiente. Las llamadas de anuncios siguen dando un `intersticial` en esa acción. Prueba: Vitest (`flujo.test.ts` y `anuncios.test.ts`).
- [ ] Ganar el nivel 1 y pulsar «Siguiente nivel» deja el mapa con la ventana del 2 abierta, su objetivo visible y el foco en «Jugar». «Jugar» empieza el 2 (`data-nivel="2"`). Prueba: Playwright.
- [ ] Desde ese mapa, «Volver» lleva al inicio. Prueba: Vitest y Playwright.

### C14. Umbrales de estrellas solo tras hacer el nivel, y sin monedas en los niveles

- En la ventana del nivel, la línea de umbrales («2 estrellas: X puntos · 3: Y», `mapa.ts:186`) solo sale si ese nivel ya se completó alguna vez. Antes, solo el objetivo (Decisión V12).
- Se quitan las monedas de la franja del mapa (`index.astro:298-301`, `mapa.ts:129`) y del fin de los niveles (`#fin-monedas`). Se siguen cobrando: `registrarNivel` no cambia.

Zonas: `mapa.ts`, `index.astro`, `pantallas.ts` y `principal.ts` (fin de nivel), `e2e/niveles.spec.ts`.

Depende de: C12.

Requisitos comprobables:
- [ ] Con el nivel 2 abierto y sin hacer, su ventana no tiene ningún texto de umbrales. Con 1 estrella en el 2, sí. Prueba: Playwright con progreso sembrado.
- [ ] En `#niveles` no hay ningún `svg.moneda` visible ni la cifra de monedas, y se ven las estrellas («N/30»). Prueba: Playwright.
- [ ] Al acabar un nivel con una estrella nueva, `#fin-monedas` está oculto y las monedas guardadas suben 20. Prueba: Playwright (`leerProgreso`).
- [ ] Las pruebas de `niveles.test.ts` no cambian. Prueba: Vitest.

### C15. La pausa de un nivel muestra su objetivo

`pintarPausa` (`pantallas.ts:259-262`, llamado en `principal.ts:321`) recibe también el objetivo del nivel (`textoObjetivo`) y lo muestra bajo el título, encima de «Seguir», «Ajustes» e «Inicio».

Zonas: `pantallas.ts`, `principal.ts`, `index.astro`, `e2e/niveles.spec.ts`.

Depende de: nada.

Requisitos comprobables:
- [ ] En la pausa del nivel 1 se lee su objetivo («Coloca 5 piezas») y están los tres botones de siempre. Prueba: Playwright.
- [ ] En la pausa de la partida libre y en la del reto no hay objetivo. Prueba: Playwright.
- [ ] En 320×568 la pausa del nivel 10 (el texto más largo) cabe sin desplazamiento. Prueba: Playwright.

### C16. En el ordenador, el mapa ocupa toda la pantalla

Hoy `#niveles` es una `.columna` (`estilos.css:114-118` y `:1279-1298`), así que en escritorio mide 56,25dvh de ancho, con bordes. Pasa a ocupar todo el ancho:
- la franja de arriba, el cielo, los adornos y el puerto, de lado a lado;
- el camino de los niveles, centrado y con un ancho máximo (propuesta: 32rem, a ajustar), para que el zigzag no se estire.

En el móvil no cambia.

Zonas: `estilos.css`, `index.astro`, `mapa.ts` (si hay que repartir los adornos), `e2e/niveles.spec.ts`.

Depende de: C13 y C14 (misma pantalla).

Requisitos comprobables:
- [ ] En 1280×800 y 1280×600, las cajas de `#niveles` y de `#mapa` miden el ancho de la ventana (±1 px) y no hay desplazamiento horizontal. Prueba: Playwright.
- [ ] Los 10 círculos caben en la ventana, y el centro del camino queda a ±2 px del centro de la ventana. Prueba: Playwright.
- [ ] En 390×844 y 320×568, el mapa mide como hoy (todo el ancho de la pantalla). Prueba: Playwright.
- [ ] Captura del mapa en 1280×800. Prueba: existe.

---

## Bloque E. Reglas 4: piezas especiales y reto diario

### C17. El cemento se vuelve piedra al apoyarse en la torre

Hoy el cemento colocado se apunta en `cementos` y solo se aplica en el `soltar()` siguiente (`simulacion.ts:337`, `:544` y `:571-604`). El motivo, comprobado en planck 1.5.1:
- `setType` destruye los contactos del cuerpo (`planck.mjs:2589-2595`);
- `step` solo busca contactos nuevos al empezar si se acaba de crear un fixture (`m_newFixture`, `planck.mjs:6315-6318`);
- si no, las piezas apoyadas caen un paso. El comentario de `cementar` (`simulacion.ts:668-677`) midió un salto de 1 cm.

Qué hacer:
- En el paso en que el cemento cuenta como colocado (`colocarEnEspera`), él y las piezas en pie que estén quietas por debajo de su cima pasan a piedra.
- Las que aún se mueven se cementan en el primer paso siguiente en que estén quietas, sin esperar a otro toque. Nunca durante «asentando».
- Para que nada salte, justo después de `setType` se buscan los contactos otra vez, fuera de `step` (por ejemplo, con `findNewContacts()` del mundo de planck).
- Igual con el cemento del objeto.

Lo que entiendo por «en cuanto toca la torre»: cuando se apoya y cuenta como colocada (Decisión V14).

Zonas: `src/logica/simulacion.ts`, `simulacion.test.ts`, `especiales.test.ts`, `principal.ts` (efecto de la ola en ese momento), `e2e/especiales.spec.ts`.

Depende de: nada. Se cierra junto con C18 y C22, porque cambian las pruebas doradas.

Requisitos comprobables:
- [ ] Con semilla y toques fijados, en el mismo paso del evento `colocada` del cemento, sin soltar otra pieza:
  - el cemento y las piezas quietas por debajo tienen `cementada: true` en `estado().cuerpos`;
  - y salen los eventos `cementada` y `especial`.

  Prueba: Vitest.
- [ ] En los 10 pasos siguientes al cementado, ninguna pieza dinámica en pie baja más de 1 mm. Sin la búsqueda de contactos, la misma prueba falla, y el commit da los dos valores. Prueba: Vitest.
- [ ] Una pieza de debajo que aún se mueve se cementa en el primer paso en que queda quieta, sin soltar otra, y nunca en fase «asentando». Prueba: Vitest.
- [ ] Pasos entre el primer contacto del cemento con la torre y su cementado, en la partida fijada: anotados en el commit. Prueba: Vitest. *A medir; objetivo propuesto: ≤ 30 pasos (0,5 s).*
- [ ] En pantalla, el cemento se ve de piedra y la ola gris sale en ese paso (`data-efectos` sube antes del toque siguiente). Prueba: Playwright.
- [ ] R2, R3 y R4 (la prueba dorada cambia y el commit lo explica). Prueba: las de cada uno.

### C18. Especiales que salen de forma más aleatoria (reglas 4)

Hoy hay exactamente una especial en cada tramo de 8 piezas desde la 8, en una posición al azar del tramo (`especiales.ts:11-65`). Se nota la cadencia.

Con las reglas 4:
- desde la pieza 8, cada pieza puede ser especial con probabilidad `P`, sacada de su propio generador (`<semilla>|especiales4|<índice>`);
- nunca hay dos especiales a menos de `HUECO_MIN` piezas;
- tras `HUECO_MAX` piezas sin ninguna, la siguiente es especial;
- los tipos se desbloquean como hoy: la dorada desde la pieza 8, la pegajosa desde la 16 y el cemento desde la 24, con los mismos pesos.

Valores propuestos: `P` 0,14, `HUECO_MIN` 3 y `HUECO_MAX` 16. Se ajustan para que la media siga en una de cada 8 (±1).

`especialDe(semilla, indice, { reglas })`: con las reglas 3 da el reparto de la v3 tal cual, para las imágenes de los días guardados; con las 4, el nuevo. Es pura, da lo mismo se pida en el orden que se pida y puede usar una caché.

Zonas: `src/logica/especiales.ts` y `especiales.test.ts`, `simulacion.ts`, `principal.ts` (`datosDeDia` pasa `jugado.reglas`), `src/juego/imagen.ts` (`formasParaImagen`).

Depende de: nada. Va junto con C17.

Requisitos comprobables:
- [ ] Con la misma semilla salen las mismas especiales, también pidiéndolas de atrás adelante y al azar. Prueba: Vitest.
- [ ] En 50 semillas × 400 piezas:
  - ninguna especial antes de la pieza 8;
  - ningún hueco menor que `HUECO_MIN` ni mayor que `HUECO_MAX`;
  - de media, entre 7 y 9 piezas entre especiales;
  - al menos el 25 % de los tramos de 8 piezas tienen 0 o 2 especiales (hoy, el 0 %).

  Prueba: Vitest. *Valores finales a medir.*
- [ ] No sale pegajosa antes de la pieza 16 ni cemento antes de la 24. Con `especiales: false` no sale ninguna. Prueba: Vitest.
- [ ] Con las reglas 3, las especiales de los días 1 a 30 son exactamente las de hoy, según una lista fijada antes del cambio. Prueba: Vitest (prueba dorada).
- [ ] La imagen de un día guardado con las reglas 3 pinta las mismas especiales que antes. Prueba: Vitest sobre `datosDeDia` o `formasParaImagen`.
- [ ] Las formas, medidas y colores de la secuencia no cambian. Prueba: `piezas.test.ts`.

### C19. Revisión de las tres especiales con caídas, movimiento y objetos

Es lo que pide el usuario: «que no pierdan su efectividad». Hay que escribir una prueba para cada caso de la tabla (Vitest, con semillas y toques fijados tras C18) y arreglar lo que falle.

| Caso | Dorada | Pegajosa | Cemento |
|---|---|---|---|
| Cae antes de colocarse | Sin efecto; el episodio cuesta 1 vida | Igual | Igual |
| Colocada y retirada después en una caída | Conserva los puntos y las monedas (lo ganado no se resta) | Desaparecen las uniones con lo retirado y siguen las demás | La piedra no se retira ni se mueve |
| La torre oscila tras colocarla | No aplica | La distancia a cada pieza unida varía < 1 cm en 300 pasos | Las piezas de piedra no se mueven (posición igual a 1e-9) |
| La base se cementa por `MAX_DINAMICAS` | No aplica | La unión sigue (`uniones` no baja) | No aplica |
| Reloj de arena activo | Misma especial en el mismo índice y mismo efecto | Igual | Igual |
| Cemento del objeto sobre la pieza que cuelga | No aplica | No aplica | Igual que una especial de cemento (C17) |
| Tras «Seguir» | Las especiales siguen por índice | Las uniones de antes siguen | La piedra de antes sigue |
| Colocada por tiempo (`ESPERA_MAX`) aún deslizando | Cuenta igual | Se une igual | Espera a estar quieta (C17) |

Zonas: `src/logica/simulacion.ts`, pruebas nuevas (`src/logica/especiales-casos.test.ts`).

Depende de: C17 y C18.

Requisitos comprobables:
- [ ] Cada casilla de la tabla tiene su prueba en Vitest, y todas pasan. Prueba: Vitest.
- [ ] Cada arreglo va en su commit, con el caso que fallaba y por qué. Prueba: `git log`.
- [ ] R2, R3 y R4. Prueba: las de cada uno.

### C20. Reto diario: solo se juega el de hoy (lógica y flujo)

Hoy se pueden jugar los días pasados como «atrasados» y repetir cualquiera ya jugado:
- `sePuedeJugar`, en `diarios.ts:56-58`;
- `jugarDia`, `jugarReto` y `repetirDia`, en `flujo.ts:141-146` y `:163-173`.

Con el cambio:
- un día pasado sin jugar no se puede jugar;
- un día pasado ya jugado solo se puede ver;
- «Jugar otra vez (no cuenta)», solo con el de hoy;
- un reto oficial empezado antes de medianoche sigue contando en su día (`diaEmpezada`), como hoy;
- los días atrasados ya guardados conservan medalla, monedas y estado.

Zonas: `src/logica/diarios.ts` y `diarios.test.ts`, `src/juego/flujo.ts` y `flujo.test.ts`.

Depende de: nada.

Requisitos comprobables:
- [ ] `jugarDia(hoy − 1)`, sin jugar, da `nada`, y jugado, `resultado`. `jugarDia(hoy)` da el oficial. Prueba: Vitest.
- [ ] `repetirDia(hoy − 1)` da `nada`, y `repetirDia(hoy)` jugado da la repetición. Prueba: Vitest.
- [ ] `jugarReto` de un día pasado sin jugar no empieza ese día. Prueba: Vitest.
- [ ] `sePuedeJugar(d, hoy)` solo da `true` con `d === hoy`. Prueba: Vitest.
- [ ] Un oficial empezado el día N y acabado tras la medianoche se guarda en N y suma racha. Prueba: Vitest (la de hoy, sin cambios).

### C21. Retos y enlaces sin días pasados, con cuenta atrás

- **Calendario** (`retos.ts:69-165`):
  - un día pasado sin jugar queda deshabilitado, con «No jugado» para lectores;
  - uno jugado se puede elegir, y su ficha muestra el resultado, «Compartir» y «Descargar imagen», sin «Jugar» ni «Jugar otra vez»;
  - el de hoy, «Jugar», o si ya está jugado, su resultado y «Jugar otra vez (no cuenta)».
- **Enlace `?reto=` de un día pasado** (`pantallas.ts:315-327`): el aviso muestra la marca del amigo y, si ese día lo jugaste, la comparación. El botón principal pasa a «Jugar el reto de hoy #N», y no hay botón para jugar el día del enlace.
- **Cuenta atrás:** en la ficha de hoy, «Nuevo reto en 5 h 13 min» hasta la medianoche UTC, en minutos redondeados hacia arriba. Se calcula al abrir Retos y cada minuto mientras está abierto, con una función pura que recibe la hora.

Zonas: `src/juego/retos.ts`, `pantallas.ts`, `principal.ts`, `src/logica/diarios.ts` (cuenta atrás), `e2e/retos.spec.ts` y `e2e/progreso.spec.ts`.

Depende de: C20 y C1.

Requisitos comprobables:
- [ ] Con la fecha fijada (`page.clock`) y progreso sembrado:
  - un día pasado sin jugar no responde al toque;
  - uno jugado muestra su resultado, sin «Jugar» ni «Jugar otra vez»;
  - hoy, ya jugado, tiene «Jugar otra vez (no cuenta)».

  Prueba: Playwright.
- [ ] Con `?reto=2.500` siendo hoy el día 6 y sin haber jugado el 2: no hay botón que juegue el 2, y «Jugar el reto de hoy #6» empieza el oficial del 6 (`data-modo="oficial"` y la semilla del 6). Prueba: Playwright.
- [ ] Con Retos abierto antes de las 00:00 UTC: se adelanta el reloj pasada la medianoche y se pulsa «Jugar» en la ficha que quedó pintada. No empieza el día anterior: la ficha se repinta con el de hoy. Prueba: Playwright.
- [ ] Cuenta atrás:
  - Vitest de la función: a las 00:00:00 da «24 h 0 min»; a las 12:00:00, «12 h 0 min»; a las 23:59:30, «1 min».
  - Playwright: a las 18:47:00 UTC la ficha dice «Nuevo reto en 5 h 13 min».
- [ ] Las pruebas e2e que jugaban días atrasados se adaptan o se quitan, con el motivo en el commit. Prueba: `git log` y `e2e/retos.spec.ts`.

### C22. Reglas 4: subir la versión y volver a medir

Con C17 y C18 hechos:
- `REGLAS = 4` (`simulacion.ts:24`);
- umbrales de medalla `UMBRALES[4]` (`diarios.ts:29-32`), con la misma regla que la v3: mediana del novato, mediana del medio y percentil 25 del experto, redondeados a 50 hacia abajo;
- umbrales de estrellas de los niveles, medidos de nuevo con su regla;
- y, aparte, las cifras de la economía.

Se anota todo en `docs/proceso/cuarta-version/mediciones.md` (lo crea el desarrollador).

Zonas: `simulacion.ts`, `diarios.ts`, `niveles.ts`, `scripts/`, `mediciones.md`.

Depende de: C17, C18, C19 y C20.

Requisitos comprobables:
- [ ] `npm run medir:duracion` (en la v3, 1 min 57 s):
  - medianas: novato de 60 a 150 s, medio de 120 a 300 y experto de 240 a 720;
  - ninguna partida llega a 30 min;
  - especiales por partida, anotadas (v3: 1,8, 6,1 y 15,6);
  - el novato saca bronce o más, el medio plata o más y el experto oro en ≥ 50 % de los días.

  Si el novato baja de 60 s, se sube `RESPIRO_CAIDA`, como recomendaba la v3. Prueba: el comando. *A medir.*
- [ ] Los días guardados con las reglas 2 y 3 conservan su medalla con sus umbrales. Prueba: Vitest (`diarios.test.ts`).
- [ ] `npm run medir:niveles` (en la v3, 72 s):
  - el medio gana cada nivel en ≥ 8 de 10;
  - el novato gana los niveles 1 a 5 en ≥ 9 de 10;
  - `p2` y `p3` solo cambian si la regla da otros valores;
  - las estrellas ya guardadas se conservan.

  Prueba: el comando y Vitest.
- [ ] `npm run medir:economia` (en la v3, 1 min 48 s):
  - primera compra del novato en ≤ 12 min;
  - el medio tiene de 3 a 6 temas el día 7;
  - el medio completa el catálogo entre los días 10 y 30;
  - el experto no lo completa antes del día 7.

  Si la simulación jugaba días atrasados, se quitan, como en el juego. Prueba: el comando. *A medir.*
- [ ] `npm run medir`: el cociente del coste por paso, con la búsqueda de contactos del cemento, es ≤ 2. Prueba: el comando.
- [ ] R4: los commits de las pruebas doradas dicen qué valores cambian y por qué. Prueba: `git log`.

---

## Bloque F. Introducción y novedades

### C23. Registro de avisos vistos

`src/logica/avisos.ts`, puro:
- **La lista de avisos:**
  - «tutorial»;
  - los tres de especiales, con los mismos identificadores que guarda ya la v3: «dorada», «pegajosa» y «cemento»;
  - «objeto-reloj», «objeto-cemento» y «objeto-corazon»;
  - «seccion-retos», «seccion-niveles» y «seccion-tienda».

  Son 10, por debajo del tope de 16 de `MAX_VISTOS` (`progreso.ts:23`).
- **Funciones:** `visto`, `marcar` y `olvidarNovedades`. Esta última borra los avisos, pero no el tutorial.
- **Migración, solo añadiendo:** un guardado con `ajustes.tutorialVisto: true` o con `estadisticas.partidas > 0` se lee con «tutorial» visto. `VERSION_PROGRESO` sigue en 3 (Decisión V20).

Zonas: `src/logica/avisos.ts` (nuevo), `progreso.ts` y `progreso.test.ts`.

Depende de: nada.

Requisitos comprobables:
- [ ] `marcar` dos veces deja un solo identificador. `olvidarNovedades` deja solo «tutorial», si estaba. Prueba: Vitest.
- [ ] Un guardado v3 con `tutorialVisto: true` y los avisos de especiales vistos se lee con «tutorial» visto y sus especiales. Prueba: Vitest.
- [ ] Con `vistos` de 40 elementos o de tipos raros no salta ninguna excepción y quedan ≤ 16. Prueba: Vitest (R10).

### C24. Tutorial de tres pantallas la primera vez

- Tres pantallas de 20 palabras como mucho, cada una con un dibujo sencillo en SVG de las piezas del juego:
  1. «Toca para soltar la pieza.»
  2. «Suéltala justo encima: perfecto, y si repites, combo.»
  3. «Si algo cae al agua, pierdes una vida. Tienes 3.»
- Botones: «Siguiente» (en la última, «Jugar») y «Saltar». Espacio e Intro pasan a la siguiente; Escape salta.
- Sale la primera vez que se va a empezar una partida, en cualquier modo, sin «tutorial» visto. Al acabarlo o saltarlo se marca y empieza la partida que se había pedido. Mientras tanto, la partida no corre.
- Nueva pantalla del flujo, `tutorial`.
- `e2e/ayudas.ts` siembra por defecto «tutorial» y todas las novedades como vistas, con una opción para no hacerlo, para que las pruebas actuales no cambien.

Zonas: `src/juego/flujo.ts` y `flujo.test.ts`, `src/juego/introduccion.ts` (nuevo), `index.astro`, `estilos.css`, `principal.ts`, `e2e/ayudas.ts`, `e2e/introduccion.spec.ts` (nuevo).

Depende de: C23 y C1.

Requisitos comprobables:
- [ ] En un navegador nuevo, «Jugar» lleva a `data-estado="tutorial"`, con 3 pantallas en orden. «Jugar», en la última, empieza la libre. Al recargar, «Jugar» va directo a la partida. Prueba: Playwright.
- [ ] «Saltar» en la primera pantalla empieza la partida y marca el tutorial como visto. Escape hace lo mismo. Prueba: Playwright.
- [ ] Con `?reto=` de hoy, «Jugar el reto» muestra primero el tutorial y después empieza el oficial de hoy. Durante el tutorial el intento no se gasta: si se recarga, el día sigue sin jugar. Prueba: Playwright.
- [ ] Durante el tutorial, `data-pasos` no sube en 2 s. Prueba: Playwright.
- [ ] En 320×568 y 1280×600 cada pantalla cabe sin desplazamiento, y se cumple R15. Prueba: Playwright.
- [ ] Un jugador con progreso v3 (`tutorialVisto: true`) no lo ve. Prueba: Playwright con progreso sembrado.
- [ ] Las transiciones de `tutorial` se comprueban en `flujo.test.ts`. Prueba: Vitest.
- [ ] Las e2e actuales pasan con la siembra por defecto. Prueba: las acotadas de cada bloque y, al final, `npm run e2e`.

### C25. Aviso corto la primera vez de cada novedad

Se usa el mismo componente que el aviso de especial de hoy (`#aviso-especial`, `principal.ts:958-972`), que pasa a llamarse aviso de novedad:
- **Especiales:** los tres de hoy, sin cambios (2,5 s y sin pausa).
- **Reloj y cemento:** la primera vez que aparecen en la barra durante una partida, por ejemplo «Reloj de arena: las 5 piezas siguientes van más despacio». Dura 3 s y no para la partida.
- **Corazón:** la primera vez que sale «¿Seguir?», una línea dentro del panel: «Nuevo: con un corazón sigues con 1 vida».
- **Retos, Niveles y Tienda:** la primera vez que se abre cada uno, una nota arriba del panel, de una o dos frases, con «Entendido». Al pulsarlo se marca y desaparece.

Zonas: `principal.ts`, `src/juego/introduccion.ts`, `index.astro`, `estilos.css`, `e2e/introduccion.spec.ts`.

Depende de: C23 y C24.

Requisitos comprobables:
- [ ] Cada aviso sale la primera vez, se guarda en `vistos` y no vuelve a salir al recargar. Prueba: Playwright, uno por aviso (siembra sin vistos).
- [ ] Los avisos dentro de la partida no la paran (`data-pasos` sigue subiendo) y no recogen toques (`pointer-events: none`). Prueba: Playwright.
- [ ] En 320×568, la nota de cada sección no se cruza con el botón de cerrar ni con su primer elemento útil, y «Entendido» cumple R15. Prueba: Playwright.
- [ ] En el reto oficial solo pueden salir los avisos de especiales. Prueba: Playwright.
- [ ] Los textos de los avisos de partida tienen 15 palabras como mucho, en los dos idiomas. Prueba: Vitest sobre los diccionarios.

### C26. Volver a verlos desde Ajustes

Ajustes suma dos entradas:
- **«Cómo se juega»:** abre el tutorial. Al acabar, vuelve a Ajustes sin empezar ninguna partida.
- **«Volver a ver los avisos»:** llama a `olvidarNovedades` y muestra «Los avisos volverán a salir». No borra ni el tutorial ni el progreso.

Si Ajustes se abrió desde la pausa (también la del reto oficial), «Cómo se juega» vuelve a la pausa y la partida sigue igual.

Zonas: `index.astro`, `principal.ts`, `flujo.ts`, `e2e/introduccion.spec.ts`.

Depende de: C24 y C25.

Requisitos comprobables:
- [ ] Ajustes → «Cómo se juega» → tres pantallas → vuelta a Ajustes. `data-estado` no pasa por `jugando`. Prueba: Playwright.
- [ ] «Volver a ver los avisos» deja `vistos` sin avisos de novedades (`leerProgreso`), y al abrir la Tienda vuelve a salir su nota. Monedas, retos y niveles no cambian. Prueba: Playwright.
- [ ] En la pausa de un reto oficial: Ajustes → «Cómo se juega» → vuelta a la pausa, con `data-pasos` igual que antes. Prueba: Playwright.

---

## Bloque G. Idioma

### C27. Textos de la lógica, a los diccionarios

Pasan a claves de C1 los textos que salen de `src/logica/`:
- `catalogo.ts`: nombres de temas y escenarios, `conArticulo` y el próximo desbloqueo;
- `niveles.ts`: `textoObjetivo` y `textoMeta`;
- `objetos.ts`: nombres y qué hace cada uno;
- `especiales.ts`: `AVISO_ESPECIAL`;
- `tarjeta.ts`: los `formatear*` y `generarTarjeta`;
- `recompensas.ts`: `textoEspera`;
- y la cuenta atrás de C21.

Cada función recibe el idioma, `"es"` por defecto.

Zonas: esos archivos y sus pruebas.

Depende de: C1 y del bloque E (textos ya definitivos).

Requisitos comprobables:
- [ ] Con `"es"`, las pruebas actuales dan el mismo texto sin cambiar sus esperas. Prueba: `npm test`.
- [ ] Con `"en"`, casos fijados:
  - la tarjeta libre da «Torre Diaria: 2,310 points and 27.1 m in free play.» y en la línea siguiente «Can you beat me? https://x/?libre=a1b2c3.2310»;
  - y además el nivel, el reto con racha, `siguienteObjetivo` y `textoObjetivo` de los 10 niveles.

  Ninguno contiene `[ñ¿¡áéíóú]` ni las palabras «piezas», «llega», «consigue», «haz», «puntos» o «racha». Prueba: Vitest.
- [ ] Los enlaces `?reto=` y `?libre=` no cambian con el idioma. Prueba: Vitest.
- [ ] `jugar()` da el mismo resultado en los dos idiomas (R2). Prueba: Vitest.

### C28. Textos de la pantalla, a los diccionarios

Lo que hay que pasar:
- `index.astro`: los textos fijos llevan una clave y se escriben al arrancar;
- `pantallas.ts`, `principal.ts`, `tienda.ts`, `mapa.ts` y `compartir.ts`;
- `retos.ts`: los meses y la cabecera «L M X J V S D», que en inglés es «M T W T F S S»;
- `efectos.ts`: «PERFECTO» y «BIEN» pasan a «PERFECT» y «GOOD»;
- `dibujo.ts`: «Récord»;
- `imagen.ts`: los textos del PNG, menos el logo «TORRE DIARIA»;
- `demo.ts`, los `aria-label` y el `<title>`;
- `<html lang>` cambia con el idioma.

Zonas: esos archivos, `src/proyecto.test.ts`.

Depende de: C27 y de los bloques A a F.

Requisitos comprobables:
- [ ] Una prueba recorre `src/juego/*.ts` (sin las pruebas) y no encuentra cadenas con `[ñ¿¡áéíóú]` fuera de los diccionarios y de una lista de excepciones fijada en la prueba (comentarios, `TORRE DIARIA`). Prueba: Vitest (`src/proyecto.test.ts` ampliada).
- [ ] En español todo se ve como antes: las e2e actuales pasan sin cambiar sus textos. Prueba: las acotadas y, al final, `npm run e2e`.
- [ ] En inglés solo se descarga el woff2 latino, de 45 KB como mucho. Prueba: `e2e/compilacion.spec.ts`, ampliada con `locale: "en-US"`.

### C29. Idioma automático y ajuste para cambiarlo

- `elegirIdioma(navigator.languages)` usa la primera lengua de la lista que sea de la familia del español («es», «ca», «gl», «eu»), que da `es`, o inglés, que da `en`. Si no hay ninguna, `en`.
- En Ajustes, «Idioma», con Automático, Español y English, guardado en `ajustes.idioma` (`"auto"`, `"es"` o `"en"`).
- Al cambiarlo, la página entera se repinta sin recargar, y una partida en pausa sigue donde estaba.
- `playwright.config.ts` fija `locale: "es-ES"` en los proyectos actuales (R17).

Zonas: `src/logica/idioma.ts`, `progreso.ts`, `principal.ts`, `index.astro`, `estilos.css`, `playwright.config.ts`, `e2e/idioma.spec.ts` (nuevo).

Depende de: C28.

Requisitos comprobables:
- [ ] Casos de `elegirIdioma`: `["es-MX"]` da es; `["ca-ES", "en"]`, es; `["de-DE", "es"]`, es; `["en-US"]`, en; `["fr-FR"]`, en; `[]`, en. Prueba: Vitest.
- [ ] Con `locale: "en-US"`, el inicio sale en inglés («Play») con `<html lang="en">`. Con `es-ES`, en español. Prueba: Playwright.
- [ ] Desde una partida en pausa, Ajustes → English: los textos cambian al momento. Al volver, `data-pasos` es el mismo, y tras recargar sigue en inglés. Prueba: Playwright.
- [ ] `ajustes.idioma` ausente o con un valor raro se lee como `"auto"`. Prueba: Vitest (`progreso.test.ts`).
- [ ] El selector cumple R15. Prueba: Playwright.

### C30. Recorrido entero en inglés

`e2e/idioma.spec.ts`, con `en-US`, recorre:
- inicio, tutorial y partida (HUD, pausa, barra y avisos);
- el fin de libre, de nivel y de reto, y «¿Seguir?»;
- Retos, Niveles, la Tienda en sus tres pestañas y Ajustes;
- los avisos de `?reto=` y de `?libre=`.

Comprueba que ningún texto visible contenga `[ñ¿¡áéíóú]` ni palabras de una lista española: Jugar, Partida, Niveles, Tienda, Ajustes, Reto, puntos, piezas, monedas, racha, Sin jugar, Otra vez, Inicio. También comprueba los números con coma de miles («1,240») y las alturas con punto («3.4 m»).

Zonas: `e2e/idioma.spec.ts`.

Depende de: C29.

Requisitos comprobables:
- [ ] La prueba pasa en escritorio y en móvil. Prueba: `npx playwright test e2e/idioma.spec.ts --project=escritorio --project=movil`.
- [ ] El texto compartido sale en inglés (con `navigator.share` simulado), y los textos que dibuja la imagen, según la lista de `imagen.ts`, también. Prueba: Playwright y Vitest.
- [ ] En 320×568 no hay desplazamiento horizontal en ninguna de esas pantallas. Prueba: la misma prueba.
- [ ] Que una persona que hable inglés lea los textos: no es automatizable y va a la revisión final.

---

## Bloque H. Mediciones y cierre

### C31. Suite completa, mediciones y capturas

Requisitos comprobables:
- [ ] `npm run check`, `npm test`, `npm run build` y `npm run e2e` pasan, y la duración de cada uno queda anotada. Prueba: ejecutarlos. *A medir: la de `npm test` no consta, y `npm run e2e` tardaba unos 26 min en la v3.*
- [ ] R8: el JavaScript de `dist/` con `gzip -9` mide ≤ 150 KB (en la v3, 93.029 bytes), y se anota cuánto suman los diccionarios. Prueba: medirlo. *A medir.*
- [ ] Fotogramas con el anillo del reloj y la barra nueva, medidos con `rendimiento-escritorio` y `rendimiento-movil`:
  - escritorio: mediana ≤ 17,5 ms y p95 ≤ 25 ms;
  - móvil: p95 ≤ 33 ms (en la v3, 31 ms).

  Prueba: `npx playwright test --project=rendimiento-escritorio --project=rendimiento-movil --no-deps --workers=1`. *A medir.*
- [ ] Capturas en `docs/proceso/cuarta-version/capturas/` (`CAPTURAS=1 npx playwright test e2e/capturas.spec.ts`), con `e2e/capturas.spec.ts` ampliada:
  - inicio, Tienda (Objetos), Ajustes, HUD con corazones y barra con el anillo;
  - fin de libre, de nivel y de reto;
  - mapa en 1280×800, ventana del nivel y pausa del nivel;
  - Retos, tutorial e inicio en inglés.

  Prueba: existen.

Depende de: todo lo anterior.

### C32. Documentación

Lo hace `documentador`:
- **README:** Cómo se juega (corazones, especiales al apoyarse, barra a la derecha), Modos (sin días atrasados y la cuenta atrás), idioma, introducción, reglas 4, Guardado (`ajustes.idioma` y avisos) y Mediciones. Se quita «Toda la interfaz va en español».
- **`docs/diseno/diseno-juego.md`:** un apartado «Cuarta versión».

Requisitos comprobables:
- [ ] El README ya no dice que los días pasados se juegan como atrasados, ni que el cemento actúa «al soltar la siguiente», ni que todo está en español. Prueba: buscar esos textos.
- [ ] Las cifras de C22 y C31 aparecen con su fecha. Prueba: leerlo.

Depende de: C31.

---

## Pruebas

| Qué | Comando | Duración |
|---|---|---|
| Unitarias de un archivo | `npx vitest run src/logica/<archivo>.test.ts` | Segundos (no consta) |
| Unitarias, todas | `npm test` (464 pruebas en 35 archivos en la v3) | **No consta: a medir** en la primera ejecución |
| Tipos | `npm run check` | No consta: a medir |
| e2e de un archivo | `npx playwright test e2e/<archivo>.spec.ts --project=escritorio --project=movil` | Compila antes `dist/` y `dist-demo/` (`webServer`); a medir |
| e2e, todas | `npm run e2e` | **Unos 26 min** (25 min 49 s y 26 min 54 s, README, 2026-11-10). Solo en C31 |
| CI en GitHub | `npm run e2e:ci` en 3 trozos | Unos 4 min con la v3. Solo corre en un pull request o al subir a `main` |
| Mediciones | `npm run medir:duracion` / `medir:niveles` / `medir:economia` / `medir` | 1 min 57 s / 72 s / 1 min 48 s / no consta (v3) |

Pruebas acotadas de cada tarea, además de `npm run check` y `npm test` al cerrar cada bloque:

| Tarea | Pruebas |
|---|---|
| C1 | `npx vitest run src/logica/idioma.test.ts src/logica/tarjeta.test.ts src/proyecto.test.ts` |
| C2, C3 | `npx playwright test e2e/tienda.spec.ts --project=escritorio --project=movil --project=demo` |
| C4, C6, C8, C9 | `npx vitest run src/juego/inicio.test.ts src/logica/catalogo.test.ts` y `npx playwright test e2e/inicio.spec.ts --project=escritorio --project=movil` |
| C5 | `npx playwright test e2e/marcador.spec.ts e2e/pantallas.spec.ts --project=escritorio --project=movil` |
| C7 | `npx playwright test e2e/pantalla.spec.ts e2e/pantallas.spec.ts --project=escritorio --project=movil` |
| C10, C11 | `npx vitest run src/logica/simulacion.test.ts` y `npx playwright test e2e/objetos.spec.ts e2e/csp.spec.ts e2e/partida.spec.ts --project=escritorio --project=movil` |
| C12 | `npx playwright test e2e/pantallas.spec.ts e2e/compartir.spec.ts e2e/libre.spec.ts e2e/niveles.spec.ts e2e/compilacion.spec.ts --project=escritorio --project=movil` |
| C13 a C16 | `npx vitest run src/juego/flujo.test.ts src/juego/anuncios.test.ts src/logica/niveles.test.ts` y `npx playwright test e2e/niveles.spec.ts --project=escritorio --project=movil` |
| C17 a C19 | `npx vitest run src/logica/simulacion.test.ts src/logica/especiales.test.ts src/logica/especiales-casos.test.ts src/logica/piezas.test.ts` y `npx playwright test e2e/especiales.spec.ts e2e/partida.spec.ts --project=escritorio --project=movil` |
| C20, C21 | `npx vitest run src/logica/diarios.test.ts src/juego/flujo.test.ts` y `npx playwright test e2e/retos.spec.ts e2e/progreso.spec.ts --project=escritorio --project=movil` |
| C22 | `npm run medir:duracion`, `npm run medir:niveles`, `npm run medir:economia`, `npm run medir` y `npx vitest run src/logica/diarios.test.ts scripts/` |
| C23 a C26 | `npx vitest run src/logica/avisos.test.ts src/logica/progreso.test.ts src/juego/flujo.test.ts` y `npx playwright test e2e/introduccion.spec.ts e2e/inicio.spec.ts --project=escritorio --project=movil` |
| C27 a C30 | `npm test` y `npx playwright test e2e/idioma.spec.ts e2e/compilacion.spec.ts --project=escritorio --project=movil` |
| C31 | La suite completa (tabla de arriba) |

Como la suite completa pasa de 10 minutos, se ejecuta una sola vez, en C31, tras cerrar todos los bloques. Si allí falla algo, se arregla y se repiten las pruebas acotadas de lo tocado y `npm run e2e` una vez más.

---

## Riesgos

- **`principal.ts` crece mucho** (hoy, unas 1.270 líneas). El tutorial, los avisos y el idioma van a archivos propios (`introduccion.ts`, `idioma.ts`), y `principal.ts` solo los une.
- **Las reglas 4 cambian el juego a quien ya juega:**
  - medallas nuevas para los días nuevos;
  - los enlaces `?reto=` y `?libre=` de la v3 comparan puntos de reglas distintas (pasó igual en la v3);
  - lo ya guardado no se toca (C18, C22).
- **Sin días atrasados:**
  - quien venía a recuperar días pierde esas monedas y medallas;
  - y un enlace de un amigo en otra zona horaria puede llegar cuando su día ya pasó (V17).
- **La búsqueda de contactos del cemento usa un método de planck** (`findNewContacts`), que hay que comprobar en la versión fijada 1.5.1 y que lo cubra una prueba. Si no está o falla, la alternativa es cementar solo cuando nada dinámico se apoya en lo que pasa a piedra, y esperar al resto.
- **Traducción sin hablante nativo:** el inglés puede sonar raro. Va a la revisión final.
- **Más tiempo de e2e:** con `introduccion.spec.ts` e `idioma.spec.ts`, la suite local puede pasar de 26 min. El CI no gasta cuota porque el repositorio es público.

## Lo que no se puede comprobar en este cambio

- Si el tutorial y los avisos se entienden, y si el inglés suena natural: hace falta una persona.
- Cómo se nota el cemento inmediato en un móvil real.
- Fotogramas en un móvil real, Firefox y Safari en iPhone (igual que en la v3).

---

## Decisiones

- **V1. Solo creo este archivo.** No toco `estado.md` ni los documentos de diseño. No he podido ejecutar comandos: las causas de C3 y C6 son las más probables leyendo el código, y cada tarea empieza con una prueba que debe fallar en `main`.
- **V2. «Cemento: tienes 3»** es `#tienda-mensaje`: lo escribe `cambiarTienda` (`principal.ts:815`) y no se borra al cambiar de pestaña. Se quita el mensaje visible de comprar y equipar: la tarjeta ya dice «Tienes N» y late al comprar. El mensaje queda para lectores de pantalla. Los de la pestaña Monedas, que solo existen en la demo, se mantienen solo en ella. Fácil de deshacer: es una regla de CSS y dos líneas.
- **V3. Congelador sin imagen:** la causa probable es el choque de la clase `.congelador` (`estilos.css:917-924`) con el SVG de la Tienda (`tienda.ts:85`). Se cambia el nombre de la clase de la Tienda en lugar de tocar las casillas de Retos.
- **V4. Versión en Ajustes:** «reglas 3» no le dice nada a quien juega. Se queda solo dentro de «Créditos y licencias» como «Versión N», porque sirve para dar soporte. Se descartó quitarla del todo.
- **V5. Vidas como corazones.** Es el símbolo de vida que todos conocen, y el objeto corazón ya da una vida («¿Seguir?»), así que encaja. Se descartó rediseñar el bloque con ojos: sigue pareciendo un hocico con cualquier variación pequeña.
- **V6. Pieza de la portada:** se coloca en el hueco medido entre el logo y «Jugar», y el cable empieza bajo el logo para no cruzar las letras. Si en alguna pantalla no cabe, se reduce el logo, no la pieza.
- **V7. Barra a la derecha, a la altura de la torre.** Arriba chocaría con la pieza que cuelga, que la cámara deja siempre en la parte alta. Junto a la torre hay unos 2,6 m de margen a cada lado (vista de 9,2 m y plataforma de 4 m).
- **V8. El anillo del reloj avanza por piezas, no por tiempo,** porque el efecto dura 5 piezas (`RELOJ_PIEZAS`), no unos segundos. Avanza a saltos con una transición suave, así que se ve girar y acaba justo cuando acaba el efecto.
- **V9. Próximos desbloqueos con etiqueta e icono propios,** y fuera del fin. La petición dice que no se distinguen. Un mismo componente («Próximo desbloqueo», candado y borde de rayas) los separa de la información del momento.
- **V10. Tarjetas del inicio:** un icono, el nombre y como mucho una insignia. Se quitan las líneas de estado («Sin jugar», «Nivel N», «Objetos y piezas»), que se ven dentro de cada pantalla, y se mantienen la racha y el punto de «hoy sin jugar», que son lo que hace volver cada día.
- **V11. Paneles centrados en Retos, Tienda y Ajustes, no en el fin ni en la pausa.** El fin deja libre la parte de abajo para ver la cima (`reservarTarjeta`), y la pausa es pequeña. La petición nombra «reto y tienda»; Ajustes se suma para que los tres paneles del inicio se vean igual.
- **V12. Umbrales de estrellas, nivel a nivel:** leo «que aparezcan una vez hecho el nivel» como que cada nivel muestra sus umbrales cuando ya se ha completado una vez. La otra lectura es mostrarlos todos tras completar el nivel 1. Cambiar entre las dos es una condición.
- **V13. «Siempre seleccionar el círculo»:** se quita «Jugar nivel N», y «Siguiente nivel» abre la ventana del siguiente en lugar de empezarlo. Cuesta un toque más, pero así siempre se lee el objetivo antes de jugar (lo que pide también la pausa). Fácil de deshacer.
- **V14. Cemento «en cuanto toca la torre»** = en el paso en que se apoya y cuenta como colocado, no en el primer contacto: cementar al primer roce la fijaría a mitad de un rebote o torcida. Para que no salte nada, se vuelven a buscar los contactos tras `setType` (comprobado en planck: `planck.mjs:2589-2601` y `:6315-6318`).
- **V15. Especiales más aleatorias, pero se siguen desbloqueando por número de pieza (8, 16 y 24), no por metros.**
  - Leo «una vez se desbloquee cada uno de ellos en la altura x» como el desbloqueo que ya existe, que va con la altura de la torre en piezas.
  - Por metros, dos jugadores del mismo reto verían especiales distintas (rompe «iguales para todos», T10 de la v3), y la imagen de un día pasado no se podría rehacer con la semilla.
  - El reparto cambia de «una por tramo» a una probabilidad por pieza con huecos mínimo y máximo, y se mantiene la media de una cada 8 para no mover la duración ni la economía.
- **V16. Reglas 4.** El cemento inmediato y el nuevo reparto cambian los resultados, así que `REGLAS` sube a 4. Hay umbrales de medalla propios, y los días de las reglas 2 y 3 conservan medalla e imagen (`especialDe` según las reglas), como hizo la v3 con la T2.
- **V17. Reto diario solo hoy.** Los días pasados solo se ven, y repetir solo se puede el de hoy. Un enlace `?reto=` de un día pasado ofrece el reto de hoy. Lo que se pierde: monedas y medallas de los atrasados, y los enlaces que llegan tarde desde otra zona horaria. Va a la revisión final como cambio para jugadores reales.
- **V18. Zona horaria: se mantiene el cambio de día a medianoche UTC** (`semilla.ts:11-17`).
  - Con un día por zona local, dos personas verían retos distintos a la vez, los enlaces `?reto=` se liarían, y cambiar ahora rompería rachas y días guardados.
  - El día UTC ya funciona en cualquier país: todos tienen las mismas 24 h a la vez.
  - Lo que confunde (en América el reto cambia por la tarde) se arregla con la cuenta atrás «Nuevo reto en X h Y min» (C21).
  - Fácil de deshacer: la cuenta atrás es un texto.
- **V19. Idioma:**
  - Español e inglés, elegidos con `navigator.languages`: español, catalán, gallego y euskera dan español; lo demás, inglés.
  - Se puede cambiar en Ajustes y se guarda en `ajustes.idioma`.
  - Los textos van en diccionarios con tipo, y los números se formatean a mano (`Intl` en español no separa 4 cifras).
  - Sin servicios externos ni dependencias, y la fuente ya cubre el inglés.
  - La marca «Torre Diaria» no se traduce, y la `meta description` sigue en español porque es HTML estático para buscadores.
- **V20. Guardado:** solo se añaden campos (`ajustes.idioma` y más avisos en `vistos`, dentro del tope de 16 que ya existe) y `VERSION_PROGRESO` sigue en 3. La v3 los lee y, si se vuelve atrás, al guardar los pierde sin romper nada (como en la T31 de la v3). El riesgo es poco: con una pestaña vieja abierta, puede volver a salir el tutorial.
- **V21. Tutorial al empezar la primera partida, no al abrir la página.** Así no tapa a quien solo mira el reto o la tienda, y explica justo antes de jugar. Quien ya ha jugado (`tutorialVisto` o partidas > 0) no lo ve. Hay tres pantallas y «Saltar» en todas.
- **V22. Novedades:** los avisos dentro de la partida no la paran (como los de las especiales de la v3), y los de las secciones son una nota con «Entendido». El corazón se explica dentro de «¿Seguir?», que es donde se usa. «Volver a ver los avisos» no borra el tutorial, que tiene su propia entrada.
- **V23. Fin:** lo que se quita y por qué está en C12. «Compartir» siempre hace algo: si no hay compartir del sistema, copia el texto. Así se va el botón «Copiar texto» sin perder la función.
- **V24. Niveles sin monedas:** se quitan del mapa y del fin de los niveles, pero se siguen ganando (20 por estrella nueva) y se ven en el inicio y en la Tienda.
- **V25. Mapa a pantalla completa en el ordenador,** con el camino centrado y un ancho máximo: estirar el zigzag a 1.280 px alejaría demasiado los niveles.
- **V26. Sigo sin React** (T30 de la v3, con el motivo escrito en el README). Las pantallas nuevas son paneles sencillos.
- **V27. Descargas de sitios ajenos: ninguna.** No se descarga nada de fuera ni se consulta ningún sitio, así que no aplica `robots.txt`.
- **V28. Proceso completo, no la vía corta:** el cambio toca datos guardados (`ajustes.idioma`, `vistos`), las reglas y la física.
- **V29. Contradicciones con la estrategia: ninguna.** El CI de Torre Diaria (unos 4 min, repositorio público) cuadra con el README. Lo que deja de ser cierto en el README (atrasados, cemento al soltar la siguiente, «toda la interfaz va en español») lo cambia C32.
- **Supuestos:**
  - «potenciadores» son el reloj y el cemento de la barra, porque el corazón no está en ella;
  - «los cuadrados» del inicio son las tres tarjetas, y los del reto y la tienda, sus paneles;
  - «niveles de días pasados» son los retos diarios de días pasados;
  - el usuario juega sobre todo en el móvil;
  - «todos los países» se cubre con el inglés y el día UTC.

## Bloqueantes

- **Para esta fase: ninguno.** Todo se hace en la rama, sin pagar ni pedir nada al usuario.
- **Tras la revisión final (decide el usuario):**
  - Desplegar en Cloudflare Pages. Las reglas 4 y quitar los días atrasados cambian el juego a quien ya juega (V16 y V17).
  - Si quiere que una persona nativa revise el inglés antes de publicarlo.

## Cambios del análisis de impacto (incorporados)

Se aceptan enteros los cambios I1-I22 de `impacto.md`. Donde contradicen una tarea o decisión de arriba, **prevalece `impacto.md`**. En resumen:

- Orden de bloques (I8): 0 → E → A → B → C → D → F → G → H.
- I1: `locale: "es-ES"` en el `use` general de `playwright.config.ts` desde C1; `idioma.spec.ts` usa `en-US`.
- I2: siembra e2e por defecto solo si no hay progreso guardado, sin especiales ni `tutorialVisto`, mezclada en `sembrarProgreso`.
- I3: corrige V20 (la v3 conserva `vistos`; solo se añade `ajustes.idioma`).
- I4 (C17): cementar al bajar de 0,15 m/s tras el contacto, o en la colocada si llega antes; mediana ≤ 5 pasos y p90 ≤ 15; `findNewContacts` con conversión de tipo y prueba que avise si desaparece.
- I5 (C18): caché por semilla en `especialDe`; tramos irregulares ≥ 35 %; rehacer búsqueda de semilla de `especiales.spec.ts:68`; anotar pieza de la primera especial.
- I6, I7, I9-I13, I16-I19: ver `impacto.md` (zonas extra en C20-C21, sin días atrasados en economía, prueba de altura en C3, medir huecos C6, paneles por contenido C7, HTML en español con reescritura a inglés C28, `aplicarIdioma()` C29, objetos ya desbloqueados vistos C23, nota de Retos C25, compartir sin `navigator.share` C12, `UMBRALES[4]` con `REGLAS = 4` en el mismo commit).
- I14-I15: base JS 93.339 B; medir en C1, al cerrar G y en C31; pruebas de cinco tamaños solo en escritorio; e2e ≤ 35 min local y ≤ 10 min por trozo en CI.
- I20: el despliegue (solo tras aprobación) conviene poco después de las 00:00 UTC.
