import { describe, expect, it } from "vitest";
import { cobrarLogros, LOGROS, logroConseguido, textoLogro } from "./logros.ts";
import { NIVELES } from "./niveles.ts";
import { normalizarV5, progresoVacio, type Progreso } from "./progreso.ts";

const con = (estadisticas: Partial<Progreso["estadisticas"]>, resto: Partial<Progreso> = {}): Progreso => {
  const p = progresoVacio();
  return { ...p, ...resto, estadisticas: { ...p.estadisticas, ...estadisticas } };
};

describe("logros (E4)", () => {
  it("seis de 100 monedas, siete de 250 y las estrellas de cada mundo, solo insignia", () => {
    expect(LOGROS.map((l) => l.monedas)).toEqual([...Array(6).fill(100), ...Array(7).fill(250), 0, 0, 0, 0]);
    // Identificadores que acepta el guardado, sin repetir.
    const ids = LOGROS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(normalizarV5({ logros: ids }).logros).toEqual(ids);
  });

  it("se paga al llegar a la meta y una sola vez", () => {
    expect(cobrarLogros(con({ piezas: 999 })).nuevos).toEqual([]);
    const una = cobrarLogros(con({ piezas: 1000 }));
    expect(una.nuevos.map((l) => l.id)).toEqual(["piezas-1000"]);
    expect(una.progreso.monedas).toBe(100);
    expect(una.progreso.v5.logros).toEqual(["piezas-1000"]);
    const otra = cobrarLogros(una.progreso);
    expect(otra.progreso).toBe(una.progreso);
    expect(otra.monedas).toBe(0);
  });

  it("los conseguidos antes de esta versión se pagan juntos: 2.350 monedas como mucho", () => {
    const diarios = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [i + 1, { puntos: 99_999, altura: 5, piezas: 10, perfectos: 1, reglas: 4 }])) as unknown as Progreso["diarios"];
    const todo = con(
      { piezas: 10_000, perfectos: 5000, alturaMax: 100, comboMax: 15 },
      { diarios, niveles: Object.fromEntries(NIVELES.map((n) => [n.numero, 3])), racha: { ...progresoVacio().racha, mejor: 7 }, v5: { ...progresoVacio().v5, cofres: 10 } },
    );
    const { progreso, nuevos, monedas } = cobrarLogros(todo);
    expect(nuevos).toHaveLength(13);
    expect(monedas).toBe(2350);
    expect(progreso.monedas).toBe(2350);
    // Las insignias se ven, pero ni se pagan ni se guardan.
    expect(LOGROS.every((l) => logroConseguido(progreso, l))).toBe(true);
    expect(progreso.v5.logros).toHaveLength(13);
  });

  it("«niveles-40» cuenta los pasados del 1 al 40, también con 0 estrellas", () => {
    const logro = LOGROS.find((l) => l.id === "niveles-40")!;
    const niveles = Object.fromEntries(Array.from({ length: 45 }, (_, i) => [i + 1, i % 2]));
    expect(logro.valor({ ...progresoVacio(), niveles })).toBe(40);
    const { 7: _siete, ...sinEl7 } = niveles;
    expect(logro.valor({ ...progresoVacio(), niveles: sinEl7 })).toBe(39);
  });

  it("«niveles-55» y las estrellas del Glaciar llegan sin volver a pagar «niveles-40»", () => {
    const hasta = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, 3]));
    const antes = cobrarLogros({ ...progresoVacio(), niveles: hasta(40) });
    expect(antes.nuevos.map((l) => l.id)).toEqual(["niveles-40"]);
    expect(cobrarLogros(antes.progreso).nuevos).toEqual([]);
    const todos = cobrarLogros({ ...antes.progreso, niveles: hasta(55) });
    expect(todos.nuevos.map((l) => [l.id, l.monedas])).toEqual([["niveles-55", 250]]);
    const glaciar = LOGROS.find((l) => l.id === "estrellas-glaciar")!;
    expect([glaciar.meta, glaciar.valor(todos.progreso), textoLogro(glaciar)]).toEqual([45, 45, "Todas las estrellas: Glaciar"]);
  });

  it("uno pagado sigue conseguido aunque los datos ya no lleguen", () => {
    const p = { ...progresoVacio(), v5: { ...progresoVacio().v5, logros: ["racha-7"] } };
    expect(logroConseguido(p, LOGROS.find((l) => l.id === "racha-7")!)).toBe(true);
  });

  it("textos en los dos idiomas, sin huecos por rellenar", () => {
    for (const l of LOGROS) for (const idioma of ["es", "en"] as const) expect(textoLogro(l, idioma)).not.toMatch(/[{}]/);
    expect(textoLogro(LOGROS[6]!)).toBe("Coloca 10.000 piezas");
    expect(textoLogro(LOGROS[14]!)).toBe("Todas las estrellas: Ciudad");
  });
});
