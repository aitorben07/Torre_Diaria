// J1 de la tercera versión: la Colección pasa a ser la Tienda, con las
// pestañas Objetos (al abrir), Piezas, Escenarios y Grúa; sin «Monedas» en la web
// (R12). Solo DOM: basta con escritorio (R17). El saldo de 999.999 en 320 px
// lo comprueba ya `marcador.spec.ts` con la cabecera de la Tienda.
import { expect, test } from "@playwright/test";
import { abrirRetos, abrirTienda, conTactil, esperarInicio, leerProgreso, leerV6, preparar, sembrarProgreso } from "./ayudas.ts";

const conObjetos = (monedas: number, reloj: number) => ({
  version: 3,
  monedas,
  estadisticas: { piezas: 0, perfectos: 0, comboMax: 0, alturaMax: 0, partidas: 2 },
  objetos: { reloj, cemento: 0, corazon: 0, desbloqueados: ["reloj"] },
});

test.beforeEach(({}, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
});

test("comprar un reloj con 500 monedas deja 500 − 120 y «Tienes 1»; los objetos aún bloqueados no se compran (J1)", async ({ page }) => {
  const vigilancia = await preparar(page);
  await sembrarProgreso(page, conObjetos(500, 0));
  await page.goto("/");
  await abrirTienda(page);
  await expect(page.getByRole("tab", { name: "Objetos" })).toHaveAttribute("aria-selected", "true");
  const reloj = page.locator('[data-articulo="reloj"]');
  await expect(reloj.locator(".estado")).toHaveText("Tienes 0");
  await page.getByRole("button", { name: "Comprar Reloj de arena por 120 monedas" }).click();
  await expect(page.locator("#tienda-monedas")).toHaveText("380");
  await expect(reloj.locator(".estado")).toHaveText("Tienes 1");
  await expect(reloj).toHaveAttribute("data-tienes", "1");
  const p = await leerProgreso(page);
  expect(p?.monedas).toBe(380);
  expect(p?.objetos.reloj).toBe(1);
  // El cemento (4 partidas) y el corazón (6) aún no: dicen cuándo llegan.
  await expect(page.locator('[data-articulo="cemento"] .estado')).toHaveText("Tras 4 partidas");
  await expect(page.locator("#objeto-comprar-cemento")).toBeDisabled();
  await expect(page.locator("#objeto-comprar-corazon")).toBeDisabled();
  // El congelador de racha también está aquí.
  await expect(page.locator('[data-articulo="congelador"] .estado')).toHaveText("Tienes 0");
  expect(vigilancia.errores).toEqual([]);
});

test("con 9 relojes, su botón está desactivado (J1)", async ({ page }) => {
  await preparar(page);
  await sembrarProgreso(page, conObjetos(5000, 9));
  await page.goto("/");
  await abrirTienda(page);
  await expect(page.locator('[data-articulo="reloj"] .estado')).toHaveText("Tienes 9, el máximo");
  await expect(page.locator("#objeto-comprar-reloj")).toBeDisabled();
});

