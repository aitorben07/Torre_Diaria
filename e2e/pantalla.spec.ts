// T8: pantalla de juego, entrada de un toque y nitidez del lienzo.
import { expect, test, type Page } from "@playwright/test";
import { EN } from "../src/logica/textos/en.ts";
import { ES } from "../src/logica/textos/es.ts";
import { abrirAjustes, abrirNiveles, abrirRetos, abrirTienda, conTactil, datosFin, empezarHoy, esperarFinListo, juego, jugarHastaElFin, jugarLibre, pausar, preparar, sembrarProgreso, tocar } from "./ayudas.ts";

test("un toque o un clic sobre el lienzo suelta la pieza", async ({ page }, testInfo) => {
  await preparar(page);
  await page.goto("/");
  await jugarLibre(page);
  await expect(juego(page)).toHaveAttribute("data-fase", "apuntando");
  await tocar(page, conTactil(testInfo));
  await expect(juego(page)).not.toHaveAttribute("data-fase", "apuntando");
});

test("en escritorio la tecla Espacio suelta la pieza", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo en escritorio");
  await preparar(page);
  await page.goto("/");
  await jugarLibre(page);
  await expect(juego(page)).toHaveAttribute("data-fase", "apuntando");
  await page.keyboard.press("Space");
  await expect(juego(page)).not.toHaveAttribute("data-fase", "apuntando");
});

test("en 390×844 no hay desplazamiento horizontal", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await preparar(page);
  await page.goto("/");
  for (const paso of ["inicio", "jugando", "fin"]) {
    if (paso === "jugando") await jugarLibre(page);
    if (paso === "fin") await jugarHastaElFin(page, conTactil(testInfo));
    const { ancho, vista } = await page.evaluate(() => ({
      ancho: document.documentElement.scrollWidth,
      vista: window.innerWidth,
    }));
    expect(ancho).toBeLessThanOrEqual(vista);
  }
});

for (const ratio of [1, 3]) {
  test(`el lienzo usa min(devicePixelRatio, 2) con ratio ${ratio}`, async ({ browser }, testInfo) => {
    test.skip(conTactil(testInfo), "Basta con un proyecto");
    const contexto = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: ratio });
    const page = await contexto.newPage();
    await page.goto("/");
    const medidas = await page.locator("#lienzo").evaluate((lienzo: HTMLCanvasElement) => {
      const { width, height } = lienzo.getBoundingClientRect();
      return { css: { width, height }, real: { width: lienzo.width, height: lienzo.height } };
    });
    const factor = Math.min(ratio, 2);
    expect(medidas.real.width).toBe(Math.round(medidas.css.width * factor));
    expect(medidas.real.height).toBe(Math.round(medidas.css.height * factor));
    await contexto.close();
  });
}

test("en una pantalla táctil el lienzo usa como mucho 1,25 píxeles por píxel CSS (impacto A2, L4)", async ({ page }, testInfo) => {
  test.skip(!conTactil(testInfo), "Solo en el proyecto móvil");
  await page.goto("/");
  const medidas = await page.locator("#lienzo").evaluate((lienzo: HTMLCanvasElement) => ({
    css: lienzo.getBoundingClientRect().width,
    real: lienzo.width,
    dispositivo: window.devicePixelRatio,
  }));
  expect(medidas.dispositivo).toBeGreaterThan(1.25);
  expect(medidas.real).toBe(Math.round(medidas.css * 1.25));
});

test("al acabar, data-toques es una lista de enteros crecientes", async ({ page }, testInfo) => {
  await preparar(page);
  await page.goto("/");
  await jugarLibre(page);
  await jugarHastaElFin(page, conTactil(testInfo), { conRetraso: 2, retrasoMs: 1600 });
  const { toques } = await datosFin(page);
  expect(toques.length).toBeGreaterThan(0);
  for (const [i, toque] of toques.entries()) {
    expect(Number.isInteger(toque)).toBe(true);
    if (i > 0) expect(toque).toBeGreaterThan(toques[i - 1]!);
  }
});

test("en 390×844 la tarjeta de fin va arriba y deja libre la parte baja para la cima", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await preparar(page);
  await page.goto("/");
  await jugarLibre(page);
  await jugarHastaElFin(page, conTactil(testInfo));
  await expect(juego(page)).toHaveAttribute("data-estado", "fin");
  const { zona, fin, hud } = await page.evaluate(() => ({
    zona: document.getElementById("zona")!.getBoundingClientRect().toJSON() as DOMRect,
    fin: document.getElementById("fin")!.getBoundingClientRect().toJSON() as DOMRect,
    hud: document.getElementById("hud")!.getBoundingClientRect().toJSON() as DOMRect,
  }));
  // Desde A5 el HUD va sobre el escenario: la tarjeta queda justo debajo de él.
  expect(fin.top - hud.bottom).toBeLessThan(24);
  expect(fin.bottom - zona.top).toBeLessThan(zona.height * 0.6);
});

