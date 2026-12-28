// E2, E3 y C2 (tercera versión): pantalla de inicio siempre al abrir, «Jugar»
// con Espacio e Intro sin soltar pieza, tarjetas del inicio, pausa en todos
// los modos y créditos de Ajustes. Lo que es solo DOM o maquetación va en
// escritorio (R17); la pausa y el inicio se prueban también en el móvil.
import { expect, test, type Page } from "@playwright/test";
import { REGLAS } from "../src/logica/simulacion.ts";
import { abrirAjustes, abrirMisiones, abrirRetos, abrirTienda, acelerar, conTactil, DIA, empezarHoy, esperarInicio, irAlInicio, juego, jugarHastaElFin, jugarLibre, pausar, preparar, sembrarProgreso } from "./ayudas.ts";

/** Piezas soltadas en la partida en pantalla (contador de `data-efectos`). */
const soltadas = (page: Page) => page.evaluate(() => (JSON.parse(document.getElementById("juego")!.dataset.efectos ?? "{}") as { soltada?: number }).soltada ?? 0);

/** Espera a que la partida haya dado al menos `n` pasos más que ahora. */
async function esperarPasos(page: Page, n: number): Promise<number> {
  const desde = Number((await juego(page).getAttribute("data-pasos")) ?? "0");
  await expect.poll(async () => Number((await juego(page).getAttribute("data-pasos")) ?? "0")).toBeGreaterThanOrEqual(desde + n);
  return Number(await juego(page).getAttribute("data-pasos"));
}

test("al abrir / se ve el inicio: no cae ninguna pieza, no hay marcador y «Jugar» tiene el foco (E2)", async ({ page }) => {
  const vigilancia = await preparar(page);
  await page.goto("/");
  await esperarInicio(page);
  await expect(page.locator("#inicio")).toBeVisible();
  await expect(page.locator("#hud")).toBeHidden();
  await expect(page.locator("#inicio-jugar")).toBeFocused();
  await page.waitForTimeout(2000);
  // Sin partida no hay pasos ni piezas soltadas.
  await expect(juego(page)).not.toHaveAttribute("data-pasos", /./);
  await expect(juego(page)).toHaveAttribute("data-estado", "inicio");
  expect(await soltadas(page)).toBe(0);
  expect(vigilancia.errores).toEqual([]);
  expect(vigilancia.ajenas).toEqual([]);
});

for (const tecla of ["Space", "Enter"]) {
  test(`con el foco en «Jugar», ${tecla} empieza la partida una sola vez y no suelta ninguna pieza (E2)`, async ({ page }, testInfo) => {
    test.skip(conTactil(testInfo), "Teclado: solo en escritorio");
    await preparar(page);
    await page.goto("/");
    await esperarInicio(page);
    await expect(page.locator("#inicio-jugar")).toBeFocused();
    await page.keyboard.press(tecla);
    await expect(juego(page)).toHaveAttribute("data-estado", "jugando");
    await expect(juego(page)).toHaveAttribute("data-modo", "libre");
    await esperarPasos(page, 30);
    expect(await soltadas(page)).toBe(0);
    await expect(juego(page)).toHaveAttribute("data-fase", "apuntando");
    await expect(juego(page)).toHaveAttribute("data-partidas", "1");
  });
}

test("sin el foco en un botón, Espacio en el inicio equivale a «Jugar» (E2)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Teclado: solo en escritorio");
  await preparar(page);
  await page.goto("/");
  await esperarInicio(page);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("Space");
  await expect(juego(page)).toHaveAttribute("data-estado", "jugando");
  await esperarPasos(page, 30);
  expect(await soltadas(page)).toBe(0);
  await expect(juego(page)).toHaveAttribute("data-partidas", "1");
});

