import { describe, expect, it } from "vitest";
import { nivelesDe, nivelPorNumero } from "../src/logica/niveles.ts";
import { PERFILES, type Medida } from "./duracion.ts";
import { dificultadDe, fallos, fallosDeAyuda, fallosDeMundo, fallosDeNivel, intentosDe, medirNivel, medirPuertas, recorrer, redondear50, umbrales, type MedidaNivel } from "./niveles.ts";

const perfil = (nombre: string) => PERFILES.find((p) => p.nombre === nombre)!;

/** Victorias con esos puntos y piezas, para los umbrales. */
const victorias = (...jugadas: Array<{ puntos?: number; piezas?: number }>): Partial<MedidaNivel> => ({ medidas: jugadas.map((j) => ({ puntos: 0, piezas: 0, victoria: true, ...j }) as Medida) });
const puntos = (...n: number[]) => victorias(...n.map((v) => ({ puntos: v })));
const piezas = (...n: number[]) => victorias(...n.map((v) => ({ piezas: v })));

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

  it("por puntos: p3 es la mediana del experto; p2, la del medio, y p1, su percentil 25 sin pasar de 0,8 · p2, a 50 hacia abajo", () => {
    const por = { estrellasPor: "puntos" } as const;
    expect(redondear50(449)).toBe(400);
    expect(umbrales(por, medida("medio", 1, puntos(310, 420, 440, 600)), medida("experto", 1, puntos(720)))).toEqual({ p1: 300, p2: 400, p3: 700 });
    expect(umbrales(por, medida("medio", 1, puntos(430)), medida("experto", 1, puntos(720)))).toEqual({ p1: 300, p2: 400, p3: 700 });
    // Con poco hueco, de 10 en 10.
    expect(umbrales(por, medida("medio", 1, puntos(140)), medida("experto", 1, puntos(140)))).toEqual({ p1: 50, p2: 70, p3: 100 });
    // Una derrota no cuenta, por muchos puntos que tenga.
    const conDerrota = medida("medio", 1, puntos(430));
    conDerrota.medidas.push({ ...conDerrota.medidas[0]!, puntos: 9000, victoria: false });
    expect(umbrales(por, conDerrota, medida("experto", 1, puntos(720)))).toEqual({ p1: 300, p2: 400, p3: 700 });
    expect(umbrales(por, medida("medio", 1), medida("experto", 1, puntos(720)))).toBeNull();
    expect(umbrales(por, medida("medio", 1, puntos(5)), medida("experto", 1, puntos(90)))).toBeNull();
  });

  it("por piezas, menos es mejor: experto + 1, mediana del medio y su percentil 75, con hueco entre ellos", () => {
    const por = { estrellasPor: "piezas" } as const;
    expect(umbrales(por, medida("medio", 8, piezas(14, 18, 20, 25)), medida("experto", 8, piezas(14, 15)))).toEqual({ p1: 21, p2: 19, p3: 15 });
    expect(umbrales(por, medida("medio", 8, piezas(12, 13, 30, 31)), medida("experto", 8, piezas(12)))).toEqual({ p1: 30, p2: 21, p3: 13 });
    expect(umbrales(por, medida("medio", 8, piezas(4)), medida("experto", 8, piezas(4)))).toEqual({ p1: 8, p2: 6, p3: 5 });
  });

  it("señala cada requisito que no se cumple", () => {
    const errores = fallos([
      medida("novato", 2, { ganadas: 5 }),
      medida("novato", 7, { ganadas: 3 }),
      medida("novato", 9, { ganadas: 0 }),
      medida("medio", 10, { ganadas: 4, medidas: [] }),
      medida("medio", 3, { ganadas: 5 }),
      medida("experto", 7, { tresEstrellas: 2 }),
    ]);
    expect(errores).toEqual([
      "novato gana el nivel 2 5/10",
      "novato gana el nivel 7 3/10",
      "medio gana el nivel 3 5/10 (< 6)",
      "experto con 3 estrellas en el nivel 7 2/10",
      "duración mediana del medio al ganar 0.0 s (fuera de 20 a 120)",
    ]);
  });
});

describe("novato con ayuda (sexta versión)", () => {
  it("señala los niveles que gana menos de 3 de 20 veces", () => {
    const con = (nivel: number, ganadas: number) => medida("novato", nivel, { intentos: 20, ganadas });
    expect(fallosDeAyuda([con(8, 3), con(9, 2), con(40, 3)])).toEqual(["novato con ayuda gana el nivel 9 2/20"]);
  });
});

describe("puertas de los mundos (sexta versión)", () => {
  /** Los 10 del Puerto: cada intento gana con las estrellas dadas (`null`, pierde), en bucle. */
  const puerto = (deNivel: (nivel: number) => Array<number | null>) =>
    nivelesDe("puerto").map((n) => {
      const jugadas = deNivel(n.numero).map((estrellas) => {
        const umbral = [n.estrellasPor === "piezas" ? n.p1 + 1 : 0, n.p1, n.p2, n.p3][estrellas ?? 0]!;
        return { victoria: estrellas !== null, puntos: umbral, piezas: umbral } as Medida;
      });
      return medida("medio", n.numero, { medidas: jugadas });
    });
  const PUERTA = [{ tras: 10, estrellas: 15 }];

  it("cuenta la primera victoria de cada nivel y repite los de menos estrellas hasta abrir", () => {
    expect(recorrer(puerto(() => [2]), 0, PUERTA)).toEqual([{ tras: 10, estrellas: 20, repetidas: 0 }]);
    // Una derrota se vuelve a jugar; no cuenta como repetición.
    expect(recorrer(puerto(() => [null, 2]), 0, PUERTA)).toEqual([{ tras: 10, estrellas: 20, repetidas: 0 }]);
    // 10 estrellas, y cada repetición suma 2: tres.
    expect(recorrer(puerto(() => [1, 3]), 0, PUERTA)).toEqual([{ tras: 10, estrellas: 10, repetidas: 3 }]);
    expect(recorrer(puerto(() => [1]), 0, PUERTA)).toEqual([{ tras: 10, estrellas: 10, repetidas: null }]);
  });

  it("una puerta está bien si en 8 de 10 recorridos basta con repetir 3 o menos", () => {
    expect(medirPuertas(puerto(() => [2]))).toMatchObject([{ tras: 10, pide: 15, bien: true }]);
    expect(medirPuertas(puerto(() => [1]))).toMatchObject([{ tras: 10, bien: false }]);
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
    expect(fallosDeNivel(normal, de20("novato", 16), de20("medio", 16, { ganadas: 7, segundosGanadas: 14 }), de20("experto", 16, { ganadas: 13, tresEstrellas: 5 }))).toEqual([
      "experto gana el nivel 16 13/20",
      "experto con 3 estrellas en el nivel 16 5/20",
      "medio gana el nivel 16 7/20",
      "duración mediana del medio en el nivel 16 14.0 s (fuera de 15 a 120)",
    ]);
    // Los que enseñan la mecánica los gana también el novato, y el jefe es más largo.
    expect(fallosDeNivel(nivelPorNumero(11)!, de20("novato", 11, { ganadas: 11 }), de20("medio", 11), de20("experto", 11))).toEqual(["novato gana el nivel 11 11/20"]);
    expect(fallosDeNivel(nivelPorNumero(25)!, de20("novato", 25), de20("medio", 25, { segundosGanadas: 20 }), de20("experto", 25))).toEqual(["duración mediana del medio en el nivel 25 20.0 s (fuera de 25 a 150)"]);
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
