// E1, E2 y E4 de la quinta versión: Retos con sus tres pestañas, misiones con su
// cofre y logros. La mayoría solo mira el DOM: basta con escritorio.
import { expect, test, type Page } from "@playwright/test";
import {
  abrirRetos,
  abrirTienda,
  acelerar,
  conTactil,
  DIA,
  esperarInicio,
  FECHA,
  irAlInicio,
  juego,
  jugarHastaElFin,
  jugarLibre,
  leerProgreso,
  leerV5,
  nivelesHasta,
  preparar,
  sembrarProgreso,
  sembrarV5,
} from "./ayudas.ts";

/** Día 16: termina 2 partidas, combo de 4 y 20 perfectos. A falta de una partida. */
const CASI = { dia: DIA, partidas: 1, piezas: 45, perfectos: 20, combo: 4, altura: 9, niveles: 0, cofre: false };
const desbloqueados = ["reloj", "cemento", "corazon"];
const jugado = { puntos: 600, piezas: 20, altura: 8, perfectos: 4, colocadas: "0-19", enSuDia: true, reglas: 4 };

const fila = (page: Page, texto: string) => page.locator("#misiones-lista li").filter({ hasText: texto });

test("Retos se abre en Hoy, con las misiones y el reto experto cerrados y su condición; las pestañas van con las flechas (E1)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  const { errores } = await preparar(page);
  await page.goto("/");
  await abrirRetos(page);
  const pestana = (nombre: string) => page.locator("#retos").getByRole("tab", { name: nombre });
  await expect(pestana("Hoy")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#misiones-bloqueo")).toHaveText("Completa el nivel 5");
  await expect(page.locator("#experto-bloqueo")).toHaveText("Completa el nivel 25");
  await expect(page.locator("#retos svg.candado:visible")).toHaveCount(3); // el tercero, el del próximo desbloqueo por racha
  await expect(page.locator("#misiones-lista")).toBeHidden();
  await expect(page.locator("#experto-jugar")).toBeHidden();
  await expect(page.locator("#calendario")).toBeHidden();

  await pestana("Hoy").focus();
  await page.keyboard.press("ArrowRight");
  await expect(pestana("Calendario")).toBeFocused();
  await expect(page.locator("#calendario")).toBeVisible();
  await expect(page.locator("#misiones")).toBeHidden();
  await page.keyboard.press("End");
  await expect(pestana("Logros")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#logros li")).toHaveCount(15);
  await expect(page.locator("#ficha")).toBeHidden();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#ficha")).toBeVisible();
  // Al cerrar y abrir, otra vez en Hoy.
  await pestana("Logros").click();
  await page.keyboard.press("Escape");
  await abrirRetos(page);
  await expect(pestana("Hoy")).toHaveAttribute("aria-selected", "true");
  expect(errores).toEqual([]);
});

test("acabar la partida que completa las tres misiones entrega el cofre, lo dice en el fin y quita el punto del inicio (E2)", async ({ page }, testInfo) => {
  await sembrarProgreso(page, { version: 3, monedas: 10, niveles: nivelesHasta(5), diarios: { [DIA]: jugado }, objetos: { reloj: 0, cemento: 2, corazon: 0, desbloqueados } });
  await sembrarV5(page, { misiones: CASI });
  const { errores } = await preparar(page);
  await acelerar(page);
  await page.goto("/");
  await esperarInicio(page);
  // El reto de hoy está jugado, pero quedan misiones.
  await expect(page.locator("#tarjeta-reto .punto")).toBeVisible();
  await expect(page.locator("#tarjeta-reto")).toHaveAccessibleName(/Quedan misiones$/);
  await abrirRetos(page);
  await expect(fila(page, "Termina 2 partidas").locator(".lleva")).toHaveText("1 de 2");
  await expect(fila(page, "Haz un combo de 4").locator(".lleva")).toHaveText("hecha");
  await expect(page.locator("#misiones-cofre")).toHaveText("Cofre: 100 monedas y Cemento");
  await page.keyboard.press("Escape");

  await jugarLibre(page);
  await jugarHastaElFin(page, conTactil(testInfo));
  await expect(page.locator("#fin-cofre")).toHaveText("¡Cofre! +100 monedas y Cemento");
  const ganadas = Number(await juego(page).getAttribute("data-ganadas"));
  const p = (await leerProgreso(page))!;
  expect(p.monedas).toBe(10 + ganadas + 100);
  expect(p.objetos.cemento).toBe(3);
  expect(await leerV5(page)).toMatchObject({ cofres: 1, misiones: { dia: DIA, partidas: 2, cofre: true } });

  // Recargar no lo vuelve a dar.
  await page.reload();
  await esperarInicio(page);
  expect((await leerProgreso(page))!.monedas).toBe(p.monedas);
  await expect(page.locator("#tarjeta-reto .punto")).toBeHidden();
  await abrirRetos(page);
  await expect(page.locator("#misiones-cofre")).toHaveText("Cofre conseguido. Mañana, otro.");
  await expect(page.locator("#misiones-lista li.hecha")).toHaveCount(3);
  expect(errores).toEqual([]);
});

test("con dos pestañas abiertas, el cofre se entrega una sola vez (E2)", async ({ page, context }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo guardado: basta con escritorio (R17)");
  test.setTimeout(120_000);
  await sembrarProgreso(page, { version: 3, niveles: nivelesHasta(5), objetos: { reloj: 0, cemento: 2, corazon: 0, desbloqueados } });
  await sembrarV5(page, { misiones: CASI });
  await preparar(page);
  await acelerar(page);
  await page.goto("/");
  await jugarLibre(page);
  await page.keyboard.press("p");
  // La otra pestaña lee lo mismo y acaba antes.
  const otra = await context.newPage();
  await preparar(otra);
  await acelerar(otra);
  await otra.goto("/");
  await jugarLibre(otra);
  await jugarHastaElFin(otra, false);
  await expect(otra.locator("#fin-cofre")).toBeVisible();
  const trasUna = (await leerProgreso(otra))!;
  // Ya ha hecho su parte: abierta, seguiría gastando fotogramas.
  await otra.close();
  await page.bringToFront();
  if ((await juego(page).getAttribute("data-estado")) === "pausa") await page.locator("#boton-seguir").click();
  await jugarHastaElFin(page, false);
  await expect(page.locator("#fin-cofre")).toBeHidden();
  const p = (await leerProgreso(page))!;
  expect(p.objetos.cemento).toBe(3);
  expect(p.monedas).toBe(trasUna.monedas + Number(await juego(page).getAttribute("data-ganadas")));
  expect(await leerV5(page)).toMatchObject({ cofres: 1, misiones: { partidas: 3 } });
});

test("si se corrige un reloj adelantado con la página abierta, las misiones vuelven a hoy y siguen contando sin recargar (E2)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo guardado: basta con escritorio (R17)");
  await sembrarProgreso(page, { version: 3, niveles: nivelesHasta(5), objetos: { reloj: 0, cemento: 0, corazon: 0, desbloqueados } });
  await sembrarV5(page, { primerDia: DIA + 3, misiones: { ...CASI, dia: DIA + 3, partidas: 0, perfectos: 0 } });
  // Tres días adelantado al abrir, y con una partida a medias.
  await preparar(page, "2026-11-23T12:00:00Z");
  await acelerar(page);
  await page.goto("/");
  await jugarLibre(page);
  await page.clock.setFixedTime(new Date(FECHA));
  await page.evaluate(() => void document.dispatchEvent(new Event("visibilitychange")));
  await expect.poll(async () => (await leerV5(page))!).toMatchObject({ primerDia: DIA, misiones: { dia: DIA, partidas: 0, piezas: 45 } });
  // La partida que empezó con el reloj adelantado cuenta hoy, sin borrar lo hecho.
  await jugarHastaElFin(page, false);
  await expect.poll(async () => (await leerV5(page))!.misiones).toMatchObject({ dia: DIA, partidas: 1, combo: 4 });
  expect((await leerV5(page))!.misiones.piezas).toBeGreaterThanOrEqual(45);
  await irAlInicio(page);
  await abrirRetos(page);
  await expect(fila(page, "Termina 2 partidas").locator(".lleva")).toHaveText("1 de 2");
});

