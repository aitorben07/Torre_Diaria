import { describe, expect, it } from "vitest";
import VOCES from "../musica/voces.json";
import { camaraEn } from "./cine.ts";
import { ESCENAS, type NombreEscena } from "./escenas.ts";
import { iris } from "./proyector.ts";

describe("la historia (octava versión)", () => {
  it("cada escena tiene sus voces: en orden, de una de las cuatro cajas y sin pasarse del final", () => {
    expect(Object.keys(VOCES)).toEqual(Object.keys(ESCENAS));
    for (const [escena, voces] of Object.entries(VOCES)) {
      const { dura } = ESCENAS[escena as NombreEscena];
      let antes = 0;
      for (const [segundo, quien, vocales] of voces) {
        expect(Number(segundo)).toBeGreaterThanOrEqual(antes);
        antes = Number(segundo);
        expect(["turquesa", "amarilla", "rosa", "morada"]).toContain(quien);
        expect(antes + String(vocales).length * 0.23).toBeLessThan(dura);
      }
    }
  });

  it("la cámara y las viñetas quietas van en orden y sin pasarse del final", () => {
    for (const { dura, tomas, quietas } of Object.values(ESCENAS)) {
      for (const segundos of [tomas.map(([s]) => s), quietas.map(([s]) => s), quietas.map(([, s]) => s)]) {
        for (let i = 1; i < segundos.length; i++) expect(segundos[i]!).toBeGreaterThan(segundos[i - 1]!);
        expect(segundos.at(-1)!).toBeLessThanOrEqual(dura);
      }
      expect(tomas[0]![0]).toBe(0);
      expect(tomas.at(-1)![0]).toBe(dura);
      expect(quietas[0]![0]).toBe(0);
    }
  });

  it("la cámara no da saltos: entre dos fotogramas nunca se mueve más de un 5 % de lo que se ve", () => {
    const f = 1 / 60;
    for (const [nombre, { dura, tomas }] of Object.entries(ESCENAS)) {
      for (let t = f; t < dura; t += f) {
        const [a, b] = [camaraEn(t - f, tomas, []), camaraEn(t, tomas, [])];
        expect(Math.hypot(b.x - a.x, b.y - a.y) / b.ancho, `${nombre} ${t}`).toBeLessThan(0.05);
        expect(Math.abs(b.ancho / a.ancho - 1), `${nombre} ${t}`).toBeLessThan(0.05);
      }
    }
  });

  it("cada escena empieza y acaba con el iris cerrado, y entre medias se ve entera", () => {
    for (const { dura } of Object.values(ESCENAS)) {
      expect(iris(0, dura)).toBe(0);
      expect(iris(dura, dura)).toBe(0);
      for (let t = 1.6; t < dura - 1.6; t += 0.5) expect(iris(t, dura)).toBe(1);
    }
  });
});
