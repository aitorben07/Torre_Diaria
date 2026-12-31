// E3 y F1: mapa de niveles a pantalla completa con su ventana, ganar el nivel 1
// y equivalencia de un nivel con `jugar()` en Node (G3). Lo que es solo DOM o
// maquetación va en escritorio (R17).
import { expect, test, type Page } from "@playwright/test";
import { jugar } from "../src/logica/simulacion.ts";
import { abrirNiveles, CLAVE_PROGRESO, CLAVE_V6, conTactil, datosFin, empezarHoy, esperarFinListo, juego, jugarHastaElFin, jugarLibre, jugarNivel, leerProgreso, leerV6, nivelesHasta, pausar, preparar, sembrarProgreso, sembrarV6, soltarSobreObjetivo, VISTOS_DE_PRUEBA } from "./ayudas.ts";

test("con progreso nuevo solo el nivel 1 se puede pulsar (E3)", async ({ page }) => {
  const vigilancia = await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await expect(page.locator("#nivel-1")).toBeEnabled();
  for (let n = 2; n <= 10; n++) await expect(page.locator(`#nivel-${n}`)).toBeDisabled();
  // Solo está el Puerto, con la puerta de la Ciudad encima (sexta versión).
  await expect(page.locator(".nivel-boton")).toHaveCount(10);
  await expect(page.getByRole("img", { name: "Ciudad, cerrada: 0 de 15 estrellas" })).toBeVisible();
  // C13: un nivel solo empieza desde su círculo; no hay «Jugar nivel N».
  await expect(page.getByRole("button", { name: /^Jugar nivel/ })).toHaveCount(0);
  await page.locator("#nivel-1").click();
  await expect(page.locator("#ficha-nivel-titulo")).toHaveText("Nivel 1");
  await expect(page.locator("#ficha-nivel-objetivo")).toHaveText("Coloca 5 piezas");
  await page.locator("#ventana-nivel-cerrar").click();
  // Al volver, se vuelve al inicio, de donde se abrió (E1).
  await page.getByRole("button", { name: "Volver" }).click();
  await expect(juego(page)).toHaveAttribute("data-estado", "inicio");
  expect(vigilancia.errores).toEqual([]);
});

test("ganar el nivel 1 muestra estrellas, desbloquea el 2 y se mantiene tras recargar (E3)", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  const vigilancia = await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  const monedasAntes = (await leerProgreso(page))?.monedas ?? 0;
  await jugarNivel(page, 1);
  await expect(page.locator("#hud-meta")).toHaveText("Meta: 5 piezas");
  await jugarHastaElFin(page, conTactil(testInfo), { centradas: 10 });
  await expect(juego(page)).toHaveAttribute("data-victoria", "true");
  const estrellas = Number(await juego(page).getAttribute("data-estrellas"));
  expect(estrellas).toBeGreaterThanOrEqual(1);
  await expect(page.locator("#fin-estrellas")).toHaveAttribute("data-estrellas", String(estrellas));
  // Lo que pide cada estrella, en tres filas, con las conseguidas marcadas (sexta versión).
  await expect(page.locator("#fin-estrellas .pide")).toHaveText(["100 puntos", "150 puntos", "200 puntos"]);
  await expect(page.locator("#fin-estrellas .conseguido")).toHaveCount(estrellas);
  await expect(page.locator("#fin-titulo")).toHaveText("Nivel 1");
  // C14: las monedas de las estrellas nuevas se cobran (20 cada una), pero el fin del nivel no las enseña.
  await expect(page.locator("#fin-monedas")).toBeHidden();
  await expect(page.locator("#boton-otra-vez")).toHaveText("Siguiente nivel");
  expect((await leerProgreso(page))?.niveles).toEqual({ 1: estrellas });
  expect((await leerProgreso(page))?.monedas).toBe(monedasAntes + 20 * estrellas);

  // Volver al mapa desde el fin centra el 2, el siguiente disponible (F1).
  await esperarFinListo(page);
  await page.locator("#boton-mapa").click();
  await expect(juego(page)).toHaveAttribute("data-estado", "niveles");
  await comprobarCentrado(page, 2);

  await page.reload();
  await abrirNiveles(page);
  await expect(page.locator("#nivel-2")).toBeEnabled();
  await expect(page.locator("#nivel-3")).toBeDisabled();
  await expect(page.locator("#nivel-1")).toHaveAttribute("data-estrellas", String(estrellas));
  // El último disponible es el que queda centrado al abrir.
  await comprobarCentrado(page, 2);
  expect(vigilancia.errores).toEqual([]);
  expect(vigilancia.ajenas).toEqual([]);
});