test("los logros de antes se pagan una vez al abrir, con su nota, y se ven en su pestaña (E4)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await sembrarProgreso(page, { version: 3, monedas: 5, estadisticas: { piezas: 1250, perfectos: 510, comboMax: 9, alturaMax: 30, partidas: 40 }, objetos: { reloj: 0, cemento: 0, corazon: 0, desbloqueados } });
  const { errores } = await preparar(page);
  await page.goto("/");
  await esperarInicio(page);
  await expect(page.locator("#nota-inicio-texto")).toHaveText("2 logros conseguidos: +200 monedas");
  await expect(juego(page)).toHaveAttribute("data-monedas", "205");
  await page.locator("#nota-inicio-entendido").click();
  await page.reload();
  await esperarInicio(page);
  await expect(page.locator("#nota-inicio")).toBeHidden();
  expect((await leerProgreso(page))!.monedas).toBe(205);
  expect((await leerV5(page))!.logros).toEqual(["piezas-1000", "perfectos-500"]);
  await abrirRetos(page);
  await page.getByRole("tab", { name: "Logros" }).click();
  await expect(page.locator('[data-logro="piezas-1000"] .lleva')).toHaveText("Conseguido");
  await expect(page.locator('[data-logro="piezas-10000"] .lleva')).toHaveText("1.250 de 10.000");
  await expect(page.locator('[data-logro="estrellas-ciudad"]')).toContainText("Insignia");
  expect(errores).toEqual([]);
});