const CINCO = [
  [320, 568],
  [360, 640],
  [390, 844],
  [1280, 800],
  [1280, 600],
] as const;

/** Margen de arriba (desde `desde`) y de abajo de un panel respecto a la zona de juego. */
async function margenes(page: Page, panel: string, desde: "zona" | "hud") {
  return page.evaluate(
    ([id, referencia]) => {
      const caja = document.getElementById(id)!.getBoundingClientRect();
      const zona = document.getElementById("zona")!.getBoundingClientRect();
      const hud = document.getElementById("hud")!.getBoundingClientRect();
      const arriba = referencia === "hud" ? hud.bottom : zona.top;
      return { arriba: caja.top - arriba, abajo: zona.bottom - caja.bottom, cruzaHud: caja.top < hud.bottom };
    },
    [panel, desde] as const,
  );
}

test("desde el inicio, Retos, Tienda y Ajustes quedan centrados en la zona en los cinco tamaños (C7)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Los cinco tamaños los fija la prueba: basta con escritorio (I15)");
  test.setTimeout(120_000);
  await preparar(page);
  for (const [ancho, alto] of CINCO) {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto("/");
    for (const [panel, abrirlo] of [
      ["retos", abrirRetos],
      ["tienda", abrirTienda],
      ["ajustes", abrirAjustes],
    ] as const) {
      await abrirlo(page);
      const { arriba, abajo } = await margenes(page, panel, "zona");
      expect(Math.abs(arriba - abajo), `${panel} en ${ancho}×${alto}: ${arriba} y ${abajo}`).toBeLessThanOrEqual(8);
      await page.keyboard.press("Escape");
      await expect(juego(page)).toHaveAttribute("data-estado", "inicio");
    }
  }
});

test("sobre una partida en pausa, la Tienda y los Ajustes quedan centrados bajo el HUD (C7)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo maquetación: basta con escritorio (I15)");
  test.setTimeout(120_000);
  await preparar(page);
  await sembrarProgreso(page, { estadisticas: { piezas: 0, perfectos: 0, comboMax: 0, alturaMax: 0, partidas: 3 }, objetos: { reloj: 0, cemento: 0, corazon: 0, desbloqueados: ["reloj"] } });
  for (const [ancho, alto] of CINCO) {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto("/");
    await jugarLibre(page);
    await pausar(page);
    await page.getByRole("button", { name: "Ajustes" }).click();
    await expect(juego(page)).toHaveAttribute("data-estado", "ajustes");
    let m = await margenes(page, "ajustes", "hud");
    expect(m.cruzaHud, `ajustes en ${ancho}×${alto}`).toBe(false);
    expect(Math.abs(m.arriba - m.abajo), `ajustes en ${ancho}×${alto}: ${m.arriba} y ${m.abajo}`).toBeLessThanOrEqual(8);
    await page.keyboard.press("Escape");
    await expect(juego(page)).toHaveAttribute("data-estado", "pausa");
    await page.getByRole("button", { name: "Seguir" }).click();
    // La Tienda desde el «+» de la barra, con la partida en marcha.
    await page.locator("#objeto-reloj").click();
    await expect(juego(page)).toHaveAttribute("data-estado", "tienda");
    m = await margenes(page, "tienda", "hud");
    expect(m.cruzaHud, `tienda en ${ancho}×${alto}`).toBe(false);
    expect(Math.abs(m.arriba - m.abajo), `tienda en ${ancho}×${alto}: ${m.arriba} y ${m.abajo}`).toBeLessThanOrEqual(8);
  }
});

test("en 320×568, Retos se desplaza por dentro y se llega a su primer y a su último botón (C7)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo maquetación: basta con escritorio (I15)");
  await page.setViewportSize({ width: 320, height: 568 });
  await preparar(page);
  await page.goto("/");
  await abrirRetos(page);
  const botones = page.locator("#retos button:visible");
  for (const boton of [botones.first(), botones.last()]) {
    await boton.scrollIntoViewIfNeeded();
    await expect(boton).toBeInViewport();
  }
  const panel = await page.locator("#retos").evaluate((el) => ({ desplaza: el.scrollHeight > el.clientHeight, estilo: getComputedStyle(el).overflowY }));
  expect(panel.estilo).toBe("auto");
});

