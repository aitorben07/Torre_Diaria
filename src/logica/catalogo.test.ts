import { describe, expect, it } from "vitest";
import {
  CATALOGO,
  comprar,
  equipado,
  equipar,
  ESCENARIOS,
  ESTELA_INICIAL,
  ESTELAS,
  GANCHO_INICIAL,
  GANCHOS,
  loTiene,
  nuevosEscenarios,
  nuevosTemas,
  PRECIO_CONGELADOR,
  hayNovedadEnTienda,
  HITOS_RACHA,
  TEMAS,
  verTienda,
} from "./catalogo.ts";
import { PERDIDAS, TESORO } from "./perdidas.ts";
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
  it("tiene 13 temas y 9 de las Cajas perdidas, 4 escenarios, 6 ganchos, 5 estelas y el congelador, sin ids repetidos", () => {
    expect(TEMAS.filter((t) => !t.caja)).toHaveLength(13);
    expect(TEMAS.filter((t) => t.caja).map((t) => t.id)).toEqual([...PERDIDAS.map((c) => c.id), TESORO]);
    expect([GANCHOS.length, ESTELAS.length]).toEqual([6, 5]);
    expect(ESCENARIOS.map((e) => e.id)).toEqual(["puerto", "ciudad", "nubes", "glaciar"]);
    const ids = CATALOGO.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("precios ×1,5 sobre los de la v2, con el Oro a 7.000 (C22), y Medianoche a 9.000 (F2, v5): 24.220 monedas comprables en temas", () => {
    const deLaV5 = TEMAS.filter((t) => !t.racha && !t.caja && !["tiza", "vidriera", "volcan"].includes(t.id));
    expect(deLaV5.map((t) => [t.id, t.precio])).toEqual([["riso", 0], ["madera", 450], ["caramelo", 1470], ["neon", 2520], ["marmol", 3780], ["oro", 7000], ["medianoche", 9000]]);
    expect(deLaV5.reduce((suma, t) => suma + t.precio, 0)).toBe(24220);
    expect(PRECIO_CONGELADOR).toBe(200);
  });

  it("el álbum de la sexta: tres temas, ganchos y estelas con prefijo, en ids que el guardado admite (J6)", () => {
    expect(["tiza", "vidriera", "volcan"].map((id) => TEMAS.find((t) => t.id === id)!.precio)).toEqual([3000, 11000, 14000]);
    expect(GANCHOS.map((g) => g.precio)).toEqual([0, 800, 1600, 2600, 4000, 6000]);
    expect(ESTELAS.map((e) => e.precio)).toEqual([0, 1000, 2000, 3500, 6000]);
    for (const g of GANCHOS) expect(g.id).toMatch(/^gancho-[a-z]+$/);
    for (const e of ESTELAS) expect(e.id).toMatch(/^estela-[a-z]+$/);
    // El catálogo entero, comprado, pasa por `normalizar` sin perder nada.
    const todos = CATALOGO.flatMap((a) => ("precio" in a && a.tipo !== "consumible" && a.precio > 0 ? [a.id] : []));
    const p = normalizar(JSON.parse(JSON.stringify({ ...conMonedas(0), catalogo: { comprados: todos, equipado: { tema: "volcan", escenario: "puerto" } } })))!;
    expect(p.catalogo.comprados).toEqual(todos);
    expect(equipado(p).tema).toBe("volcan");
    // Los de partida coinciden con los del guardado vacío.
    expect(equipado(progresoVacio())).toMatchObject({ gancho: GANCHO_INICIAL, estela: ESTELA_INICIAL });
  });

  it("un gancho y una estela se compran una vez y se equipan en `v6`, sin tocar el tema; sin tenerlos, lo inicial (J6)", () => {
    const comprado = equipar(comprar(conMonedas(1000), "gancho-ancla"), "gancho-ancla");
    expect(comprado.monedas).toBe(200);
    expect(comprado.catalogo).toEqual({ comprados: ["gancho-ancla"], equipado: { tema: "riso", escenario: "puerto" } });
    expect(equipado(comprado)).toMatchObject({ gancho: "gancho-ancla", estela: "estela-ninguna" });
    expect(comprar({ ...comprado, monedas: 9999 }, "gancho-ancla").monedas).toBe(9999);
    expect(equipar(comprado, "estela-chispas")).toBe(comprado);
    const p = progresoVacio();
    // Ni sin comprar, ni uno de otro tipo, ni uno desconocido.
    for (const gancho of ["gancho-corona", "madera", "gancho-nada"]) expect(equipado({ ...p, v6: { ...p.v6, equipado: { ...p.v6.equipado, gancho, estela: gancho } } })).toMatchObject({ gancho: GANCHO_INICIAL, estela: ESTELA_INICIAL });
  });

  it("los temas de las Cajas perdidas se ganan rescatándolas, y el Tesoro con las ocho; no se compran (séptima versión)", () => {
    const con = (rescatadas: string[]): Progreso => ({ ...conMonedas(99_999), v7: { escenas: [], rescatadas, avisos: [] } });
    const todas = PERDIDAS.map((c) => c.id);
    for (const id of [...todas, TESORO]) {
      expect(loTiene(con([]), id), id).toBe(false);
      const rico = con([]);
      expect(comprar(rico, id), id).toBe(rico);
      expect(equipar(rico, id), id).toBe(rico);
    }
    expect(equipado(equipar(con(["faro"]), "faro")).tema).toBe("faro");
    expect(loTiene(con(["faro"]), "marinero")).toBe(false);
    expect(loTiene(con(todas.slice(1)), TESORO)).toBe(false);
    expect(loTiene(con(todas), TESORO)).toBe(true);
    // La última trae los dos: el suyo y el Tesoro.
    expect(nuevosTemas(con(todas.slice(0, 7)), con(todas)).map((t) => t.id)).toEqual([todas[7], TESORO]);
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
    expect(hayNovedadEnTienda({ ...rico, catalogo: { ...rico.catalogo, comprados: CATALOGO.filter((a) => "precio" in a && a.precio > 0).map((a) => a.id) } })).toBe(false);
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
    expect([loTiene(conRacha(13), "glaciar"), loTiene(conRacha(14), "glaciar"), loTiene(conAltura(74), "glaciar"), loTiene(conAltura(75), "glaciar")]).toEqual([false, true, false, true]);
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
    expect(equipado(p)).toMatchObject({ tema: "riso", escenario: "puerto" });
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
    expect(hayNovedadEnTienda({ ...vista, monedas: 799 })).toBe(false);
    expect(hayNovedadEnTienda({ ...vista, monedas: 800 })).toBe(true);
    // Lo comprado no cuenta.
    const { catalogo } = comprar({ ...vista, monedas: 800 }, "gancho-ancla");
    expect(hayNovedadEnTienda({ ...vista, monedas: 800, catalogo })).toBe(false);
  });

  it("los hitos de la racha son 3, 7, 30, 100 y 365 días, cada uno con lo que da (sexta versión)", () => {
    expect(HITOS_RACHA.map((h) => [h.dias, h.articulo.id])).toEqual([[3, "ciudad"], [7, "nubes"], [14, "glaciar"], [30, "coral"], [100, "aurora"], [365, "cometa"]]);
  });
});