test("la tarjeta del reto lleva la racha y el punto de hoy sin jugar, y abre Retos; jugada, sin punto (E2, C8)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await sembrarProgreso(page, { racha: { actual: 3, mejor: 3, ultimoDia: DIA - 1, congeladores: 0 } });
  await preparar(page);
  await page.goto("/");
  await esperarInicio(page);
  const tarjeta = page.getByRole("button", { name: /^Retos/ });
  await expect(tarjeta).toHaveAccessibleName(`Retos: hoy #${DIA}, sin jugar. Racha de 3 días`);
  await expect(page.locator("#tarjeta-reto .punto")).toBeVisible();
  await expect(page.locator("#tarjeta-racha")).toHaveText("3");
  await expect(page.locator("#tarjeta-racha")).toBeVisible();
  await tarjeta.click();
  await expect(juego(page)).toHaveAttribute("data-estado", "retos");
  await page.keyboard.press("Escape");
  await expect(juego(page)).toHaveAttribute("data-estado", "inicio");
  // El foco vuelve a la tarjeta que abrió el panel.
  await expect(tarjeta).toBeFocused();

  // Con el día de hoy jugado (2.650 puntos con las reglas 3: plata, umbral 2.600 de sus reglas).
  await page.evaluate((dia) => {
    const p = JSON.parse(localStorage.getItem("torre-diaria:progreso")!);
    p.diarios = { [dia]: { puntos: 2650, piezas: 49, altura: 23.5, perfectos: 42, colocadas: "0-48", enSuDia: true, reglas: 3 } };
    p.racha = { actual: 4, mejor: 4, ultimoDia: dia, congeladores: 0 };
    localStorage.setItem("torre-diaria:progreso", JSON.stringify(p));
  }, DIA);
  await page.reload();
  await esperarInicio(page);
  await expect(tarjeta).toHaveAccessibleName(`Retos: hoy #${DIA}, Plata, 2.650 puntos. Racha de 4 días`);
  await expect(page.locator("#tarjeta-reto .punto")).toBeHidden();
  await expect(page.locator("#tarjeta-racha")).toHaveText("4");
});

test("el inicio cabe sin desplazarse en 360×640 y 320×568, con 999.999 monedas en su ficha (E2)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo maquetación: basta con escritorio (R17)");
  await sembrarProgreso(page, { monedas: 999_999 });
  await preparar(page);
  await page.goto("/");
  await esperarInicio(page);
  for (const tam of [
    { width: 360, height: 640 },
    { width: 320, height: 568 },
    { width: 1280, height: 600 },
  ]) {
    await page.setViewportSize(tam);
    const m = await page.evaluate(() => {
      const caja = (id: string) => document.getElementById(id)!.getBoundingClientRect();
      const ficha = document.getElementById("inicio-monedas")!;
      const inicio = document.getElementById("inicio")!;
      const botones = [...inicio.querySelectorAll("button")].map((b) => b.getBoundingClientRect());
      return {
        texto: document.getElementById("inicio-monedas-numero")!.textContent,
        ficha: { scroll: ficha.scrollWidth, cliente: ficha.clientWidth },
        inicio: { scroll: inicio.scrollHeight, cliente: inicio.clientHeight },
        documento: { ancho: document.documentElement.scrollWidth, alto: document.documentElement.scrollHeight },
        abajo: Math.max(...botones.map((b) => b.bottom)),
        derecha: Math.max(...botones.map((b) => b.right)),
        jugar: caja("inicio-jugar"),
      };
    });
    const caso = `${tam.width}×${tam.height}`;
    expect(m.texto, caso).toBe("999.999");
    expect(m.ficha.scroll, `ficha de monedas ${caso}`).toBeLessThanOrEqual(m.ficha.cliente);
    expect(m.inicio.scroll, `alto del inicio ${caso}`).toBeLessThanOrEqual(m.inicio.cliente);
    expect(m.documento.ancho, caso).toBeLessThanOrEqual(tam.width);
    expect(m.documento.alto, caso).toBeLessThanOrEqual(tam.height);
    expect(m.abajo, caso).toBeLessThanOrEqual(tam.height);
    expect(m.derecha, caso).toBeLessThanOrEqual(tam.width);
    expect(m.jugar.height, caso).toBeGreaterThanOrEqual(56);
  }
});