test("un logro conseguido en la partida se dice en el fin y se paga (E4)", async ({ page }, testInfo) => {
  await sembrarProgreso(page, { version: 3, estadisticas: { piezas: 999, perfectos: 0, comboMax: 0, alturaMax: 0, partidas: 40 }, objetos: { reloj: 0, cemento: 0, corazon: 0, desbloqueados } });
  await preparar(page);
  await page.goto("/");
  await jugarLibre(page);
  await jugarHastaElFin(page, conTactil(testInfo), { centradas: 2 });
  await expect(page.locator("#fin-logros")).toHaveText("Logro: Coloca 1.000 piezas, +100 monedas");
  expect((await leerProgreso(page))!.monedas).toBe(Number(await juego(page).getAttribute("data-ganadas")) + 100);
});

test("los temas de racha no se compran: con la mejor racha se pueden usar y, sin ella, dicen su condición (E4)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await sembrarProgreso(page, { version: 3, monedas: 99_999, racha: { actual: 0, mejor: 30, ultimoDia: 1, congeladores: 0 } });
  await preparar(page);
  await page.goto("/");
  await abrirTienda(page);
  await page.getByRole("tab", { name: "Piezas" }).click();
  await expect(page.locator('[data-articulo="aurora"]')).toHaveAttribute("data-estado-articulo", "bloqueado");
  await expect(page.locator('[data-articulo="aurora"] .estado')).toHaveText("Racha de 100 días");
  await expect(page.locator('[data-articulo="medianoche"]')).toHaveAttribute("data-estado-articulo", "precio");
  await page.getByRole("button", { name: "Usar Coral" }).click();
  await expect(page.locator("#lienzo")).toHaveAttribute("data-tema", "coral");
});

for (const idioma of ["es", "en"] as const) {
  test(`en 320 y 390 px ningún botón de Retos corta su texto, en ${idioma} (E1)`, async ({ page }, testInfo) => {
    test.skip(conTactil(testInfo), "Solo maquetación: basta con escritorio (R17)");
    await sembrarProgreso(page, { version: 3, niveles: nivelesHasta(25), diarios: { [DIA]: jugado }, ajustes: { idioma, tutorialVisto: true } });
    await sembrarV5(page, { experto: { [DIA]: { puntos: 2000, altura: 20, piezas: 30, perfectos: 9, reglas: 4 } } });
    await preparar(page);
    for (const ancho of [320, 390]) {
      await page.setViewportSize({ width: ancho, height: 700 });
      await page.goto("/");
      await esperarInicio(page);
      await page.locator("#tarjeta-reto").click();
      await expect(page.locator("#experto-repetir")).toBeVisible();
      const cortados = await page.locator("#retos button:visible").evaluateAll((botones) => botones.filter((b) => {
        // Lo que mide el texto, contra el interior del botón sin sus bordes ni sus márgenes.
        const rango = document.createRange();
        rango.selectNodeContents(b);
        const estilo = getComputedStyle(b);
        const interior = b.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight);
        return rango.getBoundingClientRect().width > interior + 1;
      }).map((b) => b.textContent));
      expect(cortados, `${ancho} px`).toEqual([]);
      expect(await page.locator("#retos").evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    }
  });
}
