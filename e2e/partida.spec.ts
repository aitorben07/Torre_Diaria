// T10 y G3: partida completa de principio a fin y equivalencia con `jugar` en
// Node, en partida libre y en el reto de hoy, con las reglas actuales (vidas,
// perfectos con imán y combos).
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { BICHOS_LIBRE } from "../src/logica/bichos.ts";
import { jugar } from "../src/logica/simulacion.ts";
import { PASO_MS } from "../src/juego/bucle.ts";
import { abrirNiveles, abrirRetos, conTactil, datosFin, DIA, empezarHoy, esperarFinListo, irAlInicio, juego, jugarHastaElFin, jugarLibre, jugarNivel, nivelesHasta, pausar, preparar, SEMILLA, sembrarProgreso } from "./ayudas.ts";

/**
 * Segundos de juego de la partida, por sus pasos (60 por segundo). Se mide así
 * y no con el reloj de la prueba: con el equipo cargado la partida va más lenta
 * (como mucho 5 pasos por fotograma) y una de 50 s de juego tardaba 67 s.
 */
async function segundosDeJuego(page: Page): Promise<number> {
  return (Number(await juego(page).getAttribute("data-pasos")) * PASO_MS) / 1000;
}

test("partida completa del reto de hoy tocando cada pieza en cuanto aparece", async ({ page, context }, testInfo) => {
  test.setTimeout(90_000);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const vigilancia = await preparar(page);
  await page.goto("/");
  await empezarHoy(page);
  // Con toques de verdad (tap o clic), no soltados dentro de la página.
  await jugarHastaElFin(page, conTactil(testInfo), { real: true });
  const fin = await datosFin(page);
  expect(await segundosDeJuego(page)).toBeLessThan(60);
  expect(fin.semilla).toBe(SEMILLA);
  // Piezas en el extremo: cada una cae y cuesta una vida; con tres, fin.
  expect(fin.toques.length).toBeGreaterThanOrEqual(3);

  // «Compartir» ignora los primeros 700 ms del fin; sin navigator.share, copia el texto (C12).
  await esperarFinListo(page);
  await page.getByRole("button", { name: "Compartir" }).click();
  await expect(page.locator("#mensaje")).toHaveText("Copiado");
  const tarjeta = await page.evaluate(() => navigator.clipboard.readText());
  expect(tarjeta).toContain(`Torre Diaria #${DIA}`);

  expect(vigilancia.errores).toEqual([]);
  expect(vigilancia.ajenas).toEqual([]);
});

/** Juega 4 piezas sobre el objetivo y el resto en el extremo, y compara con `jugar` en Node. */
async function compararConNode(page: Page, testInfo: TestInfo, modo: "libre" | "reto"): Promise<void> {
  await jugarHastaElFin(page, conTactil(testInfo), { centradas: 4 });
  const fin = await datosFin(page);
  expect(await segundosDeJuego(page)).toBeLessThan(60);
  expect(fin.opciones).toEqual({ vidas: 3, modo, ...(modo === "libre" && { bichos: BICHOS_LIBRE }) });
  // Sin barra de objetos todavía (I3), la lista de ayudas va vacía, pero ya se repite con ella (I1, R3).
  expect(fin.ayudas).toEqual([]);

  const enNode = jugar(fin.semilla, fin.toques, { ...fin.opciones, ayudas: fin.ayudas });
  expect(enNode.terminada).toBe(true);
  expect(enNode.puntos).toBe(fin.puntos);
  // La altura se compara con tolerancia: Chrome y Node usan versiones de V8
  // con seno y coseno distintos y a veces difieren en el último decimal (README).
  expect(enNode.altura).toBeCloseTo(fin.altura, 9);
  testInfo.annotations.push({
    type: "altura",
    description: enNode.altura === fin.altura ? "idéntica en Node" : `Node ${enNode.altura} / pantalla ${fin.altura}`,
  });
  expect(enNode.piezas, `toques ${JSON.stringify(fin.toques)}`).toBeGreaterThanOrEqual(3);
  expect(enNode.formas).toHaveLength(enNode.piezas);
}

test("tocando sobre el objetivo, el reto de hoy en pantalla equivale a jugar() en Node", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  const vigilancia = await preparar(page);
  await page.goto("/");
  await empezarHoy(page);
  await compararConNode(page, testInfo, "reto");
  expect(vigilancia.errores).toEqual([]);
  expect(vigilancia.ajenas).toEqual([]);
});

