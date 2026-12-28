// Web instalable (quinta versión, G3 y G4): jugar sin conexión, cambiar de
// versión sin perder nada, quitar el service worker y «Instalar el juego». Con
// un servidor propio que hace lo que Pages (`servidor.ts`), CSP incluida.
import { copyFileSync, cpSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test as base, type Page } from "@playwright/test";
import { abrirAjustes, conTactil, datosFin, DIA, empezarHoy, esperarFinListo, esperarInicio, esperarLibre, irAlInicio, juego, jugarHastaElFin, jugarLibre, pausar, preparar } from "./ayudas.ts";
import { borrar, otraCompilacion, servir, type Servidor } from "./servidor.ts";

const BAJA = fileURLToPath(new URL("../scripts/sw-baja.js", import.meta.url));

/** `v1`, publicada; `v2`, otra compilación por publicar. Las dos con marca, para ver cuál se ha cargado. */
const test = base.extend<{ servidor: Servidor; v1: string; v2: string }>({
  serviceWorkers: "allow",
  v1: async ({}, usar) => {
    const carpeta = otraCompilacion("uno");
    await usar(carpeta);
    borrar(carpeta);
  },
  v2: async ({}, usar) => {
    const carpeta = otraCompilacion("dos");
    await usar(carpeta);
    borrar(carpeta);
  },
  servidor: async ({ v1 }, usar) => {
    const servidor = await servir(v1);
    await usar(servidor);
    await servidor.cerrar();
  },
});

/** La compilación que se ve. */
const marca = (page: Page) => page.evaluate(() => document.documentElement.dataset.prueba);
/** Las cachés del juego, sin la de la música, que va aparte. */
const cachesDe = (page: Page) => page.evaluate(() => caches.keys().then((c) => c.filter((nombre) => nombre !== "musica-torre-diaria")));
/** ¿No ha quedado ningún service worker, ni instalándose? */
const sinInstalar = (page: Page) =>
  page.evaluate(async () => {
    const registro = await navigator.serviceWorker.getRegistration();
    return !registro || (!registro.installing && !registro.waiting && !registro.active);
  });
/** El service worker activo ya tiene su copia guardada. */
const esperarCopia = (page: Page) => page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
/** Cargas de la página en esta pestaña. */
const contarCargas = async (page: Page) => {
  let cargas = 0;
  page.on("load", () => cargas++);
  return () => cargas;
};
/** Vuelve a la pestaña, que es cuando se mira si hay otra versión. */
const volverALaPestana = (page: Page) => page.evaluate(() => void document.dispatchEvent(new Event("visibilitychange")));
/** Espera a que haya dos copias guardadas: la versión nueva se ha instalado y activado. */
const esperarNueva = (page: Page) => expect.poll(() => cachesDe(page).then((c) => c.filter((nombre) => nombre.startsWith("torre-diaria-")).length)).toBe(2);
/** Deja pasar lo que tardaría una recarga en empezar tras activarse la versión nueva. */
async function comprobarSinRecarga(page: Page, cargas: () => number, esperadas: number): Promise<void> {
  await page.waitForTimeout(1000);
  expect(cargas()).toBe(esperadas);
}

async function abrir(page: Page, servidor: Servidor, busqueda = ""): Promise<void> {
  await page.goto(servidor.url + busqueda);
  await esperarCopia(page);
}

test("tras una visita, sin red se abre y se juega una partida entera, también con ?reto= (G3)", async ({ page, servidor }, testInfo) => {
  test.setTimeout(120_000);
  const vigilancia = await preparar(page);
  await abrir(page, servidor);
  servidor.red("cortada");
  await page.reload();
  expect(await marca(page)).toBe("uno");
  // La fuente también sale de la copia.
  expect(await page.evaluate(() => document.fonts.load('16px "Bricolage Grotesque Variable"').then((f) => f.length))).toBeGreaterThan(0);
  await jugarLibre(page);
  await jugarHastaElFin(page, conTactil(testInfo));
  expect((await datosFin(page)).toques.length).toBeGreaterThan(0);
  await page.goto(`${servidor.url}?reto=${DIA}.1240`);
  await expect(juego(page)).toHaveAttribute("data-estado", "reto");
  await page.locator("#boton-reto").click();
  await expect(juego(page)).toHaveAttribute("data-modo", "oficial");
  await jugarHastaElFin(page, conTactil(testInfo));
  await expect(juego(page)).toHaveAttribute("data-estado", "fin");
  // Sin errores del código ni de la CSP; los del navegador al no tener red no cuentan.
  expect(vigilancia.errores.filter((e) => !/Failed to load resource|net::ERR/.test(e))).toEqual([]);
});

