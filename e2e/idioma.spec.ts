// C29 y C30: el idioma sale del navegador (o del ajuste de Ajustes) y la página
// entera se puede jugar en inglés. Las demás pruebas van en `es-ES`
// (`playwright.config.ts`, R17); aquí, cada bloque fija su `locale`.
import { expect, test, type Page } from "@playwright/test";
import {
  abrirAjustes,
  conTactil,
  DIA,
  esperarFinListo,
  esperarInicio,
  esperarLibre,
  jugarHastaElFin,
  jugarNivel,
  juego,
  leerProgreso,
  pausar,
  preparar,
  pulsarEnSeguir,
  sembrarProgreso,
  soltarEnExtremo,
} from "./ayudas.ts";

/** Palabras que en inglés no deberían verse (C30). */
const ESPANOLAS = ["Jugar", "Partida", "Niveles", "Tienda", "Ajustes", "Reto", "puntos", "piezas", "monedas", "racha", "Sin jugar", "Otra vez", "Inicio"];

/**
 * El texto visible de la página (y los `aria-label` de lo que se ve) no tiene
 * [ñ¿¡áéíóú] ni palabras españolas, y en 320 px no hay desplazamiento
 * horizontal. El selector de idioma dice «Español» en español, como es costumbre,
 * así que no cuenta.
 */
async function enIngles(page: Page, pantalla: string): Promise<void> {
  const { texto, ancho, caja } = await page.evaluate(() => {
    const juego = document.getElementById("juego")!;
    const etiquetas = [...juego.querySelectorAll<HTMLElement>("[aria-label]")]
      .filter((el) => el.checkVisibility() && !el.closest("[aria-hidden='true']"))
      .map((el) => el.getAttribute("aria-label"));
    const fuera = document.getElementById("idioma-es");
    const original = fuera?.textContent ?? "";
    if (fuera) fuera.textContent = "";
    const visible = juego.innerText;
    if (fuera) fuera.textContent = original;
    return { texto: `${visible}\n${etiquetas.join("\n")}`, ancho: document.documentElement.scrollWidth, caja: document.documentElement.clientWidth };
  });
  expect(texto, `${pantalla}: sin letras del español`).not.toMatch(/[ñ¿¡áéíóú]/i);
  for (const palabra of ESPANOLAS) expect(texto, `${pantalla}: «${palabra}»`).not.toMatch(new RegExp(`\\b${palabra}\\b`));
  expect(ancho, `${pantalla}: sin desplazamiento horizontal`).toBeLessThanOrEqual(caja);
}