test("«Siguiente nivel» abre el mapa con la ventana del 2, su objetivo y el foco en «Jugar»; «Volver» lleva al inicio (C13)", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await sembrarProgreso(page, { niveles: {} });
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await jugarNivel(page, 1);
  await jugarHastaElFin(page, conTactil(testInfo), { centradas: 10 });
  await esperarFinListo(page);
  await page.locator("#boton-otra-vez").click();
  await expect(juego(page)).toHaveAttribute("data-estado", "niveles");
  await expect(page.locator("#ventana-nivel")).toBeVisible();
  await expect(page.locator("#ficha-nivel-titulo")).toHaveText("Nivel 2");
  await expect(page.locator("#ficha-nivel-objetivo")).toBeVisible();
  await expect(page.locator("#ficha-nivel-objetivo")).not.toBeEmpty();
  await expect(page.locator("#ficha-nivel-jugar")).toBeFocused();
  // Sin hacer, el 2 no enseña sus umbrales de estrellas (C14).
  await expect(page.locator("#ficha-nivel-requisitos")).toBeHidden();
  await page.locator("#ventana-nivel-cerrar").click();
  // «Volver» ya no lleva al fin visto: al inicio.
  await page.getByRole("button", { name: "Volver" }).click();
  await expect(juego(page)).toHaveAttribute("data-estado", "inicio");

  // «Jugar» en la ventana del 2 empieza el 2.
  await abrirNiveles(page);
  await jugarNivel(page, 2);
  await expect(juego(page)).toHaveAttribute("data-estado", "jugando");
});

test("«Mapa» en el fin de un nivel abre el mapa y «Volver» lleva al inicio, no al fin (C13)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo flujo: basta con escritorio (I15)");
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await jugarNivel(page, 1);
  await jugarHastaElFin(page, false);
  await esperarFinListo(page);
  await page.locator("#boton-mapa").click();
  await expect(juego(page)).toHaveAttribute("data-estado", "niveles");
  await page.getByRole("button", { name: "Volver" }).click();
  await expect(juego(page)).toHaveAttribute("data-estado", "inicio");
  await expect(page.getByRole("button", { name: "Jugar", exact: true })).toBeFocused();
});

test("al abrir el mapa con el nivel 8 disponible, su ficha queda visible sin desplazarse (E3)", async ({ page }) => {
  await sembrarProgreso(page, { niveles: { 1: 3, 2: 3, 3: 2, 4: 1, 5: 3, 6: 2, 7: 1 } });
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await expect(page.locator("#nivel-8")).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#nivel-8")).toBeEnabled();
  await expect(page.locator("#nivel-9")).toBeDisabled();
  await expect(page.locator("#niveles-estrellas")).toHaveText("15");
  // Sin monedas en el mapa: solo las estrellas (C14).
  await expect(page.locator("#niveles svg.moneda")).toHaveCount(0);
  // La Ciudad ya tiene sus 15 estrellas, pero hasta pasar el 10 su puerta sigue ahí.
  await expect(page.locator("#mapa-puerta")).toHaveClass(/completa/);
  await expect(page.locator("#niveles-estrellas-total")).toHaveText("/30");
  // La tarjeta del inicio dice las estrellas, y el siguiente nivel en su aria-label (E2, C8).
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /^Niveles/ })).toHaveAttribute("aria-label", "Niveles: nivel 8, 15 estrellas");
  await expect(page.locator("#tarjeta-estrellas")).toHaveText("15");
});

test("perder un nivel ofrece Repetir y Mapa; el nivel en pantalla equivale a jugar() en Node (E3, G3)", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  const vigilancia = await preparar(page);
  await sembrarProgreso(page, { niveles: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 } });
  await page.goto("/");
  await abrirNiveles(page);
  // El 7: dos piezas centradas y las demás en el extremo, que caen.
  await jugarNivel(page, 7);
  await jugarHastaElFin(page, conTactil(testInfo), { centradas: 2 });
  await expect(juego(page)).toHaveAttribute("data-victoria", "false");
  await expect(page.locator("#boton-otra-vez")).toHaveText("Repetir");
  await expect(page.locator("#boton-mapa")).toBeVisible();
  await expect(page.locator("#fin-objetivo")).toHaveText("Sin superar: Aplasta 3 bichos");

  const fin = await datosFin(page);
  expect(fin.semilla).toBe("nivel-7-1");
  const enNode = jugar(fin.semilla, fin.toques, { ...fin.opciones, ayudas: fin.ayudas });
  expect(enNode.terminada).toBe(true);
  expect(enNode.victoria).toBe(false);
  expect(enNode.puntos).toBe(fin.puntos);
  expect(enNode.altura).toBeCloseTo(fin.altura, 9);
  // Perder no guarda el nivel, y cuenta para la ayuda (sexta versión).
  expect((await leerProgreso(page))?.niveles[7]).toBeUndefined();
  expect((await leerV6(page))?.derrotas).toEqual({ nivel: 7, seguidas: 1 });
  expect(vigilancia.errores).toEqual([]);
});

test("tras 3 derrotas seguidas en un nivel, se empieza con una vida más (sexta versión)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await preparar(page);
  await sembrarProgreso(page, { niveles: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 } });
  await page.addInitScript(([clave, valor]) => localStorage.setItem(clave, valor), [CLAVE_V6, JSON.stringify({ derrotas: { nivel: 6, seguidas: 3 } })] as const);
  await page.goto("/");
  await abrirNiveles(page);
  await jugarNivel(page, 6);
  await expect(juego(page)).toHaveAttribute("data-vidas", "3");
});

