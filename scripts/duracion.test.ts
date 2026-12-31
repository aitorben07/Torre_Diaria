import { describe, expect, it } from "vitest";
import { AMPLITUD, PASO, PASOS_CAIDA, posicionPlataforma, posicionVaiven } from "../src/logica/simulacion.ts";
import { jugarConPerfil, medirPerfil, pasosConPlataforma, pasosHastaObjetivo, PERFILES } from "./duracion.ts";

const perfil = (nombre: string) => PERFILES.find((p) => p.nombre === nombre)!;
const novato = perfil("novato");
const medio = perfil("medio");

describe("jugadores simulados (B4)", () => {
  it("hay tres perfiles: novato ±180 ms, medio ±90 ms y experto ±40 ms", () => {
    expect(PERFILES.map((p) => [p.nombre, p.errorMs])).toEqual([
      ["novato", 180],
      ["medio", 90],
      ["experto", 40],
    ]);
  });

  it("el mismo día y perfil dan siempre la misma partida", () => {
    expect(jugarConPerfil("2026-11-05", novato)).toEqual(jugarConPerfil("2026-11-05", novato));
  }, 20_000);

  it("mide el arranque: primera suelta, cadencia de las sueltas 1 a 10 y décima colocada (B2)", () => {
    const m = jugarConPerfil("2026-11-05", medio);
    expect(m.primeraS).not.toBeNull();
    expect(m.cadenciaS).not.toBeNull();
    expect(m.decimaS).not.toBeNull();
    expect(m.primeraS!).toBeGreaterThan(0);
    // La décima se coloca tras la primera suelta y unas nueve cadencias (con margen).
    expect(m.decimaS!).toBeGreaterThan(m.primeraS! + 9 * m.cadenciaS! * 0.5);
  }, 20_000);

  it("compensan el viento en parte: 60 %, 85 % y 95 % (A4)", () => {
    expect(PERFILES.map((p) => p.compensa)).toEqual([0.6, 0.85, 0.95]);
  });

  it("con plataforma, el paso calculado es el primero en que la pieza pasa por la puntería; quieta, el de siempre (A4)", () => {
    const plataforma = { amplitud: 0.8, velocidad: 0.4 };
    for (const velocidad of [1.3, 1.8, 2.6]) {
      for (const derecha of [false, true]) {
        for (const x of [-1.2, 0.05, 0.9]) {
          expect(Math.abs(pasosConPlataforma(x, velocidad, derecha, 0, { amplitud: 1e-9, velocidad: 1e-9 }) - pasosHastaObjetivo(x, velocidad, derecha))).toBeLessThanOrEqual(1);
          for (const desde of [0, 133, 401]) {
            const n = pasosConPlataforma(x, velocidad, derecha, desde, plataforma);
            const distancia = (i: number) => Math.abs(posicionVaiven(i * velocidad * PASO, derecha) - posicionPlataforma(desde + i + PASOS_CAIDA, plataforma) - x);
            const margen = (velocidad + plataforma.velocidad) / 120 + 1e-9;
            expect(distancia(n)).toBeLessThanOrEqual(margen);
            for (let i = 0; i < n - 1; i++) expect(distancia(i)).toBeGreaterThan(margen / 2);
          }
        }
      }
    }
    // Una puntería fuera del vaivén: el paso más cercano, sin quedarse buscando.
    expect(pasosConPlataforma(AMPLITUD + 2, 1.3, false, 0, plataforma)).toBeGreaterThan(0);
  });

  it("con viento y plataforma el experto acierta más que el novato, y la partida se repite igual (A4)", () => {
    const opciones = { viento: { fuerza: 0.4 }, plataforma: { amplitud: 0.6, velocidad: 0.3 }, objetivo: { tipo: "piezas", piezas: 15 }, modo: "nivel" } as const;
    const experto = jugarConPerfil("nivel-33", perfil("experto"), opciones);
    expect(experto).toEqual(jugarConPerfil("nivel-33", perfil("experto"), opciones));
    expect(experto.victoria).toBe(true);
    expect(experto.perfectos).toBeGreaterThan(jugarConPerfil("nivel-33", novato, opciones).perfectos);
  }, 20_000);

  it("en 3 días, el novato dura de 60 a 150 s de mediana y el medio de 120 a 300 s, más y con más puntos", () => {
    // La medición completa (30 días y el experto) es `npm run medir:duracion`.
    const deNovato = medirPerfil(novato, 3);
    const deMedio = medirPerfil(medio, 3);
    expect(deNovato.medianaS).toBeGreaterThanOrEqual(60);
    expect(deNovato.medianaS).toBeLessThanOrEqual(150);
    expect(deMedio.medianaS).toBeGreaterThanOrEqual(120);
    expect(deMedio.medianaS).toBeLessThanOrEqual(300);
    expect(deMedio.medianaPuntos).toBeGreaterThan(deNovato.medianaPuntos);
    // Ninguna llega al tope de 30 minutos.
    for (const medida of [...deNovato.medidas, ...deMedio.medidas]) expect(medida.terminada).toBe(true);
  }, 60_000);
});
