import { describe, expect, it } from "vitest";
import { AMPLITUD } from "../logica/simulacion.ts";
import { VEL_INICIAL } from "../logica/ritmo.ts";
import { estadoDeInicio, GANCHO_SOBRE_PIEZA, type HuecoInicio } from "./inicio.ts";

const HUECO: HuecoInicio = { abajo: 6, arriba: 14 };

describe("escena de inicio (E2)", () => {
  it("sin torre ni piezas sueltas: solo la pieza que cuelga, a la velocidad inicial", () => {
    const estado = estadoDeInicio(0, HUECO);
    expect(estado.cuerpos).toEqual([]);
    expect(estado.altura).toBe(0);
    expect(estado.colgada?.velocidad).toBe(VEL_INICIAL);
  });

  it("centra la pieza con su gancho en el hueco entre el logo y «Jugar» (C6)", () => {
    for (const hueco of [HUECO, { abajo: 3.2, arriba: 4.9 }, { abajo: 10, arriba: 10.5 }]) {
      const { pieza, y } = estadoDeInicio(0, hueco).colgada!;
      const abajo = y - pieza.alto / 2;
      const arriba = y + pieza.alto / 2 + GANCHO_SOBRE_PIEZA;
      expect((abajo + arriba) / 2).toBeCloseTo((hueco.abajo + hueco.arriba) / 2, 9);
    }
  });

  it("la pieza se mece dentro del vaivén de la partida y vuelve a pasar por el centro", () => {
    const xs = Array.from({ length: 200 }, (_, i) => estadoDeInicio(i * 0.05, HUECO).colgada!.x);
    for (const x of xs) expect(Math.abs(x)).toBeLessThanOrEqual(AMPLITUD + 1e-9);
    expect(Math.max(...xs)).toBeCloseTo(AMPLITUD, 1);
    expect(Math.min(...xs)).toBeCloseTo(-AMPLITUD, 1);
    // Siempre la misma pieza: el dibujo no cambia entre fotogramas.
    expect(estadoDeInicio(1, HUECO).colgada!.pieza).toBe(estadoDeInicio(2, HUECO).colgada!.pieza);
  });

  it("con un hueco bajo o vacío, la pieza nunca baja de pieza.alto", () => {
    for (const hueco of [{ abajo: 0, arriba: 0 }, { abajo: -3, arriba: 0.2 }]) {
      const { colgada } = estadoDeInicio(0, hueco);
      expect(colgada!.y).toBeGreaterThanOrEqual(colgada!.pieza.alto);
    }
  });
});

describe("pieza del inicio", () => {
  it("es un cuadrado, que lleva ojos", () => {
    expect(estadoDeInicio(0, HUECO).colgada!.pieza.forma).toBe("cuadrado");
  });
});
