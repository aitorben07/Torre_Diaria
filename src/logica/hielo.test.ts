import { describe, expect, it } from "vitest";
import { esDeHielo, FRICCION_HIELO, PIEZAS_SIN_HIELO } from "./hielo.ts";

const deHielo = (semilla: string, n: number, cada: number) =>
  Array.from({ length: n }, (_, i) => i).filter((i) => esDeHielo(semilla, i, { cada, friccion: FRICCION_HIELO }));

describe("piezas de hielo (sexta versión, 4.1)", () => {
  it("sin la opción y en las 2 primeras piezas no hay ninguna", () => {
    expect(PIEZAS_SIN_HIELO).toBe(2);
    for (let i = 0; i < 40; i++) expect(esDeHielo("nivel-41", i, undefined)).toBe(false);
    expect(deHielo("nivel-41", 2, 1)).toEqual([]);
  });

  it("después, justo una en cada tramo de `cada` piezas, en cualquiera de sus puestos", () => {
    for (const cada of [2, 3, 4]) {
      const puestos = new Set<number>();
      for (let s = 0; s < 20; s++) {
        const lista = deHielo(`prueba-${s}`, 2 + 10 * cada, cada).map((i) => i - 2);
        expect(lista.map((i) => Math.floor(i / cada))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
        for (const i of lista) puestos.add(i % cada);
      }
      expect(puestos.size).toBe(cada);
    }
  });

  it("prueba dorada: las de una semilla no cambian", () => {
    expect(deHielo("nivel-41", 30, 3)).toEqual([3, 5, 10, 12, 14, 17, 20, 23, 27]);
  });
});