test("solo se guardan la página y lo de _astro/, y ni la API ni lo que se navega se añaden (G3)", async ({ page, servidor }) => {
  await preparar(page);
  await abrir(page, servidor, "?reto=16.1240");
  await page.reload();
  await page.goto(servidor.url);
  await esperarInicio(page);
  // Pasa por el service worker y llega siempre al servidor.
  for (let i = 0; i < 2; i++) await page.evaluate(() => fetch("/api/medida").then((r) => r.status));
  expect(servidor.pedidas.filter((p) => p === "GET /api/medida")).toHaveLength(2);
  const guardadas = await page.evaluate(async () => {
    const nombres = await caches.keys();
    const rutas = await Promise.all(nombres.map(async (n) => (await (await caches.open(n)).keys()).map((r) => new URL(r.url).pathname + new URL(r.url).search)));
    return rutas.flat();
  });
  expect(guardadas.filter((ruta) => ruta === "/")).toHaveLength(1);
  expect(guardadas.filter((ruta) => ruta !== "/" && !ruta.startsWith("/_astro/"))).toEqual([]);
  expect(guardadas.length).toBeGreaterThanOrEqual(4);
});

test("si falta un archivo, no se guarda nada: ni la página en su lugar ni una copia a medias (G3)", async ({ page, servidor, v1 }) => {
  // Pages responde con la página y un 200 a un archivo que no existe.
  const fuente = readdirSync(join(v1, "_astro")).find((nombre) => nombre.includes("latin-ext"))!;
  rmSync(join(v1, "_astro", fuente));
  await preparar(page);
  await page.goto(servidor.url);
  await expect.poll(() => servidor.pedidas.filter((p) => p.endsWith(fuente)).length).toBeGreaterThan(0);
  await expect.poll(() => sinInstalar(page)).toBe(true);
  expect(await cachesDe(page)).toEqual([]);
  await jugarLibre(page);
});

test("con sw.js de una versión y la página de otra no se guarda nada; en la visita siguiente, cuando coinciden, sí (G3)", async ({ page, servidor, v1, v2 }) => {
  // A mitad de un despliegue: la página ya es la nueva y `sw.js`, aún el viejo. Los archivos de las dos responden.
  copyFileSync(join(v2, "index.html"), join(v1, "index.html"));
  cpSync(join(v2, "_astro"), join(v1, "_astro"), { recursive: true });
  await preparar(page);
  await page.goto(servidor.url);
  expect(await marca(page)).toBe("dos");
  // La última petición de la instalación: todos los archivos de su lista, los del JavaScript viejo incluidos.
  await expect.poll(() => servidor.pedidas.some((p) => p.endsWith(".uno.js"))).toBe(true);
  await expect.poll(() => sinInstalar(page)).toBe(true);
  expect(await cachesDe(page)).toEqual([]);
  servidor.publicar(v2);
  await abrir(page, servidor);
  expect(await cachesDe(page)).toHaveLength(1);
  servidor.red("cortada");
  await page.reload();
  expect(await marca(page)).toBe("dos");
  await esperarInicio(page);
});

test("con la red parada, a los 3 s se abre la copia (G3)", async ({ page, servidor }) => {
  await preparar(page);
  await abrir(page, servidor);
  servidor.red("muda");
  const desde = Date.now();
  await page.reload({ waitUntil: "commit" });
  await esperarInicio(page);
  expect(Date.now() - desde).toBeGreaterThanOrEqual(2900);
  expect(await marca(page)).toBe("uno");
});

