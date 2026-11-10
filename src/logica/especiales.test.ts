import { describe, expect, it } from "vitest";
import {
  DESDE_ESPECIAL,
  especialDe,
  ESPECIALES,
  HUECO_MAX,
  HUECO_MIN,
  PRIMERA_ESPECIAL,
  TRAMO_ESPECIAL,
  type Especial,
} from "./especiales.ts";
import { generarSecuencia } from "./piezas.ts";
import { fechaDeDia } from "./semilla.ts";

const semillas = (n: number) => Array.from({ length: n }, (_, i) => fechaDeDia(i + 1));
const especialesDe = (semilla: string, n: number, reglas = 3) => Array.from({ length: n }, (_, i) => especialDe(semilla, i, { reglas }));

describe("especialDe con las reglas 3 (H1): una por tramo", () => {
  it("la misma semilla da las mismas especiales se pidan en el orden que se pidan", () => {
    const semilla = "2026-11-20";
    const enOrden = especialesDe(semilla, 400);
    const alReves = Array.from({ length: 400 }, (_, i) => especialDe(semilla, 399 - i, { reglas: 3 })).reverse();
    const saltando = [...enOrden.keys()].sort((a, b) => ((a * 37) % 400) - ((b * 37) % 400)).map((i) => [i, especialDe(semilla, i, { reglas: 3 })] as const);
    expect(alReves).toEqual(enOrden);
    for (const [i, especial] of saltando) expect(especial).toBe(enOrden[i]);
    expect(especialesDe("2026-11-21", 400)).not.toEqual(enOrden);
  });

  it("exactamente una especial en cada tramo de 8 desde la pieza 8, y ninguna antes (50 semillas, 400 piezas)", () => {
    for (const semilla of semillas(50)) {
      const lista = especialesDe(semilla, 400);
      expect(lista.slice(0, PRIMERA_ESPECIAL).every((e) => e === null)).toBe(true);
      for (let inicio = PRIMERA_ESPECIAL; inicio < 400; inicio += TRAMO_ESPECIAL) {
        expect(lista.slice(inicio, inicio + TRAMO_ESPECIAL).filter((e) => e !== null)).toHaveLength(1);
      }
    }
  });

  it("el primer tramo siempre es dorada, no sale pegajosa antes de la 16 ni cemento antes de la 24, y salen las tres", () => {
    const vistas = new Set<Especial>();
    for (const semilla of semillas(50)) {
      especialesDe(semilla, 400).forEach((especial, i) => {
        if (!especial) return;
        vistas.add(especial);
        expect(i).toBeGreaterThanOrEqual(DESDE_ESPECIAL[especial]);
        if (i < 16) expect(especial).toBe("dorada");
      });
    }
    expect([...vistas].sort()).toEqual([...ESPECIALES].sort());
  });

  it("los tipos se reparten más o menos con los pesos 40, 30 y 30 desde el tercer tramo", () => {
    const cuenta: Record<Especial, number> = { dorada: 0, pegajosa: 0, cemento: 0 };
    for (const semilla of semillas(100)) {
      for (const especial of especialesDe(semilla, 400).slice(24)) if (especial) cuenta[especial]++;
    }
    const total = cuenta.dorada + cuenta.pegajosa + cuenta.cemento;
    expect(cuenta.dorada / total).toBeCloseTo(0.4, 1);
    expect(cuenta.pegajosa / total).toBeCloseTo(0.3, 1);
    expect(cuenta.cemento / total).toBeCloseTo(0.3, 1);
  });

  it("con especiales: false no sale ninguna", () => {
    for (const semilla of semillas(10)) {
      expect(Array.from({ length: 200 }, (_, i) => especialDe(semilla, i, { especiales: false, reglas: 3 })).every((e) => e === null)).toBe(true);
    }
  });

  it("pedir especiales no cambia la secuencia de formas", () => {
    const antes = generarSecuencia("2026-11-05", 120);
    especialesDe("2026-11-05", 120);
    expect(generarSecuencia("2026-11-05", 120)).toEqual(antes);
  });
});

/**
 * Especiales de los días 1 a 30 con las reglas 3 (índices 0 a 119, «d» dorada,
 * «p» pegajosa y «c» cemento), fijadas antes de C18: las imágenes de los días
 * guardados con las reglas 3 tienen que seguir pintando estas (prueba dorada).
 */
