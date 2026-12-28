// Bloque D: pantalla Retos con calendario, rachas, congeladores y el enlace de
// reto v2. Desde la cuarta versión (C21) los días pasados no se juegan: las
// pruebas que jugaban un día atrasado pasan a comprobar que no se puede.
import { expect, test } from "@playwright/test";
import { abrirCalendario, abrirRetos, conTactil, DIA, empezarHoy, esperarInicio, juego, jugarHastaElFin, leerProgreso, preparar, sembrarProgreso } from "./ayudas.ts";

test("con la fecha en el día 40, el calendario muestra diciembre, deja ir a noviembre de 2026 y no más atrás, y los días futuros no se pulsan (D2)", async ({ page }) => {
  // Día 40: 14 de diciembre de 2026.
  const { errores } = await preparar(page, "2026-12-14T12:00:00Z");
  await page.goto("/");
  await abrirCalendario(page);
  await expect(page.locator("#mes-nombre")).toHaveText("diciembre 2026");
  // El de hoy, sin jugar, se juega en su pestaña: aquí solo se eligen los jugados.
  await expect(page.locator("#dia-41")).toBeDisabled();
  await expect(page.locator("#dia-40")).toBeDisabled();
  await expect(page.locator("#dia-40")).toHaveClass(/hoy/);
  await expect(page.locator("#ficha")).toBeHidden();
  await expect(page.getByRole("button", { name: "Mes siguiente" })).toBeDisabled();
  await page.getByRole("button", { name: "Mes anterior" }).click();
  await expect(page.locator("#mes-nombre")).toHaveText("noviembre 2026");
  await expect(page.getByRole("button", { name: "Mes anterior" })).toBeDisabled();
  // Antes del día 1 (5 de noviembre) no hay retos; los pasados sin jugar no se eligen (C21).
  await expect(page.locator("#calendario button")).toHaveCount(26);
  await expect(page.locator("#dia-1")).toBeDisabled();
  await expect(page.locator("#dia-3")).toBeDisabled();
  await expect(page.locator("#dia-3")).toHaveAttribute("aria-label", "7 de noviembre, reto #3: no jugado");
  expect(errores).toEqual([]);
});