type Caja = { x: number; y: number; width: number; height: number };
const SE_CRUZAN = (a: Caja, b: Caja) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** Cajas del nivel `n`, del mapa y de las fichas del margen de arriba. */
function medirMapa(page: Page, n: number) {
  return page.evaluate((n) => {
    const caja = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    };
    const mapa = document.getElementById("mapa")!;
    const margenes = [...document.querySelectorAll(".niveles-arriba > *")].map((el) => ({ id: el.id || el.className, caja: caja(el) }));
    const ficha = caja(document.getElementById(`nivel-${n}`)!);
    // Desplazamiento que deja el nivel en el centro, dentro de lo que el mapa permite.
    const ideal = mapa.scrollTop + ficha.y + ficha.height / 2 - (mapa.getBoundingClientRect().y + mapa.clientHeight / 2);
    const posible = Math.min(Math.max(ideal, 0), mapa.scrollHeight - mapa.clientHeight);
    return { mapa: caja(mapa), zona: caja(document.getElementById("zona")!), ficha, margenes, scrollTop: mapa.scrollTop, posible, ancho: document.documentElement.scrollWidth };
  }, n);
}

/** El nivel `n` está entero a la vista, centrado hasta donde el mapa deja y sin ninguna ficha del margen encima (F1). */
async function comprobarCentrado(page: Page, n: number, caso = `nivel ${n}`): Promise<void> {
  await expect(page.locator(`#nivel-${n}`)).toBeInViewport({ ratio: 1 });
  const m = await medirMapa(page, n);
  expect(Math.abs(m.scrollTop - m.posible), `${caso}: centrado`).toBeLessThanOrEqual(2);
  expect(m.ficha.y, caso).toBeGreaterThanOrEqual(m.mapa.y);
  expect(m.ficha.y + m.ficha.height, caso).toBeLessThanOrEqual(m.mapa.y + m.mapa.height);
  for (const margen of m.margenes) expect(SE_CRUZAN(m.ficha, margen.caja), `${caso}: ${margen.id} tapa el nivel`).toBe(false);
}

test("el mapa ocupa al menos el 85 % del alto de la zona y todo el ancho, y no se ven el HUD ni la barra (F1, C16)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo maquetación: basta con escritorio (R17)");
  await preparar(page);
  for (const tam of [
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(tam);
    await page.goto("/");
    await abrirNiveles(page);
    const caso = `${tam.width}×${tam.height}`;
    const m = await medirMapa(page, 1);
    expect(m.mapa.height, caso).toBeGreaterThanOrEqual(0.85 * m.zona.height);
    // Desde C16, todo el ancho también en escritorio.
    expect(Math.abs(m.mapa.width - tam.width), caso).toBeLessThanOrEqual(1);
    expect(Math.abs(m.mapa.x + m.mapa.width / 2 - tam.width / 2), caso).toBeLessThanOrEqual(1);
    await expect(page.locator("#hud"), caso).toBeHidden();
    await expect(page.locator(".barra, #barra"), caso).toHaveCount(0);
  }
});

test("con el nivel 8 disponible, su ficha está entera a la vista y no la tapa ninguna ficha del margen, sin desplazamiento horizontal (F1, R15)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo maquetación: basta con escritorio (R17)");
  await sembrarProgreso(page, { niveles: { 1: 3, 2: 3, 3: 2, 4: 1, 5: 3, 6: 2, 7: 1 } }, false);
  await preparar(page);
  for (const tam of [
    { width: 320, height: 568 },
    { width: 360, height: 640 },
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
    { width: 1280, height: 600 },
  ]) {
    await page.setViewportSize(tam);
    await page.goto("/");
    await abrirNiveles(page);
    const caso = `${tam.width}×${tam.height}`;
    await comprobarCentrado(page, 8, caso);
    expect((await medirMapa(page, 8)).ancho, caso).toBeLessThanOrEqual(tam.width);
    // La ventana del nivel tampoco se sale por los lados.
    await page.locator("#nivel-8").click();
    await expect(page.locator("#ventana-nivel")).toBeVisible();
    const ventana = await page.locator("#ventana-nivel .ventana-papel").boundingBox();
    expect(ventana!.x, caso).toBeGreaterThanOrEqual(0);
    expect(ventana!.x + ventana!.width, caso).toBeLessThanOrEqual(tam.width);
    expect(ventana!.y + ventana!.height, caso).toBeLessThanOrEqual(tam.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), caso).toBeLessThanOrEqual(tam.width);
  }
});

