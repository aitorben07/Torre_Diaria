// Cajas perdidas (séptima versión): niveles sueltos a los lados del camino, que
// se abren con estrellas y dan un dibujo de piezas.
import { expect, test } from "@playwright/test";
import { CLAVE_PROGRESO, conTactil, abrirNiveles, abrirTienda, esperarFinListo, juego, jugarHastaElFin, leerProgreso, leerV7, preparar, sembrarProgreso, sembrarV7 } from "./ayudas.ts";

const ESCENAS = ["puerto", "ciudad", "nubes", "glaciar", "final"];
const conNiveles = (hasta: number, estrellas = 3) => ({ niveles: Object.fromEntries(Array.from({ length: hasta }, (_, i) => [i + 1, estrellas])) });

test("cerrada enseña sus estrellas; abierta, su ventana dice qué hacer y qué da; perder ofrece Repetir y Mapa, sin cobrar nada", async ({ page }, testInfo) => {
  test.setTimeout(60_000);
  await sembrarProgreso(page, conNiveles(4));
  const vigilancia = await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await expect(page.locator(".perdida")).toHaveCount(2);
  await expect(page.locator("#perdida-marinero")).toBeDisabled();
  await expect(page.locator("#perdida-marinero")).toHaveAccessibleName("Caja perdida Marinero, bloqueada, 20 estrellas");
  await expect(page.locator("#perdida-marinero .pide")).toHaveText("20");
  await page.getByRole("button", { name: "Caja perdida Faro, sin rescatar" }).click();
  await expect(page.locator("#ficha-nivel-titulo")).toHaveText("Caja perdida");
  await expect(page.locator("#ficha-nivel-premio")).toHaveText("Premio: piezas Faro");
  await expect(page.locator("#ficha-nivel-requisitos")).toBeHidden();
  const antes = await leerProgreso(page);
  await page.locator("#ficha-nivel-jugar").click();
  await expect(juego(page)).toHaveAttribute("data-modo", "perdida");
  await expect(page.locator("#barra-objetos")).toBeHidden();
  await jugarHastaElFin(page, conTactil(testInfo), { sinSeguir: true });
  await expect(page.locator("#fin-titulo")).toHaveText("Caja perdida");
  await expect(page.locator("#fin-monedas")).toBeHidden();
  await expect(page.locator("#fin-estrellas")).toBeHidden();
  await expect(page.locator("#boton-otra-vez")).toHaveText("Repetir");
  await esperarFinListo(page);
  await page.locator("#boton-mapa").click();
  // El mapa vuelve por la caja.
  await expect(page.locator("#perdida-faro")).toBeInViewport();
  const despues = (await leerProgreso(page))!;
  expect([despues.monedas, despues.niveles]).toEqual([antes!.monedas, antes!.niveles]);
  expect((await leerV7(page))!.rescatadas).toEqual([]);
  expect(vigilancia.errores).toEqual([]);
});

test("rescatada una caja, sus piezas se ponen desde el fin, quedan en la Tienda y su sitio del mapa la enseña a salvo", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Basta con escritorio (R17)");
  test.setTimeout(120_000);
  await sembrarProgreso(page, conNiveles(8));
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await page.locator("#perdida-marinero").click();
  await page.locator("#ficha-nivel-jugar").click();
  await jugarHastaElFin(page, false, { centradas: 60 });
  await expect(juego(page)).toHaveAttribute("data-victoria", "true");
  await expect(page.locator("#fin-desbloqueo-texto")).toHaveText("Nuevas piezas: Marinero");
  await expect(page.locator("#boton-otra-vez")).toHaveText("Mapa");
  await expect(page.locator("#boton-mapa")).toBeHidden();
  expect((await leerV7(page))!.rescatadas).toEqual(["marinero"]);
  await esperarFinListo(page);
  await page.locator("#boton-equipar-nuevo").click();
  expect((await leerProgreso(page))!.catalogo.equipado.tema).toBe("marinero");
  await page.locator("#boton-otra-vez").click();
  await expect(page.locator("#perdida-marinero")).toHaveClass(/rescatada/);
  await expect(page.locator("#perdida-marinero")).toBeInViewport();
});

test("con las ocho a salvo, la Tienda da también el Tesoro; sin ellas, dice cómo se consigue", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await sembrarV7(page, { escenas: ESCENAS, rescatadas: ["faro", "marinero", "ladrillo", "periodico", "algodon", "globo", "escarcha"] });
  await sembrarProgreso(page, conNiveles(4));
  await preparar(page);
  await page.goto("/");
  await abrirTienda(page);
  await page.locator("#pestana-piezas").click();
  await expect(page.locator('[data-articulo="faro"] button')).toHaveText("Usar");
  await expect(page.locator('[data-articulo="pinguino"]')).toContainText("Rescata su caja en el mapa");
  await expect(page.locator('[data-articulo="tesoro"]')).toContainText("Rescata las 8 cajas");
  await expect(page.locator('[data-articulo="tesoro"] button')).toBeDisabled();
  expect(await page.evaluate((clave) => localStorage.getItem(clave) !== null, CLAVE_PROGRESO)).toBe(true);
});

for (const ancho of [320, 390, 1280]) {
  test(`a ${ancho} px, las cajas no tapan ningún nivel ni se salen de la pantalla`, async ({ page }, testInfo) => {
    test.skip(conTactil(testInfo), "Solo maquetación: basta con escritorio (R17)");
    await page.setViewportSize({ width: ancho, height: 800 });
    await sembrarProgreso(page, conNiveles(41));
    await preparar(page);
    await page.goto("/");
    await abrirNiveles(page);
    await expect(page.locator(".perdida")).toHaveCount(8);
    const malas = await page.evaluate(() => {
      const cajas = [...document.querySelectorAll(".perdida")].map((el) => ({ id: el.id, r: el.getBoundingClientRect() }));
      const otros = [...document.querySelectorAll(".nivel-boton, .fila .estrellas, .desbloquea, .nombre-tramo")].map((el) => el.getBoundingClientRect());
      return cajas.filter(({ r }) => r.left < 0 || r.right > innerWidth || otros.some((o) => o.left < r.right && o.right > r.left && o.top < r.bottom && o.bottom > r.top)).map(({ id }) => id);
    });
    expect(malas).toEqual([]);
  });
}

test("en 320, 390 y 1280 px, cada caja está en su rincón sin tapar niveles, estrellas ni carteles, y se puede tocar (octava versión)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Fija su propio tamaño: basta con escritorio (R17)");
  await sembrarProgreso(page, conNiveles(54));
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  for (const [width, height] of [[320, 568], [390, 844], [1280, 800]] as const) {
    await page.setViewportSize({ width, height });
    const { cajas, choques } = await page.evaluate(() => {
      const otros = [...document.querySelectorAll(".nivel-boton, #mapa-niveles .estrellas, .nombre-tramo")].map((e) => ({ nombre: e.id || e.className, r: e.getBoundingClientRect() }));
      const cajas = [...document.querySelectorAll("button.perdida")];
      return {
        cajas: cajas.map((c) => c.getBoundingClientRect()).filter((r) => r.width >= 60 && r.left >= 0 && r.right <= innerWidth).length,
        choques: cajas.flatMap((c) => {
          const a = c.getBoundingClientRect();
          return otros.filter(({ r }) => a.left < r.right && r.left < a.right && a.top < r.bottom && r.top < a.bottom).map(({ nombre }) => `${c.id} y ${nombre}`);
        }),
      };
    });
    expect({ cajas, choques }, `${width} px`).toEqual({ cajas: 8, choques: [] });
  }
});
