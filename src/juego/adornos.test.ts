import { expect, it } from "vitest";
import { ADORNOS } from "../logica/temporada.ts";
import { ADORNOS_DIBUJO } from "./adornos.ts";

it("cada adorno de la temporada tiene su dibujo, y no sobra ninguno (5.2, sexta versión)", () => {
  expect([...ADORNOS_DIBUJO].sort()).toEqual(ADORNOS.map((a) => a.id).sort());
});
