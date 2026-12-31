// La música: el menú fuera de las partidas, un tema por escenario dentro y el
// ambiente de cada lugar a la vez (`data-ambiente`), con el
// `AudioContext` falso de `ayudas.ts`, que pasa a `running` y cuenta los nodos
// que acaban en la salida de música y en la de efectos. `data-musica` dice el
// tema y la capa que tocan; `data-suena`, el tema que suena de verdad.
import { expect, test, type Page } from "@playwright/test";
import { abrirAjustes, conTactil, cuentaAudio, esperarInicio, irAlInicio, juego, jugarHastaElFin, jugarLibre, leerProgreso, nivelesHasta, pausar, preparar, sembrarProgreso, soltarEnExtremo, sembrarV7 } from "./ayudas.ts";

/** El tema que suena de verdad, o nada. */
const suena = (page: Page, tema: string) => expect(juego(page)).toHaveAttribute("data-suena", tema);
const toca = (page: Page, musica: string | RegExp) => expect(juego(page)).toHaveAttribute("data-musica", musica);

/** Los temas pedidos a la red, sin la carpeta ni el resumen del nombre. */
function pedidos(page: Page): string[] {
  const lista: string[] = [];
  page.on("request", (p) => {
    const nombre = /([a-z]+(?:-[a-z]+)+)\.[^/]*mp3$/.exec(p.url())?.[1];
    if (nombre) lista.push(nombre);
  });
  return lista;
}

/** Pulsa un interruptor de Ajustes con un toque o un clic, según el proyecto. */
async function pulsar(page: Page, nombre: string, tactil: boolean): Promise<void> {
  const boton = page.getByRole("switch", { name: nombre });
  const antes = await boton.getAttribute("aria-checked");
  if (tactil) await boton.tap();
  else await boton.click();
  await expect(boton).toHaveAttribute("aria-checked", antes === "true" ? "false" : "true");
}

/** Suelta la pieza dentro de la página cuando pasa a `max` metros del objetivo o menos (un perfecto con 0,05). */
async function soltarCerca(page: Page, max: number): Promise<void> {
  await page.waitForFunction(() => {
    const el = document.getElementById("juego")!;
    return el.dataset.estado === "fin" || el.dataset.fase === "apuntando";
  });
  await page.evaluate(
    (hasta) =>
      new Promise<void>((listo) => {
        const mirar = () => {
          const el = document.getElementById("juego")!;
          if (el.dataset.estado === "fin") return listo();
          if (el.dataset.fase === "apuntando" && Math.abs(Number(el.dataset.x || "9") - Number(el.dataset.punteria || "0")) <= hasta) {
            document.getElementById("zona")!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
            const esperar = () => (el.dataset.fase === "apuntando" && el.dataset.estado !== "fin" ? requestAnimationFrame(esperar) : listo());
            return requestAnimationFrame(esperar);
          }
          requestAnimationFrame(mirar);
        };
        mirar();
      }),
    max,
  );
}

test("antes del primer gesto no hay AudioContext ni descargas; «Jugar» abre uno solo y suena el Puerto", async ({ page }) => {
  const { errores } = await preparar(page, undefined, { audioFalso: true });
  const bajados = pedidos(page);
  await page.goto("/");
  await esperarInicio(page);
  // El tema se dice aunque el contexto aún no exista.
  await toca(page, "menu:0");
  await suena(page, "");
  expect(await cuentaAudio(page)).toEqual({ contextos: 0, nodos: 0, musica: 0, efectos: 0 });
  expect(bajados).toEqual([]);
  await jugarLibre(page);
  await suena(page, "puerto");
  await expect(juego(page)).toHaveAttribute("data-ambiente", "ambiente-puerto");
  // La base, la segunda pista y el ambiente, y nada de los demás escenarios.
  await expect.poll(async () => (await cuentaAudio(page)).musica).toBe(3);
  expect(bajados.filter((n) => n !== "menu-base").sort()).toEqual(["ambiente-puerto-base", "puerto-base", "puerto-extra"]);
  await soltarEnExtremo(page);
  await expect.poll(async () => (await cuentaAudio(page)).efectos).toBeGreaterThan(0);
  expect((await cuentaAudio(page)).contextos).toBe(1);
  expect(errores).toEqual([]);
});

