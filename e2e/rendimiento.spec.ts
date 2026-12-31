// A2: fotogramas de una partida en escritorio y en móvil con la CPU 4 veces
// más lenta. Va en sus propios proyectos de Playwright (`rendimiento-*`), que
// corren al final y de uno en uno: en paralelo con el resto de pruebas, la
// carga del equipo falsea la medida. No se mide en CI (máquinas compartidas).
// Desde la v3 se mide con la música sonando en un `AudioContext` real (D4), y
// se anota lo que tarda `programar` en cada fotograma.
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import type { OpcionesPartida } from "../src/logica/simulacion.ts";
import { abrirNiveles, abrirRetos, conTactil, juego, jugarLibre, jugarNivel, nivelesHasta, preparar, sembrarProgreso } from "./ayudas.ts";

// Una detrás de otra: dos medidas a la vez se estorban.
test.describe.configure({ mode: "default" });

/**
 * Durante `ms` juega sola (suelta cada pieza cerca del objetivo) y mide los
 * intervalos entre fotogramas con `requestAnimationFrame`. Devuelve mediana y p95.
 */
async function medirFotogramas(page: Page, ms: number): Promise<{ mediana: number; p95: number; fotogramas: number; piezas: number }> {
  return page.evaluate(
    (duracion) =>
      new Promise<{ mediana: number; p95: number; fotogramas: number; piezas: number }>((listo) => {
        const intervalos: number[] = [];
        let antes = performance.now();
        const desde = antes;
        let piezas = 0;
        const fotograma = (ahora: number) => {
          intervalos.push(ahora - antes);
          antes = ahora;
          const el = document.getElementById("juego")!;
          if (el.dataset.estado === "fin") document.getElementById("boton-otra-vez")!.click();
          // Con un nivel ganado, «Siguiente nivel» abre el mapa con su ventana.
          else if (el.dataset.estado === "niveles") document.getElementById("ficha-nivel-jugar")!.click();
          else if (el.dataset.fase === "apuntando" && Math.abs(Number(el.dataset.x || "9") - Number(el.dataset.punteria || "0")) <= 0.06) {
            document.getElementById("zona")!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
            piezas++;
          }
          if (ahora - desde < duracion) return requestAnimationFrame(fotograma);
          const orden = intervalos.slice(5).sort((a, b) => a - b);
          const en = (q: number) => orden[Math.min(orden.length - 1, Math.floor(q * orden.length))]!;
          listo({ mediana: en(0.5), p95: en(0.95), fotogramas: orden.length, piezas });
        };
        requestAnimationFrame(fotograma);
      }),
    ms,
  );
}

/** Media y p95 de lo que ha tardado `programar` de la música en cada fotograma, en ms (D4). */
async function costeMusica(page: Page): Promise<{ media: number; p95: number; maximo: number; vueltas: number }> {
  return page.evaluate(() => {
    const costes = [...(window as unknown as { __costeMusica: number[] }).__costeMusica].sort((a, b) => a - b);
    const media = costes.reduce((s, c) => s + c, 0) / Math.max(1, costes.length);
    return { media, p95: costes[Math.min(costes.length - 1, Math.floor(0.95 * costes.length))] ?? 0, maximo: costes.at(-1) ?? 0, vueltas: costes.length };
  });
}