test("tocar un nivel abre su ventana, que cierran Escape y «Cerrar», y su «Jugar» lo empieza; los candados no responden (F1, C13, C14)", async ({ page }) => {
  const vigilancia = await preparar(page);
  await sembrarProgreso(page, { niveles: { 1: 3, 2: 3, 3: 2, 4: 1, 5: 3, 6: 2, 7: 1 } });
  await page.goto("/");
  await abrirNiveles(page);
  const ventana = page.locator("#ventana-nivel");
  await expect(ventana).toBeHidden();

  // Tocar el 5 abre su ventana: título, objetivo, requisitos, «Repetir» y «Cerrar».
  await page.locator("#nivel-5").click();
  await expect(ventana).toBeVisible();
  await expect(page.locator("#ficha-nivel-titulo")).toHaveText("Nivel 5");
  await expect(page.locator("#ficha-nivel-objetivo")).not.toBeEmpty();
  await expect(page.locator("#ficha-nivel-requisitos .pide")).toHaveText(["En 8 piezas", "En 6 piezas", "En 5 piezas"]);
  await expect(page.locator("#ficha-nivel-requisitos .conseguido")).toHaveCount(3);
  await expect(page.locator("#ficha-nivel-jugar")).toHaveAccessibleName("Repetir el nivel 5");
  await expect(page.locator("#ficha-nivel-jugar")).toBeFocused();
  // Escape cierra solo la ventana: el mapa sigue y el foco vuelve a la pegatina.
  await page.keyboard.press("Escape");
  await expect(ventana).toBeHidden();
  await expect(juego(page)).toHaveAttribute("data-estado", "niveles");

  // El 7, con 1 estrella: solo la primera fila marcada (C14).
  await page.locator("#nivel-7").click();
  await expect(page.locator("#ficha-nivel-requisitos li")).toHaveCount(3);
  await expect(page.locator("#ficha-nivel-requisitos .conseguido .solo-lectores")).toHaveText("1 estrella: En 12 piezas. Conseguido");
  await page.keyboard.press("Escape");
  await expect(ventana).toBeHidden();

  // El 8, sin completar: solo su objetivo, sin umbrales (C14), y «Jugar»; «Cerrar» la cierra.
  await page.locator("#nivel-8").click();
  await expect(ventana).toBeVisible();
  await expect(page.locator("#ficha-nivel-titulo")).toHaveText("Nivel 8");
  await expect(page.locator("#ficha-nivel-requisitos")).toBeHidden();
  await expect(page.locator("#ventana-nivel")).not.toContainText(/estrella/);
  await expect(page.locator("#ficha-nivel-jugar")).toHaveAccessibleName("Jugar el nivel 8");
  await page.getByRole("button", { name: "Cerrar" }).click();
  await expect(ventana).toBeHidden();
  await expect(juego(page)).toHaveAttribute("data-estado", "niveles");

  // Con candado, el 9 y el 10 no responden ni a un clic forzado.
  for (const n of [9, 10]) {
    await expect(page.locator(`#nivel-${n}`)).toBeDisabled();
    await page.locator(`#nivel-${n}`).click({ force: true });
    await expect(ventana).toBeHidden();
    await expect(juego(page)).toHaveAttribute("data-estado", "niveles");
  }

  // «Jugar» en la ventana del 8 lo empieza.
  await jugarNivel(page, 8);
  await expect(juego(page)).toHaveAttribute("data-estado", "jugando");
  expect(vigilancia.errores).toEqual([]);
});

test("«Jugar» en la ventana de un nivel ya superado, también con 0 estrellas, lo repite (F1; D4 de la sexta versión)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await sembrarProgreso(page, { niveles: { 1: 3, 2: 0 } });
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await expect(page.locator("#nivel-3")).toBeEnabled();
  await expect(page.locator("#nivel-2")).toHaveClass(/hecho/);
  await page.locator("#nivel-2").click();
  await page.getByRole("button", { name: "Repetir el nivel 2" }).click();
  await expect(juego(page)).toHaveAttribute("data-estado", "jugando");
  await expect(juego(page)).toHaveAttribute("data-nivel", "2");
});

test("en 320×568 sin progreso, ningún nivel queda bajo las fichas de arriba, ni al abrir ni al desplazar el mapa (F1)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo maquetación: basta con escritorio (R17)");
  await page.setViewportSize({ width: 320, height: 568 });
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  /** Niveles cuya parte visible (recortada por el mapa) toca una ficha de arriba. */
  const tapados = () =>
    page.evaluate(() => {
      const mapa = document.getElementById("mapa")!.getBoundingClientRect();
      const fichas = [...document.querySelectorAll(".niveles-arriba > *")].map((el) => el.getBoundingClientRect());
      return [...document.querySelectorAll<HTMLElement>(".nivel-boton")]
        .filter((nivel) => {
          const r = nivel.getBoundingClientRect();
          const arriba = Math.max(r.top, mapa.top);
          const abajo = Math.min(r.bottom, mapa.bottom);
          if (abajo <= arriba) return false;
          return fichas.some((f) => r.left < f.right && f.left < r.right && arriba < f.bottom && f.top < abajo);
        })
        .map((nivel) => nivel.id);
    });
  expect(await tapados(), "al abrir").toEqual([]);
  const alto = await page.locator("#mapa").evaluate((mapa) => mapa.scrollHeight - mapa.clientHeight);
  for (let y = 0; y <= alto; y += 40) {
    await page.locator("#mapa").evaluate((mapa, y) => mapa.scrollTo(0, y), y);
    expect(await tapados(), `desplazado ${y} px`).toEqual([]);
  }
});

test("en 1280×800 y 1280×600 el mapa ocupa toda la ventana, con los niveles y el camino centrados (C16)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo maquetación: basta con escritorio (I15)");
  await preparar(page);
  for (const tam of [
    { width: 1280, height: 800 },
    { width: 1280, height: 600 },
  ]) {
    await page.setViewportSize(tam);
    await page.goto("/");
    await abrirNiveles(page);
    const caso = `${tam.width}×${tam.height}`;
    const m = await page.evaluate(() => {
      const caja = (id: string) => document.getElementById(id)!.getBoundingClientRect().toJSON() as DOMRect;
      const niveles = [...document.querySelectorAll(".nivel-boton")].map((el) => el.getBoundingClientRect());
      const izquierda = Math.min(...niveles.map((r) => r.left));
      const derecha = Math.max(...niveles.map((r) => r.right));
      // Los centros de las pegatinas (cada una lleva su giro, que ensancha su caja de forma distinta).
      const centros = niveles.map((r) => r.left + r.width / 2);
      const centro = (Math.min(...centros) + Math.max(...centros)) / 2;
      return { niveles: caja("niveles").width, mapa: caja("mapa").width, sendero: caja("mapa-sendero"), izquierda, derecha, centro, ancho: document.documentElement.scrollWidth };
    });
    expect(Math.abs(m.niveles - tam.width), caso).toBeLessThanOrEqual(1);
    expect(Math.abs(m.mapa - tam.width), caso).toBeLessThanOrEqual(1);
    expect(m.ancho, caso).toBeLessThanOrEqual(tam.width);
    expect(m.izquierda, caso).toBeGreaterThanOrEqual(0);
    expect(m.derecha, caso).toBeLessThanOrEqual(tam.width);
    // El camino, centrado en la ventana y sin estirarse a lo ancho.
    expect(Math.abs(m.sendero.left + m.sendero.width / 2 - tam.width / 2), caso).toBeLessThanOrEqual(2);
    expect(Math.abs(m.centro - tam.width / 2), caso).toBeLessThanOrEqual(2);
    expect(m.sendero.width, caso).toBeLessThanOrEqual(32 * 16 + 1);
  }
});

