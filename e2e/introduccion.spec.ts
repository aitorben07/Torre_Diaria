// C24-C26: tutorial de la primera partida, avisos de cada novedad y volver a
// verlos desde Ajustes. Estas pruebas empiezan sin los avisos sembrados
// (`introduccion: true`) o con los suyos propios.
import { expect, test, type Page } from "@playwright/test";
import { abrirAjustes, CLAVE_PROGRESO, conTactil, DIA, esperarInicio, esperarLibre, juego, leerProgreso, pausar, preparar, pulsarEnSeguir, sembrarProgreso, soltarEnExtremo } from "./ayudas.ts";

const vistos = async (page: Page) => (await leerProgreso(page))?.vistos ?? [];

/** El tutorial a la vista, en la pantalla `paso`. */
async function enTutorial(page: Page, paso: number): Promise<void> {
  // En un navegador nuevo, antes va la historia (séptima versión).
  await expect(juego(page)).toHaveAttribute("data-estado", /^(historia|tutorial)$/);
  if ((await juego(page).getAttribute("data-estado")) === "historia") await page.locator("#historia-saltar").click();
  await expect(juego(page)).toHaveAttribute("data-estado", "tutorial");
  await expect(page.locator("#tutorial")).toHaveAttribute("data-paso", String(paso));
  await expect(page.locator(`#tutorial .tutorial-paso[data-paso="${paso}"]`)).toBeVisible();
  await expect(page.locator("#tutorial .tutorial-paso:visible")).toHaveCount(1);
}

test("en un navegador nuevo, «Jugar» enseña las 3 pantallas del tutorial y «Jugar» en la última empieza la libre; al recargar ya no sale (C24)", async ({ page }) => {
  const vigilancia = await preparar(page, undefined, { introduccion: true });
  await page.goto("/");
  await esperarInicio(page);
  await page.getByRole("button", { name: "Jugar", exact: true }).click();
  await enTutorial(page, 1);
  await expect(page.locator("#tutorial-cuenta")).toHaveText("1 de 3");
  await page.locator("#tutorial-siguiente").click();
  await enTutorial(page, 2);
  await page.locator("#tutorial-siguiente").click();
  await enTutorial(page, 3);
  await expect(page.locator("#tutorial-siguiente")).toHaveText("Jugar");
  await page.locator("#tutorial-siguiente").click();
  await esperarLibre(page);
  expect(await vistos(page)).toContain("tutorial");

  await page.reload();
  await esperarInicio(page);
  await page.getByRole("button", { name: "Jugar", exact: true }).click();
  await esperarLibre(page);
  expect(vigilancia.errores).toEqual([]);
});

test("«Saltar» en la primera pantalla empieza la partida y marca el tutorial; Escape hace lo mismo (C24)", async ({ page }, testInfo) => {
  await preparar(page, undefined, { introduccion: true });
  await page.goto("/");
  await esperarInicio(page);
  await page.getByRole("button", { name: "Jugar", exact: true }).click();
  await enTutorial(page, 1);
  await page.getByRole("button", { name: "Saltar" }).click();
  await esperarLibre(page);
  expect(await vistos(page)).toContain("tutorial");

  test.skip(conTactil(testInfo), "Teclado: solo en escritorio");
  await page.evaluate((clave) => localStorage.removeItem(clave), CLAVE_PROGRESO);
  await page.reload();
  await esperarInicio(page);
  await page.getByRole("button", { name: "Jugar", exact: true }).click();
  await enTutorial(page, 1);
  // Espacio pasa a la siguiente y Escape salta.
  await page.keyboard.press("Space");
  await enTutorial(page, 2);
  await page.keyboard.press("Escape");
  await esperarLibre(page);
  expect(await vistos(page)).toContain("tutorial");
});

