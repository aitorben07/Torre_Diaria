import { describe, expect, it } from "vitest";
import {
  MECANICAS,
  mecanicaDe,
  medallaExperto,
  opcionesExperto,
  PREMIO_EXPERTO,
  registrarExperto,
  semillaExperto,
  umbralesExperto,
} from "./experto.ts";
import { progresoVacio } from "./progreso.ts";
import { Partida } from "./simulacion.ts";

const DIA = 16;
const partida = { id: "x", puntos: 2000, altura: 20.12345, alturaMax: 21, piezas: 30, perfectos: 10, comboMax: 4 };

describe("reto experto (E3)", () => {
  it("la semilla sale de la fecha y es distinta de la del reto clásico", () => {
    expect(semillaExperto(DIA)).toBe("experto|2026-11-20");
  });

  it("las mecánicas rotan por día: viento, plataforma y ambas", () => {
    expect([1, 2, 3, 4].map(mecanicaDe)).toEqual(["viento", "plataforma", "ambas", "viento"]);
    expect(opcionesExperto(1)).toEqual({ vidas: 3, velocidad: 1.5, modo: "reto", guardar: true, viento: { fuerza: 0.4 } });
    expect(opcionesExperto(2)).toMatchObject({ plataforma: { amplitud: 0.6, velocidad: 0.3 } });
    expect(opcionesExperto(3)).toMatchObject({ viento: { fuerza: 0.25 }, plataforma: { amplitud: 0.4, velocidad: 0.2 } });
  });

  it("la partida es la misma para todos y deja guardar la pieza", () => {
    const a = new Partida(semillaExperto(3), opcionesExperto(3));
    const b = new Partida(semillaExperto(3), opcionesExperto(3));
    expect(a.estado()).toEqual(b.estado());
    expect(a.puedeGuardar()).toBe(true);
  });

  it("los umbrales son por mecánica y por reglas, y una versión desconocida usa los actuales", () => {
    for (const [i] of MECANICAS.entries()) {
      const u = umbralesExperto(i + 1);
      expect(u.bronce).toBeLessThan(u.plata);
      expect(u.plata).toBeLessThan(u.oro);
      expect(umbralesExperto(i + 1, 99)).toEqual(u);
      expect(medallaExperto(i + 1, { puntos: u.bronce - 1 })).toBeNull();
      expect(medallaExperto(i + 1, { puntos: u.bronce })).toBe("bronce");
      expect(medallaExperto(i + 1, { puntos: u.plata })).toBe("plata");
      expect(medallaExperto(i + 1, { puntos: u.oro })).toBe("oro");
    }
    expect(PREMIO_EXPERTO).toEqual({ ninguna: 10, bronce: 20, plata: 40, oro: 60 });
  });

  it("guarda y cobra el primer intento del día, y no el segundo", () => {
    const una = registrarExperto(progresoVacio(), DIA, DIA, partida);
    // Día 16: viento; 2.000 puntos son plata (40 más las monedas de la partida).
    expect(una).toMatchObject({ nuevo: true, medalla: "plata" });
    expect(una.monedas).toBeGreaterThan(40);
    expect(una.progreso.monedas).toBe(una.monedas);
    expect(una.progreso.v5.experto[DIA]).toEqual({ puntos: 2000, altura: 20.123, piezas: 30, perfectos: 10, reglas: 4 });
    expect(una.progreso.estadisticas.piezas).toBe(30);
    const otra = registrarExperto(una.progreso, DIA, DIA, { ...partida, puntos: 9999 });
    expect(otra).toMatchObject({ nuevo: false, monedas: 0 });
    expect(otra.progreso).toBe(una.progreso);
  });

  it("no toca los retos clásicos ni la racha, y un día pasado o futuro no se guarda", () => {
    const { progreso } = registrarExperto(progresoVacio(), DIA, DIA, partida);
    expect(progreso.diarios).toEqual({});
    expect(progreso.racha).toEqual(progresoVacio().racha);
    expect(registrarExperto(progresoVacio(), DIA + 1, DIA, partida).nuevo).toBe(false);
    expect(registrarExperto(progresoVacio(), DIA - 1, DIA, partida).nuevo).toBe(false);
  });
});