test("en 390×844 y 320×568 el mapa sigue midiendo todo el ancho de la pantalla (C16)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo maquetación: basta con escritorio (I15)");
  await preparar(page);
  for (const tam of [
    { width: 390, height: 844 },
    { width: 320, height: 568 },
  ]) {
    await page.setViewportSize(tam);
    await page.goto("/");
    await abrirNiveles(page);
    const ancho = await page.locator("#mapa").evaluate((el) => el.getBoundingClientRect().width);
    expect(Math.abs(ancho - tam.width), `${tam.width}×${tam.height}`).toBeLessThanOrEqual(1);
  }
});

test("la pausa de un nivel muestra su objetivo y los tres botones; la de la libre y la del reto, no (C15)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (I15)");
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await jugarNivel(page, 1);
  await pausar(page);
  await expect(page.locator("#pausa-objetivo")).toHaveText("Coloca 5 piezas");
  for (const nombre of ["Seguir", "Ajustes", "Inicio"]) await expect(page.locator("#pausa").getByRole("button", { name: nombre, exact: true })).toBeVisible();
  await page.locator("#pausa-inicio").click();
  await expect(juego(page)).toHaveAttribute("data-estado", "inicio");
  await jugarLibre(page);
  await pausar(page);
  await expect(page.locator("#pausa-objetivo")).toBeHidden();
  await page.locator("#pausa-inicio").click();
  await empezarHoy(page);
  await pausar(page);
  await expect(page.locator("#pausa-objetivo")).toBeHidden();
});

test("en 320×568 la pausa del nivel 10, con el objetivo más largo, cabe sin desplazamiento (C15)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo maquetación: basta con escritorio (I15)");
  await page.setViewportSize({ width: 320, height: 568 });
  await sembrarProgreso(page, { niveles: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1 } });
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await jugarNivel(page, 10);
  await pausar(page);
  await expect(page.locator("#pausa-objetivo")).not.toBeEmpty();
  const pausa = await page.locator("#pausa").evaluate((el) => ({ desborda: el.scrollHeight - el.clientHeight, abajo: el.getBoundingClientRect().bottom }));
  expect(pausa.desborda).toBeLessThanOrEqual(1);
  expect(pausa.abajo).toBeLessThanOrEqual(568);
});

test("al abrir el mapa se ve centrado el nivel actual en los cuatro mundos, y el título es el de su mundo (D3 de la quinta versión)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo maquetación: basta con escritorio (R17)");
  test.setTimeout(90_000);
  // Los mundos ya estrenados: el mapa no se mueve solo.
  await sembrarV6(page, { mundos: ["ciudad", "nubes", "glaciar"] });
  await preparar(page);
  await page.goto("/");
  for (const [n, mundo, tramo] of [
    [1, "Puerto", "puerto"],
    [11, "Ciudad", "ciudad"],
    [26, "Nubes", "nubes"],
    [40, "Nubes", "nubes"],
    [41, "Glaciar", "glaciar"],
    [55, "Glaciar", "glaciar"],
  ] as const) {
    await page.evaluate(
      ([clave, n, vistos]) => localStorage.setItem(clave, JSON.stringify({ version: 3, vistos, niveles: Object.fromEntries(Array.from({ length: n - 1 }, (_, i) => [i + 1, 2])) })),
      [CLAVE_PROGRESO, n, VISTOS_DE_PRUEBA] as const,
    );
    for (const tam of [
      { width: 320, height: 568 },
      { width: 390, height: 844 },
      { width: 1280, height: 800 },
    ]) {
      const caso = `nivel ${n} en ${tam.width}×${tam.height}`;
      await page.setViewportSize(tam);
      await page.goto("/");
      await abrirNiveles(page);
      await comprobarCentrado(page, n, caso);
      await expect(page.locator("#niveles-mundo"), caso).toHaveText(mundo);
      await expect(page.locator("#niveles"), caso).toHaveAttribute("data-mundo", tramo);
      expect((await medirMapa(page, n)).ancho, caso).toBeLessThanOrEqual(tam.width);
    }
  }
  // Al bajar hasta el pie, el título vuelve a ser el del Puerto.
  await page.locator("#mapa").evaluate((mapa) => mapa.scrollTo(0, mapa.scrollHeight));
  await expect(page.locator("#niveles-mundo")).toHaveText("Puerto");
});

