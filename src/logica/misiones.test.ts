import { describe, expect, it } from "vitest";
import {
  contadoresDe,
  contarPartida,
  corregirDiaMisiones,
  CORTAS,
  DE_HABILIDAD,
  estadoMisiones,
  LARGAS,
  misionesDe,
  quedanMisiones,
  textoCofre,
  textoMision,
  type PartidaContada,
} from "./misiones.ts";
import { OBJETOS, progresoVacio, type Progreso } from "./progreso.ts";

const DIA = 16;
/** Con el nivel 5 completado, que abre las misiones. */
const abierto = (cambios: Partial<Progreso> = {}): Progreso => ({ ...progresoVacio(), niveles: { 5: 1 }, ...cambios });
const partida = (cambios: Partial<PartidaContada> = {}): PartidaContada => ({ piezas: 10, perfectos: 2, comboMax: 1, alturaMax: 5, ...cambios });
/** Una partida que completa cualquier misión que no sea el reto de hoy. */
const enorme = partida({ piezas: 100, perfectos: 20, comboMax: 9, alturaMax: 30, nivelGanado: true });
const conReto = { diarios: { [DIA]: { puntos: 100, altura: 5, piezas: 10, perfectos: 1 } } } as unknown as Partial<Progreso>;
/** Dos partidas enormes con el reto hecho: las tres misiones de cualquier día. */
const completar = (p: Progreso, dia: number = DIA) => {
  const una = contarPartida(p, dia, enorme);
  return una.cofre ? una : contarPartida(una.progreso, dia, enorme);
};

