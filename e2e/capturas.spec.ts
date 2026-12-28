// A2: capturas para el revisor (inicio, partida a mitad, perfecto, caída y fin)
// en 390×844 y 1280×800. Solo con `CAPTURAS=1`: no es una prueba, guarda PNG en
// docs/proceso/segunda-version/capturas/ (fuera de dist/). Las de la tercera
// versión (inicio, pausa y ajustes, E y C2) van a docs/proceso/tercera-version/capturas/.
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";
import { abrirAjustes, CLAVE_PROGRESO, CLAVE_V5, DIA, esperarFinListo, nivelesHasta, jugarNivel, soltarSobreObjetivo, VISTOS_DE_PRUEBA, abrirTienda, abrirNiveles, abrirRetos, esperarInicio, juego, jugarHastaElFin, jugarLibre, pausar, preparar, soltarEnExtremo as soltarLejos } from "./ayudas.ts";
import { faviconSvg } from "../src/juego/logo.ts";

const CARPETA = new URL("../docs/proceso/segunda-version/capturas/", import.meta.url);
const CARPETA_V3 = new URL("../docs/proceso/tercera-version/capturas/", import.meta.url);

test.skip(!process.env.CAPTURAS, "Solo con CAPTURAS=1");

/** Suelta la pieza dentro de la página cuando pasa a `distancia` metros o menos del objetivo. */
async function soltarCentrada(page: Page, distancia = 0.05): Promise<void> {
  await page.waitForFunction(() => {
    const el = document.getElementById("juego")!;
    return el.dataset.estado === "fin" || el.dataset.fase === "apuntando";
  });
  await page.evaluate(
    (maximo) =>
      new Promise<void>((listo) => {
        const mirar = () => {
          const el = document.getElementById("juego")!;
          if (el.dataset.estado === "fin") return listo();
          if (Math.abs(Number(el.dataset.x || "9") - Number(el.dataset.objetivo || "0")) <= maximo) {
            document.getElementById("zona")!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
            return listo();
          }
          requestAnimationFrame(mirar);
        };
        mirar();
      }),
    distancia,
  );
  await page.waitForFunction(() => document.getElementById("juego")!.dataset.fase !== "apuntando");
}

async function soltarEnExtremo(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const el = document.getElementById("juego")!;
    return el.dataset.estado === "fin" || el.dataset.fase === "apuntando";
  });
  if ((await juego(page).getAttribute("data-estado")) === "fin") return;
  await page.evaluate(
    () =>
      new Promise<void>((listo) => {
        const mirar = () => {
          const el = document.getElementById("juego")!;
          if (el.dataset.estado === "fin") return listo();
          if (Math.abs(Number(el.dataset.x || "0")) >= 3.2) {
            document.getElementById("zona")!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
            return listo();
          }
          requestAnimationFrame(mirar);
        };
        mirar();
      }),
  );
}

for (const [nombre, ancho, alto] of [
  ["movil", 390, 844],
  ["escritorio", 1280, 800],
] as const) {
  test(`capturas ${nombre} ${ancho}x${alto}`, async ({ browser }, testInfo) => {
    test.skip(testInfo.project.name !== "escritorio", "Una vez basta");
    test.setTimeout(240_000);
    mkdirSync(CARPETA, { recursive: true });
    const contexto = await browser.newContext({
      viewport: { width: ancho, height: alto },
      deviceScaleFactor: nombre === "movil" ? 2 : 1,
      hasTouch: nombre === "movil",
    });
    const page = await contexto.newPage();
    await preparar(page);
    await page.goto("/");
    await jugarLibre(page);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    const guardar = (paso: string) => page.screenshot({ path: fileURLToPath(new URL(`${nombre}-${paso}.png`, CARPETA)) });
    await guardar("1-inicio");

    const contador = (tipo: string) =>
      page.evaluate((t) => (JSON.parse(document.getElementById("juego")!.dataset.efectos ?? "{}") as Record<string, number>)[t] ?? 0, tipo);
    const esperarEfecto = async (tipo: string, antes: number) => {
      await page.waitForFunction(
        ([t, n]) => ((JSON.parse(document.getElementById("juego")!.dataset.efectos ?? "{}") as Record<string, number>)[t as string] ?? 0) > (n as number),
        [tipo, antes] as const,
      );
    };
    for (let i = 0; i < 11; i++) {
      await soltarCentrada(page);
      const antes = await contador("aterrizaje");
      if (i === 4) {
        await esperarEfecto("aterrizaje", antes);
        await page.waitForTimeout(110);
        await guardar("3-perfecto");
      }
    }
    await page.waitForFunction(() => document.getElementById("juego")!.dataset.fase === "apuntando");
    await page.waitForTimeout(400);
    await guardar("2-mitad");

    const chapuzones = await contador("chapuzon");
    await soltarEnExtremo(page);
    await esperarEfecto("chapuzon", chapuzones);
    await page.waitForTimeout(90);
    await guardar("4-caida");
    while ((await juego(page).getAttribute("data-estado")) !== "fin") {
      await soltarEnExtremo(page).catch(() => undefined);
      await page.waitForTimeout(100);
    }
    await expect(juego(page)).toHaveAttribute("data-estado", "fin");
    await page.waitForTimeout(1200);
    await guardar("5-fin");
    await contexto.close();
  });
}

