import { describe, expect, it } from "vitest";
import { ESCENARIOS, TEMAS } from "./catalogo.ts";
import { cobrarLibre } from "./economia.ts";
import { opcionesExperto } from "./experto.ts";
import { nivelPorNumero, opcionesDeNivel } from "./niveles.ts";
import { progresoVacio } from "./progreso.ts";
import { calidadDeSuelta, Marcador, puntosDeColocada } from "./puntuacion.ts";
import { siguienteRitmo, velocidadDe, VEL_TOPE } from "./ritmo.ts";
import { jugar, Partida, RELOJ_PIEZAS, type OpcionesPartida } from "./simulacion.ts";
import { monedasDeVentaja, PIEZAS_PREMIO, ventajaMonedasDe, VENTAJAS, ventajasDe, ventajaVisible, type Ventajas } from "./ventajas.ts";

const SEMILLA = "2026-11-05";

/** Suelta `piezas` piezas lo más cerca posible de la puntería y devuelve la partida y sus toques. */
function centradas(piezas: number, opciones: OpcionesPartida): { partida: Partida; toques: number[] } {
  const partida = new Partida(SEMILLA, opciones);
  const toques: number[] = [];
  while (toques.length < piezas && !partida.terminada) {
    const { colgada, punteria } = partida.estado();
    if (colgada && Math.abs(colgada.x - punteria) <= colgada.velocidad / 120 + 1e-9) {
      toques.push(partida.pasos);
      partida.soltar();
    }
    partida.paso();
  }
  return { partida, toques };
}

