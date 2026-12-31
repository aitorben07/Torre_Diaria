import { describe, expect, it } from "vitest";
import { umbralesExperto } from "../src/logica/experto.ts";
import { percentil } from "./duracion.ts";
import { diferenciaMaxima, fallosExperto, proponer, tareasExperto, type JugadaExperto } from "./experto.ts";

/** Seis días en que cada perfil hace siempre los mismos puntos; el viento (días 1 y 4), multiplicado por `viento`. */
const jugadas = (viento: number, puntos: Record<string, number> = { novato: 300, medio: 1500, experto: 4000 }): JugadaExperto[] =>
  Object.entries(puntos).flatMap(([perfil, p]) => [1, 2, 3, 4, 5, 6].map((dia) => ({ dia, perfil, puntos: dia % 3 === 1 ? p * viento : p, segundos: 60 })));

describe("umbrales del reto experto (E3)", () => {
  it("una partida por día y perfil, con la semilla y las opciones del juego", () => {
    const tareas = tareasExperto(30);
    expect(tareas).toHaveLength(90);
    expect(tareas[1]).toMatchObject({ dia: 2, semilla: "experto|2026-11-06", perfil: "novato", opciones: { guardar: true, plataforma: { amplitud: 0.6 } } });
  });

  it("mismos umbrales para todas si las medianas se parecen; por mecánica si difieren más del 25 %", () => {
    expect(percentil([40, 10, 30, 20], 0.25)).toBe(10);
    expect(proponer(jugadas(1.2))).toMatchObject({ viento: { bronce: 300 }, plataforma: { bronce: 300 }, ambas: { bronce: 300 } });
    expect(diferenciaMaxima(jugadas(1.5))).toBeCloseTo(0.5);
    expect(proponer(jugadas(1.5))).toEqual({
      viento: { bronce: 450, plata: 2250, oro: 6000 },
      plataforma: { bronce: 300, plata: 1500, oro: 4000 },
      ambas: { bronce: 300, plata: 1500, oro: 4000 },
    });
  });

  it("señala al perfil que no llega a su medalla en la mitad de los días", () => {
    const [bronce, plata, oro] = (["bronce", "plata", "oro"] as const).map((m) => Math.max(...[1, 2, 3].map((d) => umbralesExperto(d)[m]))) as [number, number, number];
    expect(fallosExperto(jugadas(1, { novato: bronce, medio: plata, experto: oro }))).toEqual([]);
    expect(fallosExperto(jugadas(1, { novato: bronce, medio: plata, experto: oro / 2 }))).toEqual(["experto con oro en menos de la mitad de los días"]);
  });
});
