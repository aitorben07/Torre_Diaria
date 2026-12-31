import { describe, expect, it } from "vitest";
import { progresoVacio } from "../src/logica/progreso.ts";
import { jugarConPerfil, PERFILES } from "./duracion.ts";
import { conEquipo, conExtra, EQUIPO_INICIAL, fallosEconomia, fallosTemporada, logrosAtrasados, monedasMedianas, monedasPorMinuto, nivelQueToca, simular, TOPE_LOGROS, type Jugadas, type PartidaMuestra } from "./economia.ts";

// Partida sintética: 60 s, 20 piezas, 5 perfectos y 10,5 m (2 hitos) = 35 monedas, sin medalla.
const partida: PartidaMuestra = { segundos: 60, puntos: 300, piezas: 20, perfectos: 5, alturaMax: 10.5 };

describe("ritmo de la economía (C5)", () => {
  it("cuenta el reto diario con su premio y la racha, y las libres hasta gastar los minutos", () => {
    // Un día de 3 minutos: el reto (35 + 15 + 10 de racha) y dos libres (70) = 130.
    expect(simular([partida], 3, 1).monedasAlDia).toBe(130);
  });

  it("compra en cuanto llega al precio: Madera (450) con los minutos de juego que hagan falta", () => {
    const ritmo = simular([partida], 10, 90, { soloTemas: true });
    // Día 1: 60 (reto) + 9 libres × 35 = 375 en 10 min. Día 2: reto (35 + 15 + 20 de racha) = 445
    // y una libre más = 480 ≥ 450: la compra llega a los 12 min.
    expect(ritmo.primeraCompraMin).toBe(12);
    expect(ritmo.temasV5Dia).not.toBeNull();
  });

  it("sin plan compra todo el álbum, del más barato al más caro; con `soloTemas`, ni ganchos ni estelas (3.2, sexta versión)", () => {
    const rica: PartidaMuestra = { ...partida, doradas: 10 };
    const todo = simular([rica], 60, 30).final.catalogo.comprados;
    expect(todo.slice(0, 5)).toEqual(["madera", "gancho-ancla", "estela-puntos", "caramelo", "gancho-iman"]);
    expect(todo).toHaveLength(9 + 5 + 4);
    expect(simular([rica], 60, 30, { soloTemas: true }).final.catalogo.comprados).toEqual(["madera", "caramelo", "neon", "tiza", "marmol", "oro", "medianoche", "vidriera", "volcan"]);
  });

  it("sin monedas suficientes no compra nada", () => {
    const corta: PartidaMuestra = { segundos: 600, puntos: 0, piezas: 0, perfectos: 0, alturaMax: 0 };
    // Solo los premios del reto en dos días: 25 + 35 = 60 monedas.
    expect(simular([corta], 10, 2)).toMatchObject({ primeraCompraMin: null, catalogoCompletoDia: null, monedasAlDia: 30 });
  });

  it("L3: las doradas colocadas suman sus monedas, 10 cada una", () => {
    expect(simular([{ ...partida, doradas: 2 }], 3, 1).monedasAlDia).toBe(55 + 15 + 10 + 2 * 55);
    expect(monedasMedianas([partida, { ...partida, doradas: 1 }, { ...partida, doradas: 2 }])).toBe(45);
  });

  it("L3: con vídeos suma 60 por vídeo al día", () => {
    expect(simular([partida], 3, 1, { videosAlDia: 4 }).monedasAlDia).toBe(130 + 4 * 60);
  });

  it("L3: con objetos compra al día los del plan, el más barato que no esté al máximo y solo desbloqueado", () => {
    // Un día de 3 min = 3 partidas: con 2 se desbloquea el reloj (regalo de 2) y se compra 1 a 120.
    const uno = simular([partida], 3, 1, { objetosAlDia: 1 });
    expect(uno.objetosComprados).toBe(1);
    // Muchos días: como mucho hasta 9 de cada uno (27 menos los 6 regalados).
    expect(simular([partida], 10, 60, { objetosAlDia: 2 }).objetosComprados).toBe(21);
    // Los objetos retrasan los temas.
    expect(simular([partida], 10, 90, { objetosAlDia: 1, soloTemas: true }).temasV5Dia!).toBeGreaterThan(simular([partida], 10, 90, { soloTemas: true }).temasV5Dia!);
  });
});

