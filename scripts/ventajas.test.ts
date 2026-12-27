import { describe, expect, it } from "vitest";
import { NIVELES } from "../src/logica/niveles.ts";
import { ventajasDe } from "../src/logica/ventajas.ts";
import { bajaDemasiado, combinacionesDeJuego, nivelesQueBajan, SIN_VENTAJAS, subida } from "./ventajas.ts";

describe("medida de las ventajas (D3, sexta versión)", () => {
  it("prueba cada juego de ventajas distinto una vez, sin las que solo dan monedas", () => {
    const combinaciones = combinacionesDeJuego();
    const claves = combinaciones.map(({ tema, escenario }) => JSON.stringify(ventajasDe(tema, escenario)));
    expect(new Set(claves).size).toBe(claves.length);
    expect(combinaciones).not.toContainEqual({ tema: "oro", escenario: "puerto" });
    expect(combinaciones).toContainEqual({ tema: "cometa", escenario: "ciudad" });
    expect(ventajasDe(SIN_VENTAJAS.tema, SIN_VENTAJAS.escenario)).toBeNull();
  });

  it("señala los niveles que pierden más de 2 victorias de cada 20", () => {
    const base = NIVELES.map(() => 15);
    const con = base.map((n, i) => (i === 3 ? n - 3 : i === 4 ? n - 2 : n + 1));
    expect(nivelesQueBajan(base, con)).toEqual([{ nivel: 4, de: 15, a: 12 }]);
    expect([bajaDemasiado(200, 170, 300), bajaDemasiado(200, 169, 300)]).toEqual([false, true]);
    expect(subida(115, 100)).toBeCloseTo(0.15, 12);
  });
});
