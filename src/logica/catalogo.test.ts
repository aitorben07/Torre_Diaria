import { describe, expect, it } from "vitest";
import {
  CATALOGO,
  comprar,
  equipado,
  equipar,
  ESCENARIOS,
  loTiene,
  nuevosEscenarios,
  nuevosTemas,
  PRECIO_CONGELADOR,
  hayNovedadEnTienda,
  HITOS_RACHA,
  TEMAS,
  verTienda,
} from "./catalogo.ts";
import { normalizar, progresoVacio, type Progreso } from "./progreso.ts";

const conMonedas = (monedas: number): Progreso => ({ ...progresoVacio(), monedas });
const conAltura = (alturaRecord: number): Progreso => {
  const p = progresoVacio();
  return { ...p, libre: { ...p.libre, alturaRecord } };
};
const conRacha = (mejor: number): Progreso => {
  const p = progresoVacio();
  return { ...p, racha: { ...p.racha, mejor } };
};

describe("catálogo (C3 con el recorte I1)", () => {
  it("tiene 10 temas, 3 escenarios y el congelador, sin ids repetidos", () => {
    expect(TEMAS).toHaveLength(10);
    expect(ESCENARIOS.map((e) => e.id)).toEqual(["puerto", "ciudad", "nubes"]);
    const ids = CATALOGO.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("precios ×1,5 sobre los de la v2, con el Oro a 7.000 (C22), y Medianoche a 9.000 (F2, v5): 24.220 monedas comprables en temas", () => {
    expect(TEMAS.filter((t) => !t.racha).map((t) => t.precio)).toEqual([0, 450, 1470, 2520, 3780, 7000, 9000]);
    expect(TEMAS.reduce((suma, t) => suma + t.precio, 0)).toBe(24220);
  });

  it("Coral, Aurora y Cometa se ganan con la mejor racha (30, 100 y 365) y no se compran (E4, v5)", () => {
    expect(TEMAS.filter((t) => t.racha).map((t) => [t.id, t.racha, t.precio])).toEqual([["coral", 30, 0], ["aurora", 100, 0], ["cometa", 365, 0]]);
    expect(loTiene(conRacha(29), "coral")).toBe(false);
    expect(loTiene(conRacha(30), "coral")).toBe(true);
    expect(loTiene(conRacha(364), "cometa")).toBe(false);
    const rico = conMonedas(99_999);
    expect(comprar(rico, "coral")).toBe(rico);
    expect(equipar(rico, "coral")).toBe(rico);
    expect(equipado(equipar(conRacha(100), "aurora")).tema).toBe("aurora");
    expect(nuevosTemas(conRacha(29), conRacha(30)).map((t) => t.id)).toEqual(["coral"]);
    expect(nuevosTemas(conRacha(30), conRacha(31))).toEqual([]);
    // Con todo lo demás comprado, tampoco es una novedad de la Tienda.
    expect(hayNovedadEnTienda({ ...rico, catalogo: { ...rico.catalogo, comprados: TEMAS.filter((t) => t.precio > 0).map((t) => t.id) } })).toBe(false);
  });

  it("quien compró temas a los precios de antes los conserva: el guardado lleva la posesión, no el precio", () => {
    // Madera (300) y Oro (4.200) comprados antes del ×1,5; quedan 50 monedas, menos que cualquier precio nuevo.
    const guardado = JSON.parse(JSON.stringify({ ...conMonedas(50), catalogo: { comprados: ["madera", "oro"], equipado: { tema: "oro", escenario: "puerto" } } }));
    const p = normalizar(guardado)!;
    expect(p.monedas).toBe(50);
    expect(loTiene(p, "madera") && loTiene(p, "oro")).toBe(true);
    expect(equipado(p).tema).toBe("oro");
    expect(equipar(p, "madera").catalogo.equipado.tema).toBe("madera");
    expect(comprar(p, "oro")).toBe(p);
  });

  it("comprar sin monedas suficientes no cambia el progreso", () => {
    const p = conMonedas(449);
    expect(comprar(p, "madera")).toBe(p);
  });

  it("con monedas suficientes resta el precio exacto y lo añade a comprados; dos veces no resta dos veces", () => {
    const una = comprar(conMonedas(1000), "madera");
    expect(una.monedas).toBe(550);
    expect(una.catalogo.comprados).toEqual(["madera"]);
    expect(comprar(una, "madera")).toBe(una);
    expect(comprar(una, "riso")).toBe(una);
  });

  it("un escenario no se puede comprar", () => {
    const p = conMonedas(99_999);
    expect(comprar(p, "ciudad")).toBe(p);
    expect(comprar(p, "nada")).toBe(p);
  });

  it("un escenario se desbloquea al guardar una altura récord igual o mayor a su condición", () => {
    expect(loTiene(conAltura(24.9), "ciudad")).toBe(false);
    expect(loTiene(conAltura(25), "ciudad")).toBe(true);
    expect(loTiene(conAltura(25), "nubes")).toBe(false);
    expect(loTiene(conAltura(50), "nubes")).toBe(true);
    expect(loTiene(progresoVacio(), "puerto")).toBe(true);
  });

  it("una racha de 3 desbloquea Ciudad aunque la altura récord sea menor de 25 m, y una de 7 Nubes", () => {
    expect(loTiene(conRacha(3), "ciudad")).toBe(true);
    expect(loTiene(conRacha(3), "nubes")).toBe(false);
    expect(loTiene(conRacha(7), "nubes")).toBe(true);
  });

  it("solo se equipa lo que se tiene", () => {
    const p = progresoVacio();
    expect(equipar(p, "madera")).toBe(p);
    expect(equipar(p, "ciudad")).toBe(p);
    const comprado = equipar(comprar(conMonedas(450), "madera"), "madera");
    expect(comprado.catalogo.equipado).toEqual({ tema: "madera", escenario: "puerto" });
    expect(equipar(conRacha(3), "ciudad").catalogo.equipado.escenario).toBe("ciudad");
  });

  it("lo equipado que ya no se tiene vuelve a Riso y Puerto", () => {
    const p = progresoVacio();
    p.catalogo.equipado = { tema: "oro", escenario: "nubes" };
    expect(equipado(p)).toEqual({ tema: "riso", escenario: "puerto" });
  });

  it("el congelador cuesta 200 y no se pueden tener más de 2", () => {
    let p = comprar(conMonedas(250), "congelador");
    expect(p.monedas).toBe(250 - PRECIO_CONGELADOR);
    expect(p.racha.congeladores).toBe(1);
    p = { ...p, monedas: 1000, racha: { ...p.racha, congeladores: 2 } };
    expect(comprar(p, "congelador")).toBe(p);
  });

  it("avisa de los escenarios recién desbloqueados", () => {
    expect(nuevosEscenarios(conAltura(20), conAltura(26)).map((e) => e.id)).toEqual(["ciudad"]);
    expect(nuevosEscenarios(conAltura(26), conAltura(30))).toEqual([]);
  });

  it("el punto de la Tienda sale con monedas para algo nuevo, se va al verla y no vuelve con las mismas (sexta versión)", () => {
    expect(hayNovedadEnTienda(conMonedas(449))).toBe(false);
    const p = conMonedas(450);
    expect(hayNovedadEnTienda(p)).toBe(true);
    const vista = verTienda(p);
    expect(vista.v6.tiendaVisto).toBe(450);
    expect(hayNovedadEnTienda(vista)).toBe(false);
    expect(verTienda(vista)).toBe(vista);
    // Con más monedas, hasta el siguiente precio no hay nada nuevo.
    expect(hayNovedadEnTienda({ ...vista, monedas: 1469 })).toBe(false);
    expect(hayNovedadEnTienda({ ...vista, monedas: 1470 })).toBe(true);
    // Lo comprado no cuenta.
    const { catalogo } = comprar({ ...vista, monedas: 1470 }, "caramelo");
    expect(hayNovedadEnTienda({ ...vista, monedas: 1470, catalogo })).toBe(false);
  });

  it("los hitos de la racha son 3, 7, 30, 100 y 365 días, cada uno con lo que da (sexta versión)", () => {
    expect(HITOS_RACHA.map((h) => [h.dias, h.articulo.id])).toEqual([[3, "ciudad"], [7, "nubes"], [30, "coral"], [100, "aurora"], [365, "cometa"]]);
  });
});
