import { describe, expect, it } from "vitest";
import { premiarPartida } from "./premios.ts";
import { CLAVE_PROGRESO, CLAVE_V5, Guardado, progresoVacio, type Progreso } from "./progreso.ts";

const DIA = 16;
const partida = { puntos: 500, piezas: 100, perfectos: 20, comboMax: 9, alturaMax: 30, nivelGanado: true };

class Memoria {
  datos = new Map<string, string>();
  getItem(clave: string): string | null {
    return this.datos.get(clave) ?? null;
  }
  setItem(clave: string, valor: string): void {
    this.datos.set(clave, valor);
  }
  removeItem(clave: string): void {
    this.datos.delete(clave);
  }
}

describe("premios de la partida (E)", () => {
  it("cuenta las misiones y paga cofre y logros en el mismo cambio", () => {
    const antes: Progreso = { ...progresoVacio(), niveles: { 5: 1 }, diarios: { [DIA]: { puntos: 1, altura: 1, piezas: 1, perfectos: 0 } } as unknown as Progreso["diarios"] };
    // Las estadísticas ya llevan la partida: 1.000 piezas justas.
    antes.estadisticas.piezas = 1000;
    antes.v5.misiones = { ...antes.v5.misiones, dia: DIA, partidas: 1 };
    const { progreso, cofre, logros, monedasLogros } = premiarPartida(antes, antes, DIA, partida);
    expect(cofre).toEqual({ monedas: 160, objeto: null });
    expect(logros.map((l) => l.id)).toEqual(["piezas-1000"]);
    expect(monedasLogros).toBe(100);
    expect(progreso.monedas).toBe(260);
    const otra = premiarPartida(progreso, progreso, DIA, partida);
    expect(otra).toMatchObject({ cofre: null, logros: [], monedasLogros: 0 });
    expect(otra.progreso.monedas).toBe(260);
  });

  it("con dos pestañas abiertas, el cofre y el logro se pagan una sola vez", () => {
    const almacen = new Memoria();
    const inicial: Progreso = { ...progresoVacio(), niveles: { 5: 1 }, diarios: { [DIA]: { puntos: 1, altura: 1, piezas: 1, perfectos: 0 } } as unknown as Progreso["diarios"] };
    inicial.estadisticas.piezas = 1000;
    inicial.v5.misiones = { ...inicial.v5.misiones, dia: DIA, partidas: 1 };
    const [a, b] = [new Guardado(almacen as unknown as Storage), new Guardado(almacen as unknown as Storage)];
    a.cambiar(() => inicial);
    const jugar = (g: Guardado) => g.cambiar((p) => premiarPartida(p, p, DIA, partida).progreso);
    jugar(a);
    jugar(b); // no había visto lo de la otra pestaña
    const leido = JSON.parse(almacen.getItem(CLAVE_V5)!);
    expect(JSON.parse(almacen.getItem(CLAVE_PROGRESO)!).monedas).toBe(260);
    expect(leido.cofres).toBe(1);
  });

  describe("día de la primera partida (primerDia)", () => {
    const trasPartida = (antes: Progreso, dia: number) => premiarPartida(antes, { ...antes, estadisticas: { ...antes.estadisticas, partidas: antes.estadisticas.partidas + 1 } }, dia, partida).progreso;

    it("en alguien nuevo es el de su primera partida, y no cambia después", () => {
      const p = trasPartida(progresoVacio(), DIA);
      expect(p.v5.primerDia).toBe(DIA);
      expect(trasPartida(p, DIA + 3).v5.primerDia).toBe(DIA);
    });

    it("en quien ya jugaba, el primer reto guardado; sin ninguno, 0 para siempre", () => {
      const conRetos = { ...progresoVacio(), diarios: { 9: {}, 4: {} } as unknown as Progreso["diarios"] };
      expect(trasPartida(conRetos, DIA).v5.primerDia).toBe(4);
      const sinRetos = progresoVacio();
      sinRetos.estadisticas.partidas = 7;
      const p = trasPartida(sinRetos, DIA);
      expect(p.v5.primerDia).toBe(0);
      expect(trasPartida(p, DIA + 1).v5.primerDia).toBe(0);
    });
  });
});