/** Progreso sembrado para las capturas de C y D: monedas, Madera comprada, racha 2 y días con medallas. */
function progresoDeMuestra(escenario: string, mejorRacha: number) {
  const dia = (puntos: number, enSuDia: boolean, reglas = 2) => ({ puntos, piezas: 30, altura: 12.3, perfectos: 9, colocadas: "0-29", enSuDia, reglas });
  return {
    version: 2,
    monedas: 1240,
    catalogo: { comprados: ["madera"], equipado: { tema: "riso", escenario } },
    libre: { record: 2310, alturaRecord: 7.5, partidas: 12 },
    diarios: { 9: dia(4100, true), 10: dia(2500, true), 11: dia(300, true), 12: dia(700, false), 14: dia(0, true, 1), 15: dia(1200, true) },
    racha: { actual: 2, mejor: mejorRacha, ultimoDia: 15, congeladores: 1 },
    niveles: {},
    ajustes: { sonido: true, vibracion: true, tutorialVisto: true },
    estadisticas: { piezas: 400, perfectos: 120, comboMax: 9, alturaMax: 18.5 },
    ultimaCobrada: "",
  };
}

for (const [nombre, ancho, alto] of [
  ["movil", 390, 844],
  ["escritorio", 1280, 800],
] as const) {
  test(`capturas de C y D ${nombre} ${ancho}x${alto}`, async ({ browser }, testInfo) => {
    test.skip(testInfo.project.name !== "escritorio", "Una vez basta");
    test.setTimeout(240_000);
    mkdirSync(CARPETA, { recursive: true });
    const contexto = await browser.newContext({
      viewport: { width: ancho, height: alto },
      deviceScaleFactor: nombre === "movil" ? 2 : 1,
      hasTouch: nombre === "movil",
    });
    const guardarEn = (page: Page, paso: string) => page.screenshot({ path: fileURLToPath(new URL(`${nombre}-${paso}.png`, CARPETA)) });
    const abrirCon = async (escenario: string, mejorRacha: number) => {
      const page = await contexto.newPage();
      await page.addInitScript((valor) => localStorage.setItem("torre-diaria:progreso", valor), JSON.stringify(progresoDeMuestra(escenario, mejorRacha)));
      await preparar(page);
      await page.goto("/");
      await esperarInicio(page);
      await page.evaluate(() => document.fonts.ready);
      return page;
    };

    // Colección: pestaña de piezas y de escenarios.
    let page = await abrirCon("puerto", 2);
    await abrirTienda(page);
    await page.waitForTimeout(400);
    await guardarEn(page, "6-coleccion-piezas");
    await page.getByRole("tab", { name: "Escenarios" }).click();
    await page.waitForTimeout(300);
    await guardarEn(page, "7-coleccion-escenarios");
    await page.getByRole("button", { name: "Cerrar" }).first().click();

    // Retos: calendario con medallas, racha y congeladores.
    await abrirRetos(page);
    await page.waitForTimeout(300);
    await guardarEn(page, "8-retos");

    // Desbloqueo: el reto de hoy lleva la racha a 3 y desbloquea la Ciudad.
    await page.getByRole("button", { name: "Jugar el reto de hoy" }).click();
    await expect(juego(page)).toHaveAttribute("data-modo", "oficial");
    while ((await juego(page).getAttribute("data-estado")) !== "fin") {
      await soltarEnExtremo(page).catch(() => undefined);
      await page.waitForTimeout(100);
    }
    await page.waitForTimeout(1200);
    await guardarEn(page, "9-desbloqueo");
    await page.close();

    // Partidas en Ciudad y en Nubes, con la torre a media altura.
    for (const [escenario, paso] of [
      ["ciudad", "10-ciudad"],
      ["nubes", "11-nubes"],
    ] as const) {
      page = await abrirCon(escenario, 7);
      await jugarLibre(page);
      for (let i = 0; i < 9; i++) await soltarCentrada(page);
      await page.waitForFunction(() => document.getElementById("juego")!.dataset.fase === "apuntando");
      await page.waitForTimeout(400);
      await guardarEn(page, paso);
      await page.close();
    }
    await contexto.close();
  });
}