/** Botones visibles del fin, sin «Usar» (el escenario nuevo no cuenta en el tope). */
async function botonesDelFin(page: Page): Promise<string[]> {
  return page.locator("#fin button:visible:not(#boton-equipar-nuevo)").allTextContents();
}

/** El fin cabe sin desplazarse y deja libre la parte baja de la zona para la cima (C12). */
async function comprobarFinCabe(page: Page, caso: string): Promise<void> {
  for (const [ancho, alto] of [
    [360, 640],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width: ancho, height: alto });
    const medida = await page.evaluate(() => {
      const fin = document.getElementById("fin")!;
      const zona = document.getElementById("zona")!.getBoundingClientRect();
      const caja = fin.getBoundingClientRect();
      // Píxeles por metro sin alejar: la columna ve 9,2 m de ancho y 13 de alto (`ANCHO_VISTA`, `ALTO_VISTA`).
      const k = Math.min(zona.width / 9.2, zona.height / 13);
      return { desborda: fin.scrollHeight - fin.clientHeight, libre: (zona.bottom - caja.bottom) / k, fuera: caja.bottom - zona.bottom };
    });
    expect(medida.desborda, `${caso} en ${ancho}×${alto}: se desplaza`).toBeLessThanOrEqual(1);
    expect(medida.fuera, `${caso} en ${ancho}×${alto}: se sale de la zona`).toBeLessThanOrEqual(0);
    // Bajo el panel queda sitio para la cima: con menos de `LIBRE_MINIMO` (2 m) el lienzo ignora la
    // tarjeta y la cima queda tapada (`objetivoCamara`). Medido sin alejar, así que es una cota baja.
    expect(medida.libre, `${caso} en ${ancho}×${alto}: no deja sitio a la cima`).toBeGreaterThanOrEqual(2);
  }
}

test("el fin lleva como mucho 3 botones y cabe en 360×640 y 390×844: libre con récord, reto con medalla y nivel con estrellas (C12)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Los tamaños los fija la prueba: basta con escritorio (I15)");
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 360, height: 640 });
  await preparar(page);
  await page.goto("/");

  // Libre: récord nuevo y monedas.
  await jugarLibre(page);
  await jugarHastaElFin(page, false, { centradas: 3 });
  await expect(page.locator("#fin-nuevo-record")).toBeVisible();
  await expect(page.locator("#fin-monedas")).toBeVisible();
  // Con el sello, la línea del récord no se repite.
  await expect(page.locator("#fin-record")).toBeHidden();
  expect(await botonesDelFin(page)).toEqual(["Otra vez", "Inicio", "Compartir"]);
  await comprobarFinCabe(page, "libre");

  // Reto oficial: con medalla.
  await page.setViewportSize({ width: 360, height: 640 });
  await esperarFinListo(page);
  await page.locator("#boton-inicio").click();
  await empezarHoy(page);
  await jugarHastaElFin(page, false, { centradas: 3 });
  await expect(page.locator("#fin-medalla")).toBeVisible();
  expect(await botonesDelFin(page)).toEqual(["Partida libre", "Inicio", "Compartir"]);
  await comprobarFinCabe(page, "reto");

  // Nivel 1 ganado, con estrellas: Siguiente nivel, Mapa y Compartir.
  await page.setViewportSize({ width: 360, height: 640 });
  await esperarFinListo(page);
  await page.locator("#boton-inicio").click();
  await abrirNiveles(page);
  await page.locator("#nivel-1").click();
  await page.locator("#ficha-nivel-jugar").click();
  await jugarHastaElFin(page, false, { centradas: 10 });
  await expect(juego(page)).toHaveAttribute("data-victoria", "true");
  await expect(page.locator("#fin-estrellas")).toBeVisible();
  expect(await botonesDelFin(page)).toEqual(["Siguiente nivel", "Mapa", "Compartir"]);
  await comprobarFinCabe(page, "nivel");
});

test("perder un nivel deja 3 botones en el fin: Repetir, Mapa y Compartir (C12)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo maquetación: basta con escritorio (I15)");
  await sembrarProgreso(page, { niveles: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 } });
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await page.locator("#nivel-7").click();
  await page.locator("#ficha-nivel-jugar").click();
  await jugarHastaElFin(page, false);
  await expect(juego(page)).toHaveAttribute("data-victoria", "false");
  expect(await botonesDelFin(page)).toEqual(["Repetir", "Mapa", "Compartir"]);
});

const TAMANOS = [[320, 568], [360, 640], [390, 844], [768, 1024], [1280, 800]] as const;