test.describe("con el navegador en inglés (en-US)", () => {
  test.use({ locale: "en-US" });

  test("el inicio sale en inglés con <html lang=\"en\">, y antes de elegir idioma no se ve el español (C29, I12)", async ({ page }) => {
    const vigilancia = await preparar(page);
    // Lo primero que se pinta: o el juego aún oculto (sin `data-idioma`) o ya en inglés.
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const primero = await page.evaluate(() => ({
      idioma: document.documentElement.dataset.idioma ?? null,
      oculto: getComputedStyle(document.getElementById("juego")!).visibility === "hidden",
      jugar: document.getElementById("inicio-jugar")!.textContent,
    }));
    if (primero.idioma === null) expect(primero.oculto).toBe(true);
    else expect(primero.jugar).toBe("Play");
    await esperarInicio(page);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("data-idioma", "en");
    await expect(page.locator("#juego")).toBeVisible();
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
    expect(vigilancia.errores).toEqual([]);
  });

  test("en inglés solo se descarga el woff2 latino, de 45 KB como mucho (C28)", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "escritorio", "Basta con un proyecto: no depende del navegador");
    const fuentes: Array<{ url: string; bytes: number }> = [];
    page.on("requestfinished", async (peticion) => {
      if (!peticion.url().endsWith(".woff2")) return;
      const respuesta = await peticion.response();
      fuentes.push({ url: peticion.url(), bytes: (await respuesta?.body())?.length ?? 0 });
    });
    await preparar(page);
    await page.goto("/");
    await esperarInicio(page);
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect.poll(() => fuentes.length).toBeGreaterThan(0);
    expect(fuentes.map((f) => f.url).filter((url) => !/latin-wght/.test(url))).toEqual([]);
    for (const fuente of fuentes) expect(fuente.bytes).toBeLessThanOrEqual(45 * 1024);
  });

  test("recorrido entero en inglés: inicio, tutorial, partida, «Keep going?», los tres fines, Retos, Niveles, Tienda, Ajustes y los enlaces de un amigo (C30)", async ({ page }, testInfo) => {
    // Juega tres partidas y recorre unas veinte pantallas: con el equipo cargado pasa de los 60 s.
    test.setTimeout(240_000);
    const tactil = conTactil(testInfo);
    const vigilancia = await preparar(page, undefined, { introduccion: true });
    await page.setViewportSize({ width: 320, height: 568 });
    // Con monedas (1.240, para ver la coma de miles), el reloj y el corazón; sin partidas jugadas, para que
    // salgan el tutorial (C23 lo da por visto a quien ya jugó), el aviso del reloj y las notas de las secciones.
    await sembrarProgreso(page, {
      version: 3,
      monedas: 1240,
      objetos: { reloj: 2, cemento: 1, corazon: 1, desbloqueados: ["reloj", "cemento", "corazon"] },
      vistos: ["objeto-cemento"],
    });
    await page.goto("/");
    await esperarInicio(page);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("#inicio-monedas-numero")).toHaveText("1,240");
    await enIngles(page, "inicio");

    // Tutorial y partida (HUD, barra con el aviso del reloj, pausa).
    await page.locator("#inicio-jugar").click();
    await expect(juego(page)).toHaveAttribute("data-estado", "tutorial");
    for (let paso = 1; paso <= 3; paso++) {
      await expect(page.locator("#tutorial")).toHaveAttribute("data-paso", String(paso));
      await expect(page.locator("#tutorial-cuenta")).toHaveText(`${paso} of 3`);
      await enIngles(page, `tutorial ${paso}`);
      await page.locator("#tutorial-siguiente").click();
    }
    await esperarLibre(page);
    await expect(page.locator("#barra-objetos")).toBeVisible();
    await expect(page.locator("#aviso-especial")).toHaveAttribute("data-aviso", "objeto-reloj");
    await expect(page.locator("#aviso-especial")).toContainText("Hourglass");
    await enIngles(page, "partida");
    await page.getByRole("button", { name: "Pause", exact: true }).click();
    await expect(juego(page)).toHaveAttribute("data-estado", "pausa");
    await expect(page.locator("#pausa-titulo")).toHaveText("Pause");
    await enIngles(page, "pausa");
    await page.locator("#boton-seguir").click();
    await esperarLibre(page);

    // «¿Seguir?» y fin de la libre.
    await perderTodas(page);
    await expect(juego(page)).toHaveAttribute("data-estado", "seguir");
    await expect(page.locator("#seguir-titulo")).toHaveText("Keep going?");
    await enIngles(page, "seguir");
    await pulsarEnSeguir(page, page.locator("#seguir-no"));
    await esperarFinListo(page);
    await expect(page.locator("#fin-titulo")).toHaveText("Free play");
    await expect(page.locator("#fin-altura")).toHaveText(/^\d+\.\d m$/);
    await enIngles(page, "fin de la libre");
    expect(await page.locator("#tarjeta").textContent()).toMatch(/^Torre Diaria: [\d,]+ points? and \d+\.\d m in free play\.\nCan you beat me\? /);
    await page.locator("#boton-inicio").click();
    await esperarInicio(page);

    // Retos, con su nota, y el fin del reto de hoy.
    await page.locator("#tarjeta-reto").click();
    await expect(juego(page)).toHaveAttribute("data-estado", "retos");
    await expect(page.locator("#nota-retos")).toBeVisible();
    await expect(page.locator("#ficha-titulo")).toHaveText(`Today's challenge #${DIA}`);
    await expect(page.locator("#ficha-cuenta")).toHaveText(/^New challenge in /);
    await expect(page.locator("#retos .semana")).toHaveText("MTWTFSS");
    await expect(page.locator("#mes-nombre")).toHaveText("November 2026");
    await enIngles(page, "retos");
    await page.locator("#ficha-jugar").click();
    await expect(juego(page)).toHaveAttribute("data-modo", "oficial");
    await jugarHastaElFin(page, tactil);
    await esperarFinListo(page);
    await expect(page.locator("#fin-titulo")).toHaveText(`Daily challenge #${DIA}`);
    await enIngles(page, "fin del reto");
    await page.locator("#boton-inicio").click();
    await esperarInicio(page);

    // Niveles: mapa con su nota, ventana del nivel 1 y su fin.
    await page.locator("#tarjeta-niveles").click();
    await expect(juego(page)).toHaveAttribute("data-estado", "niveles");
    await expect(page.locator("#nota-niveles")).toBeVisible();
    await enIngles(page, "niveles");
    await page.locator("#nivel-1").click();
    await expect(page.locator("#ventana-nivel")).toBeVisible();
    await expect(page.locator("#ficha-nivel-titulo")).toHaveText("Level 1");
    await expect(page.locator("#ficha-nivel-jugar")).toHaveText("Play");
    await enIngles(page, "ventana del nivel");
    await page.locator("#ventana-nivel-cerrar").click();
    await jugarNivel(page, 1);
    await jugarHastaElFin(page, tactil);
    await esperarFinListo(page);
    await expect(page.locator("#fin-titulo")).toHaveText("Level 1");
    await enIngles(page, "fin del nivel");
    await page.locator("#boton-mapa").click();
    await page.locator("#cerrar-niveles").click();
    await esperarInicio(page);

    // Tienda, en sus tres pestañas, y Ajustes.
    await page.locator("#tarjeta-tienda").click();
    await expect(juego(page)).toHaveAttribute("data-estado", "tienda");
    await expect(page.locator("#nota-tienda")).toBeVisible();
    await expect(page.locator("#tienda-titulo")).toHaveText("Shop");
    for (const pestana of ["objetos", "piezas", "escenarios"]) {
      await page.locator(`#pestana-${pestana}`).click();
      await expect(page.locator(`#pestana-${pestana}`)).toHaveAttribute("aria-selected", "true");
      await enIngles(page, `tienda, ${pestana}`);
    }
    await page.locator("#cerrar-tienda").click();
    await abrirAjustesEn(page);
    await expect(page.locator("#ajustes-titulo")).toHaveText("Settings");
    await page.locator("#boton-creditos").click();
    await expect(page.locator("#ajustes-version")).toHaveText(/^Version \d+$/);
    await enIngles(page, "ajustes");
    await page.locator("#cerrar-ajustes").click();

    // Los avisos de ?reto= y de ?libre=.
    await page.goto(`/?reto=${DIA}.2310`);
    await expect(juego(page)).toHaveAttribute("data-estado", "reto");
    await expect(page.locator("#reto-titulo")).toHaveText("A friend's challenge");
    await expect(page.locator("#aviso-reto")).toContainText("2,310 points");
    await enIngles(page, "?reto=");
    await page.goto("/?libre=a1b2c3.2310");
    await expect(juego(page)).toHaveAttribute("data-estado", "reto");
    await expect(page.locator("#boton-reto")).toHaveText("Play this game");
    await enIngles(page, "?libre=");
    expect(vigilancia.errores).toEqual([]);
  });

  test("el texto compartido sale en inglés (con navigator.share simulado)", async ({ page }) => {
    await page.addInitScript(() => {
      const compartidos: unknown[] = [];
      (window as unknown as { __compartidos: unknown[] }).__compartidos = compartidos;
      Object.defineProperty(navigator, "share", { configurable: true, value: async (datos: unknown) => void compartidos.push(datos) });
      Object.defineProperty(navigator, "canShare", { configurable: true, value: () => false });
    });
    await preparar(page);
    await page.goto("/");
    await esperarInicio(page);
    await page.locator("#inicio-jugar").click();
    await esperarLibre(page);
    await perderTodas(page);
    await esperarFinListo(page);
    await page.locator("#boton-compartir").click();
    const compartidos = await page.evaluate(() => (window as unknown as { __compartidos: Array<{ text?: string }> }).__compartidos);
    expect(compartidos).toHaveLength(1);
    expect(compartidos[0]!.text).toMatch(/^Torre Diaria: [\d,]+ points? and \d+\.\d m in free play\.\nCan you beat me\? http/);
  });
});