test("los niveles 5, 10 y 25 dicen lo que desbloquean hasta completarlos, y la ventana, la mecánica del nivel (D3)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await sembrarProgreso(page, { version: 3, niveles: Object.fromEntries(Array.from({ length: 54 }, (_, i) => [i + 1, 1])) }, false);
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await expect(page.locator(".desbloquea")).toHaveCount(0);
  // La mecánica, con su símbolo: el nombre solo lo oyen los lectores (sexta versión).
  for (const [n, nombres] of [
    [11, ["Con viento"]],
    [26, ["Plataforma móvil"]],
    [21, ["Con viento", "Plataforma móvil"]],
    [41, ["Con hielo"]],
    [55, ["Con viento", "Plataforma móvil", "Con hielo", "Batalla con el jefe"]],
  ] as const) {
    await page.locator(`#nivel-${n}`).click();
    await expect(page.locator("#ficha-nivel-mecanica svg")).toHaveCount(nombres.length);
    for (const nombre of nombres) await expect(page.locator("#ficha-nivel-mecanica").getByRole("img", { name: nombre })).toBeVisible();
    await expect(page.locator("#ventana-nivel")).not.toContainText(/viento|plataforma|hielo/i);
    await page.keyboard.press("Escape");
  }
  await page.locator("#nivel-3").click();
  await expect(page.locator("#ficha-nivel-mecanica")).toBeHidden();
});

test("sin progreso, el mapa anuncia las funciones del Puerto y ninguna etiqueta tapa otro nivel ni se sale en 320×568 (D3)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo maquetación: basta con escritorio (R17)");
  await page.setViewportSize({ width: 320, height: 568 });
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await expect(page.locator(".desbloquea")).toHaveText(["Desbloquea: Misiones diarias", "Desbloquea: Guardar pieza"]);
  const cajas = await page.evaluate(() => {
    const caja = (el: Element) => el.getBoundingClientRect().toJSON() as { x: number; y: number; width: number; height: number };
    return { etiquetas: [...document.querySelectorAll(".desbloquea")].map(caja), niveles: [...document.querySelectorAll(".nivel-boton")].map(caja) };
  });
  for (const etiqueta of cajas.etiquetas) {
    expect(etiqueta.x).toBeGreaterThanOrEqual(0);
    expect(etiqueta.x + etiqueta.width).toBeLessThanOrEqual(320);
    for (const nivel of cajas.niveles) expect(SE_CRUZAN(etiqueta, nivel)).toBe(false);
  }
});

test("pasado con 0 estrellas, la ventana enseña tres filas sin marcar, una debajo de otra, en 320, 390 y 1280 (sexta versión)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo maquetación: basta con escritorio (R17)");
  await sembrarProgreso(page, { niveles: { 1: 0 } });
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await page.locator("#nivel-1").click();
  const filas = page.locator("#ficha-nivel-requisitos li");
  await expect(filas).toHaveCount(3);
  await expect(page.locator("#ficha-nivel-requisitos .conseguido")).toHaveCount(0);
  // Quieta: al abrirse se asoma girada.
  await page.locator("#ventana-nivel .ventana-papel").evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  for (const [width, height] of [[320, 568], [390, 844], [1280, 800]] as const) {
    await page.setViewportSize({ width, height });
    const cajas = await filas.evaluateAll((nodos) => nodos.map((n) => ({ ...(n.getBoundingClientRect().toJSON() as DOMRect), estrellas: n.querySelectorAll("svg.estrella").length })));
    expect(cajas.map((c) => c.estrellas)).toEqual([1, 2, 3]);
    for (const i of [1, 2]) {
      expect(cajas[i]!.top, `${width} px, fila ${i + 1}`).toBeGreaterThanOrEqual(cajas[i - 1]!.bottom);
      expect(cajas[i]!.left).toBe(cajas[0]!.left);
    }
  }
});

test("pasar un nivel con 0 estrellas se celebra igual: «Superado», tres filas sin marcar y «Siguiente nivel» (sexta versión)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Basta con escritorio (R17)");
  test.setTimeout(90_000);
  await sembrarProgreso(page, { niveles: { 1: 1, 2: 1 } });
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  // El 3 pide 4 perfectos y su primera estrella, en 8 piezas: cinco desviadas y cuatro centradas son 9.
  await jugarNivel(page, 3);
  for (let i = 0; i < 5; i++) await soltarSobreObjetivo(page, i % 2 === 0 ? 0.3 : -0.3);
  for (let i = 0; i < 12 && (await juego(page).getAttribute("data-estado")) === "jugando"; i++) await soltarSobreObjetivo(page);
  await expect(juego(page)).toHaveAttribute("data-victoria", "true");
  await expect(juego(page)).toHaveAttribute("data-estrellas", "0");
  await expect(page.locator("#fin-objetivo")).toHaveText("Superado: Haz 4 perfectos");
  await expect(page.locator("#fin-estrellas li")).toHaveCount(3);
  await expect(page.locator("#fin-estrellas .conseguido")).toHaveCount(0);
  await expect(page.locator("#boton-otra-vez")).toHaveText("Siguiente nivel");
});

