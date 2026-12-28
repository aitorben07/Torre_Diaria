// La historia de la caja turquesa y sus amigas (séptima versión): antes de la
// primera partida, al abrirse cada mundo y al pasar el último nivel; se salta
// con un toque, con «Saltar» o con Escape, y se vuelve a ver desde el mapa.
import { expect, test, type Page } from "@playwright/test";
import { abrirAjustes, abrirNiveles, conTactil, esperarFinListo, esperarInicio, esperarLibre, juego, jugarHastaElFin, jugarNivel, leerV7, preparar, sembrarProgreso, sembrarV6, sembrarV7, tocar } from "./ayudas.ts";

const conNiveles = (hasta: number, estrellas = 3) => ({ niveles: Object.fromEntries(Array.from({ length: hasta }, (_, i) => [i + 1, estrellas])) });

async function enEscena(page: Page, escena: string): Promise<void> {
  await expect(juego(page)).toHaveAttribute("data-estado", "historia", { timeout: 15_000 });
  await expect(page.locator("#historia")).toHaveAttribute("data-escena", escena);
  await expect(page.locator("#historia-planos canvas").first()).toBeVisible();
}

test("la primera partida empieza con la historia, con su música; al acabarla sola, sigue el juego y no se repite", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Dura 35 s: basta con escritorio (R17)");
  test.setTimeout(90_000);
  await sembrarV7(page, { escenas: [], rescatadas: [] });
  const vigilancia = await preparar(page);
  await page.goto("/");
  await esperarInicio(page);
  await page.getByRole("button", { name: "Jugar", exact: true }).click();
  // El telón se cierra sobre el juego antes de que empiece.
  await expect(page.locator("#telon")).toBeVisible();
  await enEscena(page, "puerto");
  await expect(page.locator("#telon")).toBeHidden();
  await expect(juego(page)).toHaveAttribute("data-musica", /^historia-puerto/);
  await expect(page.locator("#historia-saltar")).toBeVisible();
  // Pasa por varias viñetas y termina sola.
  await expect(page.locator("#historia")).toHaveAttribute("data-plano", "1", { timeout: 15_000 });
  await expect(juego(page)).toHaveAttribute("data-estado", "jugando", { timeout: 45_000 });
  await expect(juego(page)).toHaveAttribute("data-musica", /^puerto/);
  expect((await leerV7(page))!.escenas).toEqual(["puerto"]);

  await page.reload();
  await esperarInicio(page);
  await page.getByRole("button", { name: "Jugar", exact: true }).click();
  await esperarLibre(page);
  expect(vigilancia.errores).toEqual([]);
  expect(vigilancia.ajenas).toEqual([]);
});

test("un toque en cualquier sitio la salta, y también cuenta como vista", async ({ page }, testInfo) => {
  await sembrarV7(page, { escenas: [], rescatadas: [] });
  await preparar(page);
  await page.goto("/");
  await esperarInicio(page);
  await page.getByRole("button", { name: "Jugar", exact: true }).click();
  await enEscena(page, "puerto");
  // El toque que la abrió no cuenta: hay una espera corta.
  await page.waitForTimeout(900);
  if (conTactil(testInfo)) await page.touchscreen.tap(150, 300);
  else await page.mouse.click(150, 300);
  await esperarLibre(page);
  expect((await leerV7(page))!.escenas).toEqual(["puerto"]);
  // Saltarla no ha soltado ninguna pieza.
  await expect(juego(page)).toHaveAttribute("data-fase", "apuntando");
  await tocar(page, conTactil(testInfo));
});