test("en la pausa la partida no avanza y al seguir la pieza continúa desde la misma x (E3)", async ({ page }) => {
  const vigilancia = await preparar(page);
  await page.goto("/");
  await jugarLibre(page);
  await esperarPasos(page, 10);
  await pausar(page);
  await expect(page.locator("#hud-puntos")).toBeVisible();
  await expect(page.locator("#boton-pausa")).toBeHidden();
  const x = await juego(page).getAttribute("data-x");
  const pasos = await juego(page).getAttribute("data-pasos");
  await page.waitForTimeout(2000);
  expect(await juego(page).getAttribute("data-pasos")).toBe(pasos);
  expect(await juego(page).getAttribute("data-x")).toBe(x);
  // Un toque en el panel no suelta la pieza.
  await page.locator("#pausa h2").click();
  // Al seguir, el primer paso sale de la misma x: la pieza no salta.
  const primera = await page.evaluate(
    (antes) =>
      new Promise<{ x: number; pasos: number }>((listo) => {
        const el = document.getElementById("juego")!;
        const mirar = () => {
          if (el.dataset.pasos !== antes) return listo({ x: Number(el.dataset.x), pasos: Number(el.dataset.pasos) });
          requestAnimationFrame(mirar);
        };
        document.getElementById("boton-seguir")!.click();
        mirar();
      }),
    pasos,
  );
  expect(primera.pasos - Number(pasos)).toBeLessThanOrEqual(5);
  expect(Math.abs(primera.x - Number(x))).toBeLessThan(0.2);
  await expect(juego(page)).toHaveAttribute("data-estado", "jugando");
  expect(await soltadas(page)).toBe(0);
  expect(vigilancia.errores).toEqual([]);
});

test("Escape y P pausan y siguen; desde la pausa, «Inicio» deja la partida (E3)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Teclado: solo en escritorio");
  await preparar(page);
  await page.goto("/");
  await jugarLibre(page);
  await page.keyboard.press("Escape");
  await expect(juego(page)).toHaveAttribute("data-estado", "pausa");
  await expect(page.locator("#boton-seguir")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(juego(page)).toHaveAttribute("data-estado", "jugando");
  await page.keyboard.press("p");
  await expect(juego(page)).toHaveAttribute("data-estado", "pausa");
  await page.keyboard.press("P");
  await expect(juego(page)).toHaveAttribute("data-estado", "jugando");
  // Tras seguir con el teclado, Espacio vuelve a soltar la pieza.
  await page.keyboard.press("Space");
  await expect.poll(() => soltadas(page)).toBe(1);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Inicio" })).toBeVisible();
  await irAlInicio(page);
  await expect(page.locator("#hud")).toBeHidden();
  await expect(page.locator("#inicio-jugar")).toBeFocused();
});

test("en el reto de hoy la pausa solo ofrece «Seguir» y «Ajustes», sin «Inicio» (E3, R-3)", async ({ page }) => {
  await preparar(page);
  await page.goto("/");
  await empezarHoy(page);
  await pausar(page);
  await expect(page.locator("#pausa-texto")).toHaveText(`Reto del día #${DIA}: cuenta al acabar la partida.`);
  await expect(page.locator("#pausa-inicio")).toBeHidden();
  await expect(page.locator("#pausa").getByRole("button")).toHaveText(["Seguir", "Ajustes"]);
  await page.getByRole("button", { name: "Ajustes" }).click();
  await expect(juego(page)).toHaveAttribute("data-estado", "ajustes");
  await page.getByRole("button", { name: "Cerrar" }).click();
  await expect(juego(page)).toHaveAttribute("data-estado", "pausa");
  await page.getByRole("button", { name: "Seguir" }).click();
  await expect(juego(page)).toHaveAttribute("data-estado", "jugando");
  await expect(juego(page)).toHaveAttribute("data-modo", "oficial");
});