test("con la puerta siguiente cerrada, el botón principal del fin es «Mapa» y lleva al mapa (sexta versión)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Basta con escritorio (R17)");
  test.setTimeout(150_000);
  await sembrarProgreso(page, { niveles: Object.fromEntries(Array.from({ length: 9 }, (_, i) => [i + 1, 1])) });
  await sembrarV6(page, {});
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await jugarNivel(page, 10);
  for (let i = 0; i < 40 && (await juego(page).getAttribute("data-estado")) === "jugando"; i++) await soltarSobreObjetivo(page);
  await expect(juego(page)).toHaveAttribute("data-victoria", "true");
  await expect(page.locator("#fin button:visible")).toHaveText(["Mapa", "Compartir"]);
  await esperarFinListo(page);
  await page.locator("#boton-otra-vez").click();
  await expect(juego(page)).toHaveAttribute("data-estado", "niveles");
});

test("con la ayuda por derrotas, el objetivo dice las vidas con las que se juega (sexta versión)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await sembrarProgreso(page, { niveles: Object.fromEntries(Array.from({ length: 22 }, (_, i) => [i + 1, 2])) });
  await sembrarV6(page, { derrotas: { nivel: 23, seguidas: 3 } });
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await page.locator("#nivel-23").click();
  // El 23 se juega con 2 vidas; con la ayuda, con 3, y el objetivo ya no las dice.
  await expect(page.locator("#ficha-nivel-objetivo")).toHaveText("Alcanza 4 paquetes");
  await page.locator("#ficha-nivel-jugar").click();
  await expect(page.locator("#vidas")).toHaveAttribute("aria-label", "3 vidas");
  await pausar(page);
  await expect(page.locator("#pausa-objetivo")).toHaveText("Alcanza 4 paquetes");
});

/** Los niveles 1 a `hasta`, pasados, con `total` estrellas entre todos. */
const conEstrellas = (hasta: number, total: number) =>
  Object.fromEntries(Array.from({ length: hasta }, (_, i) => [i + 1, Math.min(3, Math.floor(total / hasta) + (i < total % hasta ? 1 : 0))]));

test("la puerta de la Ciudad se abre con 15 estrellas y el 10 pasado, con sus nubes apartándose una vez; tras las Nubes, la del Glaciar, y después ninguna (sexta versión)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await sembrarV6(page, {});
  await sembrarProgreso(page, { niveles: conEstrellas(10, 12) });
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  const puerta = page.locator("#mapa-puerta");
  const niveles = page.locator(".nivel-boton");
  await expect(niveles).toHaveCount(10);
  await expect(puerta).toHaveAccessibleName("Ciudad, cerrada: 12 de 15 estrellas");
  await expect(puerta.locator(".cartel:visible")).toHaveText("12/15");
  await expect(page.locator("#niveles-estrellas-total")).toHaveText("/30");
  // Encima de la puerta no hay nada: es lo más alto a lo que se llega.
  const arriba = await page.locator("#mapa").evaluate((mapa) => {
    mapa.scrollTo(0, 0);
    return document.getElementById("mapa-puerta")!.getBoundingClientRect().top - mapa.getBoundingClientRect().top;
  });
  expect(Math.abs(arriba)).toBeLessThanOrEqual(1);

  // Con 15, la Ciudad entera y la puerta siguiente, y las nubes se apartan.
  const cambiar = (datos: object) =>
    page.evaluate(([clave, nuevos]) => localStorage.setItem(clave, JSON.stringify({ ...JSON.parse(localStorage.getItem(clave)!), ...JSON.parse(nuevos) })), [CLAVE_PROGRESO, JSON.stringify(datos)] as const);
  await cambiar({ niveles: conEstrellas(10, 15) });
  await page.reload();
  await abrirNiveles(page);
  await expect(niveles).toHaveCount(25);
  await expect(page.locator(".apertura .cartel")).toHaveCount(1);
  await expect(puerta).toHaveAccessibleName("Nubes, cerradas: 15 de 30 estrellas");
  await expect(page.locator(".apertura")).toHaveCount(0);
  expect((await leerV6(page))!.mundos).toContain("ciudad");
  await page.getByRole("button", { name: "Volver" }).click();
  await abrirNiveles(page);
  await expect(page.locator(".apertura")).toHaveCount(0);

  await cambiar({ niveles: conEstrellas(25, 30) });
  await page.reload();
  await abrirNiveles(page);
  await expect(niveles).toHaveCount(40);
  await expect(page.locator("#niveles-estrellas-total")).toHaveText("/120");

  // Los 40 pasados, sin llegar a 45: el Glaciar está cerrado y no se pierde nada.
  await cambiar({ niveles: conEstrellas(40, 44) });
  await page.reload();
  await abrirNiveles(page);
  await expect(niveles).toHaveCount(40);
  await expect(puerta).toHaveAccessibleName("Glaciar, cerrado: 44 de 45 estrellas");
  await expect(page.locator(".nivel-boton:disabled")).toHaveCount(0);

  await cambiar({ niveles: conEstrellas(40, 45) });
  await page.reload();
  await abrirNiveles(page);
  await expect(niveles).toHaveCount(55);
  await expect(page.locator(".apertura")).toHaveCount(1);
  await expect(page.locator("#nivel-41")).toBeEnabled();
  // Detrás del último mundo, las nubes dicen que la historia sigue.
  await expect(page.getByRole("button", { name: "Continuará: ver el final otra vez" })).toBeAttached();
  await expect(puerta.locator(".cartel:visible")).toHaveText("Continuará");
  await expect(page.locator("#niveles-estrellas-total")).toHaveText("/165");
  await expect.poll(async () => (await leerV6(page))!.mundos).toContain("glaciar");
});