test("tocando sobre el objetivo, la partida libre con una pausa en medio equivale a jugar() en Node (R3, E3)", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  const vigilancia = await preparar(page);
  await page.goto("/");
  await jugarLibre(page);
  // Una pausa a mitad del vaivén de la primera pieza: la pieza se queda quieta y sigue al volver.
  await expect.poll(async () => Number(await page.locator("#juego").getAttribute("data-pasos"))).toBeGreaterThan(20);
  await pausar(page);
  await page.getByRole("button", { name: "Seguir" }).click();
  await expect(page.locator("#juego")).toHaveAttribute("data-estado", "jugando");
  await compararConNode(page, testInfo, "libre");
  expect(await page.locator("#juego").getAttribute("data-semilla")).toMatch(/^libre-[0-9a-z]+$/);
  expect(vigilancia.errores).toEqual([]);
  expect(vigilancia.ajenas).toEqual([]);
});

/** Con Madera y la Ciudad puestas, y todo lo de los niveles 1 a 25 abierto. */
const CON_VENTAJAS = { version: 3, niveles: nivelesHasta(25), racha: { actual: 0, mejor: 7, ultimoDia: 0, congeladores: 0 }, catalogo: { comprados: ["madera"], equipado: { tema: "madera", escenario: "ciudad" } } };
const VENTAJAS = { rozamiento: 0.8, viento: 0.85 };

test("la libre lleva las ventajas de lo equipado y se repite en Node con sus opciones (D3)", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await sembrarProgreso(page, CON_VENTAJAS);
  const vigilancia = await preparar(page);
  await page.goto("/");
  await jugarLibre(page);
  await jugarHastaElFin(page, conTactil(testInfo), { centradas: 4 });
  const fin = await datosFin(page);
  expect(fin.opciones).toEqual({ vidas: 3, modo: "libre", bichos: BICHOS_LIBRE, guardar: true, ventajas: VENTAJAS });
  const enNode = jugar(fin.semilla, fin.toques, { ...fin.opciones, ayudas: fin.ayudas });
  expect(enNode.puntos).toBe(fin.puntos);
  expect(enNode.altura).toBeCloseTo(fin.altura, 9);
  expect(vigilancia.errores).toEqual([]);
});

test("los niveles llevan las ventajas; el reto de hoy, su repetición y el experto, nunca (D3)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo opciones de la partida: basta con escritorio (R17)");
  test.setTimeout(120_000);
  await sembrarProgreso(page, CON_VENTAJAS);
  await preparar(page);
  const opciones = async () => JSON.parse((await juego(page).getAttribute("data-opciones"))!) as Record<string, unknown>;
  await page.goto("/");
  await abrirNiveles(page);
  await jugarNivel(page, 11);
  expect(await opciones()).toMatchObject({ modo: "nivel", ventajas: VENTAJAS });

  await page.goto("/");
  await empezarHoy(page);
  expect(await opciones()).toEqual({ vidas: 3, modo: "reto" });
  await jugarHastaElFin(page, false);
  await esperarFinListo(page);
  await irAlInicio(page);
  await abrirRetos(page);
  await page.locator("#hoy-repetir").click();
  await expect(juego(page)).toHaveAttribute("data-modo", "repeticion");
  expect(await opciones()).toEqual({ vidas: 3, modo: "reto" });

  await page.goto("/");
  await abrirRetos(page);
  await page.getByRole("button", { name: "Jugar el reto experto" }).click();
  await expect(juego(page)).toHaveAttribute("data-modo", "experto");
  expect(await opciones()).not.toHaveProperty("ventajas");
});

test("con 30 piezas, el Puerto paga 3 monedas más en la libre, y el fin las enseña ya sumadas (J12)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo monedas: basta con escritorio (R17)");
  // 32 piezas: hasta 1,4 min con el equipo cargado.
  test.setTimeout(240_000);
  await preparar(page);
  await page.goto("/");
  await jugarLibre(page);
  await jugarHastaElFin(page, false, { centradas: 32 });
  const fin = await datosFin(page);
  expect(fin.opciones).toEqual({ vidas: 3, modo: "libre", bichos: BICHOS_LIBRE });
  const enNode = jugar(fin.semilla, fin.toques, { ...fin.opciones, ayudas: fin.ayudas });
  expect(enNode.piezas).toBeGreaterThanOrEqual(30);
  expect(Number(await juego(page).getAttribute("data-ganadas"))).toBe(enNode.monedas + 3);
});
