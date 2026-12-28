import { describe, expect, it } from "vitest";
import VOCES from "../musica/voces.json";
import { ESCENAS, type NombreEscena } from "./escenas.ts";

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

  it("los planos van en orden y cada uno dura al menos 5 s, para que dé tiempo a entenderlo", () => {
    for (const { dura, planos } of Object.values(ESCENAS)) {
      const cortes = [...planos.map((p) => p.desde), dura];
      expect(cortes[0]).toBe(0);
      for (let i = 1; i < cortes.length; i++) expect(cortes[i]! - cortes[i - 1]!).toBeGreaterThanOrEqual(5);
      for (const [i, { quieta }] of planos.entries()) expect(quieta >= cortes[i]! && quieta < cortes[i + 1]!).toBe(true);
    }
  });
});