for (const [nombre, ancho, alto] of [
  ["movil", 390, 844],
  ["escritorio", 1280, 800],
] as const) {
  test(`capturas de E ${nombre} ${ancho}x${alto}`, async ({ browser }, testInfo) => {
    test.skip(testInfo.project.name !== "escritorio", "Una vez basta");
    test.setTimeout(240_000);
    mkdirSync(CARPETA, { recursive: true });
    const contexto = await browser.newContext({
      viewport: { width: ancho, height: alto },
      deviceScaleFactor: nombre === "movil" ? 2 : 1,
      hasTouch: nombre === "movil",
    });
    const guardarEn = (page: Page, paso: string) => page.screenshot({ path: fileURLToPath(new URL(`${nombre}-${paso}.png`, CARPETA)) });
    const page = await contexto.newPage();
    const progreso = { ...progresoDeMuestra("puerto", 2), niveles: { 1: 3, 2: 3, 3: 2, 4: 1, 5: 3, 6: 2, 7: 1 } };
    await page.addInitScript((valor) => localStorage.setItem("torre-diaria:progreso", valor), JSON.stringify(progreso));
    await preparar(page);
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);

    // Mapa con el nivel 8 disponible, centrado al abrir.
    await abrirNiveles(page);
    await page.waitForTimeout(400);
    await guardarEn(page, "12-niveles");

    // Fin de un nivel ganado: el 1, con todas las piezas sobre el objetivo.
    await page.locator("#nivel-1").click();
    await page.locator("#ficha-nivel-jugar").click();
    await expect(juego(page)).toHaveAttribute("data-modo", "nivel");
    await page.waitForTimeout(300);
    await guardarEn(page, "13-nivel-jugando");
    while ((await juego(page).getAttribute("data-estado")) !== "fin") await soltarCentrada(page).catch(() => undefined);
    await page.waitForTimeout(2000);
    await guardarEn(page, "14-fin-nivel");
    await contexto.close();
  });
}

for (const [nombre, ancho, alto] of [
  ["movil", 390, 844],
  ["escritorio", 1280, 800],
] as const) {
  test(`capturas de F ${nombre} ${ancho}x${alto}`, async ({ browser }, testInfo) => {
    test.skip(testInfo.project.name !== "escritorio", "Una vez basta");
    test.setTimeout(240_000);
    mkdirSync(CARPETA, { recursive: true });
    const contexto = await browser.newContext({
      viewport: { width: ancho, height: alto },
      deviceScaleFactor: nombre === "movil" ? 2 : 1,
      hasTouch: nombre === "movil",
      acceptDownloads: true,
    });
    const ruta = (archivo: string) => fileURLToPath(new URL(archivo, CARPETA));
    const page = await contexto.newPage();
    // Compartir sin permiso: «Descargar imagen» sale en lugar de «Compartir».
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: async () => {
          throw new DOMException("Sin gesto", "NotAllowedError");
        },
      });
    });
    await page.addInitScript((valor) => localStorage.setItem("torre-diaria:progreso", valor), JSON.stringify(progresoDeMuestra("puerto", 2)));
    await preparar(page);
    await page.goto("/");
    await jugarLibre(page);
    await page.evaluate(() => document.fonts.ready);
    for (let i = 0; i < 9; i++) await soltarCentrada(page);
    while ((await juego(page).getAttribute("data-estado")) !== "fin") {
      await soltarEnExtremo(page).catch(() => undefined);
      await page.waitForTimeout(100);
    }
    await page.waitForTimeout(1500);
    await page.screenshot({ path: ruta(`${nombre}-15-fin-imagen.png`) });
    await page.locator("#boton-compartir").click();
    const descarga = page.waitForEvent("download");
    await page.locator("#boton-descargar").click();
    await (await descarga).saveAs(ruta(`${nombre}-16-imagen-libre.png`));
    await contexto.close();
  });
}

