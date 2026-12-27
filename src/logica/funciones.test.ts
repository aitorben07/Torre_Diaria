import { describe, expect, it } from "vitest";
import { equipar, loTiene } from "./catalogo.ts";
import { funcionAbierta, FUNCIONES, nivelDeFuncion, nombreFuncion } from "./funciones.ts";
import { normalizar, progresoVacio, type Progreso } from "./progreso.ts";

/** Con los niveles 1 a `hasta` completados con una estrella. */
const conNiveles = (hasta: number, cambios: Partial<Progreso> = {}): Progreso => ({
  ...progresoVacio(),
  niveles: Object.fromEntries(Array.from({ length: hasta }, (_, i) => [i + 1, 1])),
  ...cambios,
});
const abiertas = (p: Progreso) => FUNCIONES.filter((f) => funcionAbierta(p, f.id)).map((f) => f.id);

describe("funciones por nivel (B2, quinta versión)", () => {
  it("se abren al completar los niveles 5, 10 y 25", () => {
    expect(FUNCIONES).toEqual([{ id: "misiones", nivel: 5 }, { id: "guardar", nivel: 10 }, { id: "experto", nivel: 25 }]);
    expect(abiertas(conNiveles(4))).toEqual([]);
    expect(abiertas(conNiveles(5))).toEqual(["misiones"]);
    expect(abiertas(conNiveles(9))).toEqual(["misiones"]);
    expect(abiertas(conNiveles(10))).toEqual(["misiones", "guardar"]);
    expect(abiertas(conNiveles(24))).toEqual(["misiones", "guardar"]);
    expect(abiertas(conNiveles(25))).toEqual(["misiones", "guardar", "experto"]);
    // Pasar el 5, el 10 y el 25 sin estrellas también las abre (sexta versión, D4).
    expect(abiertas({ ...progresoVacio(), niveles: { 5: 0, 10: 0, 25: 0 } })).toEqual(["misiones", "guardar", "experto"]);
  });

  it("con un guardado de la v4 con los niveles 5 o 10 ya hechos, la función está abierta al leerlo", () => {
    const leer = (hasta: number) => normalizar(JSON.parse(JSON.stringify({ version: 3, niveles: conNiveles(hasta).niveles })))!;
    expect(abiertas(leer(5))).toEqual(["misiones"]);
    expect(abiertas(leer(10))).toEqual(["misiones", "guardar"]);
  });

  it("los nombres y su nivel, en los dos idiomas", () => {
    expect(FUNCIONES.map((f) => nombreFuncion(f.id))).toEqual(["Misiones diarias", "Guardar pieza", "Reto experto"]);
    expect(FUNCIONES.map((f) => nombreFuncion(f.id, "en"))).toEqual(["Daily missions", "Hold piece", "Expert challenge"]);
    expect(nivelDeFuncion("experto")).toBe(25);
  });

  it("Ciudad y Nubes ya desbloqueadas siguen así, y equipadas, sin haber completado niveles", () => {
    const p = normalizar({ version: 3, libre: { record: 900, alturaRecord: 26 }, racha: { mejor: 7 }, catalogo: { comprados: [], equipado: { tema: "riso", escenario: "nubes" } } })!;
    expect(loTiene(p, "ciudad") && loTiene(p, "nubes")).toBe(true);
    expect(equipar(p, "ciudad").catalogo.equipado.escenario).toBe("ciudad");
    expect(p.catalogo.equipado.escenario).toBe("nubes");
  });
});
