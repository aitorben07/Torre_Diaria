// T11: la partida de T10 con la CSP de dist/_headers aplicada a las respuestas
// de `astro preview` mediante `page.route`, sin instalar wrangler.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { conTactil, datosFin, DIA, empezarHoy, esperarFinListo, jugarHastaElFin, preparar } from "./ayudas.ts";
import { servir } from "./servidor.ts";

function cabecerasDeDist(): Record<string, string> {
  const texto = readFileSync(new URL("../dist/_headers", import.meta.url), "utf8");
  const cabeceras: Record<string, string> = {};
  for (const linea of texto.split(/\r?\n/)) {
    const encontrada = /^\s+([A-Za-z-]+):\s*(.+)$/.exec(linea);
    if (encontrada) cabeceras[encontrada[1]!.toLowerCase()] = encontrada[2]!.trim();
  }
  return cabeceras;
}

test("la partida completa pasa con la CSP sin errores de CSP", async ({ page, context }, testInfo) => {
  test.setTimeout(90_000);
  const cabeceras = cabecerasDeDist();
  expect(cabeceras["content-security-policy"]).toBeTruthy();
  expect(cabeceras["content-security-policy"]).toContain("font-src 'self'");
  await page.route("**/*", async (ruta) => {
    const respuesta = await ruta.fetch();
    await ruta.fulfill({ response: respuesta, headers: { ...respuesta.headers(), ...cabeceras } });
  });
  await page.addInitScript(() => {
    const violaciones: string[] = [];
    (window as unknown as { __violaciones: string[] }).__violaciones = violaciones;
    document.addEventListener("securitypolicyviolation", (evento) => violaciones.push(evento.violatedDirective));
  });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const vigilancia = await preparar(page);

  const respuesta = await page.goto("/");
  expect(respuesta?.headers()["content-security-policy"]).toBe(cabeceras["content-security-policy"]);
  await empezarHoy(page);
  await jugarHastaElFin(page, conTactil(testInfo), { conRetraso: 3, retrasoMs: 1600 });
  await datosFin(page);
  // «Compartir» ignora los primeros 700 ms del fin; sin navigator.share, copia el texto (C12).
  await esperarFinListo(page);
  await page.getByRole("button", { name: "Compartir" }).click();
  await expect(page.locator("#mensaje")).toHaveText("Copiado");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(`Torre Diaria #${DIA}`);

  // La fuente local se carga con la CSP aplicada (A1).
  expect(await page.evaluate(() => document.fonts.check('16px "Bricolage Grotesque Variable"'))).toBe(true);
  expect(await page.evaluate(() => (window as unknown as { __violaciones: string[] }).__violaciones)).toEqual([]);
  expect(vigilancia.errores).toEqual([]);
});

test.describe("con service worker (G3, quinta versión)", () => {
  test.use({ serviceWorkers: "allow" });

  test("el service worker, el manifiesto y sus iconos cargan con la CSP, y el navegador da el juego por instalable", async ({ page }) => {
    // Aquí la CSP la pone el servidor en todo, también en `sw.js` y en lo que él pide.
    const servidor = await servir(fileURLToPath(new URL("../dist/", import.meta.url)));
    try {
      await page.addInitScript(() => {
        const violaciones: string[] = [];
        (window as unknown as { __violaciones: string[] }).__violaciones = violaciones;
        document.addEventListener("securitypolicyviolation", (evento) => violaciones.push(evento.violatedDirective));
      });
      const vigilancia = await preparar(page);
      const respuesta = await page.goto(servidor.url);
      expect(respuesta?.headers()["content-security-policy"]).toBe(cabecerasDeDist()["content-security-policy"]);
      await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
      expect(await page.evaluate(() => caches.keys().then((c) => c.filter((nombre) => nombre.startsWith("torre-diaria-")).length))).toBe(1);
      const cdp = await page.context().newCDPSession(page);
      const manifiesto = await cdp.send("Page.getAppManifest");
      expect(manifiesto.url).toBe(`${servidor.url}manifest.webmanifest`);
      expect(manifiesto.errors).toEqual([]);
      const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");
      // Las ventanas de prueba son de incógnito: es lo único que puede faltar.
      expect(installabilityErrors.map((e) => e.errorId).filter((id) => id !== "in-incognito")).toEqual([]);
      expect(await page.evaluate(() => (window as unknown as { __violaciones: string[] }).__violaciones)).toEqual([]);
      expect(vigilancia.errores).toEqual([]);
    } finally {
      await servidor.cerrar();
    }
  });
});
