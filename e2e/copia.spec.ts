// 5.3 de la sexta versión: guardar y recuperar la copia del progreso.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { leerCopia, sumaDe, textoCopia } from "../src/logica/copia.ts";
import { CLAVE_PROGRESO, CLAVE_V5, CLAVE_V6, progresoVacio, type Progreso } from "../src/logica/progreso.ts";
import { abrirAjustes, conTactil, DIA, esperarInicio, jugarLibre, juego, leerProgreso, leerV5, leerV6, nivelesHasta, pausar, preparar, sembrarProgreso } from "./ayudas.ts";

/** Elige un archivo con ese contenido, como haría el selector. */
const elegir = (page: Page, contenido: string | Buffer, name = "copia.json") => page.locator("#copia-archivo").setInputFiles({ name, mimeType: "application/json", buffer: Buffer.from(contenido) });

const claves = (page: Page) => page.evaluate((nombres) => nombres.map((clave) => localStorage.getItem(clave)), [CLAVE_PROGRESO, CLAVE_V5, CLAVE_V6]);

function progreso(cambios: Partial<Progreso>): Progreso {
  const p = { ...progresoVacio(), ...cambios };
  return { ...p, ajustes: { ...p.ajustes, tutorialVisto: true } };
}

test("la copia se descarga y se recupera en otro navegador, con lo de ahora y lo que llega a la vista (5.3)", async ({ page, browser }, testInfo) => {
  test.setTimeout(60_000);
  await sembrarProgreso(page, { version: 3, monedas: 4321, niveles: nivelesHasta(3), catalogo: { comprados: ["neon"], equipado: { tema: "neon", escenario: "puerto" } }, racha: { actual: 5, mejor: 5, ultimoDia: DIA, congeladores: 1 } });
  const { errores } = await preparar(page);
  // Sin compartir archivos: siempre se descarga.
  await page.addInitScript(() => Object.defineProperty(navigator, "canShare", { value: () => false, configurable: true }));
  await page.goto("/");
  await abrirAjustes(page);
  const descarga = page.waitForEvent("download");
  await page.getByRole("button", { name: "Guardar copia" }).click();
  const archivo = await descarga;
  expect(archivo.suggestedFilename()).toBe("torre-diaria-2026-11-20.json");
  await expect(page.locator("#copia-mensaje")).toHaveText("Copia guardada");
  const texto = readFileSync(await archivo.path(), "utf8");
  expect(leerCopia(texto)).toMatchObject({ monedas: 4321 });

  const contexto = await browser.newContext({ ...testInfo.project.use, serviceWorkers: "block" });
  try {
    const otra = await contexto.newPage();
    await sembrarProgreso(otra, { version: 3, monedas: 7 });
    const vigilancia = await preparar(otra);
    await otra.goto(page.url());
    await abrirAjustes(otra);
    await elegir(otra, texto);
    await expect(otra.locator("#ventana-copia")).toBeVisible();
    await expect(otra.locator("#copia-cancelar")).toBeFocused();
    await expect(otra.locator("#ventana-copia tbody tr")).toHaveText([/^Estrellas\s*0\s*[1-9]/, /^Monedas\s*7\s*4\.321$/, /^Racha\s*0\s*5$/]);
    // Cancelar y Escape no cambian nada, y Escape deja los Ajustes abiertos.
    const antes = await claves(otra);
    await otra.locator("#copia-cancelar").click();
    await elegir(otra, texto);
    await expect(otra.locator("#ventana-copia")).toBeVisible();
    await otra.keyboard.press("Escape");
    await expect(otra.locator("#ventana-copia")).toBeHidden();
    await expect(juego(otra)).toHaveAttribute("data-estado", "ajustes");
    expect(await claves(otra)).toEqual(antes);

    await elegir(otra, texto);
    const recarga = otra.waitForEvent("load");
    await otra.getByRole("button", { name: "Sustituir" }).click();
    await recarga;
    await esperarInicio(otra);
    expect(await leerProgreso(otra)).toMatchObject({ monedas: 4321, catalogo: { comprados: ["neon"], equipado: { tema: "neon" } }, racha: { actual: 5 } });
    expect(await leerV6(otra)).not.toBeNull();
    await expect(otra.locator("canvas[data-tema]")).toHaveAttribute("data-tema", "neon");
    expect(vigilancia.errores).toEqual([]);
  } finally {
    await contexto.close();
  }
  expect(errores).toEqual([]);
});