const DORADA_REGLAS_3: Record<number, string> = {
  1: "11d 22d 26p 32c 43d 50d 59p 66p 74d 86c 92p 101d 104d 112c",
  2: "10d 17d 31c 36d 40d 49d 59p 66p 74c 87p 95p 99d 106d 114d",
  3: "12d 18d 24d 36c 41d 50d 61d 65p 76c 80c 89p 96d 104d 115c",
  4: "14d 18d 27d 37d 41p 55d 63p 64d 76d 80c 90d 101d 106p 114p",
  5: "10d 21d 25d 34d 44p 49p 58c 65p 72c 82d 89c 97c 106c 116d",
  6: "14d 19p 26d 34c 46d 48p 58p 64c 74p 87c 90d 101d 109c 113c",
  7: "10d 17d 30p 37c 42c 49d 63c 65p 78d 84d 90c 100p 104c 114d",
  8: "11d 22p 27c 39c 45d 51d 59p 65p 76c 85d 88p 102d 105d 118d",
  9: "12d 22d 26d 33c 42d 51c 56c 69d 75d 83c 92c 99p 111d 112d",
  10: "12d 21p 31c 33d 47c 55p 57p 69p 74d 80d 92d 103d 106d 113p",
  11: "10d 17p 30d 37d 46d 50d 63c 66c 79d 81c 89p 99c 110p 118c",
  12: "10d 16p 29p 38p 45c 53p 57d 67c 73c 81d 93c 101d 109p 114d",
  13: "9d 23d 25c 32c 41p 53d 57d 64c 75p 82p 89p 97d 110d 113c",
  14: "12d 21d 28p 34p 43d 48c 62d 70d 75c 86c 94d 96c 105p 116d",
  15: "12d 20p 27d 34p 41d 50d 56c 68p 77c 84d 92d 100c 105d 119c",
  16: "9d 23p 27d 37p 43p 48c 63d 68d 75d 83d 91c 99d 111c 113d",
  17: "13d 20d 30c 34p 46d 48d 57d 69d 78p 86p 91c 102p 110d 117c",
  18: "14d 20d 26p 33p 41c 52d 62c 69d 77p 86p 94d 99d 104d 117d",
  19: "12d 16d 31c 39c 42p 54d 60c 66d 79d 87p 95d 99p 111c 118d",
  20: "10d 22p 27p 37p 46c 52c 57d 68p 73p 86c 89c 97d 108c 118p",
  21: "14d 17d 31d 33d 47c 51d 57d 70p 75d 85d 93d 101d 108d 113p",
  22: "11d 23d 29d 34c 40d 53d 56c 64c 77p 86p 95d 100c 104p 114d",
  23: "12d 21p 27d 38d 42p 48d 57d 69d 76d 83d 90c 99d 104c 112d",
  24: "8d 20d 25p 34d 43p 55c 63c 64c 79c 80d 91d 101p 108d 114d",
  25: "11d 18d 31d 38p 42d 50p 60c 68c 76d 80d 95d 97d 106d 113d",
  26: "10d 23d 24d 34c 46c 50d 61d 71p 72p 86c 92d 97c 110c 113p",
  27: "13d 19p 28d 37p 44c 53d 60d 64c 73c 85d 88p 99p 111d 116d",
  28: "13d 20d 24p 37c 43d 48p 57p 65c 77d 84c 91d 101d 107d 115c",
  29: "12d 22p 31d 35p 43d 54d 59p 67p 79d 83d 88d 99p 110c 117p",
  30: "14d 22d 29p 36d 42c 55d 60d 69p 78p 84p 92p 96p 107c 118p",
};

describe("especialDe: los días jugados con las reglas 3 no cambian (C18)", () => {
  it("los días 1 a 30 dan las mismas especiales que antes del cambio", () => {
    for (let dia = 1; dia <= 30; dia++) {
      const marcas = especialesDe(fechaDeDia(dia), 120, 3).flatMap((e, i) => (e ? [`${i}${e[0]}`] : []));
      expect(marcas.join(" "), `día ${dia}`).toBe(DORADA_REGLAS_3[dia]);
    }
  });
});