test("con otra versión publicada, la siguiente visita ya la carga, y no se recarga de más (G3)", async ({ page, servidor, v2 }) => {
  await preparar(page);
  await abrir(page, servidor);
  servidor.publicar(v2);
  const cargas = await contarCargas(page);
  await page.goto(servidor.url);
  expect(await marca(page)).toBe("dos");
  await esperarNueva(page);
  await comprobarSinRecarga(page, cargas, 1);
  // Y sin red, la copia ya es la nueva.
  servidor.red("cortada");
  await page.reload();
  expect(await marca(page)).toBe("dos");
});

test("al volver a la pestaña con el inicio a la vista se recarga una vez con la versión nueva (G3)", async ({ page, servidor, v2 }) => {
  await preparar(page);
  await abrir(page, servidor);
  servidor.publicar(v2);
  const cargas = await contarCargas(page);
  await volverALaPestana(page);
  await expect.poll(() => marca(page).catch(() => null)).toBe("dos");
  await esperarInicio(page);
  await volverALaPestana(page);
  await comprobarSinRecarga(page, cargas, 1);
});

test("con una partida, la pausa, un panel o el fin a la vista no se recarga; al volver con el inicio, sí (G3)", async ({ page, servidor, v2 }, testInfo) => {
  test.setTimeout(120_000);
  await preparar(page);
  await abrir(page, servidor);
  // Segunda visita: la primera carga la página antes de que haya service worker y no pasa por él.
  await page.reload();
  const cargas = await contarCargas(page);
  await jugarLibre(page);
  servidor.publicar(v2);
  await volverALaPestana(page);
  await esperarNueva(page);
  await comprobarSinRecarga(page, cargas, 0);
  await esperarLibre(page);
  await pausar(page);
  await volverALaPestana(page);
  await comprobarSinRecarga(page, cargas, 0);
  await page.locator("#boton-seguir").click();
  await jugarHastaElFin(page, conTactil(testInfo));
  await esperarFinListo(page);
  await volverALaPestana(page);
  await comprobarSinRecarga(page, cargas, 0);
  // La página vieja sigue entera: su archivo, que ya no está en el servidor, sale de su copia.
  expect(await page.evaluate(() => fetch(document.querySelector<HTMLScriptElement>("script[src]")!.src).then((r) => r.text()))).toContain("// uno");
  await irAlInicio(page);
  await abrirAjustes(page);
  await volverALaPestana(page);
  await comprobarSinRecarga(page, cargas, 0);
  await page.locator("#cerrar-ajustes").click();
  await esperarInicio(page);
  await volverALaPestana(page);
  await expect.poll(() => marca(page).catch(() => null)).toBe("dos");
  await comprobarSinRecarga(page, cargas, 1);
});

test("con ?reto= o ?libre= en la dirección nunca se recarga, ni en el inicio (G3)", async ({ page, servidor, v2 }, testInfo) => {
  test.setTimeout(90_000);
  await preparar(page);
  await abrir(page, servidor, "?libre=a1b2c3.2310");
  const cargas = await contarCargas(page);
  await page.locator("#boton-reto").click();
  await jugarHastaElFin(page, conTactil(testInfo));
  await irAlInicio(page);
  servidor.publicar(v2);
  await volverALaPestana(page);
  await esperarNueva(page);
  await volverALaPestana(page);
  await comprobarSinRecarga(page, cargas, 0);
});

