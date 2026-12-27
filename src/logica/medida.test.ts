import { describe, expect, it } from "vitest";
import { cambiarPermiso, contarFallo, nivelPendiente, prepararMedida } from "./medida.ts";
import { NIVELES } from "./niveles.ts";
import { progresoVacio, type DiaJugado, type Progreso } from "./progreso.ts";

const HOY = 60;
const completados = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, 1]));
const dia: DiaJugado = { puntos: 1, piezas: 1, altura: 1, perfectos: 0, colocadas: "0", enSuDia: true, reglas: 4 };

/** Alguien que juega desde el día 57, con los niveles 1 a 11 completados y permiso. */
function conPermiso(cambios: Partial<Progreso["v5"]> = {}): Progreso {
  const p = progresoVacio();
  p.niveles = completados(11);
  p.estadisticas.partidas = 20;
  p.v5 = { ...p.v5, primerDia: 57, ajustes: { medicion: true }, medida: { ultimoDia: 59, fallos: 2 }, ...cambios };
  return p;
}

describe("medida del día (H1)", () => {
  it("lleva solo v, vida, nivel y fallos, y deja el día marcado y las derrotas a 0", () => {
    const { medida, progreso } = prepararMedida(conPermiso(), HOY)!;
    expect(medida).toEqual({ v: 1, vida: 3, nivel: 12, fallos: 2 });
    expect(progreso.v5.medida).toEqual({ ultimoDia: HOY, fallos: 0 });
    // Una al día.
    expect(prepararMedida(progreso, HOY)).toBeNull();
    expect(prepararMedida(progreso, HOY + 1)!.medida).toEqual({ v: 1, vida: 4, nivel: 12, fallos: 0 });
  });

  it("sin permiso no hay medida, y por defecto no lo hay", () => {
    expect(prepararMedida(conPermiso({ ajustes: { medicion: false } }), HOY)).toBeNull();
    expect(prepararMedida(progresoVacio(), HOY)).toBeNull();
  });

  it("si no se sabe cuándo empezó a jugar, nada: ni quien jugaba sin retos ni quien ya quedó en 0", () => {
    expect(prepararMedida(conPermiso({ primerDia: 0 }), HOY)).toBeNull();
    const yaContado = conPermiso({ primerDia: 0 });
    yaContado.diarios = { 12: dia };
    yaContado.v5.misiones.dia = 58;
    expect(prepararMedida(yaContado, HOY)).toBeNull();
  });

  it("quien ya jugaba y aún no tiene primerDia cuenta desde su primer reto", () => {
    const p = conPermiso({ primerDia: 0 });
    p.diarios = { 12: dia, 20: dia };
    expect(prepararMedida(p, HOY)!.medida.vida).toBe(48);
  });

  it("alguien nuevo cuenta como nuevo un solo día, aunque no acabe la partida", () => {
    const p = cambiarPermiso(progresoVacio(), true);
    const primero = prepararMedida(p, HOY)!;
    expect(primero.medida).toEqual({ v: 1, vida: 0, nivel: 1, fallos: 0 });
    expect(prepararMedida(primero.progreso, HOY + 1)!.medida.vida).toBe(1);
  });

  it("no pasa de los topes ni baja de 0", () => {
    const p = conPermiso({ primerDia: 1, medida: { ultimoDia: 0, fallos: 999 } });
    expect(prepararMedida(p, 900)!.medida).toMatchObject({ vida: 400, fallos: 50 });
    expect(prepararMedida(conPermiso({ primerDia: 70 }), HOY)!.medida.vida).toBe(0);
  });
});

describe("nivel pendiente y sus derrotas", () => {
  it("es el primero sin completar, y el 41 con todos hechos", () => {
    const p = progresoVacio();
    expect(nivelPendiente(p)).toBe(1);
    p.niveles = completados(11);
    expect(nivelPendiente(p)).toBe(12);
    p.niveles = { ...completados(11), 12: 0 };
    expect(nivelPendiente(p)).toBe(13);
    p.niveles = completados(NIVELES.length);
    expect(nivelPendiente(p)).toBe(41);
  });

  it("cuenta las derrotas del pendiente, no las de otro, y vuelve a 0 al superarlo", () => {
    const antes = conPermiso();
    expect(contarFallo(antes, antes, 12, false).v5.medida.fallos).toBe(3);
    expect(contarFallo(antes, antes, 4, false)).toBe(antes);
    const ganado: Progreso = { ...antes, niveles: completados(12) };
    expect(contarFallo(antes, ganado, 12, true).v5.medida.fallos).toBe(0);
  });

  it("sin permiso no cuenta nada, y al apagarlo se olvida lo contado", () => {
    const sin = cambiarPermiso(conPermiso(), false);
    expect(sin.v5.medida).toEqual({ ultimoDia: 59, fallos: 0 });
    expect(contarFallo(sin, sin, 12, false)).toBe(sin);
  });
});