// Tercera versión (E y C2): inicio, pausa y ajustes, con el progreso de muestra.
for (const [nombre, ancho, alto] of [
  ["movil", 390, 844],
  ["movil-360", 360, 640],
  ["escritorio", 1280, 800],
] as const) {
  test(`capturas de inicio, pausa y ajustes ${nombre} ${ancho}x${alto}`, async ({ browser }, testInfo) => {
    test.skip(testInfo.project.name !== "escritorio", "Una vez basta");
    mkdirSync(CARPETA_V3, { recursive: true });
    const contexto = await browser.newContext({
      viewport: { width: ancho, height: alto },
      deviceScaleFactor: nombre === "escritorio" ? 1 : 2,
      hasTouch: nombre !== "escritorio",
    });
    const page = await contexto.newPage();
    const guardar = (paso: string) => page.screenshot({ path: fileURLToPath(new URL(`${nombre}-${paso}.png`, CARPETA_V3)) });
    const progreso = { ...progresoDeMuestra("puerto", 2), niveles: { 1: 3, 2: 3, 3: 2, 4: 1 } };
    await page.addInitScript((valor) => localStorage.setItem("torre-diaria:progreso", valor), JSON.stringify(progreso));
    await preparar(page);
    await page.goto("/");
    await esperarInicio(page);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    await guardar("inicio");
    await abrirAjustes(page);
    await page.locator("#boton-creditos").click();
    await page.waitForTimeout(200);
    await guardar("ajustes");
    await page.keyboard.press("Escape");
    await jugarLibre(page);
    for (let i = 0; i < 4; i++) await soltarCentrada(page);
    await page.waitForFunction(() => document.getElementById("juego")!.dataset.fase === "apuntando");
    await pausar(page);
    await page.waitForTimeout(300);
    await guardar("pausa");
    await contexto.close();
  });
}

// Tercera versión (F y G): inicio con el logo, mapa de niveles y ventana de un nivel, con el 8 disponible.
for (const [nombre, ancho, alto] of [
  ["movil", 390, 844],
  ["movil-320", 320, 568],
  ["escritorio", 1280, 800],
] as const) {
  test(`capturas de logo, mapa y ventana ${nombre} ${ancho}x${alto}`, async ({ browser }, testInfo) => {
    test.skip(testInfo.project.name !== "escritorio", "Una vez basta");
    mkdirSync(CARPETA_V3, { recursive: true });
    const contexto = await browser.newContext({
      viewport: { width: ancho, height: alto },
      deviceScaleFactor: nombre === "escritorio" ? 1 : 2,
      hasTouch: nombre !== "escritorio",
    });
    const page = await contexto.newPage();
    const guardar = (paso: string) => page.screenshot({ path: fileURLToPath(new URL(`${nombre}-${paso}.png`, CARPETA_V3)) });
    const progreso = { ...progresoDeMuestra("puerto", 2), niveles: { 1: 3, 2: 3, 3: 2, 4: 1, 5: 3, 6: 2, 7: 1 } };
    await page.addInitScript((valor) => localStorage.setItem("torre-diaria:progreso", valor), JSON.stringify(progreso));
    await preparar(page);
    await page.goto("/");
    await esperarInicio(page);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    await guardar("inicio-logo");
    await abrirNiveles(page);
    await page.waitForTimeout(400);
    await guardar("mapa");
    await page.locator("#nivel-5").click();
    await expect(page.locator("#ventana-nivel")).toBeVisible();
    await page.waitForTimeout(400);
    await guardar("mapa-ventana");
    // Escape cierra la ventana; al fondo del mapa, el Puerto con el primer nivel.
    await page.keyboard.press("Escape");
    await expect(page.locator("#ventana-nivel")).toBeHidden();
    await page.locator("#mapa").evaluate((mapa) => mapa.scrollTo(0, mapa.scrollHeight));
    await page.waitForTimeout(300);
    await guardar("mapa-abajo");
    await contexto.close();
  });
}

// Favicon (G1, Anexo E) a 16 y 32 px, como lo pinta la pestaña, y ampliado ×8 sin suavizar para mirarlo.
test("capturas del favicon a 16 y 32 px", async ({ browser }, testInfo) => {
  test.skip(testInfo.project.name !== "escritorio", "Una vez basta");
  mkdirSync(CARPETA_V3, { recursive: true });
  const contexto = await browser.newContext({ viewport: { width: 400, height: 300 }, deviceScaleFactor: 1 });
  const page = await contexto.newPage();
  const src = "data:image/svg+xml," + encodeURIComponent(faviconSvg());
  await page.setContent(
    `<body style="margin:0;background:#fff">` +
      [16, 32].map((lado) => `<img id="f${lado}" src="${src}" width="${lado}" height="${lado}">`).join("") +
      `<canvas id="ampliado" width="384" height="256"></canvas></body>`,
  );
  await page.evaluate(async () => {
    const lienzo = document.getElementById("ampliado") as HTMLCanvasElement;
    const ctx = lienzo.getContext("2d")!;
    ctx.imageSmoothingEnabled = false;
    for (const [i, lado] of [16, 32].entries()) {
      const img = document.getElementById(`f${lado}`) as HTMLImageElement;
      await img.decode();
      // Se dibuja a su tamaño en un lienzo pequeño y luego se amplía, para ver los píxeles reales.
      const pequeno = new OffscreenCanvas(lado, lado);
      pequeno.getContext("2d")!.drawImage(img, 0, 0, lado, lado);
      ctx.drawImage(pequeno, i * 136, 0, lado * 8 > 256 ? 256 : lado * 8, lado * 8 > 256 ? 256 : lado * 8);
    }
  });
  for (const lado of [16, 32]) await page.locator(`#f${lado}`).screenshot({ path: fileURLToPath(new URL(`favicon-${lado}.png`, CARPETA_V3)) });
  await page.locator("#ampliado").screenshot({ path: fileURLToPath(new URL("favicon-ampliado.png", CARPETA_V3)) });
  await contexto.close();
});