test("desde el fin, «Inicio» lleva al inicio y Espacio sigue siendo «Otra vez» (E3)", async ({ page }, testInfo) => {
  await preparar(page);
  await page.goto("/");
  await jugarLibre(page);
  await jugarHastaElFin(page, conTactil(testInfo));
  await expect(page.locator("#boton-inicio")).toBeVisible();
  await irAlInicio(page);
  if (conTactil(testInfo)) return;
  await jugarLibre(page);
  await jugarHastaElFin(page, false);
  await expect(juego(page)).toHaveAttribute("data-estado", "fin");
  await page.waitForTimeout(800);
  await page.keyboard.press("Space");
  await expect(juego(page)).toHaveAttribute("data-estado", "jugando");
  // La tercera partida de la página: la primera, «Jugar» y ahora Espacio en el fin.
  await expect(juego(page)).toHaveAttribute("data-partidas", "3");
});

test("Créditos y licencias nombra la letra, planck, la música original y la privacidad, y acaba con «Versión N» (C2, C4)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await preparar(page);
  await page.goto("/");
  await abrirAjustes(page);
  const creditos = page.getByRole("button", { name: "Créditos y licencias" });
  await expect(creditos).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#creditos")).toBeHidden();
  // Al abrir Ajustes no se ve la versión de las reglas (C4).
  await expect(page.locator("#ajustes")).not.toContainText(/reglas|Torre Diaria ·/);
  await expect(page.locator("#ajustes-version")).toBeHidden();
  await creditos.click();
  await expect(creditos).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#creditos")).toContainText("Bricolage Grotesque (OFL-1.1)");
  await expect(page.locator("#creditos")).toContainText("planck (MIT)");
  await expect(page.locator("#creditos")).toContainText("Música original compuesta para Torre Diaria");
  await expect(page.locator("#creditos")).toContainText("Todo se guarda solo en este navegador. No hay cuentas, ni cookies de terceros, ni anuncios.");
  await expect(page.locator("#ajustes-version")).toBeVisible();
  await expect(page.locator("#ajustes-version")).toHaveText(`Versión ${REGLAS}`);
  await expect(page.locator("#creditos > :last-child")).toHaveId("ajustes-version");
  // Sin efectos reducidos propios ni «Cómo se juega» (R-1, R-9); Música, Sonidos y Vibración, en ese orden (D).
  // «Cómo se juega» vuelve a Ajustes en la v4, como entrada propia del tutorial (C26).
  await expect(page.locator("#ajustes")).not.toContainText(/efectos reducidos/i);
  expect(await page.locator("#ajustes .interruptor").evaluateAll((botones) => botones.map((b) => b.id))).toEqual(["ajuste-musica", "ajuste-sonidos", "ajuste-vibracion"]);
});

test("el logo es el <h1> «Torre Diaria» y su caja cabe en la columna menos 2 rem (G1)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo maquetación: basta con escritorio (R17)");
  await preparar(page);
  for (const tam of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(tam);
    await page.goto("/");
    await esperarInicio(page);
    const caso = `${tam.width}×${tam.height}`;
    const logo = page.getByRole("heading", { level: 1 });
    await expect(logo, caso).toHaveCount(1);
    await expect(logo, caso).toHaveAccessibleName("Torre Diaria");
    await expect(logo, caso).toBeVisible();
    await expect(page.locator("#inicio h1.logo svg.logo-dibujo"), caso).toBeVisible();
    const caja = (await logo.boundingBox())!;
    const columna = (await page.locator("#inicio").boundingBox())!;
    const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
    expect(caja.width, caso).toBeLessThanOrEqual(columna.width - 2 * rem);
    expect(caja.x, caso).toBeGreaterThanOrEqual(columna.x + rem - 0.5);
    expect(caja.x + caja.width, caso).toBeLessThanOrEqual(columna.x + columna.width - rem + 0.5);
  }
});

/** Fila de arriba del cable de la pieza del inicio, del lienzo (C6). La caja de la pieza va en `data-inicio-pieza`. */
async function piezaInicio(page: Page): Promise<{ cable: number }> {
  return { cable: Number(await page.locator("#lienzo").getAttribute("data-inicio-cable")) };
}