test("jugar el reto de hoy desde el calendario y recargar: el día sale jugado en su día, la racha es 1 y no hay otro intento oficial (D2)", async ({ page }, testInfo) => {
  await preparar(page);
  await page.goto("/");
  await empezarHoy(page);
  await jugarHastaElFin(page, conTactil(testInfo));
  await expect(page.locator("#fin-medalla-texto")).toContainText("racha de 1 día");
  await expect(page.locator("#fin-monedas")).toBeVisible();

  await page.reload();
  await esperarInicio(page);
  await expect(juego(page)).toHaveAttribute("data-racha", "1");
  await abrirRetos(page);
  await expect(page.locator(`#dia-${DIA}`)).toHaveAttribute("data-estado-dia", "enSuDia");
  await expect(page.locator(`#dia-${DIA} .medalla`)).toHaveCount(1);
  await expect(page.locator("#racha-actual")).toHaveText("1");
  await expect(page.getByRole("button", { name: "Jugar el reto de hoy" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Jugar otra vez (no cuenta)" })).toBeVisible();

  // Jugarlo otra vez no cuenta: ni guarda ni da monedas.
  const antes = await leerProgreso(page);
  await page.getByRole("button", { name: "Jugar otra vez (no cuenta)" }).click();
  await expect(juego(page)).toHaveAttribute("data-modo", "repeticion");
  await jugarHastaElFin(page, conTactil(testInfo));
  await expect(page.locator("#fin-titulo")).toHaveText(`Reto del día #${DIA} (no cuenta)`);
  await expect(page.locator("#fin-monedas")).toBeHidden();
  // Sus puntos no son los oficiales: la tarjeta enlaza la página principal, sin ?reto=.
  await expect(page.locator("#tarjeta")).not.toContainText("reto=");
  const despues = await leerProgreso(page);
  expect(despues!.diarios).toEqual(antes!.diarios);
  expect(despues!.monedas).toBe(antes!.monedas);
});

test("un día pasado sin jugar no responde; uno jugado solo se ve; hoy jugado tiene «Jugar otra vez (no cuenta)» (C21)", async ({ page }) => {
  const dia = { puntos: 600, piezas: 20, altura: 8, perfectos: 4, colocadas: "0-19", enSuDia: true, reglas: 3 };
  await sembrarProgreso(page, { diarios: { [DIA - 1]: dia, [DIA]: dia }, racha: { actual: 2, mejor: 2, ultimoDia: DIA, congeladores: 0 } });
  await preparar(page);
  await page.goto("/");
  await abrirCalendario(page);
  // La ficha solo sale al tocar un día (sexta versión). Uno pasado sin jugar no responde al toque.
  await expect(page.locator("#ficha")).toBeHidden();
  await expect(page.locator("#dia-5")).toBeDisabled();
  await page.locator("#dia-5").click({ force: true });
  await expect(page.locator("#ficha")).toBeHidden();
  // Uno pasado jugado: su resultado, sin «Jugar» ni «Jugar otra vez».
  await page.locator(`#dia-${DIA - 1}`).click();
  await expect(page.locator("#ficha-titulo")).toHaveText(`Reto #${DIA - 1} · 19 de noviembre`);
  await expect(page.locator("#ficha-texto")).toHaveText("Bronce · 600 puntos · 8,0 m");
  await expect(page.locator("#ficha button:visible")).toHaveText(["Compartir", "Descargar imagen"]);
  await expect(page.getByRole("button", { name: /^Jugar/ })).toHaveCount(0);
  // Hoy, ya jugado: su resultado y «Jugar otra vez (no cuenta)», en su pestaña.
  await page.getByRole("tab", { name: "Hoy" }).click();
  await expect(page.locator("#hoy-titulo")).toHaveText(`Reto de hoy #${DIA}`);
  await expect(page.locator("#hoy-texto")).toHaveText("600 puntos");
  await expect(page.getByRole("button", { name: "Jugar otra vez (no cuenta)" })).toBeVisible();
  await expect(page.locator("#ficha")).toBeHidden();
});

test("con ?reto=2.500 siendo hoy el día 6 y sin jugar el 2, no hay botón para el 2 y el botón empieza el oficial del 6 (C21)", async ({ page }) => {
  await preparar(page, "2026-11-10T12:00:00Z");
  await page.goto("/?reto=2.500");
  await expect(page.locator("#aviso-reto")).toContainText("#2");
  await expect(page.getByRole("button", { name: /#2\b/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Jugar el reto de hoy #6" }).click();
  await expect(juego(page)).toHaveAttribute("data-modo", "oficial");
  await expect(juego(page)).toHaveAttribute("data-semilla", "2026-11-10");
});

test("con Retos abierto antes de medianoche UTC, «Jugar» pasada la medianoche repinta la ficha con el día nuevo y no juega el de ayer (C21)", async ({ page }) => {
  await preparar(page, "2026-11-20T23:59:30Z");
  await page.goto("/");
  await abrirRetos(page);
  await expect(page.locator("#hoy-titulo")).toHaveText(`Reto de hoy #${DIA}`);
  await page.clock.setFixedTime(new Date("2026-11-21T00:00:30Z"));
  await page.getByRole("button", { name: "Jugar el reto de hoy" }).click();
  await expect(page.locator("#hoy-titulo")).toHaveText(`Reto de hoy #${DIA + 1}`);
  await expect(juego(page)).not.toHaveAttribute("data-estado", "jugando");
  await expect(page.locator(`#dia-${DIA}`)).toBeDisabled();
});

test("con hoy jugado y Retos abierto antes de medianoche UTC, «Jugar otra vez (no cuenta)» pasada la medianoche repinta la ficha con el día nuevo (C21)", async ({ page }) => {
  const dia = { puntos: 600, piezas: 20, altura: 8, perfectos: 4, colocadas: "0-19", enSuDia: true, reglas: 3 };
  await sembrarProgreso(page, { diarios: { [DIA]: dia }, racha: { actual: 1, mejor: 1, ultimoDia: DIA, congeladores: 0 } });
  await preparar(page, "2026-11-20T23:59:30Z");
  await page.goto("/");
  await abrirRetos(page);
  await expect(page.locator("#hoy-titulo")).toHaveText(`Reto de hoy #${DIA}`);
  await page.clock.setFixedTime(new Date("2026-11-21T00:00:30Z"));
  await page.getByRole("button", { name: "Jugar otra vez (no cuenta)" }).click();
  // El día nuevo, sin jugar: su «Jugar», y no la repetición de ayer.
  await expect(page.locator("#hoy-titulo")).toHaveText(`Reto de hoy #${DIA + 1}`);
  await expect(page.getByRole("button", { name: "Jugar el reto de hoy" })).toBeVisible();
  await expect(page.locator("#hoy-repetir")).toBeHidden();
  await expect(juego(page)).not.toHaveAttribute("data-estado", "jugando");
});

test("el reto de hoy dice cuánto falta para el reto siguiente (C21)", async ({ page }) => {
  await preparar(page, "2026-11-20T18:47:00Z");
  await page.goto("/");
  await abrirRetos(page);
  await expect(page.locator("#hoy-cuenta .solo-lectores")).toHaveText("Nuevo reto en 5 h 13 min");
});

test("un día jugado con las reglas 2 conserva su medalla y sus puntos en Retos y no se juega otra vez como oficial (R16)", async ({ page }) => {
  // 2.400 puntos: plata con los umbrales de la v2.
  const v2 = { puntos: 2400, piezas: 49, altura: 23.5, perfectos: 42, colocadas: "0-48", enSuDia: true, reglas: 2 };
  await sembrarProgreso(page, { diarios: { 5: v2 } });
  await preparar(page);
  await page.goto("/");
  await abrirCalendario(page);
  await expect(page.locator("#dia-5")).toHaveAttribute("aria-label", /: plata$/);
  await page.locator("#dia-5").click();
  await expect(page.locator("#ficha-texto")).toHaveText("Plata · 2.400 puntos · 23,5 m");
  await expect(page.locator("#ficha-medalla")).toHaveClass(/plata/);
  // Es un día pasado: ya no se repite (C21), solo se ve y se comparte.
  await expect(page.locator("#ficha button:visible")).toHaveText(["Compartir", "Descargar imagen"]);
  expect((await leerProgreso(page))!.diarios[5]).toEqual(v2);
});

test("comprar un congelador con 250 monedas deja 50 y 1 congelador; con 2 el botón está desactivado (D2)", async ({ page }) => {
  await sembrarProgreso(page, { monedas: 250 });
  await preparar(page);
  await page.goto("/");
  await abrirCalendario(page);
  const comprar = page.getByRole("button", { name: "Comprar congelador de racha por 200 monedas" });
  await comprar.click();
  await expect(juego(page)).toHaveAttribute("data-monedas", "50");
  await expect(page.locator("#congeladores")).toHaveAttribute("aria-label", "1 congelador de racha");
  expect((await leerProgreso(page))!).toMatchObject({ monedas: 50, racha: { congeladores: 1 } });
  // Sin monedas suficientes, desactivado.
  await expect(comprar).toBeDisabled();

  await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem("torre-diaria:progreso")!);
    p.monedas = 5000;
    p.racha.congeladores = 2;
    localStorage.setItem("torre-diaria:progreso", JSON.stringify(p));
  });
  await page.reload();
  await abrirCalendario(page);
  await expect(page.locator("#congeladores")).toHaveAttribute("aria-label", "2 congeladores de racha");
  await expect(comprar).toBeDisabled();
});

test("abrir /?reto=<hoy>.500 sin haber jugado y acabar la partida la guarda como oficial de hoy y suma racha (D3)", async ({ page }, testInfo) => {
  await preparar(page);
  await page.goto(`/?reto=${DIA}.500`);
  await expect(page.locator("#aviso-reto")).toContainText("500 puntos");
  await page.getByRole("button", { name: `Jugar el reto de hoy #${DIA}` }).click();
  await expect(juego(page)).toHaveAttribute("data-modo", "oficial");
  await jugarHastaElFin(page, conTactil(testInfo));
  await expect(page.locator("#fin-reto")).toBeVisible();
  const progreso = await leerProgreso(page);
  expect(progreso!.diarios[DIA]).toMatchObject({ enSuDia: true, reglas: 4 });
  expect(progreso!.racha).toMatchObject({ actual: 1, ultimoDia: DIA });
});

test("un enlace de reto con puntos de la v2 (123.456) se lee entero (D3)", async ({ page }) => {
  await preparar(page);
  await page.goto("/?reto=12.123456");
  await expect(page.locator("#aviso-reto")).toContainText("123.456 puntos");
  await expect(page.locator("#aviso-reto")).toContainText("#12");
});

test("si falta un día y hay congelador, al abrir se gasta y la racha sigue (D1)", async ({ page }) => {
  await sembrarProgreso(page, { racha: { actual: 4, mejor: 4, ultimoDia: DIA - 2, congeladores: 1 } });
  await preparar(page);
  await page.goto("/");
  await esperarInicio(page);
  await expect(juego(page)).toHaveAttribute("data-racha", "4");
  expect((await leerProgreso(page))!.racha).toMatchObject({ actual: 4, congeladores: 0, ultimoDia: DIA - 1 });
});

test("con guardar pieza abierto, el reto clásico y su repetición no tienen el botón ni responden a la G (D2 de la quinta versión)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  test.setTimeout(60_000);
  await preparar(page);
  await sembrarProgreso(page, { version: 3, niveles: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, 1])) });
  await page.goto("/");
  const sinGuardar = async () => {
    await expect(juego(page)).toHaveAttribute("data-fase", "apuntando");
    await expect(page.locator("#objeto-guardar")).toBeHidden();
    await expect(page.locator("#barra-objetos")).toBeHidden();
    await page.keyboard.press("g");
    await expect(page.locator("#objeto-guardar")).toHaveAttribute("data-guardada", "");
  };
  await empezarHoy(page);
  await sinGuardar();
  await jugarHastaElFin(page, false);
  expect(JSON.parse((await juego(page).getAttribute("data-ayudas"))!)).toEqual([]);
  await page.goto(`/?reto=${DIA}.5`);
  await page.locator("#boton-repetir-reto").click();
  await expect(juego(page)).toHaveAttribute("data-modo", "repeticion");
  await sinGuardar();
});