describe("especialDe con las reglas 4 (C18): por pieza, con huecos", () => {
  const huecosDe = (lista: (Especial | null)[]) => {
    const posiciones = lista.flatMap((e, i) => (e ? [i] : []));
    return { posiciones, huecos: posiciones.slice(1).map((p, i) => p - posiciones[i]!) };
  };

  it("por defecto usa el reparto de las reglas 4, distinto del de las 3", () => {
    const semilla = "2026-11-20";
    expect(Array.from({ length: 200 }, (_, i) => especialDe(semilla, i))).toEqual(especialesDe(semilla, 200, 4));
    expect(especialesDe(semilla, 200, 4)).not.toEqual(especialesDe(semilla, 200, 3));
  });

  it("la misma semilla da lo mismo pedido en orden, de atrás adelante y al azar", () => {
    const enOrden = especialesDe("2026-11-20", 400, 4);
    // Otra semilla, para que la caché no tenga nada al pedir de atrás adelante.
    const otra = "2026-12-01";
    const otraEnOrden = especialesDe(otra, 400, 4);
    for (let n = 0; n < 9; n++) especialDe(`relleno-${n}`, 50, { reglas: 4 }); // vacía la caché de esas dos
    const alReves = Array.from({ length: 400 }, (_, i) => especialDe(otra, 399 - i, { reglas: 4 })).reverse();
    expect(alReves).toEqual(otraEnOrden);
    for (let n = 0; n < 9; n++) especialDe(`relleno-${n}`, 50, { reglas: 4 });
    const orden = [...enOrden.keys()].sort((a, b) => ((a * 151) % 400) - ((b * 151) % 400));
    for (const i of orden) expect(especialDe("2026-11-20", i, { reglas: 4 }), `pieza ${i}`).toBe(enOrden[i]);
  });

  it("50 semillas × 400 piezas: nada antes de la 8, huecos de 3 a 16, media de 7 a 9 y ≥ 35 % de tramos irregulares", () => {
    let huecosTotal = 0;
    let numHuecos = 0;
    let tramos = 0;
    let irregulares = 0;
    for (const semilla of semillas(50)) {
      const lista = especialesDe(semilla, 400, 4);
      expect(lista.slice(0, PRIMERA_ESPECIAL).every((e) => e === null)).toBe(true);
      const { posiciones, huecos } = huecosDe(lista);
      expect(posiciones[0]).toBeLessThanOrEqual(PRIMERA_ESPECIAL - HUECO_MIN + HUECO_MAX);
      for (const hueco of huecos) {
        expect(hueco).toBeGreaterThanOrEqual(HUECO_MIN);
        expect(hueco).toBeLessThanOrEqual(HUECO_MAX);
      }
      huecosTotal += huecos.reduce((a, b) => a + b, 0);
      numHuecos += huecos.length;
      for (let inicio = PRIMERA_ESPECIAL; inicio + TRAMO_ESPECIAL <= 400; inicio += TRAMO_ESPECIAL) {
        const enTramo = lista.slice(inicio, inicio + TRAMO_ESPECIAL).filter((e) => e !== null).length;
        tramos++;
        if (enTramo !== 1) irregulares++;
      }
    }
    const media = huecosTotal / numHuecos;
    expect(media).toBeGreaterThanOrEqual(7);
    expect(media).toBeLessThanOrEqual(9);
    expect(irregulares / tramos).toBeGreaterThanOrEqual(0.35);
  });

  it("no sale pegajosa antes de la 16 ni cemento antes de la 24; salen las tres; con especiales: false, ninguna", () => {
    const vistas = new Set<Especial>();
    for (const semilla of semillas(50)) {
      especialesDe(semilla, 400, 4).forEach((especial, i) => {
        if (!especial) return;
        vistas.add(especial);
        expect(i).toBeGreaterThanOrEqual(DESDE_ESPECIAL[especial]);
      });
      expect(Array.from({ length: 200 }, (_, i) => especialDe(semilla, i, { especiales: false, reglas: 4 })).every((e) => e === null)).toBe(true);
    }
    expect([...vistas].sort()).toEqual([...ESPECIALES].sort());
  });

  it("con la caché, 10.000 llamadas al azar hasta la pieza 400 tardan menos de 50 ms y dan lo mismo", () => {
    const semilla = "2026-11-25";
    const referencia = especialesDe(semilla, 401, 4);
    let x = 12345;
    const indices = Array.from({ length: 10_000 }, () => {
      x = (x * 1103515245 + 12345) % 2147483648;
      return x % 401;
    });
    const inicio = performance.now();
    const obtenidas = indices.map((i) => especialDe(semilla, i, { reglas: 4 }));
    const ms = performance.now() - inicio;
    expect(obtenidas).toEqual(indices.map((i) => referencia[i]));
    expect(ms).toBeLessThan(50);
  });

  it("pedir especiales no cambia la secuencia de formas", () => {
    const antes = generarSecuencia("2026-11-05", 120);
    especialesDe("2026-11-05", 120, 4);
    expect(generarSecuencia("2026-11-05", 120)).toEqual(antes);
  });
});