test("la pieza del inicio cuelga entre el logo y «Jugar», en los cinco tamaños y en tres momentos del vaivén (C6)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Los cinco tamaños los fija la prueba: basta con escritorio (I15)");
  test.setTimeout(180_000);
  await preparar(page);
  for (const [ancho, alto] of [
    [320, 568],
    [360, 640],
    [390, 844],
    [1280, 800],
    [1280, 600],
  ] as const) {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto("/");
    await esperarInicio(page);
    await page.evaluate(() => document.fonts.ready);
    const logo = (await page.locator("#inicio .logo").boundingBox())!;
    const debajo = (await page.locator("#inicio-jugar").boundingBox())!;
    // Los dos extremos y el centro del vaivén: la pieza a la izquierda, a la derecha y en medio de la
    // columna. Se mira fotograma a fotograma dentro de la página y se toma la caja de ese momento.
    for (const nombre of ["izquierda", "derecha", "centro"] as const) {
      await page.waitForFunction(
        ([donde, anchoVentana, altoVentana]) => {
          const c = (document.getElementById("lienzo")!.dataset.inicioPieza ?? "").split(",").map(Number);
          const medio = (c[0]! + c[2]!) / 2 - anchoVentana / 2;
          // La columna de juego (9:16 en escritorio) ve 9,2 m; el vaivén llega a ±2,6 m, el 28 % de la columna.
          const tramo = 0.2 * Math.min(anchoVentana, (altoVentana * 9) / 16);
          const cumple = donde === "izquierda" ? medio < -tramo : donde === "derecha" ? medio > tramo : Math.abs(medio) < 15;
          if (cumple) (window as unknown as { cajaInicio: string }).cajaInicio = document.getElementById("lienzo")!.dataset.inicioPieza!;
          return cumple;
        },
        [nombre, ancho, alto] as const,
        { polling: "raf", timeout: 20_000 },
      );
      const caja = (await page.evaluate(() => (window as unknown as { cajaInicio: string }).cajaInicio)).split(",").map(Number);
      const { cable } = await piezaInicio(page);
      const donde = `${ancho}×${alto} ${nombre}`;
      expect(caja[1]!, `${donde}: arriba de la pieza`).toBeGreaterThanOrEqual(logo.y + logo.height + 8);
      expect(caja[3]!, `${donde}: abajo de la pieza`).toBeLessThanOrEqual(debajo.y - 8);
      expect(cable, `${donde}: cable`).toBeGreaterThanOrEqual(logo.y + logo.height - 1);
    }
  }
});

test("las tarjetas del inicio son sencillas: sin línea de estado, del mismo tamaño y con el nombre centrado (C8)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM y maquetación: basta con escritorio (I15)");
  await preparar(page);
  await page.goto("/");
  await esperarInicio(page);
  await expect(page.locator(".tarjeta-estado")).toHaveCount(0);
  for (const texto of ["Sin jugar", "Nivel 1", "Objetos y piezas"]) await expect(page.locator("#inicio").getByText(texto, { exact: true })).toHaveCount(0);
  // Con racha 0 no hay insignia de racha; sin jugar hoy, el punto.
  await expect(page.locator("#tarjeta-racha")).toBeHidden();
  await expect(page.locator("#tarjeta-reto .punto")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Niveles/ })).toHaveAccessibleName("Niveles: nivel 1, 0 estrellas");
  for (const [ancho, alto] of [
    [320, 568],
    [360, 640],
    [390, 844],
    [1280, 800],
  ] as const) {
    await page.setViewportSize({ width: ancho, height: alto });
    const cajas = await page.evaluate(() =>
      ["tarjeta-reto", "tarjeta-misiones", "tarjeta-niveles"].map((id) => {
        const boton = document.getElementById(id)!;
        const nombre = boton.querySelector(".tarjeta-nombre")!;
        const b = boton.getBoundingClientRect();
        const n = nombre.getBoundingClientRect();
        return { ancho: b.width, alto: b.height, centro: b.left + b.width / 2, centroNombre: n.left + n.width / 2, corta: nombre.scrollWidth > nombre.clientWidth };
      }),
    );
    for (const c of cajas) {
      expect(Math.abs(c.ancho - cajas[0]!.ancho), `${ancho}: ancho`).toBeLessThanOrEqual(1);
      expect(Math.abs(c.alto - cajas[0]!.alto), `${ancho}: alto`).toBeLessThanOrEqual(1);
      expect(Math.abs(c.centro - c.centroNombre), `${ancho}: nombre centrado`).toBeLessThanOrEqual(1);
      expect(c.corta, `${ancho}: el nombre no se corta`).toBe(false);
    }
  }
  // En 360×640 el inicio entero cabe sin desplazamiento vertical.
  await page.setViewportSize({ width: 360, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight && document.getElementById("inicio")!.getBoundingClientRect().bottom <= window.innerHeight)).toBe(true);
});