test("las pestañas funcionan con flechas, Inicio, Fin y Tab, con role=tab y aria-selected (J1)", async ({ page }) => {
  await preparar(page);
  await page.goto("/");
  await abrirTienda(page);
  const pestana = (nombre: string) => page.getByRole("tab", { name: nombre });
  await pestana("Objetos").focus();
  await page.keyboard.press("ArrowRight");
  await expect(pestana("Piezas")).toBeFocused();
  await expect(pestana("Piezas")).toHaveAttribute("aria-selected", "true");
  await expect(pestana("Objetos")).toHaveAttribute("aria-selected", "false");
  await expect(page.locator("#articulos")).toHaveAttribute("data-pestana", "tema");
  await page.keyboard.press("End");
  await expect(pestana("Grúa")).toBeFocused();
  await expect(page.locator("#articulos")).toHaveAttribute("data-pestana", "grua");
  await page.keyboard.press("ArrowRight");
  await expect(pestana("Objetos")).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(pestana("Grúa")).toBeFocused();
  await page.keyboard.press("Home");
  await expect(pestana("Objetos")).toHaveAttribute("aria-selected", "true");
  // Con Tab se llega a cada pestaña y Espacio la elige.
  await page.keyboard.press("Tab");
  await expect(pestana("Piezas")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(pestana("Piezas")).toHaveAttribute("aria-selected", "true");
  // Al volver a abrir, otra vez en Objetos.
  await page.keyboard.press("Escape");
  await abrirTienda(page);
  await expect(pestana("Objetos")).toHaveAttribute("aria-selected", "true");
});

test("en la compilación web no hay pestaña «Monedas» (R12)", async ({ page }) => {
  await preparar(page);
  await page.goto("/");
  await abrirTienda(page);
  await expect(page.getByRole("tab")).toHaveCount(4);
  await expect(page.getByRole("tab", { name: "Monedas" })).toHaveCount(0);
  expect(await page.locator("#tienda").innerText()).not.toMatch(/€|v[ií]deo/i);
});

test("en 320 px el texto de cada pestaña cabe en su botón, en una sola fila", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await preparar(page);
  await page.goto("/");
  await abrirTienda(page);
  const medidas = await page.locator("#tienda .pestanas button:not([hidden])").evaluateAll((botones) =>
    botones.map((b) => ({ texto: b.textContent, scroll: b.scrollWidth, cliente: b.clientWidth, arriba: b.getBoundingClientRect().top })),
  );
  expect(medidas.map((m) => m.texto)).toEqual(["Objetos", "Piezas", "Escenarios", "Grúa"]);
  expect(new Set(medidas.map((m) => m.arriba)).size).toBe(1);
  for (const m of medidas) expect(m.scroll, m.texto!).toBeLessThanOrEqual(m.cliente);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("tras comprar un cemento teniendo 2, ninguna pestaña muestra «tienes» fuera de las tarjetas; el estado para lectores lo dice y se vacía al cambiar de pestaña (C2)", async ({ page }) => {
  await preparar(page);
  await sembrarProgreso(page, {
    version: 3,
    monedas: 1000,
    estadisticas: { piezas: 0, perfectos: 0, comboMax: 0, alturaMax: 0, partidas: 5 },
    objetos: { reloj: 0, cemento: 2, corazon: 0, desbloqueados: ["reloj", "cemento"] },
  });
  for (const [ancho, alto] of [
    [390, 844],
    [1280, 800],
  ] as const) {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto("/");
    await abrirTienda(page);
    await page.locator("#objeto-comprar-cemento").click();
    const cemento = page.locator('[data-articulo="cemento"]');
    await expect(cemento).toHaveAttribute("data-tienes", ancho === 390 ? "3" : "4");
    await expect(cemento.locator(".estado")).toHaveText(ancho === 390 ? "Tienes 3" : "Tienes 4");
    // El estado para lectores lleva la compra, en una caja de 1×1 px como mucho.
    const estado = page.locator("#tienda-mensaje");
    await expect(estado).toHaveAttribute("role", "status");
    await expect(estado).toHaveText(`Cemento: tienes ${ancho === 390 ? 3 : 4}`);
    const caja = (await estado.boundingBox())!;
    expect(caja.width).toBeLessThanOrEqual(1);
    expect(caja.height).toBeLessThanOrEqual(1);
    for (const pestana of ["Objetos", "Piezas", "Escenarios", "Grúa"]) {
      await page.getByRole("tab", { name: pestana }).click();
      // Ningún texto visible con «tienes» fuera de #articulos.
      const visibles = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("#tienda *")]
          .filter((el) => !el.closest("#articulos") && el.childElementCount === 0 && /tienes/i.test(el.textContent ?? ""))
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 1 && r.height > 1 && el.checkVisibility();
          }).length,
      );
      expect(visibles, pestana).toBe(0);
      await expect(estado).toHaveText("");
    }
    await page.keyboard.press("Escape");
  }
});

