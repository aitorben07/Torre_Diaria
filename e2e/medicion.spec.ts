// Medición anónima (quinta versión, H). La web que se publica no la lleva: con
// ella (`dist/`) no hay interruptor ni petición. Lo demás se prueba con una
// compilación aparte que la enciende (`dist-medicion/`, puerto 4331) y la ruta
// interceptada: `astro preview` no tiene servidor.
import { expect, test, type Page } from "@playwright/test";
import { abrirAjustes, abrirNiveles, conTactil, DIA, esperarFinListo, esperarInicio, irAlInicio, juego, jugarHastaElFin, jugarLibre, jugarNivel, leerV5, preparar, sembrarProgreso, sembrarV5 } from "./ayudas.ts";

const CON_MEDICION = "http://localhost:4331/";
const PRIVACIDAD = "Todo se guarda solo en este navegador. No hay cuentas, ni cookies de terceros, ni anuncios.";

test.beforeEach(({}, testInfo) => {
  test.skip(conTactil(testInfo), "No depende de la pantalla: basta con escritorio (R17)");
});

type Pedida = { metodo: string; cuerpo: unknown };

/** Recoge lo que se envía a `/api/medida` y responde con `como`. */
async function interceptar(page: Page, como: 204 | 500 | "cortada" | "muda" = 204): Promise<Pedida[]> {
  const pedidas: Pedida[] = [];
  await page.route("**/api/medida", async (ruta) => {
    pedidas.push({ metodo: ruta.request().method(), cuerpo: ruta.request().postDataJSON() });
    if (como === "cortada") await ruta.abort();
    else if (como !== "muda") await ruta.fulfill({ status: como });
  });
  return pedidas;
}

/** Alguien que juega desde hace 5 días, con los niveles 1 y 2 completados. */
async function sembrarJugador(page: Page, medicion: boolean): Promise<void> {
  await sembrarProgreso(page, { version: 3, niveles: { 1: 1, 2: 1 }, estadisticas: { piezas: 90, perfectos: 9, comboMax: 3, alturaMax: 9, partidas: 6 } });
  await sembrarV5(page, { primerDia: DIA - 5, ajustes: { medicion }, medida: { ultimoDia: DIA - 1, fallos: 2 } });
}

/** «Otra vez» desde el fin: otra partida libre. */
async function otraVez(page: Page): Promise<void> {
  await esperarFinListo(page);
  await page.locator("#boton-otra-vez").click();
  await expect(juego(page)).toHaveAttribute("data-estado", "jugando");
}

test("en la web que se publica no hay interruptor ni petición, aunque el permiso esté guardado, y la privacidad dice lo de siempre (H4)", async ({ page }) => {
  const vigilancia = await preparar(page);
  const pedidas = await interceptar(page);
  await sembrarJugador(page, true);
  await page.goto("/");
  await abrirAjustes(page);
  await expect(page.locator("#ajuste-medicion")).toHaveCount(0);
  await expect(page.locator("#ajustes")).not.toContainText("Estadísticas");
  await page.locator("#boton-creditos").click();
  await expect(page.locator("#creditos")).toContainText(PRIVACIDAD);
  await page.locator("#cerrar-ajustes").click();
  await jugarLibre(page);
  await jugarHastaElFin(page, false);
  await otraVez(page);
  expect(pedidas).toEqual([]);
  expect(vigilancia.errores).toEqual([]);
});

test("apagada por defecto: sin encenderla no sale nada; encendida, una petición al día con solo v, vida, nivel y fallos (H1, H4)", async ({ page }) => {
  test.setTimeout(120_000);
  await preparar(page);
  const pedidas = await interceptar(page);
  await sembrarJugador(page, false);
  await page.goto(CON_MEDICION);
  await jugarLibre(page);
  await jugarHastaElFin(page, false);
  await irAlInicio(page);
  expect(pedidas).toEqual([]);
  await abrirAjustes(page);
  const interruptor = page.getByRole("switch", { name: "Estadísticas anónimas" });
  await expect(interruptor).toHaveAttribute("aria-checked", "false");
  await interruptor.click();
  await expect(interruptor).toHaveAttribute("aria-checked", "true");
  await page.locator("#boton-creditos").click();
  await expect(page.locator("#creditos")).toContainText("Solo si enciendes «Estadísticas anónimas»");
  await expect(page.locator("#creditos")).not.toContainText(PRIVACIDAD);
  // Encenderla no envía nada: se envía al empezar una partida.
  expect(pedidas).toEqual([]);
  await page.locator("#cerrar-ajustes").click();
  await jugarLibre(page);
  await expect.poll(() => pedidas.length).toBe(1);
  // Las derrotas de antes del permiso no cuentan.
  expect(pedidas[0]).toEqual({ metodo: "POST", cuerpo: { v: 1, vida: 5, nivel: 3, fallos: 0 } });
  await jugarHastaElFin(page, false);
  await otraVez(page);
  await page.goto(CON_MEDICION);
  await jugarLibre(page);
  expect(pedidas).toHaveLength(1);
  expect((await leerV5(page))!.medida).toEqual({ ultimoDia: DIA, fallos: 0 });
});

test("las derrotas en el nivel pendiente se envían al día siguiente; al apagarla, nada (H1, H4)", async ({ page }) => {
  test.setTimeout(120_000);
  await preparar(page);
  const pedidas = await interceptar(page);
  await sembrarJugador(page, true);
  await page.goto(CON_MEDICION);
  await abrirNiveles(page);
  await jugarNivel(page, 3);
  await expect.poll(() => pedidas.map((p) => p.cuerpo)).toEqual([{ v: 1, vida: 5, nivel: 3, fallos: 2 }]);
  await jugarHastaElFin(page, false);
  await expect(juego(page)).toHaveAttribute("data-victoria", "false");
  expect((await leerV5(page))!.medida).toEqual({ ultimoDia: DIA, fallos: 1 });
  // El día siguiente.
  await page.clock.setFixedTime(new Date("2026-11-21T09:00:00Z"));
  await irAlInicio(page);
  await jugarLibre(page);
  await expect.poll(() => pedidas.map((p) => p.cuerpo)).toEqual([
    { v: 1, vida: 5, nivel: 3, fallos: 2 },
    { v: 1, vida: 6, nivel: 3, fallos: 1 },
  ]);
  await page.locator("#boton-pausa").click();
  await page.locator("#pausa-ajustes").click();
  await page.locator("#ajuste-medicion").click();
  await expect(page.locator("#ajuste-medicion")).toHaveAttribute("aria-checked", "false");
  await page.clock.setFixedTime(new Date("2026-11-22T09:00:00Z"));
  await page.reload();
  await jugarLibre(page);
  await jugarHastaElFin(page, false);
  expect(pedidas).toHaveLength(2);
});

for (const como of [500, "cortada", "muda"] as const) {
  const nombre = { 500: "con un error 500", cortada: "sin red", muda: "sin respuesta" }[como];
  test(`${nombre} se juega igual, sin errores del código y sin reintentos (H1)`, async ({ page }) => {
    const vigilancia = await preparar(page);
    const pedidas = await interceptar(page, como);
    await sembrarJugador(page, true);
    await page.goto(CON_MEDICION);
    await esperarInicio(page);
    await jugarLibre(page);
    await expect.poll(() => pedidas.length).toBe(1);
    await jugarHastaElFin(page, false);
    await otraVez(page);
    expect(pedidas).toHaveLength(1);
    // El navegador anota por su cuenta la respuesta fallida; el código, nada.
    expect(vigilancia.errores.filter((e) => !e.startsWith("Failed to load resource"))).toEqual([]);
  });
}