test("al abrirse un mundo: la puerta, su escena y la bajada por sus niveles, una sola vez; el nombre del mundo la repite", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Basta con escritorio (R17)");
  test.setTimeout(60_000);
  await sembrarV6(page, {});
  await sembrarV7(page, { escenas: ["puerto"], rescatadas: [] });
  await sembrarProgreso(page, conNiveles(10, 2));
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await expect(page.locator(".apertura .cartel")).toHaveText(/^\d+\/15$/);
  await enEscena(page, "ciudad");
  await page.locator("#historia-saltar").click();
  await expect(juego(page)).toHaveAttribute("data-estado", "niveles");
  await expect(page.locator("#niveles")).toHaveAttribute("data-marcha", "");
  await expect(page.locator("#niveles")).not.toHaveAttribute("data-marcha", "", { timeout: 6_000 });
  await expect(page.locator("#nivel-11")).toBeInViewport();
  expect((await leerV7(page))!.escenas).toEqual(["puerto", "ciudad"]);

  // Otra vez en el mapa, ni apertura ni escena.
  await page.getByRole("button", { name: "Volver" }).click();
  await abrirNiveles(page);
  await expect(page.locator(".apertura")).toHaveCount(0);
  await expect(page.locator("#niveles")).not.toHaveAttribute("data-marcha", "");

  await page.locator(".mapa-tramo.ciudad .nombre-tramo").click();
  await enEscena(page, "ciudad");
  await page.keyboard.press("Escape");
  await expect(juego(page)).toHaveAttribute("data-estado", "niveles");
  await expect(page.locator(".mapa-tramo.ciudad .nombre-tramo")).toBeFocused();
});

test("un toque corta la apertura del mundo y va a la escena, y otro corta la bajada", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Basta con escritorio (R17)");
  await sembrarV6(page, {});
  await sembrarV7(page, { escenas: ["puerto"], rescatadas: [] });
  await sembrarProgreso(page, conNiveles(10, 2));
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await expect(page.locator(".apertura .cartel")).toHaveCount(1);
  await page.locator("#mapa").click({ position: { x: 20, y: 300 } });
  await enEscena(page, "ciudad");
  await page.keyboard.press("Escape");
  await expect(page.locator("#niveles")).toHaveAttribute("data-marcha", "");
  await page.keyboard.press("Escape");
  await expect(page.locator("#niveles")).not.toHaveAttribute("data-marcha", "");
  // Escape ha cortado la bajada, no ha cerrado el mapa.
  await expect(juego(page)).toHaveAttribute("data-estado", "niveles");
  await expect(page.locator("#nivel-11")).toBeInViewport();
});

test("con movimiento reducido, la escena va por viñetas quietas y el mapa no se mueve solo", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Basta con escritorio (R17)");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await sembrarV6(page, {});
  await sembrarV7(page, { escenas: ["puerto"], rescatadas: [] });
  await sembrarProgreso(page, conNiveles(10, 2));
  await preparar(page);
  await page.goto("/");
  await page.getByRole("button", { name: /^Niveles/ }).click();
  await enEscena(page, "ciudad");
  await expect(page.locator(".apertura")).toHaveCount(0);
  await page.waitForTimeout(1000);
  const foto = () => page.evaluate(() => [...document.querySelectorAll<HTMLCanvasElement>("#historia-planos canvas")].map((c) => c.toDataURL()).join());
  const primera = await foto();
  await page.waitForTimeout(600);
  expect(primera.length).toBeGreaterThan(1000);
  expect(await foto()).toBe(primera);
  await page.locator("#historia-saltar").click();
  await expect(juego(page)).toHaveAttribute("data-estado", "niveles");
  await expect(page.locator("#niveles")).not.toHaveAttribute("data-marcha", "");
  await expect(page.locator("#nivel-11")).toBeInViewport();
});

test("con el último nivel pasado, el mapa cuenta el final una vez", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Basta con escritorio (R17)");
  await sembrarV6(page, { mundos: ["ciudad", "nubes", "glaciar"] });
  await sembrarV7(page, { escenas: ["puerto", "ciudad", "nubes", "glaciar"], rescatadas: [] });
  await sembrarProgreso(page, conNiveles(55));
  await preparar(page);
  await page.goto("/");
  await page.getByRole("button", { name: /^Niveles/ }).click();
  await enEscena(page, "final");
  await page.locator("#historia-saltar").click();
  await expect(juego(page)).toHaveAttribute("data-estado", "niveles");
  await page.getByRole("button", { name: "Volver" }).click();
  await abrirNiveles(page);
  await page.waitForTimeout(300);
  await expect(juego(page)).toHaveAttribute("data-estado", "niveles");
  // Desde «Continuará» se ve otra vez.
  await page.locator("#mapa").evaluate((mapa) => mapa.scrollTo(0, 0));
  await page.getByRole("button", { name: "Continuará: ver el final otra vez" }).click();
  await enEscena(page, "final");
  await page.keyboard.press("Escape");
  await expect(page.locator("#mapa-continuara")).toBeFocused();
});

