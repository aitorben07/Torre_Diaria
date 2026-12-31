import { describe, expect, it } from "vitest";
import { MUNDOS, NIVELES } from "./niveles.ts";
import { opcionesDePerdida, PERDIDAS, perdidaAbierta, perdidaPorNumero, rescatada, rescatar, semillaPerdida } from "./perdidas.ts";
import { progresoVacio, type Progreso } from "./progreso.ts";

/** Progreso con los `hasta` primeros niveles a `estrellas` cada uno. */
const con = (hasta: number, estrellas: number, rescatadas: string[] = []): Progreso => ({
  ...progresoVacio(),
  niveles: Object.fromEntries(NIVELES.slice(0, hasta).map((n) => [n.numero, estrellas])),
  v7: { escenas: [], rescatadas, avisos: [] },
});

describe("Cajas perdidas (séptima versión)", () => {
  it("son ocho, dos por mundo, cada una junto a un nivel par de los suyos y con más estrellas que la anterior", () => {
    expect(MUNDOS.map((m) => PERDIDAS.filter((c) => c.mundo === m.id).length)).toEqual([2, 2, 2, 2]);
    PERDIDAS.forEach((caja, i) => {
      const mundo = MUNDOS.find((m) => m.id === caja.mundo)!;
      expect(caja.junto >= mundo.desde && caja.junto <= mundo.hasta && caja.junto % 2 === 0, caja.id).toBe(true);
      if (i > 0) expect(caja.estrellas, caja.id).toBeGreaterThan(PERDIDAS[i - 1]!.estrellas);
      expect(perdidaPorNumero(i + 1)).toBe(caja);
    });
    expect(perdidaPorNumero(9)).toBeNull();
    expect(new Set(PERDIDAS.map(semillaPerdida)).size).toBe(8);
  });

  it("una vida, sin objetos, sin especiales y sin ventajas", () => {
    for (const caja of PERDIDAS) {
      const opciones = opcionesDePerdida(caja);
      expect(opciones, caja.id).toMatchObject({ vidas: 1, modo: "reto", especiales: false, objetivo: caja.objetivo });
      expect(opciones.ventajas, caja.id).toBeUndefined();
    }
  });

  it("se abren con sus estrellas y su mundo empezado; ya rescatadas, siempre", () => {
    const faro = PERDIDAS[0]!;
    expect(perdidaAbierta(con(3, 3), faro)).toBe(false);
    expect(perdidaAbierta(con(5, 2), faro)).toBe(true);
    // Con estrellas de sobra pero sin llegar a la Ciudad, el Ladrillo sigue cerrado.
    const ladrillo = PERDIDAS[2]!;
    expect(perdidaAbierta(con(9, 3), ladrillo)).toBe(false);
    expect(perdidaAbierta(con(10, 3), ladrillo)).toBe(true);
    expect(perdidaAbierta(con(0, 0, ["ladrillo"]), ladrillo)).toBe(true);
  });

  it("rescatar apunta la caja una sola vez y no toca nada más", () => {
    const antes = con(5, 2);
    const despues = rescatar(antes, "faro");
    expect(rescatada(despues, "faro")).toBe(true);
    expect({ ...despues, v7: antes.v7 }).toEqual(antes);
    expect(rescatar(despues, "faro")).toBe(despues);
    expect(rescatar(antes, "nada")).toBe(antes);
  });
});
