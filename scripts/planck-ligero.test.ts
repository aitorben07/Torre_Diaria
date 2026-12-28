import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { aligerar } from "./planck-ligero.ts";

describe("planck sin las uniones que no se usan", () => {
  const original = readFileSync(new URL("../node_modules/planck/dist/planck.mjs", import.meta.url), "utf8");

  it("las borra de la lista del motor y deja las que el juego usa", () => {
    const ligero = aligerar(original);
    const lista = ligero.match(/_a\[PolygonShape\.TYPE\] = .*_a\);/)![0];
    expect(lista.match(/\w+Joint(?=\.TYPE)/g)).toEqual(["WeldJoint"]);
    expect(lista).toContain("CircleShape");
  });

  it("si planck cambia por dentro, avisa", () => {
    expect(() => aligerar(original.replaceAll("GearJoint", "OtraJoint"))).toThrow("GearJoint");
  });
});
