import { describe, expect, it } from "vitest";
import { consumirTiempo, FOTOGRAMAS_DE_MEDIA, MAX_PASOS_POR_FOTOGRAMA, MEDIA_LENTA_MS, PASO_MS, VigilanteFotogramas } from "./bucle.ts";

describe("consumirTiempo", () => {
  it("con un salto de 10 s no ejecuta más de 5 pasos y descarta el resto", () => {
    expect(MAX_PASOS_POR_FOTOGRAMA).toBe(5);
    expect(consumirTiempo(0, 10_000)).toEqual({ pasos: 5, acumulado: 0 });
  });

  it("a 60 Hz da un paso por fotograma y guarda el resto", () => {
    const { pasos, acumulado } = consumirTiempo(0, PASO_MS * 1.5);
    expect(pasos).toBe(1);
    expect(acumulado).toBeCloseTo(PASO_MS / 2, 9);
  });

  it("a 120 Hz da un paso cada dos fotogramas", () => {
    let acumulado = 0;
    let total = 0;
    for (let i = 0; i < 120; i++) {
      const r = consumirTiempo(acumulado, 1000 / 120);
      acumulado = r.acumulado;
      total += r.pasos;
    }
    expect(total).toBeGreaterThanOrEqual(59);
    expect(total).toBeLessThanOrEqual(60);
  });

  it("ignora tiempos negativos", () => {
    expect(consumirTiempo(0, -50)).toEqual({ pasos: 0, acumulado: 0 });
  });
});

describe("VigilanteFotogramas (4.4 de la sexta versión)", () => {
  const avisos = (vigilante: VigilanteFotogramas, ms: number[]) => ms.filter((m) => vigilante.anotar(m)).length;
  const seguidos = (ms: number) => Array.from({ length: FOTOGRAMAS_DE_MEDIA }, () => ms);

  it("avisa si la media de 60 fotogramas pasa de 24 ms, y no antes de tenerlos", () => {
    const vigilante = new VigilanteFotogramas();
    expect(avisos(vigilante, seguidos(MEDIA_LENTA_MS + 1).slice(1))).toBe(0);
    expect(vigilante.anotar(MEDIA_LENTA_MS + 1)).toBe(true);
    expect(avisos(vigilante, seguidos(MEDIA_LENTA_MS))).toBe(0);
  });

  it("a 60 Hz no avisa por tirones sueltos, por largos que sean", () => {
    const vigilante = new VigilanteFotogramas();
    expect(avisos(vigilante, [5_000, 800, ...seguidos(16.7).slice(2)])).toBe(0);
  });

  it("al reiniciar empieza la media de cero", () => {
    const vigilante = new VigilanteFotogramas();
    avisos(vigilante, seguidos(40).slice(1));
    vigilante.reiniciar();
    expect(vigilante.anotar(40)).toBe(false);
  });
});
