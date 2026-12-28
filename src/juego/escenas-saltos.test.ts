// Nadie da un salto de un fotograma a otro: se pinta cada escena entera sobre
// un lienzo de mentira que solo lleva la cuenta de dónde cae cada personaje.
import { expect, it, vi } from "vitest";
import { camaraEn, Cuadro, type C } from "./cine.ts";
import { ESCENAS, type NombreEscena } from "./escenas.ts";

const vistos = new Map<string, [number, number, number]>();
let matriz = [1, 0, 0, 1, 0, 0];

vi.mock("./reparto.ts", async (original) => {
  const real = await original<typeof import("./reparto.ts")>();
  const apunta = (quien: string, x: number, y: number, escala: number) => {
    const [a, b, c, d, e, f] = matriz as [number, number, number, number, number, number];
    vistos.set(quien, [a * x + c * y + e, b * x + d * y + f, Math.hypot(a, b) * escala]);
  };
  return {
    ...real,
    caja: (...args: Parameters<typeof real.caja>) => (apunta(args[2], args[3], args[4], args[5]?.escala ?? 1), real.caja(...args)),
    gaviota: (...args: Parameters<typeof real.gaviota>) => (apunta("gaviota", args[2], args[3], args[4]?.escala ?? 1), real.gaviota(...args)),
    actor: (...args: Parameters<typeof real.actor>) => {
      const sitio = real.actor(...args);
      apunta(args[2], sitio.x, sitio.y, args[4]?.escala ?? 1);
      return sitio;
    },
    pasajera: (...args: Parameters<typeof real.pasajera>) => {
      const [x, y] = args[4] ?? real.CESTA[args[2]];
      apunta(args[2], x, y, 0.82);
      real.pasajera(...args);
    },
  };
});

/** Lo justo de un lienzo: las transformaciones, de verdad; lo demás, nada. */
function lienzoDeMentira(): C {
  const pila: number[][] = [];
  const por = (m: number[]) => {
    const [a, b, c, d, e, f] = matriz as [number, number, number, number, number, number];
    const [g, h, i, j, k, l] = m as [number, number, number, number, number, number];
    matriz = [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f];
  };
  const hace: Record<string, unknown> = {
    save: () => pila.push([...matriz]),
    restore: () => (matriz = pila.pop()!),
    setTransform: (...m: number[]) => (matriz = m),
    translate: (x: number, y: number) => por([1, 0, 0, 1, x, y]),
    scale: (x: number, y: number) => por([x, 0, 0, y, 0, 0]),
    rotate: (g: number) => por([Math.cos(g), Math.sin(g), -Math.sin(g), Math.cos(g), 0, 0]),
    createLinearGradient: () => ({ addColorStop: () => undefined }),
    createRadialGradient: () => ({ addColorStop: () => undefined }),
  };
  return new Proxy(hace, { get: (o, clave) => o[clave as string] ?? (() => undefined), set: () => true }) as unknown as C;
}

it.each(Object.keys(ESCENAS) as NombreEscena[])("%s: ningún personaje cambia de sitio ni de tamaño de golpe", (nombre) => {
  const { dura, tomas, pintar } = ESCENAS[nombre];
  const [w, h] = [800, 480];
  const c = lienzoDeMentira();
  const saltos: string[] = [];
  const tallas = new Map<string, number[]>();
  let antes = new Map<string, [number, number, number]>();
  for (let t = 1.5; t < dura - 1.5; t += 1 / 60) {
    vistos.clear();
    pintar(new Cuadro(c, w, h, h, camaraEn(t, tomas, [])), t);
    for (const [quien, [x, y, s]] of vistos) {
      const a = antes.get(quien);
      tallas.set(quien, [Math.max(s, ...(tallas.get(quien) ?? []))]);
      const cerca = (p: number, q: number) => p > -0.2 * w && p < 1.2 * w && q > -0.2 * h && q < 1.2 * h;
      if (!a || !(cerca(x, y) || cerca(a[0], a[1]))) continue;
      const camino = Math.hypot(x - a[0], y - a[1]) / w;
      if (camino > 0.05 || Math.abs(s - a[2]) > 0.15 * Math.max(...tallas.get(quien) ?? [], s)) saltos.push(`${quien} en ${t.toFixed(2)}: ${(camino * 100).toFixed(1)} %, tamaño ×${(s / a[2]).toFixed(2)}`);
    }
    antes = new Map(vistos);
  }
  expect(saltos).toEqual([]);
});
