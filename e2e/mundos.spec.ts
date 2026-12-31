// D1, D2 y D4 de la quinta versión: niveles con viento y con plataforma móvil,
// guardar pieza y lo que se anuncia al completar los niveles 5, 10 y 25. Se
// espera siempre a atributos o contadores, nunca a un tiempo fijo.
import { expect, test, type Page } from "@playwright/test";
import { jugar } from "../src/logica/simulacion.ts";
import { abrirNiveles, conTactil, datosFin, irAlInicio, juego, jugarHastaElFin, jugarLibre, jugarNivel, leerProgreso, preparar, sembrarProgreso, sembrarV6, soltarSobreObjetivo, VISTOS_DE_PRUEBA } from "./ayudas.ts";

/** Progreso con los niveles 1 a `hasta` completados con 1 estrella. */
const hechos = (hasta: number, extra: Record<string, unknown> = {}) => ({ version: 3, niveles: Object.fromEntries(Array.from({ length: hasta }, (_, i) => [i + 1, 1])), ...extra });

/** Espera a que cuelgue una pieza con viento. */
const colgandoConViento = (page: Page) =>
  page.waitForFunction(() => {
    const el = document.getElementById("juego")!;
    return el.dataset.fase === "apuntando" && Number(el.dataset.viento) !== 0;
  });

/** La partida acabada, repetida en Node con sus `data-*`, da lo mismo que en pantalla. */
async function igualQueEnNode(page: Page): Promise<void> {
  const fin = await datosFin(page);
  const enNode = jugar(fin.semilla, fin.toques, { ...fin.opciones, ayudas: fin.ayudas });
  expect(enNode.terminada).toBe(true);
  expect(enNode.victoria).toBe((await juego(page).getAttribute("data-victoria")) === "true");
  expect(enNode.puntos).toBe(fin.puntos);
  expect(enNode.altura).toBeCloseTo(fin.altura, 9);
}

test("el nivel 11, con viento y una pieza guardada, acaba igual que jugar() en Node, y la flecha apunta hacia donde se va la pieza (D1, D2)", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const vigilancia = await preparar(page);
  await sembrarProgreso(page, hechos(10));
  await page.goto("/");
  await abrirNiveles(page);
  await jugarNivel(page, 11);
  await expect(juego(page)).toHaveAttribute("data-escenario", "ciudad");
  await expect(page.locator("#lienzo")).not.toHaveAttribute("data-flecha", /./);
  // Las dos primeras piezas no tienen viento.
  await soltarSobreObjetivo(page);
  await soltarSobreObjetivo(page);
  await colgandoConViento(page);
  const { viento, flecha } = await page.evaluate(() => ({ viento: Number(document.getElementById("juego")!.dataset.viento), flecha: document.getElementById("lienzo")!.dataset.flecha! }));
  expect(flecha).toMatch(/^(derecha|izquierda),[1-3]$/);
  expect(flecha.startsWith("derecha")).toBe(viento > 0);
  await page.locator("#objeto-guardar").click();
  await expect(page.locator("#objeto-guardar")).toBeDisabled();
  await expect(page.locator("#objeto-guardar")).toHaveAttribute("data-guardada", /./);
  // Guardar no cambia el viento de este turno; la pieza cae hacia donde decía la flecha.
  await soltarSobreObjetivo(page);
  await expect.poll(async () => Math.sign(Number(await juego(page).getAttribute("data-desvio")))).toBe(Math.sign(viento));
  await jugarHastaElFin(page, conTactil(testInfo), { centradas: 2 });
  const { ayudas } = await datosFin(page);
  expect(ayudas).toEqual([{ paso: expect.any(Number), tipo: "guardar" }]);
  await igualQueEnNode(page);
  expect(vigilancia.errores).toEqual([]);
});