// Cuarta versión (C31): inicio, Tienda, Ajustes, la partida con corazones y el anillo del reloj, los tres fines,
// el mapa con su ventana, la pausa de un nivel, Retos y, en inglés, el tutorial, el inicio y Retos.
const CARPETA_V4 = new URL("../docs/proceso/cuarta-version/capturas/", import.meta.url);

for (const [nombre, ancho, alto] of [
  ["movil", 390, 844],
  ["escritorio", 1280, 800],
] as const) {
  test(`capturas de la cuarta versión ${nombre} ${ancho}x${alto}`, async ({ browser }, testInfo) => {
    test.skip(testInfo.project.name !== "escritorio", "Una vez basta");
    test.setTimeout(300_000);
    mkdirSync(CARPETA_V4, { recursive: true });
    const abrirContexto = (locale: string) =>
      browser.newContext({ viewport: { width: ancho, height: alto }, deviceScaleFactor: nombre === "escritorio" ? 1 : 2, hasTouch: nombre !== "escritorio", locale });
    const contexto = await abrirContexto("es-ES");
    const page = await contexto.newPage();
    const guardar = (pagina: Page, paso: string) => pagina.screenshot({ path: fileURLToPath(new URL(`${nombre}-${paso}.png`, CARPETA_V4)) });
    const progreso = {
      ...progresoDeMuestra("puerto", 2),
      version: 3,
      niveles: { 1: 3, 2: 2, 3: 1 },
      estadisticas: { piezas: 400, perfectos: 120, comboMax: 9, alturaMax: 18.5, partidas: 12 },
      objetos: { reloj: 3, cemento: 2, corazon: 1, desbloqueados: ["reloj", "cemento", "corazon"] },
      vistos: ["tutorial", "objeto-reloj", "objeto-cemento", "objeto-corazon", "seccion-retos", "seccion-niveles", "seccion-tienda"],
    };
    await page.addInitScript((valor) => {
      if (!sessionStorage.getItem("sembrado")) localStorage.setItem("torre-diaria:progreso", valor);
      sessionStorage.setItem("sembrado", "1");
    }, JSON.stringify(progreso));
    await preparar(page);
    await page.goto("/");
    await esperarInicio(page);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    await guardar(page, "inicio");
    await abrirTienda(page);
    await page.waitForTimeout(300);
    await guardar(page, "tienda-objetos");
    await page.keyboard.press("Escape");
    await abrirAjustes(page);
    await page.waitForTimeout(200);
    await guardar(page, "ajustes");
    await page.keyboard.press("Escape");
    await abrirRetos(page);
    await page.waitForTimeout(300);
    await guardar(page, "retos");
    await page.keyboard.press("Escape");

    // Partida libre: HUD con los corazones y la barra con el anillo del reloj a medias.
    await jugarLibre(page);
    await soltarCentrada(page);
    await page.locator("#objeto-reloj").click();
    for (let i = 0; i < 2; i++) await soltarCentrada(page);
    await page.waitForFunction(() => document.getElementById("juego")!.dataset.fase === "apuntando");
    await page.waitForTimeout(300);
    await guardar(page, "partida-anillo");
    // El HUD con 1 vida (C5): dos piezas al mar, cada una espera a la anterior (la de ayudas.ts suelta a 2,2 m:
    // con el reloj, la pieza no llega a los 3,2 m de soltarEnExtremo).
    const apuntandoOFin = () => page.waitForFunction(() => document.getElementById("juego")!.dataset.fase === "apuntando" || document.getElementById("juego")!.dataset.estado !== "jugando");
    for (let i = 0; i < 6; i++) {
      await apuntandoOFin();
      if ((await juego(page).getAttribute("data-vidas")) === "1") break;
      await soltarLejos(page);
    }
    await expect(juego(page)).toHaveAttribute("data-vidas", "1");
    await expect(juego(page)).toHaveAttribute("data-fase", "apuntando");
    await page.waitForTimeout(600);
    await guardar(page, "partida-1-vida");
    await jugarHastaElFin(page, false);
    await page.waitForTimeout(1200);
    await guardar(page, "fin-libre");
    await page.locator("#boton-inicio").click();

    // Reto de hoy y su fin.
    await abrirRetos(page);
    await page.locator("#hoy-jugar").click();
    await expect(juego(page)).toHaveAttribute("data-modo", "oficial");
    for (let i = 0; i < 3; i++) await soltarCentrada(page);
    await jugarHastaElFin(page, false);
    await page.waitForTimeout(1200);
    await guardar(page, "fin-reto");
    await page.locator("#boton-inicio").click();

    // Mapa, ventana del nivel 4, su pausa con el objetivo y su fin.
    await abrirNiveles(page);
    await page.waitForTimeout(400);
    await guardar(page, "mapa");
    await page.locator("#nivel-4").click();
    await expect(page.locator("#ventana-nivel")).toBeVisible();
    await page.waitForTimeout(300);
    await guardar(page, "mapa-ventana");
    await page.locator("#ficha-nivel-jugar").click();
    await expect(juego(page)).toHaveAttribute("data-modo", "nivel");
    for (let i = 0; i < 2; i++) await soltarCentrada(page);
    await page.waitForFunction(() => document.getElementById("juego")!.dataset.fase === "apuntando");
    await pausar(page);
    await page.waitForTimeout(300);
    await guardar(page, "pausa-nivel");
    await page.locator("#boton-seguir").click();
    await jugarHastaElFin(page, false);
    await page.waitForTimeout(1600);
    await guardar(page, "fin-nivel");
    await contexto.close();

    // En inglés, con un navegador nuevo: el tutorial, el inicio y Retos.
    const ingles = await abrirContexto("en-US");
    const pagina = await ingles.newPage();
    await preparar(pagina, undefined, { introduccion: true });
    await pagina.goto("/");
    await esperarInicio(pagina);
    await pagina.evaluate(() => document.fonts.ready);
    await pagina.waitForTimeout(600);
    await guardar(pagina, "en-inicio");
    await pagina.locator("#inicio-jugar").click();
    await expect(juego(pagina)).toHaveAttribute("data-estado", "tutorial");
    await pagina.waitForTimeout(300);
    await guardar(pagina, "en-tutorial");
    await pagina.locator("#tutorial-saltar").click();
    await pagina.locator("#boton-pausa").click();
    await pagina.locator("#pausa-inicio").click();
    await esperarInicio(pagina);
    await pagina.locator("#tarjeta-reto").click();
    await expect(juego(pagina)).toHaveAttribute("data-estado", "retos");
    await pagina.waitForTimeout(300);
    await guardar(pagina, "en-retos");
    await ingles.close();
  });
}

