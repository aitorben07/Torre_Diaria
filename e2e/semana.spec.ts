// 5.1 de la sexta versión: la regla de la semana, desde Retos.
import { expect, test } from "@playwright/test";
import { CLAVE_V6 } from "../src/logica/progreso.ts";
import { METAS_SEMANA, numeroSemana, opcionesSemana, PREMIO_SEMANA, reglaDe, semillaSemana } from "../src/logica/semana.ts";
import { jugar } from "../src/logica/simulacion.ts";
import { abrirRetos, acelerar, conTactil, datosFin, DIA, esperarFinListo, esperarInicio, irAlInicio, juego, jugarHastaElFin, leerProgreso, leerV5, leerV6, nivelesHasta, pausar, preparar, sembrarProgreso, sembrarV6 } from "./ayudas.ts";

const JUGAR = "Jugar la regla de la semana";
/** Semana 2, del 16 al 22 de noviembre de 2026: la plataforma móvil. */
const SEMANA = numeroSemana(DIA);
const META = METAS_SEMANA[reglaDe(SEMANA)];

test("la semana se juega sin haber abierto nada: su regla, sin ventajas ni objetos, y paga la partida sin tocar los récords ni la racha (5.1)", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  // Con todo equipado para tener ventajas en la libre.
  await sembrarProgreso(page, { version: 3, monedas: 10, catalogo: { comprados: ["neon"], equipado: { tema: "neon", escenario: "ciudad" } }, libre: { record: 5, alturaRecord: 30, partidas: 3 }, estadisticas: { piezas: 0, perfectos: 0, comboMax: 0, alturaMax: 30, partidas: 3 }, objetos: { reloj: 2, cemento: 2, corazon: 2, desbloqueados: ["reloj", "cemento", "corazon"] } });
  const { errores } = await preparar(page);
  await acelerar(page);
  await page.goto("/");
  await abrirRetos(page);
  await expect(page.locator("#semana-regla svg.plataforma")).toBeVisible();
  await expect(page.locator("#semana-regla .solo-lectores")).toHaveText("Plataforma móvil");
  await expect(page.locator("#semana-progreso .lleva")).toHaveText(`0/${META}`);
  await expect(page.locator("#semana-progreso .solo-lectores")).toHaveText(`Mejor marca: 0 puntos. Meta: ${META} puntos, ${PREMIO_SEMANA} monedas`);
  await page.getByRole("button", { name: JUGAR }).click();
  await expect(juego(page)).toHaveAttribute("data-modo", "semana");
  await expect(juego(page)).toHaveAttribute("data-semilla", semillaSemana(SEMANA));
  expect(JSON.parse((await juego(page).getAttribute("data-opciones"))!)).toEqual(opcionesSemana(SEMANA));
  await expect(page.locator("#objeto-guardar")).toBeVisible();
  await expect(page.locator("#objeto-reloj")).toBeHidden();
  await expect(page.locator("#hud-meta")).toHaveText(`Meta: ${META} puntos`);
  await jugarHastaElFin(page, conTactil(testInfo), { centradas: 2, sinSeguir: true });

  await expect(page.locator("#fin-titulo")).toHaveText("Semana: Plataforma móvil");
  await expect(page.locator("#fin button:visible")).toHaveText(["Otra vez", "Inicio", "Compartir"]);
  await expect(page.locator("#tarjeta")).toContainText("semana «Plataforma móvil»");
  const fin = await datosFin(page);
  expect(jugar(fin.semilla, fin.toques, fin.opciones).puntos).toBe(fin.puntos);
  const p = (await leerProgreso(page))!;
  expect(p.monedas).toBe(10 + Number(await juego(page).getAttribute("data-ganadas")));
  expect(p.libre).toEqual({ record: 5, alturaRecord: 30, partidas: 3 });
  expect(p.diarios).toEqual({});
  expect(p.racha.actual).toBe(0);
  expect(p.estadisticas.partidas).toBe(4);
  expect((await leerV5(page))!.misiones).toMatchObject({ dia: DIA, partidas: 1 });
  expect((await leerV6(page))!.semana).toMatchObject({ numero: SEMANA, marca: fin.puntos, premiadas: [] });

  // «Otra vez» repite la misma semana, las veces que se quiera.
  await esperarFinListo(page);
  await page.locator("#boton-otra-vez").click();
  await expect(juego(page)).toHaveAttribute("data-estado", "jugando");
  await expect(juego(page)).toHaveAttribute("data-semilla", semillaSemana(SEMANA));
  // Se puede dejar a medias.
  await pausar(page);
  await irAlInicio(page);
  expect(errores).toEqual([]);
});