/** Suelta cada pieza en el extremo (cae) hasta «¿Seguir?» o el fin; antes de cada una, espera a que cuelgue o a que acabe. */
async function perderTodas(page: Page): Promise<void> {
  for (let pieza = 0; pieza < 40; pieza++) {
    await page.waitForFunction(() => {
      const el = document.getElementById("juego")!;
      return el.dataset.estado === "fin" || el.dataset.estado === "seguir" || el.dataset.fase === "apuntando";
    });
    if ((await juego(page).getAttribute("data-estado")) !== "jugando") return;
    await soltarEnExtremo(page);
  }
}

/** Ajustes desde la rueda del inicio, buscada por su nombre en inglés. */
async function abrirAjustesEn(page: Page): Promise<void> {
  await esperarInicio(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(juego(page)).toHaveAttribute("data-estado", "ajustes");
}

test.describe("con el navegador en español (es-ES)", () => {
  test.use({ locale: "es-ES" });

  test("el inicio sale en español con <html lang=\"es\"> (C29)", async ({ page }) => {
    await preparar(page);
    await page.goto("/");
    await esperarInicio(page);
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(page.getByRole("button", { name: "Jugar", exact: true })).toBeVisible();
  });

  test("desde una partida en pausa, Ajustes → English cambia los textos al momento; la partida sigue donde estaba y tras recargar sigue en inglés (C29)", async ({ page }) => {
    const vigilancia = await preparar(page);
    await page.goto("/");
    await page.locator("#inicio-jugar").click();
    await esperarLibre(page);
    await soltarEnExtremo(page);
    await pausar(page);
    const pasos = await juego(page).getAttribute("data-pasos");
    await page.locator("#pausa-ajustes").click();
    await expect(juego(page)).toHaveAttribute("data-estado", "ajustes");
    await expect(page.locator("#idioma-auto")).toHaveAttribute("aria-pressed", "true");
    await page.locator("#idioma-en").click();
    await expect(page.locator("#idioma-en")).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("#ajustes-titulo")).toHaveText("Settings");
    await expect(page.locator("#ajuste-musica")).toContainText("Music");
    expect((await leerProgreso(page))!.ajustes.idioma).toBe("en");
    await page.locator("#cerrar-ajustes").click();
    await expect(juego(page)).toHaveAttribute("data-estado", "pausa");
    await expect(page.locator("#pausa-titulo")).toHaveText("Pause");
    await expect(page.locator("#pausa-texto")).toHaveText("Free play");
    await expect(page.locator("#boton-seguir")).toHaveText("Resume");
    await expect(page.locator("#vidas")).toHaveAttribute("aria-label", /^\d (life|lives)$/);
    expect(await juego(page).getAttribute("data-pasos")).toBe(pasos);
    await enIngles(page, "pausa tras cambiar");

    await page.reload();
    await esperarInicio(page);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("#inicio-jugar")).toHaveText("Play");
    // Y de vuelta: «Automático» con el navegador en español vuelve al español sin recargar.
    await abrirAjustesEn(page);
    await page.locator("#idioma-auto").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(page.locator("#ajustes-titulo")).toHaveText("Ajustes");
    await page.locator("#cerrar-ajustes").click();
    await expect(page.locator("#inicio-jugar")).toHaveText("Jugar");
    expect(vigilancia.errores).toEqual([]);
  });

  test("los botones del idioma miden 44×44 px o más, en los cinco tamaños sin desbordar (R15, C29)", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "escritorio", "Recorre los cinco tamaños con setViewportSize (I15)");
    await preparar(page);
    await page.goto("/");
    for (const [ancho, alto] of [[320, 568], [360, 640], [390, 844], [1280, 800], [1280, 600]] as const) {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrirAjustes(page);
      for (const id of ["idioma-auto", "idioma-es", "idioma-en"]) {
        const boton = page.locator(`#${id}`);
        await boton.scrollIntoViewIfNeeded();
        const caja = (await boton.boundingBox())!;
        expect(caja.width, `${id} en ${ancho}×${alto}`).toBeGreaterThanOrEqual(44);
        expect(caja.height, `${id} en ${ancho}×${alto}`).toBeGreaterThanOrEqual(44);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      await page.locator("#cerrar-ajustes").click();
      await esperarInicio(page);
    }
  });
});