// D de la quinta versión: mapa de los tres mundos, viento, plataforma, los tres
// botones de la barra, el fin del nivel 10 y la nota del inicio, en los dos idiomas.
const CARPETA_V5 = new URL("../docs/proceso/quinta-version/capturas/", import.meta.url);

for (const idioma of ["es", "en"] as const) {
  for (const [ancho, alto] of [
    [320, 568],
    [390, 844],
    [1280, 800],
  ] as const) {
    test(`capturas de los mundos en ${idioma}, ${ancho}x${alto}`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "escritorio", "Una vez por tamaño");
      test.setTimeout(400_000);
      mkdirSync(CARPETA_V5, { recursive: true });
      const guardar = (paso: string) => page.screenshot({ path: fileURLToPath(new URL(`${ancho}x${alto}-${idioma}-${paso}.png`, CARPETA_V5)) });
      await page.setViewportSize({ width: ancho, height: alto });
      await preparar(page);
      const sembrar = async (hechos: number, vistos = VISTOS_DE_PRUEBA) => {
        await page.evaluate(
          ([clave, hechos, vistos, idioma]) =>
            localStorage.setItem(
              clave,
              JSON.stringify({
                version: 3,
                vistos,
                ajustes: { idioma, tutorialVisto: true },
                niveles: Object.fromEntries(Array.from({ length: hechos }, (_, i) => [i + 1, 1 + (i % 3)])),
                objetos: { reloj: 2, cemento: 1, corazon: 0, desbloqueados: ["reloj", "cemento", "corazon"] },
              }),
            ),
          [CLAVE_PROGRESO, hechos, vistos, idioma] as const,
        );
        await page.goto("/");
        await esperarInicio(page);
      };
      const mapa = async () => {
        await page.locator("#tarjeta-niveles").click();
        await expect(juego(page)).toHaveAttribute("data-estado", "niveles");
      };
      await page.goto("/");
      for (const [hechos, paso] of [
        [4, "mapa-puerto"],
        [10, "mapa-ciudad"],
        [25, "mapa-nubes"],
        [39, "mapa-final"],
      ] as const) {
        await sembrar(hechos);
        await mapa();
        await guardar(paso);
      }
      await page.locator("#nivel-33").click();
      await page.waitForFunction(() => document.getElementById("ventana-nivel")!.getAnimations({ subtree: true }).every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity));
      await guardar("ventana-33");
      await page.locator("#ficha-nivel-jugar").click();
      for (let i = 0; i < 5; i++) await soltarSobreObjetivo(page);
      await page.waitForFunction(() => document.getElementById("juego")!.dataset.fase === "apuntando" && Math.abs(Number(document.getElementById("juego")!.dataset.plataforma)) > 0.4);
      await guardar("nivel-plataforma");

      await sembrar(24, ["tutorial"]);
      await guardar("inicio-nuevo");
      await sembrar(24, VISTOS_DE_PRUEBA.filter((id) => id !== "viento"));
      await mapa();
      await jugarNivel(page, 24);
      for (let i = 0; i < 2; i++) await soltarSobreObjetivo(page);
      await page.waitForFunction(() => document.getElementById("lienzo")!.dataset.flecha !== undefined);
      await page.locator("#objeto-guardar").click();
      await expect(page.locator("#aviso-especial")).toHaveAttribute("data-aviso", "viento");
      await guardar("nivel-viento");
      await soltarSobreObjetivo(page);
      await page.waitForFunction(() => document.getElementById("lienzo")!.dataset.flecha !== undefined);
      await guardar("nivel-viento-2");

      // El fin del 10, con lo que abre: con todo centrado se gana a la primera o a la segunda.
      await sembrar(9, VISTOS_DE_PRUEBA.filter((id) => id !== "guardar"));
      await mapa();
      await jugarNivel(page, 10);
      for (let i = 0; i < 200 && (await juego(page).getAttribute("data-victoria")) !== "true"; i++) {
        if ((await juego(page).getAttribute("data-estado")) === "fin") {
          await esperarFinListo(page);
          await page.locator("#boton-otra-vez").click();
        }
        await soltarSobreObjetivo(page);
      }
      await esperarFinListo(page);
      await page.waitForFunction(() => document.getElementById("fin-numero")!.textContent!.replace(/\D/g, "") === document.getElementById("juego")!.dataset.puntos);
      await guardar("fin-10-nuevo");
    });
  }
}