test("Racha enseña el camino de los hitos: los conseguidos, el siguiente y lo que da cada uno (sexta versión)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await sembrarProgreso(page, { racha: { actual: 4, mejor: 9, ultimoDia: DIA - 1, congeladores: 0 } });
  await preparar(page);
  await page.goto("/");
  await abrirCalendario(page);
  await expect(page.locator("#hitos .dias")).toHaveText(["3", "7", "14", "30", "100", "365"]);
  await expect(page.locator("#hitos .nombre")).toHaveText(["Ciudad", "Nubes", "Glaciar", "Coral", "Aurora", "Cometa"]);
  await expect(page.locator("#hitos .conseguido")).toHaveCount(2);
  await expect(page.locator("#hitos .siguiente")).toHaveAttribute("data-hito", "14");
  await expect(page.locator('[data-hito="3"] .solo-lectores')).toHaveText("Ciudad, racha de 3 días: conseguido");
});

test("el camino de la racha cabe en una sola fila a 320 y 390 px, con todos sus hitos (sexta versión)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Fija su propio tamaño: basta con escritorio (R17)");
  await preparar(page);
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    await abrirRetos(page);
    await page.locator("#pestana-racha").click();
    const { filas, cortados } = await page.locator("#hitos").evaluate((lista) => ({
      filas: new Set([...lista.children].map((hito) => Math.round(hito.getBoundingClientRect().top))).size,
      cortados: [...lista.querySelectorAll<HTMLElement>(".nombre, .dias")].filter((e) => e.getBoundingClientRect().width > e.closest("li")!.getBoundingClientRect().width + 1).map((e) => e.textContent),
    }));
    expect({ filas, cortados }, `${width} px`).toEqual({ filas: 1, cortados: [] });
  }
});