test("con movimiento reducido, un mundo recién abierto se ve sin apartar las nubes (sexta versión)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await sembrarV6(page, {});
  await sembrarProgreso(page, { niveles: conEstrellas(10, 15) });
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  await expect(page.locator(".nivel-boton")).toHaveCount(25);
  await expect(page.locator(".apertura")).toHaveCount(0);
  await expect.poll(async () => (await leerV6(page))!.mundos).toContain("ciudad");
});

for (const [ancho, alto] of [[320, 568], [390, 844], [1280, 800]] as const) {
  test(`a ${ancho} px, el paisaje del mapa nace de los bordes y no corta ningún nivel ni sus estrellas (sexta versión)`, async ({ page }, testInfo) => {
    test.skip(conTactil(testInfo), "El ancho lo fija la prueba: basta con escritorio (R17)");
    await page.setViewportSize({ width: ancho, height: alto });
    await sembrarProgreso(page, { niveles: nivelesHasta(54) });
    await preparar(page);
    await page.goto("/");
    await abrirNiveles(page);
    await expect(page.locator(".nivel-boton")).toHaveCount(55);
    const fallos = await page.evaluate(() => {
      const lienzo = document.createElement("canvas").getContext("2d")!;
      /** Los trazados de un dibujo, con los de los que lleva dentro. */
      const trazados = (id: string): Path2D[] =>
        [...document.getElementById(id)!.children].flatMap((n) => (n.localName === "use" ? trazados(n.getAttribute("href")!.slice(1)) : n.classList.contains("m-hierro") ? [] : [new Path2D(n.getAttribute("d")!)]));
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const plano = document.querySelector(".masas")!.getBoundingClientRect();
      const mapa = document.getElementById("mapa")!.getBoundingClientRect();
      const masas = [...document.querySelectorAll(".masa")].map((masa) => {
        const ancho = plano.width * 0.45;
        const alto = parseFloat(masa.getAttribute("height")!) * rem;
        const escala = Math.min(ancho / 176, alto / 312);
        const arriba = plano.top + parseFloat(masa.getAttribute("y")!) * rem + (alto - 312 * escala) / 2;
        const izquierda = masa.classList.contains("izquierda");
        const dibujos = trazados(masa.getAttribute("href")!.slice(1));
        /** Si la masa pinta el punto `x`, `y` de la pantalla. */
        const pinta = (x: number, y: number) => {
          const dx = izquierda ? x - plano.left : plano.right - x;
          return dibujos.some((d) => lienzo.isPointInPath(d, 176 - (ancho - dx) / escala, (y - arriba) / escala));
        };
        return { nombre: `${masa.getAttribute("href")} en ${masa.getAttribute("y")}`, izquierda, arriba, abajo: arriba + 312 * escala, pinta };
      });
      const malos: string[] = [];
      for (const m of masas) {
        const borde = m.izquierda ? mapa.left + 1 : mapa.right - 18;
        let toca = false;
        for (let y = m.arriba; y <= m.abajo; y += 4) toca ||= m.pinta(borde, y);
        if (!toca) malos.push(`${m.nombre} no llega al borde`);
      }
      for (const caja of document.querySelectorAll(".nivel-boton, #mapa-niveles .estrellas")) {
        const { left, right, top, bottom } = caja.getBoundingClientRect();
        for (const m of masas) {
          let corta = false;
          for (let x = left; x <= right; x += 4) for (let y = top; y <= bottom; y += 4) corta ||= m.pinta(x, y);
          if (corta) malos.push(`${m.nombre} corta ${caja.id || `las estrellas de ${caja.parentElement!.querySelector("button")!.id}`}`);
        }
      }
      return { masas: masas.length, malos };
    });
    expect(fallos).toEqual({ masas: 27, malos: [] });
  });
}

test("el cielo de cada mundo empieza con el color en que acaba el de abajo, y el fondo no pasa de 135 nodos, 50 los del mapa (sexta versión)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await sembrarProgreso(page, { niveles: nivelesHasta(54) });
  await preparar(page);
  await page.goto("/");
  await abrirNiveles(page);
  const { cielos, nodos, delMapa } = await page.evaluate(() => ({
    // De abajo arriba, los colores de cada degradado («to top»).
    cielos: [...document.querySelectorAll(".mapa-tramo")].reverse().map((tramo) => getComputedStyle(tramo).backgroundImage.match(/(?:rgb|color)\([^)]*\)/g)!),
    // Todos: los del mapa, su pie y los dibujos que repite.
    nodos: document.querySelectorAll(["#mapa-fondo svg", ".mapa-puerto", ".mapa-dibujos"].flatMap((s) => [s, `${s} *`]).join()).length,
    // Sin los dibujos: lo que crece con cada mundo.
    delMapa: document.querySelectorAll(["#mapa-fondo svg", ".mapa-puerto"].flatMap((s) => [s, `${s} *`]).join()).length,
  }));
  console.log(`Fondo del mapa: ${nodos} nodos, ${delMapa} del mapa`);
  expect(cielos).toHaveLength(4);
  for (let i = 1; i < cielos.length; i++) expect(cielos[i]![0]).toBe(cielos[i - 1]!.at(-1));
  // Los rincones de las Cajas perdidas (octava versión) son dibujos que se definen una vez.
  expect(nodos).toBeLessThanOrEqual(135);
  expect(delMapa).toBeLessThanOrEqual(50);
});
