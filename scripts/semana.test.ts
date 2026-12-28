import { describe, expect, it } from "vitest";
import { METAS_SEMANA, REGLAS_SEMANA } from "../src/logica/semana.ts";
import { parteConMeta, proponerMetas, tareasSemana, type JugadaSemana } from "./semana.ts";

describe("metas de la semana (5.1, sexta versión)", () => {
  it("juega las mismas semanas de cada regla con cada perfil, y propone la mediana del novato a 50", () => {
    const tareas = tareasSemana(2);
    expect(tareas).toHaveLength(3 * 2 * REGLAS_SEMANA.length);
    expect(tareas[0]).toMatchObject({ semana: 0, semilla: "semana|2026-11-02", perfil: "novato" });
    const jugadas: JugadaSemana[] = tareas.map(({ semana, perfil }) => ({ semana, perfil, puntos: perfil === "novato" ? (semana < 6 ? 420 : 500) : 9000 }));
    expect(new Set(Object.values(proponerMetas(jugadas)))).toEqual(new Set([450]));
    expect(parteConMeta(jugadas, "plataforma", "novato")).toBe(METAS_SEMANA.plataforma <= 420 ? 1 : 0.5);
  });
});
