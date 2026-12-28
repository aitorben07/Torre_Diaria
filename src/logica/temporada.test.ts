import { describe, expect, it } from "vitest";
import { premiarPartida } from "./premios.ts";
import { progresoVacio, type Progreso } from "./progreso.ts";
import { fechaDeDia, numeroDia } from "./semilla.ts";
import { ADORNOS, adornoEquipado, condicionAdorno, contarTemporada, equiparAdorno, estadoAdornos, finTemporada, nombreAdorno, temporadaDe } from "./temporada.ts";

const DIA = numeroDia("2026-12-20");
const partida = { puntos: 100, piezas: 20, perfectos: 5, comboMax: 3, alturaMax: 9.5 };
const ganados = (p: Progreso) => p.v6.adornos.map((id) => id.replace("adorno-", ""));

describe("temporada de invierno (5.2, sexta versión)", () => {
  it("va del 1 de diciembre al último día de febrero, también en año bisiesto, con el año en que empieza", () => {
    const de = (fecha: string) => temporadaDe(numeroDia(fecha));
    expect([de("2026-11-30"), de("2026-12-01"), de("2026-12-31"), de("2027-01-01"), de("2027-02-28"), de("2027-03-01")]).toEqual([null, "invierno-2026", "invierno-2026", "invierno-2026", "invierno-2026", null]);
    expect([de("2028-02-29"), de("2028-03-01"), de("2027-07-01")]).toEqual(["invierno-2027", null, null]);
    expect(fechaDeDia(27)).toBe("2026-12-01");
  });

  it("acaba el último de febrero, se mire el día que se mire", () => {
    for (const dia of ["2026-12-01", "2027-01-15", "2027-02-28"]) expect(fechaDeDia(finTemporada(numeroDia(dia))), dia).toBe("2027-02-28");
    expect(fechaDeDia(finTemporada(numeroDia("2028-02-01")))).toBe("2028-02-29");
  });

  it("cada partida suma a sus contadores y da el adorno al llegar, una sola vez", () => {
    const una = contarTemporada(progresoVacio(), DIA, partida, 1, 0);
    expect(una.nuevos.map((a) => a.id)).toEqual(["adorno-copo"]);
    expect(una.progreso.v6.temporada).toEqual({ id: "invierno-2026", contadores: { partidas: 1, piezas: 20, perfectos: 5, retos: 1, cofres: 0, altura: 9.5 } });
    let p = una.progreso;
    for (let i = 0; i < 4; i++) p = contarTemporada(p, DIA + i, { ...partida, alturaMax: i }, 1, i < 3 ? 1 : 0).progreso;
    expect(ganados(p)).toEqual(["copo", "farol", "pino", "bufanda"]);
    expect(p.v6.temporada.contadores.altura).toBe(9.5);
    expect(contarTemporada(p, DIA, { ...partida, alturaMax: 14.99 }, 0, 0).nuevos).toEqual([]);
    expect(contarTemporada(p, DIA, { ...partida, alturaMax: 15 }, 0, 0).nuevos.map((a) => a.id)).toEqual(["adorno-trineo"]);
    const todo = contarTemporada(p, DIA, { ...partida, piezas: 600, perfectos: 50, alturaMax: 15 }, 10, 3);
    expect(todo.progreso.v6.adornos).toHaveLength(ADORNOS.length);
  });

  it("fuera de temporada no cambia nada, y lo ganado se queda", () => {
    const p = contarTemporada(progresoVacio(), DIA, partida, 0, 0).progreso;
    const marzo = numeroDia("2027-03-01");
    expect(contarTemporada(p, marzo, partida, 1, 1)).toEqual({ progreso: p, nuevos: [] });
    const estados = estadoAdornos(p, marzo);
    expect(estados[0]).toMatchObject({ id: "adorno-copo", ganado: true });
    expect(estados[1]).toMatchObject({ ganado: false, lleva: 0 });
  });

  it("otro invierno cuenta de cero sin quitar los ganados, también tras adelantar el reloj", () => {
    let p = contarTemporada(progresoVacio(), numeroDia("2028-01-05"), partida, 0, 0).progreso;
    p = contarTemporada(p, DIA, partida, 0, 0).progreso;
    expect(p.v6.temporada).toMatchObject({ id: "invierno-2026", contadores: { partidas: 1, piezas: 20 } });
    expect(ganados(p)).toEqual(["copo"]);
    expect(estadoAdornos(p, DIA)[1]).toMatchObject({ lleva: 20 });
    expect(estadoAdornos(p, numeroDia("2027-12-05"))[1]).toMatchObject({ lleva: 0 });
  });

  it("solo se lleva uno ganado; quitarlo lo deja en ninguno", () => {
    const p = contarTemporada(progresoVacio(), DIA, partida, 0, 0).progreso;
    expect(equiparAdorno(p, "adorno-pino")).toBe(p);
    const con = equiparAdorno(p, "adorno-copo");
    expect(adornoEquipado(con)).toBe("adorno-copo");
    expect(con.v6.equipado.gancho).toBe(p.v6.equipado.gancho);
    expect(adornoEquipado(equiparAdorno(con, ""))).toBe("");
    // Guardado a mano: ni sin tenerlo ni uno que no existe.
    const raro = (adorno: string, adornos: string[]) => adornoEquipado({ ...p, v6: { ...p.v6, adornos, equipado: { ...p.v6.equipado, adorno } } });
    expect([raro("adorno-pino", []), raro("otro", ["otro"]), equiparAdorno({ ...p, v6: { ...p.v6, adornos: ["otro"] } }, "otro").v6.equipado.adorno]).toEqual(["", "", ""]);
  });

  it("los premios de la partida cuentan el reto nuevo y el cofre, y los devuelven", () => {
    const antes: Progreso = { ...progresoVacio(), niveles: { 5: 1 } };
    antes.v6.temporada = { id: "invierno-2026", contadores: { partidas: 1, piezas: 0, perfectos: 0, retos: 2, cofres: 2, altura: 0 } };
    const cobrada: Progreso = { ...antes, diarios: { [DIA]: { puntos: 1, altura: 1, piezas: 1, perfectos: 0 } } as unknown as Progreso["diarios"] };
    cobrada.v5 = { ...cobrada.v5, misiones: { ...cobrada.v5.misiones, dia: DIA, partidas: 9 } };
    const r = premiarPartida(antes, cobrada, DIA, { piezas: 90, perfectos: 45, comboMax: 40, alturaMax: 14, nivelGanado: true });
    expect(r.cofre).not.toBeNull();
    expect(r.adornos.map((a) => a.id)).toEqual(["adorno-copo", "adorno-farol", "adorno-pino"]);
    // Una partida que no es un reto nuevo no suma retos.
    expect(premiarPartida(cobrada, cobrada, DIA, partida).progreso.v6.temporada.contadores.retos).toBe(2);
  });

  it("nombres y condiciones en los dos idiomas", () => {
    expect(ADORNOS.map((a) => `${nombreAdorno(a)}: ${condicionAdorno(a)}`)).toEqual([
      "Copo: Termina 1 partida",
      "Bufanda: Coloca 100 piezas",
      "Farol: Juega 3 retos diarios",
      "Chocolate: Haz 50 perfectos",
      "Pino: Consigue 3 cofres",
      "Trineo: Llega a 15 m en una partida",
      "Muñeco de nieve: Coloca 600 piezas",
      "Estrella: Juega 10 retos diarios",
    ]);
    expect(nombreAdorno(ADORNOS[6]!, "en")).toBe("Snowman");
  });
});
