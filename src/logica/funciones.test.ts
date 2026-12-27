import { describe, expect, it } from "vitest";
import { equipar, loTiene, siguienteObjetivo, textoDesbloqueo } from "./catalogo.ts";
import { condicionFuncion, funcionAbierta, FUNCIONES, nombreFuncion, siguienteFuncion } from "./funciones.ts";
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

  it("la siguiente función y los niveles que faltan", () => {
    expect(siguienteFuncion(progresoVacio())).toEqual({ id: "misiones", nivel: 5, faltan: 5 });
    expect(siguienteFuncion(conNiveles(3))).toEqual({ id: "misiones", nivel: 5, faltan: 2 });
    expect(siguienteFuncion(conNiveles(5))).toEqual({ id: "guardar", nivel: 10, faltan: 5 });
    expect(siguienteFuncion(conNiveles(10))).toEqual({ id: "experto", nivel: 25, faltan: 15 });
    expect(siguienteFuncion(conNiveles(25))).toBeNull();
  });

  it("siguienteObjetivo la ofrece si faltan 3 niveles o menos; si no, lo de siempre", () => {
    const texto = (p: Progreso) => textoDesbloqueo(siguienteObjetivo(p)!);
    expect(texto(conNiveles(1))).toBe("Madera: te faltan 450 monedas");
    expect(siguienteObjetivo(conNiveles(2))).toEqual({ tipo: "funcion", nombre: "Misiones diarias", condicion: "completa el nivel 5", listo: false });
    expect(texto(conNiveles(4, { monedas: 450 }))).toBe("Misiones diarias: completa el nivel 5");
    expect(texto(conNiveles(6))).toBe("Madera: te faltan 450 monedas");
    expect(texto(conNiveles(7))).toBe("Guardar pieza: completa el nivel 10");
    expect(texto(conNiveles(10))).toBe("Madera: te faltan 450 monedas");
    expect(texto(conNiveles(22))).toBe("Reto experto: completa el nivel 25");
    expect(textoDesbloqueo(siguienteObjetivo(conNiveles(22), "en")!)).toBe("Expert challenge: complete level 25");
  });

  it("los nombres y las condiciones, en los dos idiomas", () => {
    expect(FUNCIONES.map((f) => nombreFuncion(f.id))).toEqual(["Misiones diarias", "Guardar pieza", "Reto experto"]);
    expect(FUNCIONES.map((f) => nombreFuncion(f.id, "en"))).toEqual(["Daily missions", "Hold piece", "Expert challenge"]);
    expect(condicionFuncion("experto")).toBe("completa el nivel 25");
  });

  it("Ciudad y Nubes ya desbloqueadas siguen así, y equipadas, sin haber completado niveles", () => {
    const p = normalizar({ version: 3, libre: { record: 900, alturaRecord: 26 }, racha: { mejor: 7 }, catalogo: { comprados: [], equipado: { tema: "riso", escenario: "nubes" } } })!;
    expect(loTiene(p, "ciudad") && loTiene(p, "nubes")).toBe(true);
    expect(equipar(p, "ciudad").catalogo.equipado.escenario).toBe("ciudad");
    expect(p.catalogo.equipado.escenario).toBe("nubes");
  });
});
