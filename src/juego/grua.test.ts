import { describe, expect, it } from "vitest";
import { ESTELA_INICIAL, ESTELAS, GANCHOS } from "../logica/catalogo.ts";
import { ESTELAS_DIBUJO, GANCHOS_DIBUJO, MARCAS_MAX, PASO_ESTELA, Rastro, VIDA_ESTELA } from "./grua.ts";

describe("ganchos y estelas (sexta versión)", () => {
  it("cada gancho y cada estela del catálogo tienen su dibujo", () => {
    expect(GANCHOS_DIBUJO).toEqual(GANCHOS.map((g) => g.id));
    expect(ESTELAS_DIBUJO).toEqual(ESTELAS.map((e) => e.id).filter((id) => id !== ESTELA_INICIAL));
  });

  it("la pieza deja una marca cada `PASO_ESTELA` metros que baja, y quieta no deja ninguna", () => {
    const rastro = new Rastro();
    rastro.seguir(0, 5, 0);
    rastro.seguir(0, 5, 16);
    rastro.seguir(0, 5 - PASO_ESTELA / 2, 32);
    expect(rastro.vivas).toBe(1);
    rastro.seguir(0, 5 - PASO_ESTELA * 1.1, 48);
    expect(rastro.vivas).toBe(2);
    // La pieza siguiente empieza más arriba: deja su primera marca.
    rastro.seguir(1, 7, 64);
    expect(rastro.vivas).toBe(3);
  });

  it("nunca hay más de `MARCAS_MAX`, se borran a los `VIDA_ESTELA` ms y `vaciar` las quita", () => {
    // Un contexto que no pinta nada: solo interesa qué marcas quedan.
    const ctx = new Proxy({}, { get: () => () => undefined, set: () => true }) as CanvasRenderingContext2D;
    const rastro = new Rastro();
    for (let i = 0; i < 100; i++) rastro.seguir(0, 50 - i, i);
    expect(rastro.vivas).toBe(MARCAS_MAX);
    rastro.pintar(ctx, "estela-ninguna", 99 + VIDA_ESTELA - 1);
    expect(rastro.vivas).toBe(1);
    rastro.pintar(ctx, "estela-ninguna", 99 + VIDA_ESTELA);
    expect(rastro.vivas).toBe(0);
    rastro.seguir(0, 5, 0);
    rastro.vaciar();
    expect(rastro.vivas).toBe(0);
  });
});