test("el nivel 26, con plataforma móvil, acaba igual que jugar() en Node (D1)", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const vigilancia = await preparar(page);
  await sembrarProgreso(page, hechos(25));
  await page.goto("/");
  await abrirNiveles(page);
  await jugarNivel(page, 26);
  await expect(juego(page)).toHaveAttribute("data-escenario", "nubes");
  // La plataforma va y viene: se ve a los dos lados del centro.
  await expect.poll(async () => Number(await juego(page).getAttribute("data-plataforma")), { intervals: [50], timeout: 20_000 }).toBeGreaterThan(0.1);
  await expect.poll(async () => Number(await juego(page).getAttribute("data-plataforma")), { intervals: [50], timeout: 20_000 }).toBeLessThan(-0.1);
  await jugarHastaElFin(page, conTactil(testInfo), { centradas: 5 });
  await igualQueEnNode(page);
  // El escenario es el del mundo solo en el nivel: el equipado no cambia.
  expect((await leerProgreso(page))?.catalogo?.equipado.escenario ?? "puerto").toBe("puerto");
  await irAlInicio(page);
  await expect(juego(page)).toHaveAttribute("data-escenario", "puerto");
  expect(vigilancia.errores).toEqual([]);
});

test("el nivel 41, con hielo: el aviso sale con la primera pieza, que lleva su símbolo, y la partida acaba igual que jugar() en Node (sexta versión)", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const vigilancia = await preparar(page);
  await sembrarV6(page, { mundos: ["ciudad", "nubes", "glaciar"] });
  await sembrarProgreso(page, hechos(40, { niveles: Object.fromEntries(Array.from({ length: 40 }, (_, i) => [i + 1, 2])), vistos: VISTOS_DE_PRUEBA.filter((id) => id !== "hielo") }));
  await page.goto("/");
  await abrirNiveles(page);
  await jugarNivel(page, 41);
  await expect(juego(page)).toHaveAttribute("data-escenario", "glaciar");
  const deHielo = () => page.evaluate(() => "hielo" in document.getElementById("juego")!.dataset);
  // Entre la 3 y la 6 de la secuencia hay una; antes, ninguna.
  for (let i = 0; i < 6 && !(await deHielo()); i++) {
    await expect(page.locator("#aviso-especial")).not.toHaveAttribute("data-aviso", "hielo");
    await soltarSobreObjetivo(page);
    await expect(juego(page)).toHaveAttribute("data-fase", "apuntando", { timeout: 20_000 });
  }
  expect(await deHielo()).toBe(true);
  const aviso = page.locator("#aviso-especial");
  await expect(aviso).toHaveAttribute("data-aviso", "hielo");
  await expect(aviso).toHaveText("Cuidado: hielo");
  await expect(aviso.locator("svg.simbolo.hielo")).toBeVisible();
  expect((await leerProgreso(page))!.vistos).toContain("hielo");
  await jugarHastaElFin(page, conTactil(testInfo), { centradas: 3 });
  await igualQueEnNode(page);
  expect(vigilancia.errores).toEqual([]);
});

test("guardar con la tecla G: la pieza se ve en el botón, una vez por pieza, y con otra se cambian (D2)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Teclado: basta con escritorio");
  test.setTimeout(60_000);
  await preparar(page);
  await sembrarProgreso(page, hechos(10));
  await page.goto("/");
  await jugarLibre(page);
  const boton = page.locator("#objeto-guardar");
  await expect(boton).toBeEnabled();
  await expect(boton).toHaveAccessibleName("Guardar la pieza");
  await expect(boton.locator(".bandeja")).toBeVisible();
  await page.keyboard.press("g");
  await expect(boton).toHaveAttribute("data-guardada", /./);
  await expect(boton).toBeDisabled();
  await expect(boton.locator(".guardada")).toBeVisible();
  await expect(boton.locator(".bandeja")).toBeHidden();
  const guardada = await boton.getAttribute("data-guardada");
  // Otra vez con la misma pieza no hace nada.
  await page.keyboard.press("g");
  await expect(boton).toHaveAttribute("data-guardada", guardada!);
  await soltarSobreObjetivo(page);
  await expect(boton).toBeEnabled();
  await expect(boton).toHaveAccessibleName("Cambiar por la pieza guardada");
  await page.keyboard.press("G");
  await expect(boton).toBeDisabled();
});

test("sin el nivel 10 completado, la libre y los niveles del Puerto no tienen el botón de guardar (D2)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await preparar(page);
  await sembrarProgreso(page, hechos(9));
  await page.goto("/");
  await jugarLibre(page);
  await expect(juego(page)).toHaveAttribute("data-fase", "apuntando");
  await expect(page.locator("#objeto-guardar")).toBeHidden();
  await page.goto("/");
  await abrirNiveles(page);
  await jugarNivel(page, 10);
  await expect(juego(page)).toHaveAttribute("data-fase", "apuntando");
  await expect(page.locator("#objeto-guardar")).toBeHidden();
});