test("con ?reto= de hoy, «Jugar el reto» enseña antes el tutorial; recargar a mitad no gasta el intento (C24)", async ({ page }) => {
  await preparar(page, undefined, { introduccion: true });
  await page.goto(`/?reto=${DIA}.5`);
  await page.getByRole("button", { name: "Jugar el reto" }).click();
  await enTutorial(page, 1);
  // Durante el tutorial la partida no corre.
  const pasos = await juego(page).getAttribute("data-pasos");
  await page.waitForTimeout(2000);
  expect(await juego(page).getAttribute("data-pasos")).toBe(pasos);
  await page.reload();
  expect((await leerProgreso(page))?.diarios?.[DIA]).toBeUndefined();
  await page.getByRole("button", { name: "Jugar el reto" }).click();
  await enTutorial(page, 1);
  await page.getByRole("button", { name: "Saltar" }).click();
  await expect(juego(page)).toHaveAttribute("data-estado", "jugando");
  await expect(juego(page)).toHaveAttribute("data-modo", "oficial");
});

test("en 320×568 y 1280×600 cada pantalla del tutorial cabe sin desplazamiento y sus botones miden 44 px o más (C24, R15)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Los tamaños los fija la prueba: basta con escritorio (I15)");
  await preparar(page, undefined, { introduccion: true });
  for (const [ancho, alto] of [
    [320, 568],
    [1280, 600],
  ] as const) {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto("/");
    await esperarInicio(page);
    await page.getByRole("button", { name: "Jugar", exact: true }).click();
    for (let paso = 1; paso <= 3; paso++) {
      await enTutorial(page, paso);
      const m = await page.locator("#tutorial").evaluate((el) => {
        const caja = el.getBoundingClientRect();
        const botones = [...el.querySelectorAll("button")].filter((b) => b.checkVisibility()).map((b) => b.getBoundingClientRect());
        return { desborda: el.scrollHeight - el.clientHeight, abajo: caja.bottom, ancho: document.documentElement.scrollWidth, botones: botones.map((b) => Math.min(b.width, b.height)) };
      });
      const caso = `${ancho}×${alto}, pantalla ${paso}`;
      expect(m.desborda, caso).toBeLessThanOrEqual(1);
      expect(m.abajo, caso).toBeLessThanOrEqual(alto);
      expect(m.ancho, caso).toBeLessThanOrEqual(ancho);
      for (const lado of m.botones) expect(lado, caso).toBeGreaterThanOrEqual(44);
      if (paso < 3) await page.locator("#tutorial-siguiente").click();
    }
    // Se llega a los botones con Tab.
    await page.keyboard.press("Tab");
    await expect(page.locator("#tutorial button:focus")).toHaveCount(1);
    await page.evaluate((clave) => localStorage.removeItem(clave), CLAVE_PROGRESO);
  }
});

test("un jugador de la v3 (tutorialVisto) no ve el tutorial (C23, C24)", async ({ page }) => {
  await preparar(page, undefined, { introduccion: true });
  await sembrarProgreso(page, { version: 3, ajustes: { sonido: true, vibracion: true, tutorialVisto: true, musica: true }, vistos: ["dorada"] });
  await page.goto("/");
  await esperarInicio(page);
  await page.getByRole("button", { name: "Jugar", exact: true }).click();
  await esperarLibre(page);
});