describe("ventajas de temas y lugares (D3)", () => {
  it("todos los temas y lugares tienen una, salvo Riso y los de las Cajas perdidas, y se explica en 6 palabras como mucho", () => {
    expect([...TEMAS, ...ESCENARIOS].filter((a) => !VENTAJAS[a.id] && !("caja" in a)).map((a) => a.id)).toEqual(["riso"]);
    expect(TEMAS.filter((a) => a.caja && VENTAJAS[a.id])).toEqual([]);
    expect(Object.keys(VENTAJAS).filter((id) => ![...TEMAS, ...ESCENARIOS].some((a) => a.id === id))).toEqual([]);
    for (const id of Object.keys(VENTAJAS)) {
      for (const idioma of ["es", "en"] as const) expect(ventajaVisible(id, idioma)!.texto.split(" ").length, id).toBeLessThanOrEqual(6);
    }
    expect(ventajaVisible("riso")).toBeNull();
  });

  it("se suman la del tema y la del lugar; Riso y Puerto no escriben nada en las opciones, y las de monedas tampoco", () => {
    expect(ventajasDe("riso", "puerto")).toBeNull();
    expect(ventajasDe("oro", "puerto")).toBeNull();
    expect(ventajasDe("madera", "ciudad")).toEqual({ rozamiento: 0.9, viento: 0.85 });
    expect(ventajaMonedasDe("oro", "puerto")).toEqual({ porDorada: 5, porPartida: 3 });
    // Ningún tema toca lo mismo que un lugar: no hay una que pise a otra.
    for (const tema of TEMAS) {
      for (const lugar of ESCENARIOS) {
        const de = (id: string) => ({ ...VENTAJAS[id]?.juego, ...VENTAJAS[id]?.monedas });
        expect(Object.keys(de(tema.id)).filter((clave) => clave in de(lugar.id)), `${tema.id} y ${lugar.id}`).toEqual([]);
      }
    }
  });

  it("el experto no lleva ventajas, y las opciones de un nivel tampoco hasta que las pone la pantalla", () => {
    expect(opcionesExperto(1)).not.toHaveProperty("ventajas");
    expect(opcionesDeNivel(nivelPorNumero(11)!)).not.toHaveProperty("ventajas");
  });

  it("las tolerancias cambian solo con su ventaja, y desde la pieza 100 el perfecto sigue en 0,08 (J11)", () => {
    expect(calidadDeSuelta(0.163, 0)).toBe("bueno");
    expect(calidadDeSuelta(0.17, 0, VENTAJAS.cometa!.juego)).toBe("perfecto");
    expect(calidadDeSuelta(0.163, 0, VENTAJAS.medianoche!.juego)).toBe("perfecto");
    expect(calidadDeSuelta(0.17, 0, VENTAJAS.medianoche!.juego)).toBe("bueno");
    expect(calidadDeSuelta(0.09, 100, VENTAJAS.cometa!.juego)).toBe("bueno");
    expect(calidadDeSuelta(0.38, 0)).toBe("normal");
    expect(calidadDeSuelta(0.38, 0, { bueno: 0.4 })).toBe("bueno");
  });

  it("puntos, vidas, hitos, respiro y velocidad", () => {
    expect([puntosDeColocada("bueno", 0), puntosDeColocada("bueno", 0, VENTAJAS.caramelo!.juego)]).toEqual([15, 20]);
    const vidaEn = (ventajas?: Ventajas) => {
      const marcador = new Marcador(1, ventajas);
      let n = 1;
      while (!marcador.colocar("perfecto").vidaExtra) n++;
      return n;
    };
    expect([vidaEn(), vidaEn(VENTAJAS.coral!.juego)]).toEqual([5, 4]);
    const alto = new Marcador(3, { puntosHito: 70 });
    alto.medirAltura(10);
    expect(alto.puntos).toBe(140);
    expect([siguienteRitmo(20, "caida"), siguienteRitmo(20, "caida", 7), siguienteRitmo(3, "caida", 7)]).toEqual([15, 13, 0]);
    expect(velocidadDe(10, { combo: 5, racha: 1 })).toBe(velocidadDe(10));
    expect([velocidadDe(200), velocidadDe(200, { tope: 3.2 })]).toEqual([VEL_TOPE, 3.2]);
  });

  it("la Ciudad afloja el viento un 15 % y la Aurora alarga el reloj a 7 piezas", () => {
    const viento = (ventajas?: Ventajas) => centradas(5, { viento: { fuerza: 0.4 }, ...(ventajas ? { ventajas } : {}) }).partida.estado().viento;
    expect(viento()).not.toBe(0);
    expect(viento({ viento: 0.85 })).toBeCloseTo(viento() * 0.85, 12);
    const reloj = (ventajas: Ventajas) => {
      const partida = new Partida(SEMILLA, { ventajas });
      partida.usar("reloj");
      return partida.estado().reloj;
    };
    expect(reloj({})).toMatchObject({ quedan: RELOJ_PIEZAS, total: RELOJ_PIEZAS });
    expect(reloj(VENTAJAS.aurora!.juego!)).toMatchObject({ quedan: 7, total: 7 });
  });

  it("el Glaciar deja el hielo con más agarre y no toca lo demás", () => {
    expect(ventajasDe("riso", "glaciar")).toEqual({ hielo: 0.2 });
    const HIELO = { cada: 1, friccion: 0.05 };
    const { toques } = centradas(12, { hielo: HIELO });
    // Es lo mismo que jugar con ese rozamiento desde el principio, y sin hielo no hace nada.
    expect(jugar(SEMILLA, toques, { hielo: HIELO, ventajas: { hielo: 0.2 } })).toEqual(jugar(SEMILLA, toques, { hielo: { cada: 1, friccion: 0.2 } }));
    expect(jugar(SEMILLA, toques, { ventajas: { hielo: 0.2 } })).toEqual(jugar(SEMILLA, toques));
  });

  it("sin ventajas, o con ellas vacías, la partida es la misma paso a paso; con ellas se repite igual con `jugar`", () => {
    const { toques } = centradas(12, {});
    expect(jugar(SEMILLA, toques, { ventajas: {} })).toEqual(jugar(SEMILLA, toques));
    const ventajas = ventajasDe("madera", "nubes")!;
    const con = centradas(12, { ventajas });
    const repetida = jugar(SEMILLA, con.toques, { ventajas, maxPasos: con.partida.pasos });
    expect(repetida).toEqual(con.partida.resultado());
  });
});

describe("monedas de las ventajas", () => {
  const partida = { piezas: 30, perfectos: 13, doradas: 2 };

  it("Oro, Vidriera y Puerto suman lo suyo; el Puerto, solo desde 30 piezas (J12)", () => {
    expect(monedasDeVentaja({}, partida)).toBe(0);
    expect(monedasDeVentaja({ porDorada: 5 }, partida)).toBe(10);
    expect(monedasDeVentaja({ cadaPerfectos: 5 }, partida)).toBe(2);
    expect(PIEZAS_PREMIO).toBe(30);
    expect(monedasDeVentaja({ porPartida: 3 }, { ...partida, piezas: 29 })).toBe(0);
    expect(monedasDeVentaja({ porPartida: 3 }, { ...partida, piezas: 30 })).toBe(3);
  });

  it("`cobrarLibre` las suma una sola vez por partida", () => {
    const acabada = { id: "a", puntos: 10, piezas: 30, perfectos: 13, comboMax: 1, alturaMax: 12, doradas: 2 };
    const sin = cobrarLibre(progresoVacio(), acabada);
    const con = cobrarLibre(progresoVacio(), { ...acabada, extra: 13 });
    expect(con.monedas - sin.monedas).toBe(13);
    expect(con.progreso.monedas).toBe(con.monedas);
    expect(cobrarLibre(con.progreso, { ...acabada, extra: 13 })).toMatchObject({ monedas: 0, nuevo: false });
  });
});