test("la tarjeta comprada late, y sin animación con movimiento reducido (C2)", async ({ page }) => {
  await preparar(page);
  await sembrarProgreso(page, conObjetos(500, 0));
  await page.goto("/");
  await abrirTienda(page);
  await page.locator("#objeto-comprar-reloj").click();
  await expect(page.locator('[data-articulo="reloj"]')).toHaveClass(/late/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("#objeto-comprar-reloj").click();
  const animacion = await page.locator('[data-articulo="reloj"]').evaluate((el) => getComputedStyle(el).animationName);
  expect(animacion).toBe("none");
});

test("el dibujo del congelador mide lo mismo que el del reloj y se ve el hielo; las casillas de Racha llevan rayas si están vacías (C3)", async ({ page }) => {
  await preparar(page);
  for (const [ancho, alto] of [
    [390, 844],
    [1280, 800],
  ] as const) {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto("/");
    await abrirTienda(page);
    const congelador = page.locator('[data-articulo="congelador"] svg.objeto-dibujo');
    const reloj = page.locator('[data-articulo="reloj"] svg.objeto-dibujo');
    const [c, r] = [(await congelador.boundingBox())!, (await reloj.boundingBox())!];
    // En main el congelador medía 24 px de alto (150×24 frente a 150×112 en 390×844, impacto 2.6).
    expect(Math.abs(c.width - r.width), `${ancho}: ancho`).toBeLessThanOrEqual(1);
    expect(Math.abs(c.height - r.height), `${ancho}: alto`).toBeLessThanOrEqual(1);
    expect(await congelador.evaluate((el) => getComputedStyle(el).borderStyle)).not.toBe("dashed");
    // El dibujo se encaja por el alto (la caja es más ancha que alta): se mide contra el alto.
    const hielo = (await congelador.locator("path.hielo").boundingBox())!;
    expect(hielo.height).toBeGreaterThanOrEqual(0.5 * c.height);
    await page.keyboard.press("Escape");
  }
  // Las casillas de congeladores de Retos, en Racha, miden 40×40 px para que quepa su copo (sexta versión), con rayas si están vacías.
  await abrirRetos(page);
  await page.locator("#ver-racha").click();
  const casilla = page.locator("#congeladores .congelador").first();
  const caja = (await casilla.boundingBox())!;
  expect(Math.round(caja.width)).toBe(40);
  expect(Math.round(caja.height)).toBe(40);
  expect(await casilla.evaluate((el) => getComputedStyle(el).borderStyle)).toBe("dashed");
});

test("cada tema y cada lugar enseña su ventaja con un símbolo y pocas palabras; Riso y los de las Cajas perdidas no tienen (D3)", async ({ page }) => {
  await preparar(page);
  await page.goto("/");
  await abrirTienda(page);
  const ventaja = (id: string) => page.locator(`[data-articulo="${id}"] .ventaja`);
  await page.getByRole("tab", { name: "Piezas" }).click();
  await expect(ventaja("riso")).toHaveCount(0);
  await expect(ventaja("oro")).toHaveText("Dorada: +5 monedas");
  await expect(ventaja("oro").locator("svg")).toBeVisible();
  await expect(page.locator("#articulos .ventaja svg")).toHaveCount((await page.locator("#articulos .articulo").count()) - 10);
  await page.getByRole("tab", { name: "Escenarios" }).click();
  await expect(ventaja("puerto")).toHaveText("30 piezas: +3 monedas");
  await expect(ventaja("ciudad")).toHaveText("Menos viento");
  await expect(ventaja("glaciar")).toHaveText("El hielo resbala menos");
  await expect(ventaja("glaciar").locator("svg")).toBeVisible();
});

test("un gancho y una estela se compran una vez, quedan puestos y siguen al recargar; sin monedas, no (3.2)", async ({ page }) => {
  await sembrarProgreso(page, { version: 3, monedas: 2500 });
  const { errores } = await preparar(page);
  await page.goto("/");
  const lienzo = page.locator("#lienzo");
  await expect(lienzo).toHaveAttribute("data-gancho", "gancho-clasico");
  await abrirTienda(page);
  await page.getByRole("tab", { name: "Grúa" }).click();
  await expect(page.locator("#articulos .grupo")).toHaveText(["Ganchos", "Estelas"]);
  await expect(page.locator("#articulos .articulo canvas")).toHaveCount(11);
  // Con el teclado: al comprar, el botón pasa a «En uso» y el foco va a la pestaña, no se pierde.
  await page.getByRole("button", { name: "Comprar Ancla por 800 monedas" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("tab", { name: "Grúa" })).toBeFocused();
  await page.getByRole("button", { name: "Comprar Puntos por 1.000 monedas" }).click();
  await expect(page.locator("#tienda-monedas")).toHaveText("700");
  const estado = (id: string) => page.locator(`[data-articulo="${id}"]`);
  await expect(estado("gancho-ancla")).toHaveAttribute("data-estado-articulo", "equipado");
  await expect(estado("estela-puntos")).toHaveAttribute("data-estado-articulo", "equipado");
  await expect(page.locator("#articulo-gancho-iman")).toBeDisabled();
  await page.reload();
  await esperarInicio(page);
  await expect(lienzo).toHaveAttribute("data-gancho", "gancho-ancla");
  await expect(lienzo).toHaveAttribute("data-estela", "estela-puntos");
  expect((await leerProgreso(page))!.catalogo.comprados).toEqual(["gancho-ancla", "estela-puntos"]);
  expect((await leerV6(page))!.equipado).toMatchObject({ gancho: "gancho-ancla", estela: "estela-puntos" });
  // Se vuelve a lo de siempre sin pagar.
  await abrirTienda(page);
  await page.getByRole("tab", { name: "Grúa" }).click();
  await page.getByRole("button", { name: "Usar Clásico" }).click();
  await expect(lienzo).toHaveAttribute("data-gancho", "gancho-clasico");
  await expect(page.locator("#tienda-monedas")).toHaveText("700");
  expect(errores).toEqual([]);
});