test("la primera vez que sale el reloj en la barra hay un aviso de 3 s que no para la partida ni recoge toques; al recargar no vuelve (C25)", async ({ page }) => {
  await preparar(page, undefined, { introduccion: true });
  await sembrarProgreso(page, { version: 3, vistos: ["tutorial"], estadisticas: { piezas: 0, perfectos: 0, comboMax: 0, alturaMax: 0, partidas: 3 }, objetos: { reloj: 1, cemento: 0, corazon: 0, desbloqueados: ["reloj"] } });
  await page.goto("/");
  await esperarInicio(page);
  await page.getByRole("button", { name: "Jugar", exact: true }).click();
  await esperarLibre(page);
  const aviso = page.locator("#aviso-especial");
  await expect(aviso).toBeVisible();
  await expect(aviso).toHaveAttribute("data-aviso", "objeto-reloj");
  await expect(aviso).toContainText("Reloj de arena");
  expect(await aviso.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
  const antes = Number(await juego(page).getAttribute("data-pasos"));
  await expect.poll(async () => Number(await juego(page).getAttribute("data-pasos"))).toBeGreaterThan(antes);
  expect(await vistos(page)).toContain("objeto-reloj");
  await expect(aviso).toBeHidden({ timeout: 6000 });

  await page.reload();
  await esperarInicio(page);
  await page.getByRole("button", { name: "Jugar", exact: true }).click();
  await esperarLibre(page);
  await page.waitForTimeout(500);
  await expect(aviso).toBeHidden();
});

test("con el reloj y el cemento sin avisar, el aviso del cemento espera a que se oculte el del reloj y no lo pisa (C25, C26)", async ({ page }) => {
  test.setTimeout(60_000);
  await preparar(page, undefined, { introduccion: true });
  // Cada cambio de #aviso-especial, desde que existe: qué aviso, si se ve y cuándo.
  await page.addInitScript(() => {
    const registro: { aviso: string; hidden: boolean; t: number }[] = [];
    (window as unknown as { registroAvisos: typeof registro }).registroAvisos = registro;
    document.addEventListener("DOMContentLoaded", () => {
      const el = document.getElementById("aviso-especial") as HTMLElement;
      new MutationObserver(() => registro.push({ aviso: el.dataset.aviso ?? "", hidden: el.hidden === true, t: performance.now() })).observe(el, { attributes: true, childList: true });
    });
  });
  // Como tras «Volver a ver los avisos» con los dos objetos desbloqueados.
  await sembrarProgreso(page, { version: 3, vistos: ["tutorial"], estadisticas: { piezas: 0, perfectos: 0, comboMax: 0, alturaMax: 0, partidas: 5 }, objetos: { reloj: 1, cemento: 1, corazon: 0, desbloqueados: ["reloj", "cemento"] } });
  await page.goto("/");
  await esperarInicio(page);
  await page.getByRole("button", { name: "Jugar", exact: true }).click();
  await esperarLibre(page);
  const aviso = page.locator("#aviso-especial");
  await expect(aviso).toHaveAttribute("data-aviso", "objeto-reloj");
  await expect(aviso).toBeVisible();
  // Con el del reloj a la vista, el del cemento aún no se ha marcado visto.
  const conReloj = await vistos(page);
  expect(conReloj).toContain("objeto-reloj");
  if (await aviso.evaluate((el: HTMLElement) => !el.hidden && el.dataset.aviso === "objeto-reloj")) expect(conReloj).not.toContain("objeto-cemento");
  await expect(aviso).toHaveAttribute("data-aviso", "objeto-cemento", { timeout: 15_000 });
  await expect(aviso).toBeVisible();
  expect(await vistos(page)).toContain("objeto-cemento");
  const registro = await page.evaluate(() => (window as unknown as { registroAvisos: { aviso: string; hidden: boolean; t: number }[] }).registroAvisos);
  const reloj = registro.findIndex((r) => r.aviso === "objeto-reloj" && !r.hidden);
  const cemento = registro.findIndex((r) => r.aviso === "objeto-cemento" && !r.hidden);
  expect(reloj).toBeGreaterThanOrEqual(0);
  expect(cemento).toBeGreaterThan(reloj);
  // Entre uno y otro, el del reloj se ha ocultado, tras sus 3 s (los temporizadores solo se retrasan).
  expect(registro.slice(reloj, cemento).some((r) => r.hidden)).toBe(true);
  expect(registro[cemento]!.t - registro[reloj]!.t).toBeGreaterThanOrEqual(2900);
});

test("la primera vez que sale «¿Seguir?» explica el corazón, y la segunda ya no (C25)", async ({ page }) => {
  test.setTimeout(90_000);
  await preparar(page, undefined, { introduccion: true });
  await sembrarProgreso(page, { version: 3, vistos: ["tutorial"], monedas: 0, estadisticas: { piezas: 0, perfectos: 0, comboMax: 0, alturaMax: 0, partidas: 9 }, objetos: { reloj: 0, cemento: 0, corazon: 2, desbloqueados: ["reloj", "cemento", "corazon"] } });
  await page.goto("/");
  await esperarInicio(page);
  await page.getByRole("button", { name: "Jugar", exact: true }).click();
  await esperarLibre(page);
  for (let i = 0; i < 3; i++) {
    await page.waitForFunction(() => document.getElementById("juego")!.dataset.fase === "apuntando" || document.getElementById("juego")!.dataset.estado === "seguir");
    if ((await juego(page).getAttribute("data-estado")) === "seguir") break;
    await soltarEnExtremo(page);
  }
  await expect(juego(page)).toHaveAttribute("data-estado", "seguir");
  await expect(page.locator("#seguir-novedad")).toHaveText("Nuevo: con un corazón sigues con 1 vida");
  expect(await vistos(page)).toContain("objeto-corazon");
  await pulsarEnSeguir(page, page.locator("#seguir-no"));
  await expect(juego(page)).toHaveAttribute("data-estado", "fin");
  await page.reload();
  await esperarInicio(page);
  await page.getByRole("button", { name: "Jugar", exact: true }).click();
  await esperarLibre(page);
  for (let i = 0; i < 3; i++) {
    await page.waitForFunction(() => document.getElementById("juego")!.dataset.fase === "apuntando" || document.getElementById("juego")!.dataset.estado === "seguir");
    if ((await juego(page).getAttribute("data-estado")) === "seguir") break;
    await soltarEnExtremo(page);
  }
  await expect(juego(page)).toHaveAttribute("data-estado", "seguir");
  await expect(page.locator("#seguir-novedad")).toBeHidden();
});

test("Ajustes → «Cómo se juega» enseña las tres pantallas y vuelve a Ajustes sin pasar por una partida (C26)", async ({ page }) => {
  await preparar(page);
  await page.goto("/");
  await abrirAjustes(page);
  const estados: string[] = [];
  await page.exposeFunction("__estado", (estado: string) => estados.push(estado));
  await page.evaluate(() => {
    const el = document.getElementById("juego")!;
    new MutationObserver(() => (window as unknown as { __estado: (e: string) => void }).__estado(el.dataset.estado ?? "")).observe(el, { attributes: true, attributeFilter: ["data-estado"] });
  });
  await page.getByRole("button", { name: "Cómo se juega" }).click();
  for (let paso = 1; paso <= 3; paso++) {
    await enTutorial(page, paso);
    await page.locator("#tutorial-siguiente").click();
  }
  await expect(juego(page)).toHaveAttribute("data-estado", "ajustes");
  expect(estados).not.toContain("jugando");
});

test("«Volver a ver los avisos» olvida las novedades, no el tutorial ni el progreso (C26)", async ({ page }) => {
  await preparar(page);
  await sembrarProgreso(page, { version: 3, monedas: 120, niveles: { 1: 2 }, vistos: ["tutorial", "dorada", "objeto-reloj", "seccion-tienda", "seccion-retos"] });
  await page.goto("/");
  await abrirAjustes(page);
  await page.getByRole("button", { name: "Volver a ver los avisos" }).click();
  await expect(page.locator("#ajustes-avisos-mensaje")).toHaveText("Los avisos volverán a salir");
  const p = await leerProgreso(page);
  expect(p?.vistos).toEqual(["tutorial"]);
  expect(p?.monedas).toBe(120);
  expect(p?.niveles).toEqual({ 1: 2 });
});

test("en la pausa del reto oficial, Ajustes → «Cómo se juega» vuelve a la pausa con la partida igual (C26)", async ({ page }) => {
  await preparar(page);
  await page.goto("/");
  await esperarInicio(page);
  await page.getByRole("button", { name: /^Retos/ }).click();
  await page.getByRole("button", { name: "Jugar el reto de hoy" }).click();
  await expect(juego(page)).toHaveAttribute("data-modo", "oficial");
  await pausar(page);
  const pasos = await juego(page).getAttribute("data-pasos");
  await page.getByRole("button", { name: "Ajustes" }).click();
  await page.getByRole("button", { name: "Cómo se juega" }).click();
  await enTutorial(page, 1);
  await page.getByRole("button", { name: "Saltar" }).click();
  await expect(juego(page)).toHaveAttribute("data-estado", "ajustes");
  await page.keyboard.press("Escape");
  await expect(juego(page)).toHaveAttribute("data-estado", "pausa");
  expect(await juego(page).getAttribute("data-pasos")).toBe(pasos);
});