// E y F de la quinta versión: Retos (Hoy, Racha y Metas), el fin del reto experto y los temas nuevos.
for (const idioma of ["es", "en"] as const) {
  for (const [ancho, alto] of [
    [320, 568],
    [390, 844],
    [1280, 800],
  ] as const) {
    test(`capturas de volver cada día en ${idioma}, ${ancho}x${alto}`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "escritorio", "Una vez por tamaño");
      test.setTimeout(200_000);
      mkdirSync(CARPETA_V5, { recursive: true });
      const guardar = (paso: string) => page.screenshot({ path: fileURLToPath(new URL(`${ancho}x${alto}-${idioma}-${paso}.png`, CARPETA_V5)) });
      await page.setViewportSize({ width: ancho, height: alto });
      await preparar(page);
      await page.goto("/");
      const jugado = (puntos: number) => ({ puntos, piezas: 40, altura: 21.4, perfectos: 20, colocadas: "0-39", enSuDia: true, reglas: 4 });
      /** `niveles` completados, las misiones de hoy y si el reto de hoy está jugado; `mejor`, la mejor racha. */
      const sembrar = async (niveles: number, misiones: object, conHoy: boolean, mejor = 30) => {
        const diarios = Object.fromEntries([600, 2700, 9000, 100, 3000, ...(conHoy ? [2700] : [])].map((puntos, i) => [DIA - 5 + i, jugado(puntos)]));
        await page.evaluate(
          ([clave, principal, claveV5, v5]) => {
            localStorage.setItem(clave, principal);
            localStorage.setItem(claveV5, v5);
          },
          [
            CLAVE_PROGRESO,
            JSON.stringify({
              version: 3,
              vistos: VISTOS_DE_PRUEBA,
              monedas: 9500,
              ajustes: { idioma, tutorialVisto: true },
              niveles: nivelesHasta(niveles),
              diarios,
              racha: { actual: 5, mejor, ultimoDia: conHoy ? DIA : DIA - 1, congeladores: 1 },
              estadisticas: { piezas: 4200, perfectos: 1730, comboMax: 14, alturaMax: 47.5, partidas: 90 },
              objetos: { reloj: 2, cemento: 1, corazon: 0, desbloqueados: ["reloj", "cemento", "corazon"] },
            }),
            CLAVE_V5,
            JSON.stringify({ misiones: { dia: DIA, ...misiones }, cofres: 4, logros: ["piezas-1000", "perfectos-500", "racha-7"] }),
          ] as const,
        );
        await page.goto("/");
        await esperarInicio(page);
      };
      const retos = async () => {
        await page.locator("#tarjeta-reto").click();
        await expect(juego(page)).toHaveAttribute("data-estado", "retos");
      };
      const pendientes = { partidas: 1, piezas: 26, perfectos: 11, combo: 4, altura: 9 };
      const abajo = () => page.locator("#experto").scrollIntoViewIfNeeded();

      await sembrar(12, pendientes, false);
      await guardar("inicio-pendiente");
      await retos();
      await guardar("hoy-pendiente");
      await abajo();
      await guardar("hoy-experto-bloqueado");
      await page.locator("#ver-racha").click();
      await guardar("calendario");
      await page.keyboard.press("Escape");
      await page.locator("#tarjeta-misiones").click();
      await guardar("misiones");
      await page.locator("#ver-logros").click();
      await guardar("logros");

      await sembrar(25, { partidas: 4, piezas: 90, perfectos: 22, combo: 5, altura: 13, cofre: true }, true);
      await retos();
      await abajo();
      await guardar("hoy-cofre");
      await page.locator("#experto-jugar").click();
      for (let i = 0; i < 6; i++) await soltarSobreObjetivo(page);
      await guardar("experto");
      await jugarHastaElFin(page, false);
      await esperarFinListo(page);
      await guardar("experto-fin");

      // El fin con dos novedades: el cofre y un logro, o el cofre y lo que quepa.
      await sembrar(25, { partidas: 1, piezas: 90, perfectos: 22, combo: 5, altura: 13 }, true);
      await page.locator("#inicio-jugar").click();
      await jugarHastaElFin(page, false);
      await esperarFinListo(page);
      await guardar("fin-cofre");

      await page.locator("#boton-inicio").click();
      await page.locator("#inicio-monedas").click();
      await page.locator("#pestana-piezas").click();
      await page.locator('[data-articulo="cometa"]').scrollIntoViewIfNeeded();
      await guardar("tienda-temas");
    });
  }
}

