import { describe, expect, it } from "vitest";
import { MARCHA, PASO, Partida } from "../src/logica/simulacion.ts";
import { jugarConPerfil, medirPerfil, pasosHasta, PERFILES } from "./duracion.ts";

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

  it("el paso calculado es el que lleva la pieza a donde apunta, con viento, base y grúa (A4)", () => {
    for (const opciones of [{}, { viento: { fuerza: 0.4 } }, { plataforma: { amplitud: 0.8, velocidad: 0.4 } }, { grua: { amplitud: 0.5, periodo: 140 } }]) {
      for (const desde of [0, 133, 401]) {
        const partida = new Partida("apuntar", opciones);
        for (let i = 0; i < desde; i++) partida.paso();
        const { velocidad } = partida.estado().colgada!;
        for (const x of [-0.9, 0.05, 0.6]) {
          const n = pasosHasta(partida, x, 0, velocidad);
          expect(Math.abs(partida.destinoDesde(partida.pasos + n, 0) - x)).toBeLessThan(velocidad * MARCHA * 2 * PASO + 0.02);
        }
        // Un sitio al que no llega: el paso más cercano, sin quedarse buscando.
        expect(pasosHasta(partida, 9, 0, velocidad)).toBeLessThan(3000);
      }
    }
  });

  it("con viento y plataforma el experto acierta más que el novato, y la partida se repite igual (A4)", () => {
    const opciones = { viento: { fuerza: 0.4 }, plataforma: { amplitud: 0.6, velocidad: 0.3 }, objetivo: { tipo: "piezas", piezas: 15 }, modo: "nivel" } as const;
    const experto = jugarConPerfil("nivel-33", perfil("experto"), opciones);
    expect(experto).toEqual(jugarConPerfil("nivel-33", perfil("experto"), opciones));
    expect(experto.victoria).toBe(true);
    expect(experto.perfectos).toBeGreaterThan(jugarConPerfil("nivel-33", novato, opciones).perfectos);
  }, 20_000);

  it("en 8 días, el novato dura de 60 a 150 s de mediana y el medio de 90 a 300 s, más y con más puntos", () => {
    // La medición completa (30 días y el experto) es `npm run medir:duracion`.
    const deNovato = medirPerfil(novato, 8);
    const deMedio = medirPerfil(medio, 8);
    expect(deNovato.medianaS).toBeGreaterThanOrEqual(60);
    expect(deNovato.medianaS).toBeLessThanOrEqual(150);
    expect(deMedio.medianaS).toBeGreaterThanOrEqual(90);
    expect(deMedio.medianaS).toBeLessThanOrEqual(300);
    expect(deMedio.medianaPuntos).toBeGreaterThan(deNovato.medianaPuntos);
    // Ninguna llega al tope de 30 minutos.
    for (const medida of [...deNovato.medidas, ...deMedio.medidas]) expect(medida.terminada).toBe(true);
  }, 60_000);
});