test("fuera de la partida suena el menú; al jugar entra el tema del escenario, al acabar sigue de fondo y en el inicio vuelve el menú (octava versión)", async ({ page }, testInfo) => {
  const { errores } = await preparar(page, undefined, { audioFalso: true });
  await page.goto("/");
  // Abrir y cerrar Ajustes es un gesto que no sale del inicio.
  await abrirAjustes(page);
  await page.keyboard.press("Escape");
  await esperarInicio(page);
  await suena(page, "menu");
  const lugar = () => expect(juego(page)).toHaveAttribute("data-ambiente", "ambiente-puerto");
  await lugar();
  await page.locator("#inicio-jugar").click();
  await suena(page, "puerto");
  await jugarHastaElFin(page, conTactil(testInfo));
  await toca(page, "puerto~:0");
  await suena(page, "puerto");
  await irAlInicio(page);
  await toca(page, "menu:0");
  await suena(page, "menu");
  await lugar();
  expect(errores).toEqual([]);
});

test("cada escenario tiene su tema: el equipado y, en un nivel, el de su mundo", async ({ page }) => {
  await sembrarProgreso(page, { niveles: nivelesHasta(26), racha: { actual: 0, mejor: 14, ultimoDia: 0, congeladores: 0 }, catalogo: { comprados: [], equipado: { tema: "riso", escenario: "glaciar" } } });
  const { errores } = await preparar(page, undefined, { audioFalso: true });
  await page.goto("/");
  await page.locator("#tarjeta-niveles").click();
  // En el mapa, el menú con el ambiente del mundo que se mira: se abre por el último nivel, el 27, en las Nubes.
  await suena(page, "menu");
  await expect(juego(page)).toHaveAttribute("data-ambiente", "ambiente-nubes");
  await page.locator("#nivel-12").click();
  await page.locator("#ficha-nivel-jugar").click();
  await expect(juego(page)).toHaveAttribute("data-estado", "jugando");
  await suena(page, "ciudad");
  await expect(juego(page)).toHaveAttribute("data-ambiente", "ambiente-ciudad");
  expect(errores).toEqual([]);
});

test("con la Música apagada no se baja ni suena nada y los efectos sí; se guarda al recargar (C2, D1)", async ({ page }, testInfo) => {
  const tactil = conTactil(testInfo);
  const { errores } = await preparar(page, undefined, { audioFalso: true });
  await page.goto("/");
  await abrirAjustes(page);
  await pulsar(page, "Música", tactil);
  await page.keyboard.press("Escape");
  await suena(page, "");
  // El toque que abrió Ajustes ya pudo hacer sonar el inicio: se cuenta desde aquí.
  const bajados = pedidos(page);
  await jugarLibre(page);
  const antes = await cuentaAudio(page);
  for (let i = 0; i < 4; i++) await (i % 2 === 0 ? soltarCerca(page, 0.3) : soltarEnExtremo(page));
  await expect.poll(async () => (await cuentaAudio(page)).efectos).toBeGreaterThan(antes.efectos);
  const cuenta = await cuentaAudio(page);
  expect(cuenta.musica).toBe(antes.musica);
  expect(cuenta.contextos).toBe(1);
  expect(bajados).toEqual([]);
  await suena(page, "");
  expect((await leerProgreso(page))!.ajustes).toMatchObject({ musica: false, sonido: true });
  await page.reload();
  await abrirAjustes(page);
  await expect(page.getByRole("switch", { name: "Música" })).toHaveAttribute("aria-checked", "false");
  await expect(page.getByRole("switch", { name: "Sonidos" })).toHaveAttribute("aria-checked", "true");
  expect(errores).toEqual([]);
});

test("con Sonidos apagado y Música encendida, soltar no crea nodos de efectos y la música sigue; con los dos apagados, ningún nodo (C2)", async ({ page }, testInfo) => {
  const tactil = conTactil(testInfo);
  const { errores } = await preparar(page, undefined, { audioFalso: true });
  await page.goto("/");
  await abrirAjustes(page);
  await pulsar(page, "Sonidos", tactil);
  await page.keyboard.press("Escape");
  await jugarLibre(page);
  await suena(page, "puerto");
  for (let i = 0; i < 3; i++) await soltarCerca(page, 0.3);
  await soltarEnExtremo(page);
  await suena(page, "puerto");
  expect((await cuentaAudio(page)).efectos).toBe(0);

  // Los dos apagados desde el principio: ni contexto ni nodos.
  await sembrarProgreso(page, { ajustes: { sonido: false, vibracion: true, tutorialVisto: true, musica: false } }, false);
  await page.reload();
  await abrirAjustes(page);
  await expect(page.getByRole("switch", { name: "Música" })).toHaveAttribute("aria-checked", "false");
  await page.keyboard.press("Escape");
  await jugarLibre(page);
  for (let i = 0; i < 2; i++) await soltarCerca(page, 0.3);
  await soltarEnExtremo(page);
  await suena(page, "");
  expect(await cuentaAudio(page)).toEqual({ contextos: 0, nodos: 0, musica: 0, efectos: 0 });
  expect(errores).toEqual([]);
});