// G y H de la quinta versión: Ajustes con «Instalar el juego» (el botón, y en un iPhone sus instrucciones) y con las estadísticas anónimas.
for (const idioma of ["es", "en"] as const) {
  for (const [ancho, alto] of [
    [320, 568],
    [390, 844],
    [1280, 800],
  ] as const) {
    test(`capturas de instalar en ${idioma}, ${ancho}x${alto}`, async ({ browser }, testInfo) => {
      test.skip(testInfo.project.name !== "escritorio", "Una vez por tamaño");
      test.setTimeout(120_000);
      mkdirSync(CARPETA_V5, { recursive: true });
      const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
      for (const [paso, userAgent, direccion] of [
        ["ajustes-instalar", undefined, "/"],
        ["ajustes-iphone", iphone, "/"],
        ["ajustes-medicion", undefined, "http://localhost:4331/"],
      ] as const) {
        const contexto = await browser.newContext({ viewport: { width: ancho, height: alto }, locale: idioma === "es" ? "es-ES" : "en-US", ...(userAgent ? { userAgent } : {}) });
        const page = await contexto.newPage();
        await preparar(page);
        await page.goto(direccion);
        await page.locator("#inicio-ajustes").click();
        await expect(juego(page)).toHaveAttribute("data-estado", "ajustes");
        if (paso === "ajustes-instalar") await page.evaluate(() => window.dispatchEvent(new Event("beforeinstallprompt", { cancelable: true })));
        if (paso === "ajustes-iphone") await page.locator("#ajustes-instalar").click();
        if (paso === "ajustes-medicion") await page.locator("#boton-creditos").click();
        else await page.locator(paso === "ajustes-iphone" ? "#instalar-iphone" : "#ajustes-instalar").scrollIntoViewIfNeeded();
        await page.screenshot({ path: fileURLToPath(new URL(`${ancho}x${alto}-${idioma}-${paso}.png`, CARPETA_V5)) });
        // Ningún texto cortado: ni en los botones ni fuera del panel.
        expect(await page.locator("#ajustes :is(button, p, span):visible").evaluateAll((nodos) => nodos.filter((n) => n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== "inline").map((n) => n.textContent))).toEqual([]);
        await contexto.close();
      }
    });
  }
}