test("fotogramas en 20 s de partida con música: escritorio mediana ≤ 17,5 ms y p95 ≤ 25 ms; móvil con CPU ×4 p95 ≤ 33 ms (A2, D4)", async ({ page }, testInfo) => {
  test.skip(!!process.env.CI, "Depende del equipo: no se mide en CI");
  test.setTimeout(90_000);
  await preparar(page, undefined, { audioReal: true });
  await page.goto("/");
  await jugarLibre(page);
  // Abrir el dispositivo de audio tarda de 0,4 a 6 s en este equipo: se mide cuando la música ya suena.
  await expect(juego(page)).toHaveAttribute("data-suena", "puerto", { timeout: 20_000 });
  await page.evaluate(() => ((window as unknown as { __costeMusica: number[] }).__costeMusica = []));
  if (conTactil(testInfo)) {
    // Móvil con la CPU 4 veces más lenta: objetivo p95 ≤ 33 ms (impacto, A2).
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  const medida = await medirFotogramas(page, 20_000);
  const musica = await costeMusica(page);
  testInfo.annotations.push({
    type: "fotogramas",
    description:
      `${testInfo.project.name}: mediana ${medida.mediana.toFixed(1)} ms, p95 ${medida.p95.toFixed(1)} ms, ${medida.fotogramas} fotogramas, ${medida.piezas} piezas; ` +
      `música por fotograma: media ${musica.media.toFixed(3)} ms, p95 ${musica.p95.toFixed(2)} ms, máximo ${musica.maximo.toFixed(2)} ms en ${musica.vueltas} vueltas`,
  });
  console.log(testInfo.annotations.at(-1)!.description);
  expect(musica.vueltas).toBeGreaterThan(100);
  expect(medida.piezas).toBeGreaterThanOrEqual(3);
  if (conTactil(testInfo)) {
    expect(medida.p95).toBeLessThanOrEqual(33);
  } else {
    expect(medida.mediana).toBeLessThanOrEqual(17.5);
    expect(medida.p95).toBeLessThanOrEqual(25);
  }
});

/** Juega 20 s, con la CPU 4 veces más lenta en el móvil, y comprueba el límite de cada pantalla (D1, quinta versión). */
async function comprobarConMecanicas(page: Page, testInfo: TestInfo, nombre: string): Promise<void> {
  await expect(juego(page)).toHaveAttribute("data-fase", "apuntando");
  // Las dos mecánicas en marcha: sin ellas la medida no diría nada.
  const opciones = JSON.parse((await juego(page).getAttribute("data-opciones"))!) as OpcionesPartida;
  expect(opciones.viento && opciones.plataforma).toBeTruthy();
  if (conTactil(testInfo)) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  const medida = await medirFotogramas(page, 20_000);
  const ratio = await page.evaluate(() => { const l = document.getElementById("lienzo") as HTMLCanvasElement; return l.width / l.getBoundingClientRect().width; });
  testInfo.annotations.push({
    type: "fotogramas",
    description: `${testInfo.project.name}, ${nombre}, ${ratio.toFixed(2)} píxeles por píxel CSS: mediana ${medida.mediana.toFixed(1)} ms, p95 ${medida.p95.toFixed(1)} ms, ${medida.fotogramas} fotogramas, ${medida.piezas} piezas`,
  });
  console.log(testInfo.annotations.at(-1)!.description);
  expect(medida.piezas).toBeGreaterThanOrEqual(3);
  expect(medida.p95).toBeLessThanOrEqual(conTactil(testInfo) ? 33 : 25);
}

// El 40 y el 55: el viento y la plataforma más fuertes que van juntos en su mundo, y los más largos; el 55, además, con hielo.
for (const nivel of [40, 55]) {
  test(`fotogramas en 20 s del nivel ${nivel}, con viento y plataforma móvil: escritorio p95 ≤ 25 ms; móvil con CPU ×4 p95 ≤ 33 ms (D1 de la quinta versión)`, async ({ page }, testInfo) => {
    test.skip(!!process.env.CI, "Depende del equipo: no se mide en CI");
    test.setTimeout(90_000);
    // Con 2 estrellas, las puertas están abiertas.
    await sembrarProgreso(page, { version: 3, niveles: Object.fromEntries(Object.keys(nivelesHasta(nivel - 1)).map((n) => [n, 2])) });
    await preparar(page);
    await page.goto("/");
    await abrirNiveles(page);
    await jugarNivel(page, nivel);
    await comprobarConMecanicas(page, testInfo, `nivel ${nivel}`);
  });
}

test("fotogramas en 20 s del reto experto con viento y plataforma móvil: los mismos límites (D1 y E3 de la quinta versión)", async ({ page }, testInfo) => {
  test.skip(!!process.env.CI, "Depende del equipo: no se mide en CI");
  test.setTimeout(90_000);
  // El experto sale con el reto del día ya jugado. El día 18: toca «ambas».
  await sembrarProgreso(page, { version: 3, niveles: nivelesHasta(25), diarios: { 18: { puntos: 600, piezas: 20, altura: 8, perfectos: 4, colocadas: "0-19", enSuDia: true, reglas: 4 } } });
  await preparar(page, "2026-11-22T12:00:00Z");
  await page.goto("/");
  await abrirRetos(page);
  await page.locator("#experto-jugar").click();
  await expect(juego(page)).toHaveAttribute("data-modo", "experto");
  await comprobarConMecanicas(page, testInfo, "experto");
});

test("el mapa completo se abre en 300 ms o menos, mediana de 5 (sexta versión)", async ({ page }, testInfo) => {
  test.skip(!!process.env.CI, "Depende del equipo: no se mide en CI");
  test.skip(conTactil(testInfo), "El límite es del escritorio");
  await sembrarProgreso(page, { niveles: nivelesHasta(54) });
  await preparar(page);
  const tiempos: number[] = [];
  for (let i = 0; i < 5; i++) {
    // Recargando, para que el fondo se pinte cada vez desde cero.
    await page.goto("/");
    await expect(juego(page)).toHaveAttribute("data-estado", "inicio");
    tiempos.push(
      await page.evaluate(
        () =>
          new Promise<number>((listo) => {
            const inicio = performance.now();
            document.getElementById("tarjeta-niveles")!.click();
            // El segundo fotograma llega con el primero ya pintado.
            requestAnimationFrame(() => requestAnimationFrame(() => listo(performance.now() - inicio)));
          }),
      ),
    );
    await expect(page.locator(".nivel-boton")).toHaveCount(55);
  }
  const mediana = tiempos.sort((a, b) => a - b)[2]!;
  console.log(`Abrir el mapa completo: mediana ${Math.round(mediana)} ms (${tiempos.map((t) => Math.round(t)).join(", ")})`);
  expect(mediana).toBeLessThanOrEqual(300);
});
