// E3 de la quinta versión: el reto experto del día, desde Retos.
import { expect, test } from "@playwright/test";
import { opcionesExperto, semillaExperto } from "../src/logica/experto.ts";
import { jugar } from "../src/logica/simulacion.ts";
import { abrirRetos, conTactil, DIA, esperarFinListo, esperarInicio, juego, jugarHastaElFin, leerProgreso, leerV5, nivelesHasta, preparar, sembrarProgreso } from "./ayudas.ts";

const JUGAR = "Jugar el reto experto";
const jugado = { puntos: 600, piezas: 20, altura: 8, perfectos: 4, colocadas: "0-19", enSuDia: true, reglas: 4 };
/** Con el nivel 25 completado y el reto de hoy ya jugado: entonces sale (octava versión). */
const ABIERTO = { version: 3, niveles: nivelesHasta(25), diarios: { [DIA]: jugado }, racha: { actual: 1, mejor: 1, ultimoDia: DIA, congeladores: 0 } };

test("el experto se juega una vez al día: guarda su medalla y su premio, sin tocar el reto clásico ni la racha; después no cuenta (E3)", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await sembrarProgreso(page, ABIERTO);
  const { errores } = await preparar(page);
  await page.goto("/");
  await expect(page.locator("#tarjeta-reto")).toHaveAccessibleName(/Reto experto sin jugar$/);
  await abrirRetos(page);
  await expect(page.locator("#experto-titulo")).toHaveText("Reto experto");
  // Su mecánica, con el símbolo: el nombre solo lo oyen los lectores.
  await expect(page.locator("#experto-mecanica svg.viento")).toBeVisible();
  await expect(page.locator("#experto-mecanica")).toHaveText("Con viento");
  await page.getByRole("button", { name: JUGAR }).click();
  await expect(juego(page)).toHaveAttribute("data-modo", "experto");
  await expect(juego(page)).toHaveAttribute("data-semilla", semillaExperto(DIA));
  expect(JSON.parse((await juego(page).getAttribute("data-opciones"))!)).toEqual(opcionesExperto(DIA));
  // Con guardar pieza y sin objetos.
  await expect(page.locator("#objeto-guardar")).toBeVisible();
  await expect(page.locator("#objeto-reloj")).toBeHidden();
  await jugarHastaElFin(page, conTactil(testInfo), { centradas: 2, sinSeguir: true });

  await expect(page.locator("#fin-titulo")).toHaveText(`Reto experto #${DIA}`);
  await expect(page.locator("#fin button:visible")).toHaveText(["Partida libre", "Inicio", "Compartir"]);
  await expect(page.locator("#tarjeta")).toContainText(`reto experto #${DIA}`);
  await expect(page.locator("#tarjeta")).not.toContainText("reto=");
  const puntos = Number(await juego(page).getAttribute("data-puntos"));
  // La partida se puede repetir con sus toques.
  const toques = JSON.parse((await juego(page).getAttribute("data-toques"))!) as number[];
  expect(jugar(semillaExperto(DIA), toques, opcionesExperto(DIA)).puntos).toBe(puntos);
  const p = (await leerProgreso(page))!;
  expect((await leerV5(page))!.experto[DIA]).toMatchObject({ puntos, reglas: 5 });
  expect(p.diarios).toEqual(ABIERTO.diarios);
  expect(p.racha.actual).toBe(1);
  expect(p.monedas).toBe(Number(await juego(page).getAttribute("data-ganadas")));
  expect(p.monedas).toBeGreaterThanOrEqual(10);

  await page.reload();
  await abrirRetos(page);
  await expect(page.locator("#experto-texto")).toHaveText(puntos.toLocaleString("es-ES", { useGrouping: "always" } as Intl.NumberFormatOptions));
  await expect(page.locator("#experto-jugar")).toBeHidden();
  await page.locator("#experto-repetir").click();
  await expect(juego(page)).toHaveAttribute("data-modo", "repeticionExperto");
  await jugarHastaElFin(page, conTactil(testInfo));
  await expect(page.locator("#fin-titulo")).toHaveText(`Reto experto #${DIA} (no cuenta)`);
  await expect(page.locator("#fin-monedas")).toBeHidden();
  expect((await leerProgreso(page))!.monedas).toBe(p.monedas);
  expect((await leerV5(page))!.experto[DIA]).toMatchObject({ puntos });
  expect(errores).toEqual([]);
});

test("el experto que cruza la medianoche se guarda en el día en que empezó, y el de hoy sigue por jugar (E3)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo guardado: basta con escritorio (R17)");
  await sembrarProgreso(page, ABIERTO);
  await preparar(page, "2026-11-20T23:59:30Z");
  await page.goto("/");
  await abrirRetos(page);
  await page.getByRole("button", { name: JUGAR }).click();
  await expect(juego(page)).toHaveAttribute("data-modo", "experto");
  await page.clock.setFixedTime(new Date("2026-11-21T00:00:30Z"));
  await jugarHastaElFin(page, false);
  await expect(page.locator("#fin-titulo")).toHaveText(`Reto experto #${DIA}`);
  const v5 = (await leerV5(page))!;
  expect(Object.keys(v5.experto)).toEqual([String(DIA)]);
  // Las misiones también cuentan en ese día.
  expect(v5.misiones).toMatchObject({ dia: DIA, partidas: 1 });
  await esperarFinListo(page);
  await page.locator("#boton-inicio").click();
  await esperarInicio(page);
  await abrirRetos(page);
  await expect(page.locator("#hoy-titulo")).toHaveText(`Reto de hoy #${DIA + 1}`);
  // El experto del día nuevo espera a que se juegue su reto.
  await expect(page.locator("#experto-jugar")).toBeHidden();
  await expect(page.locator("#experto-explica")).toHaveText("Primero, el reto de hoy");
});

test("pasada la medianoche con Retos abierto, el botón del experto repinta el día nuevo; en marcha no se puede dejar a medias (E3)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await sembrarProgreso(page, { ...ABIERTO, diarios: { [DIA]: jugado, [DIA + 1]: jugado } });
  await preparar(page, "2026-11-20T23:59:30Z");
  await page.goto("/");
  await abrirRetos(page);
  await page.clock.setFixedTime(new Date("2026-11-21T00:00:30Z"));
  await page.getByRole("button", { name: JUGAR }).click();
  await expect(page.locator("#hoy-titulo")).toHaveText(`Reto de hoy #${DIA + 1}`);
  await expect(juego(page)).toHaveAttribute("data-estado", "retos");
  await page.getByRole("button", { name: JUGAR }).click();
  await expect(juego(page)).toHaveAttribute("data-modo", "experto");
  await expect(juego(page)).toHaveAttribute("data-opciones", /plataforma/);
  await page.keyboard.press("p");
  await expect(juego(page)).toHaveAttribute("data-estado", "pausa");
  await expect(page.locator("#pausa-inicio")).toBeHidden();
});