test("con monedas para algo nuevo, la Tienda lleva un punto; al abrirla se va y no vuelve con las mismas monedas (sexta versión)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await sembrarProgreso(page, { version: 3, monedas: 500 });
  await preparar(page);
  await page.goto("/");
  await esperarInicio(page);
  const punto = page.locator("#inicio-tienda-marca");
  await expect(punto).toBeVisible();
  await expect(page.locator("#inicio-monedas")).toHaveAccessibleName("Tienda: 500 monedas. Hay novedades");
  await abrirTienda(page);
  await page.keyboard.press("Escape");
  await esperarInicio(page);
  await expect(punto).toBeHidden();
  await page.reload();
  await esperarInicio(page);
  await expect(punto).toBeHidden();
  await expect(page.locator("#inicio-monedas")).toHaveAccessibleName("Tienda: 500 monedas");
});

for (const idioma of ["es", "en"] as const) {
  test(`ni el inicio, ni Retos, ni el fin dicen lo que falta o se puede comprar, en ${idioma} (sexta versión)`, async ({ page }, testInfo) => {
    test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
    await sembrarProgreso(page, { version: 3, monedas: 460, niveles: { 1: 3, 2: 2, 3: 1 }, ajustes: { idioma, tutorialVisto: true } });
    await preparar(page);
    await acelerar(page);
    await page.goto("/");
    const mensajes = /te faltan|puedes comprar|desbloqueo|you can buy|more coins|next unlock/i;
    await esperarInicio(page);
    await expect(page.locator("#inicio")).not.toContainText(mensajes);
    await page.locator("#tarjeta-reto").click();
    await expect(juego(page)).toHaveAttribute("data-estado", "retos");
    for (const pestana of await page.locator("#retos [role=tab]").all()) {
      await pestana.click();
      await expect(page.locator("#retos")).not.toContainText(mensajes);
    }
    await page.keyboard.press("Escape");
    await jugarLibre(page);
    await jugarHastaElFin(page, false);
    await expect(page.locator("#fin")).not.toContainText(mensajes);
    // Una sola línea de novedad como mucho.
    expect(await page.locator("#fin :is(#fin-logro, #fin-logros, #fin-cofre, #fin-desbloqueo, #fin-objeto):visible").count()).toBeLessThanOrEqual(1);
  });
}

test("en móvil apaisado (844×390) nada se sale de las tarjetas del inicio, de Retos ni de Misiones", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo medidas: basta con escritorio (R17)");
  await page.setViewportSize({ width: 844, height: 390 });
  await preparar(page);
  await page.goto("/");
  const cortados = (selector: string) => page.locator(selector).evaluateAll((todos) => todos.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.id || e.className));
  await esperarInicio(page);
  expect(await cortados("#inicio .tarjeta")).toEqual([]);
  await abrirMisiones(page);
  expect(await cortados("#misiones, #misiones .ficha")).toEqual([]);
  await page.keyboard.press("Escape");
  await abrirRetos(page);
  expect(await cortados("#retos, #retos-panel, #retos .racha")).toEqual([]);
});