for (const [locale, textos] of [
  ["es-ES", ES],
  ["en-US", EN],
] as const) {
  test.describe(`botones del fin en ${locale}`, () => {
    test.use({ locale });

    test("ningún texto de los botones del fin queda cortado en los cinco tamaños", async ({ page }, testInfo) => {
      test.skip(conTactil(testInfo), "Los tamaños los fija la prueba: basta con escritorio (I15)");
      test.setTimeout(120_000);
      await preparar(page);
      await page.goto("/");
      // Por su id: `abrirNiveles` busca la tarjeta por su nombre en español.
      await page.locator("#tarjeta-niveles").click();
      await page.locator("#nivel-1").click();
      await page.locator("#ficha-nivel-jugar").click();
      await jugarHastaElFin(page, false, { centradas: 10 });
      await expect(page.locator("#boton-otra-vez")).toHaveText(textos.siguienteNivel as string);
      await page.evaluate(() => document.fonts.ready);
      // Con las estrellas en su primer fotograma, el más grande, el panel tampoco se desplaza a lo ancho.
      const animadas = await page.evaluate(() => {
        const estrellas = document.getElementById("fin-estrellas")!;
        estrellas.classList.remove("aparecen");
        void estrellas.offsetWidth;
        estrellas.classList.add("aparecen");
        const animaciones = estrellas.getAnimations({ subtree: true });
        for (const animacion of animaciones) {
          animacion.pause();
          animacion.currentTime = 0;
        }
        return animaciones.length;
      });
      // 1, 2 y 3 estrellas, una fila por cada una.
      expect(animadas).toBe(6);
      for (const [ancho, alto] of TAMANOS) {
        await page.setViewportSize({ width: ancho, height: alto });
        const sobra = await page.locator("#fin").evaluate((fin) => fin.scrollWidth - fin.clientWidth);
        expect(sobra, `panel con desplazamiento horizontal al caer las estrellas en ${ancho}×${alto}`).toBeLessThanOrEqual(0);
      }
      // Lo demás se mide con las animaciones del fin acabadas.
      await page.locator("#fin").evaluate(async (fin) => {
        const animaciones = fin.getAnimations({ subtree: true });
        for (const animacion of animaciones) animacion.play();
        await Promise.all(animaciones.map((animacion) => animacion.finished));
      });
      // Los botones de cada fin: el principal y el de volver. El último es «Compartir» o, sin permiso, «Descargar imagen».
      const fines = [
        [textos.siguienteNivel, "boton-mapa"],
        [textos.repetir, "boton-mapa"],
        [textos.otraVez, "boton-inicio"],
        [textos.partidaLibre, "boton-inicio"],
      ] as Array<[string, string]>;
      for (const [ancho, alto] of TAMANOS) {
        await page.setViewportSize({ width: ancho, height: alto });
        for (const [principal, volver] of fines) {
          for (const ultimo of ["boton-compartir", "boton-descargar"]) {
            const medidas = await page.evaluate(
              ([texto, ...visibles]) => {
                const fin = document.getElementById("fin")!;
                document.getElementById("boton-otra-vez")!.textContent = texto!;
                for (const id of ["boton-mapa", "boton-inicio", "boton-compartir", "boton-descargar"]) document.getElementById(id)!.hidden = !visibles.includes(id);
                return ["boton-otra-vez", ...visibles].map((id) => {
                  const boton = document.getElementById(id)!;
                  boton.scrollIntoView({ block: "nearest" });
                  const b = boton.getBoundingClientRect();
                  const p = fin.getBoundingClientRect();
                  const rango = document.createRange();
                  rango.selectNodeContents(boton);
                  const t = rango.getBoundingClientRect();
                  return {
                    texto: boton.textContent,
                    sobra: boton.scrollWidth - boton.clientWidth,
                    textoDentro: t.width > 0 && t.left >= b.left && t.right <= b.right && t.top >= b.top && t.bottom <= b.bottom,
                    enPanel: b.left >= p.left && b.right <= p.right && b.top >= p.top && b.bottom <= p.bottom,
                    panel: fin.scrollWidth - fin.clientWidth,
                  };
                });
              },
              [principal, volver, ultimo],
            );
            for (const m of medidas) {
              const caso = `«${m.texto}» junto a «${principal}» en ${ancho}×${alto}`;
              expect(m.sobra, `texto cortado: ${caso}`).toBeLessThanOrEqual(0);
              expect(m.textoDentro, `texto fuera del botón: ${caso}`).toBe(true);
              expect(m.enPanel, `botón fuera del panel: ${caso}`).toBe(true);
              expect(m.panel, `panel con desplazamiento horizontal: ${caso}`).toBeLessThanOrEqual(0);
            }
          }
        }
      }
    });
  });
}