test("sw-baja.js borra la caché y se da de baja al volver a una versión sin service worker, sin tocar el progreso (G3)", async ({ page, servidor, v2 }) => {
  test.setTimeout(150_000);
  await preparar(page);
  await abrir(page, servidor);
  await page.evaluate(() => caches.open("de-otra-cosa").then(() => undefined));
  servidor.publicar(v2);
  await page.reload();
  await esperarNueva(page);
  const progreso = await page.evaluate(() => localStorage.getItem("torre-diaria:progreso"));
  // La vuelta a la v4: su código, que no registra nada, y `sw-baja.js` como `sw.js`.
  const v4 = otraCompilacion("cuatro", { sinRegistro: true });
  try {
    copyFileSync(BAJA, join(v4, "sw.js"));
    servidor.publicar(v4);
    await page.goto(servidor.url);
    expect(await marca(page)).toBe("cuatro");
    // Esa versión no busca otro service worker: lo mira el navegador por su cuenta, y a veces no en la primera visita.
    await expect(async () => {
      await page.goto(servidor.url);
      await expect.poll(() => cachesDe(page)).toEqual(["de-otra-cosa"]);
    }).toPass({ timeout: 90_000 });
    await page.goto(servidor.url);
    await expect.poll(() => page.evaluate(() => navigator.serviceWorker.getRegistrations().then((r) => r.length))).toBe(0);
    await page.reload();
    expect(await page.evaluate(() => navigator.serviceWorker.controller)).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem("torre-diaria:progreso"))).toBe(progreso);
    await jugarLibre(page);
  } finally {
    borrar(v4);
  }
});

test("«Instalar el juego» sale en Ajustes solo si el navegador lo ofrece, y lo abre una vez (G4)", async ({ page, servidor }) => {
  await preparar(page);
  await abrir(page, servidor);
  await abrirAjustes(page);
  const instalar = page.locator("#ajustes-instalar");
  const ofrecer = () =>
    page.evaluate(() => {
      const aviso = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
        prompt: () => {
          const w = window as { __pedidas?: number };
          w.__pedidas = (w.__pedidas ?? 0) + 1;
          return Promise.resolve({ outcome: "dismissed" });
        },
      });
      return window.dispatchEvent(aviso);
    });
  // Con la fecha fijada por la prueba, Chromium puede haberlo ofrecido ya: se parte de oculto.
  await page.evaluate(() => void window.dispatchEvent(new Event("appinstalled")));
  await expect(instalar).toBeHidden();
  expect(await ofrecer(), "sin el aviso propio del navegador").toBe(false);
  await expect(instalar).toBeVisible();
  await expect(page.locator("#instalar-iphone")).toBeHidden();
  await instalar.click();
  expect(await page.evaluate(() => (window as { __pedidas?: number }).__pedidas)).toBe(1);
  await expect(instalar).toBeHidden();
  await ofrecer();
  await expect(instalar).toBeVisible();
  await page.evaluate(() => void window.dispatchEvent(new Event("appinstalled")));
  await expect(instalar).toBeHidden();
});

test.describe("en un iPhone", () => {
  test.use({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1" });

  test("«Instalar el juego» despliega cómo se hace y avisa de que se empieza de cero; ya instalada, no sale (G4)", async ({ page, servidor }) => {
    await preparar(page);
    await abrir(page, servidor);
    await abrirAjustes(page);
    const instalar = page.locator("#ajustes-instalar");
    await expect(instalar).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#instalar-iphone")).toBeHidden();
    await instalar.click();
    await expect(instalar).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#instalar-iphone")).toContainText("Añadir a pantalla de inicio");
    await expect(page.locator("#instalar-iphone")).toContainText("La aplicación empieza de cero");
    // En 320 px, ningún botón de Ajustes corta su texto.
    await page.setViewportSize({ width: 320, height: 568 });
    expect(await page.locator("#ajustes button:visible").evaluateAll((botones) => botones.filter((b) => b.scrollWidth > b.clientWidth).map((b) => b.id))).toEqual([]);
    await instalar.click();
    await expect(page.locator("#instalar-iphone")).toBeHidden();
    await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
    await page.reload();
    await abrirAjustes(page);
    await expect(instalar).toBeHidden();
  });
});

test("el reto de hoy empezado sin red también se guarda (G3)", async ({ page, servidor }, testInfo) => {
  test.skip(conTactil(testInfo), "El guardado no depende del navegador: basta con escritorio");
  test.setTimeout(90_000);
  await preparar(page);
  await abrir(page, servidor);
  servidor.red("cortada");
  await page.reload();
  await empezarHoy(page);
  await jugarHastaElFin(page, false);
  const { puntos } = await datosFin(page);
  await page.reload();
  expect(await page.evaluate((dia) => JSON.parse(localStorage.getItem("torre-diaria:progreso")!).diarios[dia].puntos, DIA)).toBe(puntos);
});