test("si se sale del mapa a mitad de la apertura, sale entera la próxima vez; y Escape sirve en la pantalla nueva", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Basta con escritorio (R17)");
  await sembrarV6(page, {});
  await sembrarV7(page, { escenas: ["puerto"], rescatadas: [] });
  await sembrarProgreso(page, conNiveles(10, 2));
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await expect(page.locator(".apertura .cartel")).toHaveCount(1);
  await page.getByRole("button", { name: "Volver" }).click();
  await expect(juego(page)).toHaveAttribute("data-estado", "inicio");
  await abrirNiveles(page);
  await expect(page.locator(".apertura .cartel")).toHaveCount(1);
  await enEscena(page, "ciudad");
});

test("arrastrar el mapa con el dedo corta la bajada", async ({ page }, testInfo) => {
  test.skip(!conTactil(testInfo), "Solo táctil");
  await sembrarV6(page, {});
  await sembrarV7(page, { escenas: ["puerto"], rescatadas: [] });
  await sembrarProgreso(page, conNiveles(10, 2));
  await preparar(page);
  await page.goto("/");
  await page.getByRole("button", { name: /^Niveles/ }).click();
  await enEscena(page, "ciudad");
  await page.locator("#historia-saltar").click();
  await expect(page.locator("#niveles")).toHaveAttribute("data-marcha", "");
  await page.locator("#mapa").dispatchEvent("touchmove");
  await expect(page.locator("#niveles")).not.toHaveAttribute("data-marcha", "", { timeout: 800 });
});

test("tras «Siguiente nivel», si se abre un mundo, la apertura acaba con la ventana del nivel abierta (C3)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Basta con escritorio (R17)");
  test.setTimeout(90_000);
  // Con 14 estrellas y el 10 pasado, las del nivel 1 abren la Ciudad.
  const estrellas = [0, 2, 2, 2, 2, 2, 1, 1, 1, 1];
  await sembrarV6(page, {});
  await sembrarV7(page, { escenas: ["puerto"], rescatadas: [] });
  await sembrarProgreso(page, { niveles: Object.fromEntries(estrellas.map((n, i) => [i + 1, n])) });
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await jugarNivel(page, 1);
  await jugarHastaElFin(page, false, { centradas: 10 });
  await esperarFinListo(page);
  await page.locator("#boton-otra-vez").click();
  await enEscena(page, "ciudad");
  await page.locator("#historia-saltar").click();
  await expect(page.locator("#ventana-nivel")).toBeVisible({ timeout: 10_000 });
  await expect(page.locator("#ficha-nivel-titulo")).toHaveText("Nivel 2");
});

test("en Ajustes, «Ver la historia» encadena las escenas ya vistas y vuelve a Ajustes; «Saltar» la corta entera (octava versión)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Dura 40 s: basta con escritorio (R17)");
  test.setTimeout(90_000);
  await sembrarV7(page, { escenas: ["puerto", "ciudad"], rescatadas: [] });
  await preparar(page);
  await page.goto("/");
  await abrirAjustes(page);
  await page.getByRole("button", { name: "Ver la historia" }).click();
  await enEscena(page, "puerto");
  await expect(page.locator("#historia")).toHaveAttribute("data-escena", "ciudad", { timeout: 45_000 });
  await page.waitForTimeout(900);
  await page.locator("#historia-saltar").click();
  await expect(juego(page)).toHaveAttribute("data-estado", "ajustes");
  await expect(page.locator("#ajustes-historia")).toBeFocused();
  expect((await leerV7(page))!.escenas).toEqual(["puerto", "ciudad"]);
});