test("quien tenía el sonido apagado en la v2 tiene también la música apagada (C1, T7)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await sembrarProgreso(page, { ajustes: { sonido: false, vibracion: true, tutorialVisto: true } });
  const { errores } = await preparar(page, undefined, { audioFalso: true });
  await page.goto("/");
  await abrirAjustes(page);
  await expect(page.getByRole("switch", { name: "Música" })).toHaveAttribute("aria-checked", "false");
  await expect(page.getByRole("switch", { name: "Sonidos" })).toHaveAttribute("aria-checked", "false");
  // Ajustes ya es un gesto: con todo apagado sigue sin crearse el contexto.
  expect((await cuentaAudio(page)).contextos).toBe(0);
  expect(errores).toEqual([]);
});

test("en la pausa la música se calla, también con Ajustes encima, y al seguir vuelve (D1)", async ({ page }) => {
  const { errores } = await preparar(page, undefined, { audioFalso: true });
  await page.goto("/");
  await jugarLibre(page);
  await suena(page, "puerto");
  await pausar(page);
  await suena(page, "");
  await page.locator("#pausa-ajustes").click();
  await expect(juego(page)).toHaveAttribute("data-estado", "ajustes");
  await suena(page, "");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Seguir" }).click();
  await expect(juego(page)).toHaveAttribute("data-estado", "jugando");
  await suena(page, "puerto");
  expect(errores).toEqual([]);
});

test("con la pestaña oculta en el inicio la música se calla; al volver, sigue (D1)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo el reloj del audio: basta con escritorio (R17)");
  const { errores } = await preparar(page, undefined, { audioFalso: true });
  await page.goto("/");
  await abrirAjustes(page);
  await page.keyboard.press("Escape");
  await suena(page, "menu");
  const ocultar = (oculta: boolean) =>
    page.evaluate((valor) => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => valor });
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (valor ? "hidden" : "visible") });
      document.dispatchEvent(new Event("visibilitychange"));
    }, oculta);
  await ocultar(true);
  await suena(page, "");
  await ocultar(false);
  // Volver a la pestaña no es un gesto: el contexto se reanuda solo si ya existía.
  await suena(page, "menu");
  expect(errores).toEqual([]);
});

test("con combo 4 la música pasa a la capa 2 y tras una caída baja (D3)", async ({ page }) => {
  test.setTimeout(120_000);
  const { errores } = await preparar(page, undefined, { audioFalso: true });
  await page.goto("/");
  await jugarLibre(page);
  await expect(juego(page)).toHaveAttribute("data-musica", "puerto:0");
  // Perfectos (a 5 cm o menos) hasta combo 4: si alguno sale peor, el combo vuelve a empezar.
  const combo = async () => Number((await page.locator("#combo").getAttribute("data-combo")) ?? "0");
  for (let i = 0; i < 30 && (await combo()) < 4; i++) await soltarCerca(page, 0.05);
  expect(await combo()).toBeGreaterThanOrEqual(4);
  await expect(juego(page)).toHaveAttribute("data-musica", "puerto:2");
  await soltarEnExtremo(page);
  await expect.poll(async () => Number(((await juego(page).getAttribute("data-musica")) ?? "").split(":")[1])).toBeLessThan(2);
  expect(errores).toEqual([]);
});

test("con la red lenta, el menú sigue sonando mientras llega la música de la escena: nunca hay un corte en silencio (octava versión)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Basta con escritorio (R17)");
  await sembrarV7(page, { escenas: [], rescatadas: [] });
  await preparar(page, undefined, { audioFalso: true });
  let soltar = () => {};
  const espera = new Promise<void>((listo) => (soltar = listo));
  await page.route(/historia-puerto.*\.mp3/, async (ruta) => {
    await espera;
    await ruta.continue();
  });
  await page.goto("/");
  await abrirAjustes(page);
  await page.keyboard.press("Escape");
  await esperarInicio(page);
  await suena(page, "menu");
  await page.locator("#inicio-jugar").click();
  await expect(juego(page)).toHaveAttribute("data-estado", "historia");
  await page.waitForTimeout(1500);
  await suena(page, "menu");
  soltar();
  await suena(page, "historia-puerto");
});