test("un archivo ajeno, dañado, enorme, incompleto o más nuevo se rechaza sin tocar nada ni insertar HTML (5.3, J14)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await sembrarProgreso(page, { version: 3, monedas: 7 });
  const { errores } = await preparar(page);
  await page.goto("/");
  await abrirAjustes(page);
  const antes = await claves(page);
  const bien = textoCopia(progreso({ monedas: 4321 }), DIA);
  const { suma: _suma, ...datos } = JSON.parse(bien);
  const conSuma = (cambios: object) => {
    const nuevos = { ...datos, ...cambios };
    return JSON.stringify({ ...nuevos, suma: sumaDe(JSON.stringify(nuevos)) });
  };
  const casos: Array<[string, string]> = [
    ["<img src=x onerror=alert(1)>", "Ese archivo no es una copia"],
    [bien.slice(0, 100), "Ese archivo no es una copia"],
    [" ".repeat(1_000_001), "Ese archivo no es una copia"],
    [bien.replace("4321", "9321"), "La copia está dañada"],
    [conSuma({ v5: undefined }), "La copia está dañada"],
    [conSuma({ v6: null }), "La copia está dañada"],
    [conSuma({ v7: undefined }), "La copia está dañada"],
    [conSuma({ version: 3 }), "La copia es de una versión más nueva"],
  ];
  for (const [contenido, mensaje] of casos) {
    await elegir(page, contenido, "<img src=x onerror=alert(1)>.json");
    await expect(page.locator("#copia-mensaje")).toHaveText(mensaje);
    await expect(page.locator("#ventana-copia")).toBeHidden();
  }
  // Con la suma bien pero valores hostiles, solo se ven números.
  await elegir(page, conSuma({ progreso: { ...datos.progreso, monedas: "<img src=x>", niveles: { "<b>": 3 } } }));
  await expect(page.locator("#copia-copia-monedas")).toHaveText("0");
  await expect(page.locator("#ventana-copia img, #ajustes img")).toHaveCount(0);
  await page.locator("#copia-cancelar").click();
  expect(await claves(page)).toEqual(antes);
  expect(errores).toEqual([]);
});

test("si el navegador no deja guardar, se dice y todo sigue como estaba (J1)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo guardado: basta con escritorio (R17)");
  await sembrarProgreso(page, { version: 3, monedas: 7 });
  await preparar(page);
  await page.goto("/");
  await abrirAjustes(page);
  const antes = await claves(page);
  // Falla la última de las tres claves: las otras dos ya se habían escrito.
  await page.evaluate((clave) => {
    const escribir = Storage.prototype.setItem;
    Storage.prototype.setItem = function (nombre: string, valor: string) {
      if (nombre === clave && valor.includes("4321")) throw new DOMException("lleno", "QuotaExceededError");
      escribir.call(this, nombre, valor);
    };
  }, CLAVE_PROGRESO);
  await elegir(page, textoCopia(progreso({ monedas: 4321 }), DIA));
  await page.getByRole("button", { name: "Sustituir" }).click();
  await expect(page.locator("#copia-mensaje")).toHaveText("No se ha podido recuperar");
  expect(await claves(page)).toEqual(antes);
  await page.locator("#cerrar-ajustes").click();
  await expect(page.locator("#inicio-monedas")).toHaveText("7");
});

test("con una partida en pausa se puede guardar la copia, pero no recuperarla (J14)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Solo DOM: basta con escritorio (R17)");
  await sembrarProgreso(page, { version: 3, monedas: 7 });
  await preparar(page);
  await page.goto("/");
  await jugarLibre(page);
  await pausar(page);
  await page.locator("#pausa").getByRole("button", { name: "Ajustes" }).click();
  await expect(page.locator("#copia-guardar")).toBeVisible();
  await expect(page.locator("#copia-recuperar")).toBeHidden();
  const antes = await claves(page);
  // Aunque llegase un archivo, no se abre.
  await elegir(page, textoCopia(progreso({ monedas: 4321 }), DIA));
  await expect.poll(() => page.locator("#copia-archivo").evaluate((el: HTMLInputElement) => el.value)).toBe("");
  await expect(page.locator("#ventana-copia")).toBeHidden();
  expect(await claves(page)).toEqual(antes);
  expect(await leerV5(page)).not.toBeUndefined();
});

test("si el navegador comparte archivos, «Guardar copia» lo comparte; sin permiso, lo descarga (5.3)", async ({ page }, testInfo) => {
  test.skip(conTactil(testInfo), "Con «compartir» simulado: basta con escritorio (R17)");
  await sembrarProgreso(page, { version: 3, monedas: 7 });
  await preparar(page);
  await page.addInitScript(() => {
    const w = window as unknown as { __compartido: string[]; __permiso: boolean };
    w.__compartido = [];
    w.__permiso = true;
    Object.defineProperty(navigator, "canShare", { value: () => true, configurable: true });
    Object.defineProperty(navigator, "share", {
      value: async (datos: ShareData) => {
        if (!w.__permiso) throw new DOMException("no", "NotAllowedError");
        w.__compartido.push(`${datos.files?.[0]?.name} ${Object.keys(datos).join()}`);
      },
      configurable: true,
    });
  });
  await page.goto("/");
  await abrirAjustes(page);
  await page.getByRole("button", { name: "Guardar copia" }).click();
  await expect(page.locator("#copia-mensaje")).toHaveText("Copia guardada");
  expect(await page.evaluate(() => (window as unknown as { __compartido: string[] }).__compartido)).toEqual(["torre-diaria-2026-11-20.json files"]);
  await page.evaluate(() => ((window as unknown as { __permiso: boolean }).__permiso = false));
  const descarga = page.waitForEvent("download");
  await page.getByRole("button", { name: "Guardar copia" }).click();
  expect((await descarga).suggestedFilename()).toBe("torre-diaria-2026-11-20.json");
});
