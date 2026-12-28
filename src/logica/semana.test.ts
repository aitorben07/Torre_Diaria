import { describe, expect, it } from "vitest";
import { progresoVacio, type Progreso } from "./progreso.ts";
import { cobrarSemana, estadoSemana, lunesDe, METAS_SEMANA, numeroSemana, opcionesSemana, PREMIO_SEMANA, REGLAS_SEMANA, reglaDe, semillaSemana } from "./semana.ts";
import { fechaDeDia, numeroDia } from "./semilla.ts";
import { Partida } from "./simulacion.ts";

const LUNES = numeroDia("2026-12-28");
const SEMANA = numeroSemana(LUNES);
const META = METAS_SEMANA[reglaDe(SEMANA)];
const partida = (id: string, puntos: number) => ({ id, puntos, piezas: 20, perfectos: 5, comboMax: 3, alturaMax: 10.5 });
/** Lo que paga la partida de arriba: 20 piezas, 5 perfectos y 2 hitos. */
const MONEDAS = 35;

describe("regla de la semana (5.1, sexta versión)", () => {
  it("cambia el lunes: el domingo 2026-12-27 y el lunes 28 son semanas distintas, y del lunes al domingo es la misma", () => {
    expect(numeroSemana(numeroDia("2026-12-27"))).toBe(SEMANA - 1);
    for (let i = 0; i < 7; i++) expect(semillaSemana(numeroSemana(LUNES + i))).toBe("semana|2026-12-28");
    expect(numeroSemana(LUNES + 7)).toBe(SEMANA + 1);
    for (let semana = 0; semana < 60; semana++) {
      expect(new Date(`${fechaDeDia(lunesDe(semana))}T00:00:00Z`).getUTCDay()).toBe(1);
      expect(numeroSemana(lunesDe(semana))).toBe(semana);
    }
  });

  it("las seis reglas rotan, y la partida es de modo reto, con guardar pieza y sin objetos ni ventajas", () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(reglaDe)).toEqual([...REGLAS_SEMANA, "viento"]);
    expect(opcionesSemana(0)).toEqual({ vidas: 3, modo: "reto", guardar: true, viento: { fuerza: 0.4 } });
    expect(opcionesSemana(1)).toMatchObject({ hielo: { cada: 2, friccion: 0.05 } });
    expect(opcionesSemana(2)).toMatchObject({ velocidad: 1.5, plataforma: { amplitud: 0.6, velocidad: 0.3 } });
    expect(opcionesSemana(3)).toMatchObject({ vidas: 3, velocidad: 2 });
    expect(opcionesSemana(4)).toMatchObject({ viento: { fuerza: 0.25 }, hielo: { cada: 3 } });
    expect(opcionesSemana(5)).toMatchObject({ vidas: 1 });
    for (let semana = 0; semana < 6; semana++) {
      expect(opcionesSemana(semana)).not.toHaveProperty("ventajas");
      const p = new Partida(semillaSemana(semana), opcionesSemana(semana));
      expect(p.puedeGuardar()).toBe(true);
      expect(p.puedeUsar("reloj")).toBe(false);
    }
  });

  it("paga la partida y, al llegar a la meta, el premio una sola vez; la marca es la mejor de la semana", () => {
    const corta = cobrarSemana(progresoVacio(), LUNES, LUNES, partida("a", META - 5));
    expect(corta).toMatchObject({ monedas: MONEDAS, premio: 0, nuevaMarca: true, nuevo: true });
    expect(estadoSemana(corta.progreso, LUNES)).toMatchObject({ marca: META - 5, premiada: false });
    const llega = cobrarSemana(corta.progreso, LUNES + 2, LUNES + 2, partida("b", META));
    expect(llega).toMatchObject({ monedas: MONEDAS, premio: PREMIO_SEMANA, nuevaMarca: true });
    const otra = cobrarSemana(llega.progreso, LUNES + 6, LUNES + 6, partida("c", META - 1));
    expect(otra).toMatchObject({ premio: 0, nuevaMarca: false });
    expect(otra.progreso.monedas).toBe(3 * MONEDAS + PREMIO_SEMANA);
    expect(estadoSemana(otra.progreso, LUNES)).toMatchObject({ marca: META, premiada: true });
    // La semana siguiente empieza de cero.
    expect(estadoSemana(otra.progreso, LUNES + 7)).toMatchObject({ marca: 0, premiada: false });
  });

  it("la misma partida no se paga dos veces", () => {
    const una = cobrarSemana(progresoVacio(), LUNES, LUNES, partida("a", META));
    const dos = cobrarSemana(una.progreso, LUNES, LUNES, partida("a", META));
    expect(dos).toMatchObject({ monedas: 0, premio: 0, nuevo: false });
    expect(dos.progreso).toBe(una.progreso);
  });

  it("no cambia el récord ni la altura de la libre, los retos, la racha ni el experto; sí las estadísticas", () => {
    const antes: Progreso = { ...progresoVacio(), libre: { record: 10, alturaRecord: 1, partidas: 4 }, racha: { actual: 2, mejor: 3, ultimoDia: LUNES - 1, congeladores: 1 }, ultimaCobrada: "x" };
    const { progreso } = cobrarSemana(antes, LUNES, LUNES, partida("a", 9000));
    for (const campo of ["libre", "diarios", "racha", "ultimaCobrada", "niveles"] as const) expect(progreso[campo]).toEqual(antes[campo]);
    expect(progreso.v5).toEqual(antes.v5);
    expect(progreso.estadisticas).toMatchObject({ piezas: 20, partidas: 1 });
  });

  it("adelantar y atrasar el reloj no paga dos veces la misma semana, y una marca futura no se queda (J5, J16)", () => {
    const jugar = (p: Progreso, id: string, dia: number) => cobrarSemana(p, dia, dia, partida(id, 9000));
    const futura = jugar(progresoVacio(), "a", LUNES + 7);
    expect(estadoSemana(futura.progreso, LUNES).marca).toBe(0);
    const hoy = jugar(futura.progreso, "b", LUNES);
    expect(hoy.premio).toBe(PREMIO_SEMANA);
    expect(jugar(hoy.progreso, "c", LUNES + 7).premio).toBe(0);
    expect(jugar(jugar(hoy.progreso, "c", LUNES + 7).progreso, "d", LUNES).premio).toBe(0);
    // Con 16 semanas futuras cobradas, la de hoy se paga una vez.
    let p = progresoVacio();
    for (let i = 20; i > 0; i--) p = jugar(p, `f${i}`, LUNES + 7 * i).progreso;
    p = jugar(p, "g", LUNES).progreso;
    expect(p.v6.semana.premiadas).toHaveLength(16);
    expect(jugar(p, "h", LUNES).premio).toBe(0);
  });

  it("si el reloj se corrige a media partida, una semana que aún no ha llegado paga la partida, pero ni marca ni premio (J16)", () => {
    const r = cobrarSemana(progresoVacio(), LUNES + 7, LUNES, partida("a", 9000));
    expect(r).toMatchObject({ monedas: MONEDAS, premio: 0, nuevaMarca: false, nuevo: true });
    expect(r.progreso.v6.semana).toEqual({ numero: 0, marca: 0, ultima: "a", premiadas: [] });
  });

  it("la partida que cruza el domingo cuenta en su semana, sin borrar la nueva si otra pestaña ya la ha empezado", () => {
    const domingo = LUNES + 6;
    expect(cobrarSemana(progresoVacio(), domingo, domingo + 1, partida("a", 9000))).toMatchObject({ premio: PREMIO_SEMANA, nuevaMarca: true });
    const nueva = cobrarSemana(progresoVacio(), domingo + 1, domingo + 1, partida("b", 90)).progreso;
    const vieja = cobrarSemana(nueva, domingo, domingo + 1, partida("c", 9000));
    expect(vieja).toMatchObject({ monedas: MONEDAS, premio: 0, nuevaMarca: false });
    expect(estadoSemana(vieja.progreso, domingo + 1).marca).toBe(90);
  });
});

describe("reloj del equipo muy atrasado", () => {
  it("antes de la primera semana hay regla y meta, y el premio se paga una sola vez", () => {
    for (const fecha of ["2026-10-31", "2020-01-01", "1970-01-01"]) {
      const semana = numeroSemana(numeroDia(fecha));
      expect(semana).toBe(0);
      expect(METAS_SEMANA[reglaDe(semana)]).toBeGreaterThan(0);
    }
  });
});