describe("misiones del día (E2)", () => {
  it("salen de la fecha: una de cada grupo, siempre las mismas y nunca dos del mismo tipo", () => {
    const vistas = new Set<string>();
    for (let dia = 1; dia <= 400; dia++) {
      const [corta, habilidad, larga] = misionesDe(dia);
      expect(misionesDe(dia)).toEqual([corta, habilidad, larga]);
      expect(CORTAS).toContain(corta);
      expect(DE_HABILIDAD).toContain(habilidad);
      expect(LARGAS).toContain(larga);
      expect(larga.tipo).not.toBe(corta.tipo);
      for (const m of [corta, habilidad, larga]) vistas.add(`${m.tipo}-${m.meta}`);
    }
    // Con el tiempo salen las nueve.
    expect(vistas.size).toBe(9);
  });

  it("suma piezas, perfectos y partidas, y guarda el mejor combo y la mejor altura del día", () => {
    let p = contarPartida(abierto(), DIA, partida({ comboMax: 3, alturaMax: 7.12345 })).progreso;
    p = contarPartida(p, DIA, partida({ comboMax: 2, alturaMax: 4, nivelGanado: true })).progreso;
    expect(p.v5.misiones).toEqual({ dia: DIA, partidas: 2, piezas: 20, perfectos: 4, combo: 3, altura: 7.123, niveles: 1, cofre: false });
  });

  it("un día nuevo empieza de cero, y una partida de ayer no borra lo de hoy", () => {
    const hoy = contarPartida(abierto(), DIA, partida()).progreso;
    expect(contarPartida(hoy, DIA + 1, partida()).progreso.v5.misiones).toMatchObject({ dia: DIA + 1, piezas: 10 });
    expect(contarPartida(hoy, DIA - 1, partida()).progreso).toBe(hoy);
    expect(contadoresDe(hoy, DIA + 1).piezas).toBe(0);
  });

  it("lo que se lleva no pasa de la meta, y el reto de hoy se da por hecho si está jugado", () => {
    const dia = Array.from({ length: 60 }, (_, i) => i + 1).find((d) => misionesDe(d)[2].tipo === "reto")!;
    expect(estadoMisiones(abierto(), dia)[2]).toMatchObject({ hecho: 0, completa: false });
    const p = abierto({ diarios: { [dia]: conReto.diarios![DIA]! } });
    expect(estadoMisiones(p, dia)[2]).toMatchObject({ hecho: 1, completa: true });
    for (const m of estadoMisiones(contarPartida(p, dia, enorme).progreso, dia)) expect(m.hecho).toBeLessThanOrEqual(m.meta);
  });

  it("al completar las tres entrega el cofre una sola vez: 100 monedas y el objeto que toca", () => {
    // Todos los objetos desbloqueados y sin llegar al máximo.
    const p = abierto({ ...conReto, objetos: { reloj: 1, cemento: 1, corazon: 1, desbloqueados: [...OBJETOS] } });
    const { progreso, cofre } = completar(p);
    expect(cofre).toEqual({ monedas: 100, objeto: "cemento" }); // día 16: 16 % 3 = 1
    expect(progreso.monedas).toBe(100);
    expect(progreso.objetos.cemento).toBe(2);
    expect(progreso.v5.cofres).toBe(1);
    expect(progreso.v5.misiones.cofre).toBe(true);
    expect(quedanMisiones(progreso, DIA)).toBe(false);
    const otra = contarPartida(progreso, DIA, enorme);
    expect(otra.cofre).toBeNull();
    expect(otra.progreso.monedas).toBe(100);
    // Al día siguiente, otro.
    expect(quedanMisiones(progreso, DIA + 1)).toBe(true);
    expect(textoCofre(cofre!)).toMatch(/^100 monedas y /);
  });

  it("con el objeto bloqueado o al máximo, 60 monedas más en su lugar", () => {
    expect(completar(abierto(conReto)).cofre).toEqual({ monedas: 160, objeto: null });
    const lleno = abierto({ ...conReto, objetos: { reloj: 9, cemento: 9, corazon: 9, desbloqueados: [...OBJETOS] } });
    expect(completar(lleno).cofre).toEqual({ monedas: 160, objeto: null });
    expect(textoCofre({ monedas: 160, objeto: null }, "en")).toBe("160 coins");
  });

  it("sin el nivel 5 cuenta lo hecho, pero no hay cofre; al completarlo, lo del día ya vale", () => {
    const cerrado = completar({ ...progresoVacio(), ...conReto });
    expect(cerrado.cofre).toBeNull();
    expect(quedanMisiones(cerrado.progreso, DIA)).toBe(false);
    const { cofre } = contarPartida({ ...cerrado.progreso, niveles: { 5: 1 } }, DIA, partida());
    expect(cofre).not.toBeNull();
  });

  it("con el reloj adelantado, las misiones vuelven a hoy sin perder lo hecho ni repetir el cofre", () => {
    const manana = completar(abierto({ diarios: { [DIA + 1]: conReto.diarios![DIA]! } }), DIA + 1).progreso;
    const corregido = corregirDiaMisiones(manana, DIA);
    expect(corregido.v5.misiones).toEqual({ ...manana.v5.misiones, dia: DIA });
    expect(corregido.v5.misiones.cofre).toBe(true);
    expect(corregirDiaMisiones(corregido, DIA)).toBe(corregido);
    // El día de la primera partida tampoco queda en el futuro.
    expect(corregirDiaMisiones({ ...corregido, v5: { ...corregido.v5, primerDia: DIA + 5 } }, DIA).v5.primerDia).toBe(DIA);
  });

  it("mover el reloj no paga dos veces el cofre de un día (sexta versión)", () => {
    /** Los retos de esos días jugados: con ellos, dos partidas enormes completan las misiones de cualquiera. */
    const conRetos = (...dias: number[]) => abierto({ diarios: Object.fromEntries(dias.map((d) => [d, conReto.diarios![DIA]!])) });
    /** El reloj pasa a `dia` y se juega: como la página al abrir. */
    const jugarEl = (p: Progreso, dia: number) => completar(corregirDiaMisiones(p, dia), dia);

    // Cobrar el D, pasar a D+1, jugar sin cobrar, volver al D y completar.
    let p = jugarEl(conRetos(DIA, DIA + 1), DIA).progreso;
    expect(p.v6.cofres).toEqual([DIA]);
    p = contarPartida(p, DIA + 1, partida()).progreso;
    expect(jugarEl(p, DIA).cofre).toBeNull();
    expect(jugarEl(p, DIA).progreso.v5.cofres).toBe(1);
    expect(quedanMisiones(corregirDiaMisiones(p, DIA), DIA)).toBe(false);

    // Cobrar D+1 adelantado, volver y que llegue D+1.
    p = jugarEl(conRetos(DIA, DIA + 1), DIA + 1).progreso;
    p = jugarEl(p, DIA).progreso;
    const alLlegar = jugarEl(p, DIA + 1);
    expect(alLlegar.cofre).toBeNull();
    expect(alLlegar.progreso.v5.cofres).toBe(1);
  });

  it("adelantar 30 días y volver no bloquea los cofres de los días siguientes, ni con la lista llena de futuros (J5)", () => {
    const dias = Array.from({ length: 40 }, (_, i) => DIA + i);
    const base = abierto({ diarios: Object.fromEntries(dias.map((d) => [d, conReto.diarios![DIA]!])) });
    let p = corregirDiaMisiones(completar(base, DIA + 30).progreso, DIA);
    for (const dia of [DIA + 1, DIA + 2, DIA + 3]) {
      const { progreso, cofre } = completar(p, dia);
      expect(cofre, `día ${dia}`).not.toBeNull();
      p = progreso;
    }
    p = { ...base, v6: { ...base.v6, cofres: Array.from({ length: 16 }, (_, i) => 500 + i) } };
    p = completar(p, DIA).progreso;
    expect(p.v6.cofres).toHaveLength(16);
    expect(p.v6.cofres.at(-1)).toBe(DIA);
    // Aunque la marca del día se pierda, no se vuelve a cobrar.
    expect(completar({ ...p, v5: { ...p.v5, misiones: { ...p.v5.misiones, cofre: false } } }, DIA).cofre).toBeNull();
  });

  it("cada misión tiene su texto en los dos idiomas", () => {
    expect([...CORTAS, ...DE_HABILIDAD, ...LARGAS].map((m) => textoMision(m))).toEqual([
      "Coloca 40 piezas",
      "Haz 8 perfectos",
      "Termina 2 partidas",
      "Haz un combo de 4",
      "Llega a 12 m en una partida",
      "Gana un nivel",
      "Juega el reto de hoy",
      "Haz 20 perfectos",
      "Coloca 100 piezas",
    ]);
    expect(textoMision(CORTAS[2]!, "en")).toBe("Finish 2 games");
  });
});
