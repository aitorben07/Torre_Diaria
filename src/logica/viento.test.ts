import { describe, expect, it } from "vitest";
import { desvioDe, INTENSIDADES, parteDelDesvio, PASOS_DESVIO, PIEZAS_POR_VIENTO, PIEZAS_SIN_VIENTO } from "./viento.ts";

const FUERZA = { fuerza: 0.4 };
const desvios = (semilla: string, n: number) => Array.from({ length: n }, (_, turno) => desvioDe(semilla, turno, FUERZA));

describe("desvío del viento (A1, quinta versión)", () => {
  it("sin la opción y en las 2 primeras piezas no hay viento", () => {
    expect(PIEZAS_SIN_VIENTO).toBe(2);
    for (let turno = 0; turno < 20; turno++) expect(desvioDe("nivel-11", turno, undefined)).toBe(0);
    expect(desvios("nivel-11", 2)).toEqual([0, 0]);
  });

  it("después cambia por tramos de 3 piezas, igual dentro de cada uno", () => {
    expect(PIEZAS_POR_VIENTO).toBe(3);
    const lista = desvios("nivel-11", 62).slice(2);
    for (let i = 0; i < lista.length; i += 3) expect(new Set(lista.slice(i, i + 3)).size).toBe(1);
  });

  it("la misma semilla da siempre lo mismo, y salen los dos sentidos y las dos intensidades", () => {
    expect(desvios("nivel-11", 60)).toEqual(desvios("nivel-11", 60));
    expect(desvios("nivel-12", 60)).not.toEqual(desvios("nivel-11", 60));
    const cuenta = new Map<string, number>();
    for (let s = 0; s < 40; s++) {
      for (const d of desvios(`prueba-${s}`, 62).slice(2)) cuenta.set(d.toFixed(2), (cuenta.get(d.toFixed(2)) ?? 0) + 1);
    }
    expect([...cuenta.keys()].sort()).toEqual(["-0.24", "-0.40", "0.24", "0.40"]);
    // 2.400 piezas en 800 tramos: cada caso sale cerca de una de cada cuatro veces.
    for (const n of cuenta.values()) expect(n / 2400).toBeGreaterThan(0.18);
    expect(INTENSIDADES).toEqual([0.6, 1]);
  });

  it("prueba dorada: los tramos de una semilla no cambian", () => {
    expect(desvios("nivel-11", 26).filter((_, i) => i >= 2 && (i - 2) % 3 === 0)).toEqual([0.4, 0.4, -0.4, 0.24, 0.4, -0.24, -0.4, 0.4]);
  });

  it("las partes del desvío suben, bajan, suman 1 y son 0 desde el paso 30", () => {
    const partes = Array.from({ length: PASOS_DESVIO }, (_, n) => parteDelDesvio(n));
    expect(partes.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(partes).toEqual([...partes].reverse());
    expect(Math.max(...partes)).toBe(partes[14]);
    expect(parteDelDesvio(PASOS_DESVIO)).toBe(0);
    expect(parteDelDesvio(-1)).toBe(0);
  });
});
