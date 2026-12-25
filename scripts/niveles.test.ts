import { describe, expect, it } from "vitest";
import { nivelesDe, nivelPorNumero } from "../src/logica/niveles.ts";
import { PERFILES } from "./duracion.ts";
import { dificultadDe, fallos, fallosDeMundo, fallosDeNivel, intentosDe, medirNivel, redondear50, umbrales, type MedidaNivel } from "./niveles.ts";

const perfil = (nombre: string) => PERFILES.find((p) => p.nombre === nombre)!;

function medida(perfilNombre: string, nivel: number, cambios: Partial<MedidaNivel> = {}): MedidaNivel {
  return { nivel, perfil: perfilNombre, intentos: 10, ganadas: 10, tresEstrellas: 10, puntosGanadas: 200, segundosGanadas: 40, medidas: [], ...cambios };
}

describe("validación de los niveles (E2)", () => {
  it("cada intento usa errores distintos y el mismo intento da la misma partida", () => {
    const nivel = nivelPorNumero(4)!;
    const a = medirNivel(nivel, perfil("novato"), 3);
    expect(a).toEqual(medirNivel(nivel, perfil("novato"), 3));
    expect(new Set(a.medidas.map((m) => `${m.puntos}|${m.segundos}`)).size).toBeGreaterThan(1);
    expect(a.medidas.every((m) => m.terminada)).toBe(true);
  }, 20_000);

  it("p3 es la mediana del experto y p2 la del medio, redondeadas a 50 hacia abajo y con p2 < p3", () => {
    expect(redondear50(449)).toBe(400);
    expect(umbrales(medida("medio", 1, { puntosGanadas: 430 }), medida("experto", 1, { puntosGanadas: 720 }))).toEqual({ p2: 400, p3: 700 });
    expect(umbrales(medida("medio", 1, { puntosGanadas: 140 }), medida("experto", 1, { puntosGanadas: 140 }))).toEqual({ p2: 50, p3: 100 });
    expect(umbrales(medida("medio", 1, { puntosGanadas: null }), medida("experto", 1))).toBeNull();
    expect(umbrales(medida("medio", 1, { puntosGanadas: 60 }), medida("experto", 1, { puntosGanadas: 90 }))).toBeNull();
  });

  it("señala cada requisito que no se cumple", () => {
    const errores = fallos([
      medida("novato", 2, { ganadas: 5 }),
      medida("novato", 9, { ganadas: 0 }),
      medida("medio", 10, { ganadas: 4, medidas: [] }),
      medida("medio", 3, { ganadas: 5 }),
      medida("experto", 7, { tresEstrellas: 2 }),
    ]);
    expect(errores).toEqual([
      "novato gana el nivel 2 5/10",
      "medio gana el nivel 3 5/10 (< 6)",
      "experto con 3 estrellas en el nivel 7 2/10",
      "duración mediana del medio al ganar 0.0 s (fuera de 30 a 120)",
    ]);
  });
});

describe("validación de los mundos nuevos (C2, C3)", () => {
  const de20 = (perfilNombre: string, nivel: number, cambios: Partial<MedidaNivel> = {}) => medida(perfilNombre, nivel, { intentos: 20, ganadas: 20, tresEstrellas: 20, ...cambios });

  it("el Puerto se mide con 10 intentos y los mundos nuevos con 20", () => {
    expect(intentosDe(nivelPorNumero(10)!)).toBe(10);
    expect(intentosDe(nivelPorNumero(11)!)).toBe(20);
  });

  it("la dificultad sale de la parte que gana el medio: 90 %, 60 % y 40 %", () => {
    expect([20, 18, 17, 12, 11, 8, 7].map((ganadas) => dificultadDe({ ganadas, intentos: 20 }))).toEqual(["facil", "facil", "medio", "medio", "dificil", "dificil", null]);
  });

  it("señala cada requisito de un nivel que no se cumple", () => {
    const normal = nivelPorNumero(16)!;
    expect(fallosDeNivel(normal, de20("novato", 16, { ganadas: 0 }), de20("medio", 16), de20("experto", 16))).toEqual([]);
    expect(fallosDeNivel(normal, de20("novato", 16), de20("medio", 16, { ganadas: 7, segundosGanadas: 19 }), de20("experto", 16, { ganadas: 13, tresEstrellas: 5 }))).toEqual([
      "experto gana el nivel 16 13/20",
      "experto con 3 estrellas en el nivel 16 5/20",
      "medio gana el nivel 16 7/20",
      "duración mediana del medio en el nivel 16 19.0 s (fuera de 20 a 120)",
    ]);
    // Los que enseñan la mecánica los gana también el novato, y el jefe es más largo.
    expect(fallosDeNivel(nivelPorNumero(11)!, de20("novato", 11, { ganadas: 11 }), de20("medio", 11), de20("experto", 11))).toEqual(["novato gana el nivel 11 11/20"]);
    expect(fallosDeNivel(nivelPorNumero(25)!, de20("novato", 25), de20("medio", 25), de20("experto", 25))).toEqual(["duración mediana del medio en el nivel 25 40.0 s (fuera de 60 a 150)"]);
  });

  it("en un mundo comprueba el reparto y que no haya dos difíciles seguidos, salvo antes del jefe", () => {
    const mundoCon = (ganadas: number[]) =>
      nivelesDe("ciudad").flatMap((nivel, i) => [
        de20("novato", nivel.numero),
        de20("medio", nivel.numero, { ganadas: ganadas[i]!, segundosGanadas: 80 }),
        de20("experto", nivel.numero),
      ]);
    expect(fallosDeMundo("ciudad", mundoCon([20, 20, 20, 20, 20, 20, 15, 15, 15, 15, 15, 15, 9, 9, 9]))).toEqual(["ciudad: difíciles seguidos, 23 y 24"]);
    expect(fallosDeMundo("ciudad", mundoCon([20, 20, 20, 20, 20, 20, 15, 15, 15, 15, 15, 9, 15, 9, 9]))).toEqual([]);
    expect(fallosDeMundo("ciudad", mundoCon([20, 20, 20, 20, 20, 15, 15, 15, 15, 15, 15, 9, 15, 9, 9]))).toEqual([
      "ciudad: 5 niveles de dificultad «facil» (deben ser 6)",
      "ciudad: 7 niveles de dificultad «medio» (deben ser 6)",
    ]);
  });
});