describe("niveles, misiones, experto y logros en la economía (F1, quinta versión)", () => {
  /** Gana cada nivel al segundo intento con tres estrellas; el experto, sin medalla. */
  const jugadas: Jugadas = {
    nivel: (_numero, intento) => ({ ...partida, segundos: 30, puntos: 9999, piezas: 5, perfectos: 0, alturaMax: 3, victoria: intento === 2 }),
    experto: () => ({ ...partida, puntos: 0 }),
  };

  it("juega 3 niveles al día dentro de los mismos minutos, perdiendo los que se pierden", () => {
    // 3 min: el reto (60 s), 3 niveles (90 s, uno ganado) y una libre: 60 + 60 + 35.
    const ritmo = simular([partida], 3, 1, { jugadas });
    expect(ritmo).toMatchObject({ niveles: 1, monedasAlDia: 60 + 60 + 35, diaExperto: null, cofres: 0 });
    // 50 partidas para completar el 25: el día 17. Hay cofres desde que se completa el 5.
    const largo = simular([{ ...partida, comboMax: 5, alturaMax: 13 }], 10, 20, { jugadas });
    expect(largo.diaExperto).toBe(17);
    expect(largo.cofres).toBeGreaterThan(5);
    expect(Object.keys(largo.final.v5.experto).map(Number)).toEqual([18, 19, 20]);
  });

  it("un nivel pasado con 0 no se repite, y con la puerta cerrada se repiten los de menos estrellas hasta abrirla (J13)", () => {
    const con = (niveles: Record<number, number>) => ({ ...progresoVacio(), niveles });
    const toca = (niveles: Record<number, number>, intentos: Array<[number, number]> = []) => nivelQueToca(con(niveles), new Map(intentos))?.numero ?? null;
    expect(toca({})).toBe(1);
    expect(toca({ 1: 0, 2: 3 })).toBe(3);
    const diez = { 1: 3, 2: 3, 3: 1, 4: 0, 5: 3, 6: 0, 7: 1, 8: 1, 9: 1, 10: 1 };
    expect(toca(diez)).toBe(4);
    expect(toca(diez, [[4, 2], [6, 1]])).toBe(6);
    expect(toca({ ...diez, 4: 1 })).toBe(11);
    // Todos los del 1 al 55, con 3 estrellas: nada que jugar.
    expect(toca(Object.fromEntries(Array.from({ length: 55 }, (_, i) => [i + 1, 3])))).toBeNull();
  });

  it("los logros atrasados se cobran de golpe, y nunca más de 2.350 monedas", () => {
    expect(TOPE_LOGROS).toBe(2350);
    // 10 días de 10 partidas: 2.000 piezas, 500 perfectos y racha de 10.
    expect(logrosAtrasados([partida], 10, 10)).toEqual({ logros: 3, monedas: 300 });
  });

  it("las monedas de más del equipo se suman a cada libre, y no al reto (D3, sexta versión)", () => {
    // Un día de 3 minutos: el reto y dos libres. Con 30 piezas, el Puerto paga 3 en cada libre.
    const larga = { ...partida, piezas: 30 };
    expect(simular([conExtra(larga, EQUIPO_INICIAL)], 3, 1).monedasAlDia).toBe(simular([larga], 3, 1).monedasAlDia + 2 * 3);
    expect(conExtra({ ...partida, piezas: 29 }, EQUIPO_INICIAL).extra).toBe(0);
    expect(conEquipo({}, EQUIPO_INICIAL)).toEqual({});
    expect(conEquipo({ modo: "nivel" }, { tema: "neon", escenario: "ciudad" })).toEqual({ modo: "nivel", ventajas: { racha: 1.05, viento: 0.85 } });
  });

  it("las partidas cortas colocan sus piezas y se dejan caer; por minuto cuentan con y sin las monedas del equipo (J12)", () => {
    const medio = PERFILES.find((p) => p.nombre === "medio")!;
    const corta = jugarConPerfil("economia-1", medio, {}, 0, 10);
    expect(corta.piezas).toBeGreaterThanOrEqual(10);
    expect(corta.piezas).toBeLessThanOrEqual(12);
    expect(corta.terminada).toBe(true);
    expect(corta.segundos).toBeLessThan(jugarConPerfil("economia-1", medio).segundos);
    // 1 min: con el Puerto, 3 monedas más.
    const larga = conExtra({ ...partida, piezas: 30 }, EQUIPO_INICIAL);
    expect(monedasPorMinuto([larga])).toBe(monedasPorMinuto([larga], false) + 3);
  }, 20_000);

  it("señala el objetivo que no se cumple (3.2, sexta versión)", () => {
    const todo = { primeraCompraMin: 12, articulosDia7: 4, catalogoCompletoDia: 45 };
    const temas = { temasV5Dia: 10 };
    for (const perfil of ["novato", "medio", "experto"]) expect(fallosEconomia(perfil, todo, temas)).toEqual([]);
    expect(fallosEconomia("novato", { ...todo, primeraCompraMin: 12.1 }, temas)).toHaveLength(1);
    expect(fallosEconomia("medio", { ...todo, articulosDia7: 9, catalogoCompletoDia: null }, { temasV5Dia: 31 })).toHaveLength(3);
    expect(fallosEconomia("experto", { ...todo, catalogoCompletoDia: 20 }, temas)).toHaveLength(1);
  });
});

describe("semana y temporada en la economía (5.4, sexta versión)", () => {
  const jugadas: Jugadas = {
    nivel: () => ({ ...partida, segundos: 30, victoria: true }),
    experto: () => partida,
    semana: () => ({ ...partida, puntos: 900 }),
  };

  it("juega la semana hasta cobrar su premio, una vez por semana", () => {
    // Del día 1 (jueves 5 de noviembre) al 14: tres semanas.
    expect(simular([partida], 10, 14, { jugadas }).semanas).toBe(3);
    // Quien no llega a la meta no lo cobra.
    expect(simular([partida], 10, 14, { jugadas: { ...jugadas, semana: () => ({ ...partida, puntos: 10 }) } }).semanas).toBe(0);
  });

  it("los adornos se cuentan en días de temporada, y no llegan si no la hay", () => {
    expect(simular([partida], 10, 20).adornosDias).toBeNull();
    const alta: PartidaMuestra = { ...partida, comboMax: 9, alturaMax: 16 };
    const invierno = simular([alta], 10, 30, { jugadas, antes: 26 });
    // Como poco, los 10 días de los 10 retos.
    expect(invierno.adornosDias).toBeGreaterThanOrEqual(10);
    // Empezar antes no cuenta los días de fuera de temporada.
    expect(simular([alta], 10, 50, { jugadas }).adornosDias).toBeLessThanOrEqual(24);
    expect([9, 10, 30, 31, null].map((adornosDias) => fallosTemporada("medio", { adornosDias }).length)).toEqual([1, 0, 0, 1, 1]);
    expect(fallosTemporada("novato", { adornosDias: 60 })).toEqual([]);
  });
});