test("llegar a la meta da el premio una vez, lo dice en el fin y la tarjeta enseña la mejor marca (5.1)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo guardado: basta con escritorio (R17)");
  test.setTimeout(120_000);
  // La marca de la semana pasada no cuenta en esta.
  await sembrarProgreso(page, { version: 3, niveles: nivelesHasta(1) });
  await sembrarV6(page, { semana: { numero: SEMANA - 1, marca: 9000, ultima: "", premiadas: [SEMANA - 1] } });
  await preparar(page);
  await acelerar(page);
  await page.goto("/");
  await abrirRetos(page);
  await expect(page.locator("#semana-progreso .lleva")).toHaveText(`0/${META}`);
  await expect(page.locator("#semana-premio")).toHaveText(String(PREMIO_SEMANA));
  await page.getByRole("button", { name: JUGAR }).click();
  await expect(juego(page)).toHaveAttribute("data-modo", "semana");
  await jugarHastaElFin(page, false, { centradas: 9 });
  const puntos = Number(await juego(page).getAttribute("data-puntos"));
  expect(puntos).toBeGreaterThanOrEqual(META);
  await expect(page.locator("#fin-logro")).toHaveText(`¡Meta de la semana! +${PREMIO_SEMANA} monedas`);
  const ganadas = Number(await juego(page).getAttribute("data-ganadas"));
  expect((await leerProgreso(page))!.monedas).toBe(ganadas + PREMIO_SEMANA);
  expect((await leerV6(page))!.semana).toMatchObject({ numero: SEMANA, marca: puntos, premiadas: [SEMANA - 1, SEMANA] });
  await page.reload();
  await abrirRetos(page);
  await expect(page.locator("#semana-progreso .solo-lectores")).toContainText("Conseguido");
  await expect(page.locator("#semana-progreso .lleva")).toHaveText(puntos.toLocaleString("es-ES", { useGrouping: "always" } as Intl.NumberFormatOptions));
  await expect(page.locator("#semana-premio")).toBeHidden();
});

test("con Retos abierto al pasar del domingo al lunes, «Jugar» repinta la regla nueva en lugar de jugar la vieja (5.1)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await preparar(page, "2026-12-27T23:59:30Z");
  await page.goto("/");
  await esperarInicio(page);
  await abrirRetos(page);
  const regla = page.locator("#semana-regla .solo-lectores");
  await expect(regla).toHaveText("Hielo");
  await page.clock.setFixedTime(new Date("2026-12-28T00:00:30Z"));
  await page.getByRole("button", { name: JUGAR }).click();
  await expect(regla).toHaveText("Plataforma móvil");
  await expect(juego(page)).toHaveAttribute("data-estado", "retos");
  await page.getByRole("button", { name: JUGAR }).click();
  await expect(juego(page)).toHaveAttribute("data-semilla", "semana|2026-12-28");
});

test("a 320 y 390 px la tarjeta de la semana no se desborda, a medias ni premiada (5.1)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Fija su propio tamaño: basta con escritorio (R17)");
  await sembrarProgreso(page, { version: 3 });
  await sembrarV6(page, { semana: { numero: SEMANA, marca: META - 5, ultima: "", premiadas: [] } });
  await preparar(page);
  await page.goto("/");
  await esperarInicio(page);
  for (const lleva of [`${META - 5}/${META}`, "12.345"]) {
    if (lleva === "12.345") {
      const v6 = (await leerV6(page))!;
      await page.evaluate(([clave, valor]) => localStorage.setItem(clave!, valor!), [CLAVE_V6, JSON.stringify({ ...v6, semana: { ...v6.semana, marca: 12_345, premiadas: [SEMANA] } })]);
    }
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/");
      await abrirRetos(page);
      await expect(page.locator("#semana-progreso .lleva")).toHaveText(lleva);
      const fuera = await page.locator("#semana").evaluate((tarjeta) => {
        const borde = tarjeta.getBoundingClientRect().right;
        return [...tarjeta.querySelectorAll("h3, .simbolos, .meta-visible, .lleva, button, #semana-premio")].filter((e) => e.getBoundingClientRect().right > borde - 4 || e.scrollWidth > e.clientWidth + 1).map((e) => e.className || e.id || e.tagName);
      });
      expect(fuera, `${width}`).toEqual([]);
    }
  }
});
