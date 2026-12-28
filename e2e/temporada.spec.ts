// 5.2 de la sexta versión: la temporada de invierno, en Misiones.
import { expect, test, type Page } from "@playwright/test";
import { abrirMisiones, abrirRetos, acelerar, conTactil, esperarFinListo, esperarInicio, irAlInicio, juego, jugarHastaElFin, jugarLibre, leerV6, preparar, sembrarProgreso, sembrarV6 } from "./ayudas.ts";

const INVIERNO = "2026-12-20T12:00:00Z";
const lienzo = (page: Page) => page.locator("canvas[data-adorno]");

test("la primera partida del invierno da el copo: se pone desde el fin, se ve en la libre y se quita en Misiones (5.2)", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await sembrarProgreso(page, { version: 3 });
  const { errores } = await preparar(page, INVIERNO);
  await acelerar(page);
  await page.goto("/");
  await jugarLibre(page);
  await expect(lienzo(page)).toHaveAttribute("data-adorno", "");
  await jugarHastaElFin(page, conTactil(testInfo), { centradas: 1 });
  await expect(page.locator("#fin-desbloqueo-texto")).toHaveText("Nuevo adorno: Copo");
  await esperarFinListo(page);
  await page.locator("#boton-equipar-nuevo").click();
  await expect(page.locator("#fin-desbloqueo-texto")).toHaveText("Copo: en uso");
  await expect(lienzo(page)).toHaveAttribute("data-adorno", "adorno-copo");
  expect(await leerV6(page)).toMatchObject({ adornos: ["adorno-copo"], equipado: { adorno: "adorno-copo" }, temporada: { id: "invierno-2026", contadores: { partidas: 1 } } });

  await irAlInicio(page);
  await abrirMisiones(page);
  await expect(page.locator("#temporada-cuenta")).toHaveText("1/8");
  await expect(page.locator("#temporada-texto")).toHaveText("Juega y gana adornos para tu torre, hasta el 28 de febrero.");
  const copo = page.getByRole("button", { name: "Copo: Termina 1 partida. En uso" });
  await expect(copo).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Quitar Copo" }).click();
  await expect(lienzo(page)).toHaveAttribute("data-adorno", "");
  expect((await leerV6(page))!.equipado.adorno).toBe("");
  // Tocar otro enseña cómo se gana y lo que se lleva, sin perder el foco.
  const muneco = page.locator('#adornos [data-adorno="adorno-muneco"]');
  await muneco.click();
  await expect(muneco).toBeFocused();
  await expect(page.locator("#adorno-texto")).toHaveText("Coloca 600 piezas");
  await expect(page.locator("#adorno-progreso .lleva")).toHaveText(/^\d+\/600$/);
  await expect(page.locator("#adorno-usar")).toBeHidden();
  expect(errores).toEqual([]);
});

test("el adorno no sale en los retos ni en la semana; fuera de temporada se sigue usando y se dice cuándo vuelve (5.2)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await sembrarProgreso(page, { version: 3 });
  await sembrarV6(page, { adornos: ["adorno-pino"], equipado: { gancho: "gancho-clasico", estela: "estela-ninguna", adorno: "adorno-pino" }, temporada: { id: "invierno-2025", contadores: { partidas: 5, piezas: 90, perfectos: 0, retos: 0, cofres: 3, altura: 0 } } });
  await preparar(page);
  await page.goto("/");
  await esperarInicio(page);
  await expect(lienzo(page)).toHaveAttribute("data-adorno", "adorno-pino");
  await abrirMisiones(page);
  await expect(page.locator("#temporada-texto")).toHaveText("Vuelve en diciembre");
  await expect(page.getByRole("button", { name: "Quitar Pino" })).toBeVisible();
  await page.locator('#adornos [data-adorno="adorno-copo"]').click();
  await expect(page.locator("#adorno-texto")).toHaveText("Termina 1 partida");
  await expect(page.locator("#adorno-progreso")).toBeHidden();
  await page.keyboard.press("Escape");
  await abrirRetos(page);
  await page.getByRole("button", { name: "Jugar la regla de la semana" }).click();
  await expect(juego(page)).toHaveAttribute("data-modo", "semana");
  await expect(lienzo(page)).toHaveAttribute("data-adorno", "");
});

test("fuera de temporada y sin ningún adorno, no se enseñan", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await preparar(page);
  await page.goto("/");
  await abrirMisiones(page);
  await expect(page.locator("#misiones-hoy")).toBeVisible();
  await expect(page.locator("#temporada")).toBeHidden();
});