test("la primera vez, guardar, el viento y la plataforma se explican con un aviso corto cada uno (D4)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  test.setTimeout(90_000);
  await preparar(page);
  const vistos = VISTOS_DE_PRUEBA.filter((id) => !["viento", "plataforma", "guardar"].includes(id));
  await sembrarProgreso(page, hechos(20, { vistos }));
  await page.goto("/");
  await abrirNiveles(page);
  await jugarNivel(page, 21);
  const aviso = page.locator("#aviso-especial");
  await expect(aviso).toHaveAttribute("data-aviso", "plataforma");
  await expect(aviso).toBeVisible();
  await soltarSobreObjetivo(page);
  await soltarSobreObjetivo(page);
  await expect(aviso).toHaveAttribute("data-aviso", "viento", { timeout: 20_000 });
  await expect(aviso).toBeVisible();
  const { vistos: ahora } = (await leerProgreso(page))!;
  expect(ahora).toEqual(expect.arrayContaining(["viento", "plataforma", "guardar"]));
});

for (const [ancho, alto] of [[320, 568], [390, 844]] as const) {
  test(`en ${ancho}×${alto} el aviso de la mecánica va bajo el marcador, sin cruzar la pieza que cuelga ni la plataforma (sexta versión)`, async ({ page }, testInfo) => {
    test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
    await page.setViewportSize({ width: ancho, height: alto });
    await preparar(page);
    await sembrarProgreso(page, hechos(32, { vistos: VISTOS_DE_PRUEBA.filter((id) => id !== "plataforma") }));
    await page.goto("/");
    await abrirNiveles(page);
    await jugarNivel(page, 33);
    const aviso = page.locator("#aviso-especial");
    await expect(aviso).toHaveAttribute("data-aviso", "plataforma");
    await expect(aviso.locator("svg.simbolo.plataforma")).toBeVisible();
    // Quieto: al aparecer se encoge desde más grande.
    await aviso.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    const medidas = await aviso.evaluate((el) => {
      const lienzo = document.getElementById("lienzo")!;
      const caja = el.getBoundingClientRect();
      const [, arribaPieza] = lienzo.dataset.colgadaCaja!.split(",").map(Number);
      const hud = document.getElementById("hud")!.getBoundingClientRect();
      const puntos = document.getElementById("hud-puntos")!.getBoundingClientRect();
      return { izquierda: caja.left, arriba: caja.top, derecha: caja.right, abajo: caja.bottom, arribaPieza: arribaPieza!, muelle: Number(lienzo.dataset.muelle), hud: hud.bottom, puntos: puntos.bottom };
    });
    expect(medidas.arriba).toBeGreaterThanOrEqual(medidas.puntos);
    expect(medidas.abajo).toBeLessThan(medidas.arribaPieza);
    expect(medidas.abajo).toBeLessThan(medidas.muelle);
    // Dentro del alto del marcador: la cámara no deja subir nada por encima, por alta que sea la torre.
    expect(medidas.abajo).toBeLessThanOrEqual(medidas.hud + 1);
    expect(medidas.izquierda).toBeGreaterThanOrEqual(0);
    expect(medidas.derecha).toBeLessThanOrEqual(ancho);
  });
}

test("completar el nivel 5 dice «Nuevo: Misiones diarias» en el fin (D4)", async ({ page }) => {
  test.setTimeout(120_000);
  await preparar(page);
  await sembrarProgreso(page, hechos(4));
  await page.goto("/");
  await abrirNiveles(page);
  await expect(page.locator("#nivel-5 ~ .desbloquea")).toHaveText("Desbloquea: Misiones diarias");
  await jugarNivel(page, 5);
  for (let i = 0; i < 40 && (await juego(page).getAttribute("data-estado")) === "jugando"; i++) await soltarSobreObjetivo(page);
  await expect(juego(page)).toHaveAttribute("data-victoria", "true");
  await expect(page.locator("#fin-logro")).toHaveText("Nuevo: Misiones diarias");
  await irAlInicio(page);
  await abrirNiveles(page);
  await expect(page.locator("#nivel-5 ~ .desbloquea")).toHaveCount(0);
});
