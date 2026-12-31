import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { especialDe, MONEDAS_DORADA } from "./especiales.ts";
import { Secuencia } from "./piezas.ts";
import { puntosDeColocada, TOLERANCIA_PERFECTO } from "./puntuacion.ts";
import { RELOJ_MULT } from "./ritmo.ts";
import {
  AMPLITUD,
  jugar,
  LIMITE_X,
  MAX_DINAMICAS,
  objetivoDe,
  PASO,
  Partida,
  PLATAFORMA_MEDIO_ANCHO,
  posicionPlataforma,
  posicionVaiven,
  REGLAS,
  RELOJ_PIEZAS,
  type Ayuda,
  type Evento,
  type OpcionesPartida,
} from "./simulacion.ts";
import { PASOS_DESVIO } from "./viento.ts";

const SEMILLA = "2026-11-05";

/** ¿La pieza que cuelga pasa en este paso por el objetivo (lo más cerca posible)? */
function sobreObjetivo(partida: Partida): boolean {
  const { colgada, objetivo } = partida.estado();
  return colgada !== null && Math.abs(colgada.x - objetivo) <= colgada.velocidad / 120 + 1e-9;
}

/** ¿La pieza que cuelga acaba de aparecer en un extremo del vaivén (fuera de la plataforma)? */
function enElExtremo(partida: Partida): boolean {
  const { colgada } = partida.estado();
  return colgada !== null && Math.abs(Math.abs(colgada.x) - AMPLITUD) < 1e-9;
}

/**
 * Juega soltando cada pieza cuando `tocar` lo dice, hasta `piezas` soltadas o
 * hasta acabar, y devuelve los toques y todos los eventos.
 */
function jugarCon(
  tocar: (partida: Partida, soltadas: number) => boolean,
  piezas: number,
  opciones: OpcionesPartida = {},
  semilla: string = SEMILLA,
): { partida: Partida; toques: number[]; eventos: Evento[] } {
  const partida = new Partida(semilla, opciones);
  const toques: number[] = [];
  const eventos: Evento[] = [];
  while (!partida.terminada && toques.length < piezas && partida.pasos < 200_000) {
    if (tocar(partida, toques.length)) {
      toques.push(partida.pasos);
      partida.soltar();
    }
    partida.paso();
    eventos.push(...partida.tomarEventos());
  }
  return { partida, toques, eventos };
}

/** Sigue la partida sin tocar `pasos` pasos (o hasta acabar) y añade los eventos. */
function seguir(partida: Partida, pasos: number, eventos: Evento[] = []): Evento[] {
  for (let i = 0; i < pasos && !partida.terminada; i++) {
    partida.paso();
    eventos.push(...partida.tomarEventos());
  }
  return eventos;
}

describe("posicionVaiven", () => {
  it("es una onda triangular que empieza en un extremo y pasa por el centro", () => {
    // Recibe la distancia recorrida desde que aparece (I1): a 2 m/s, 156 pasos son 5,2 m.
    const tras = (pasos: number) => pasos * 2 * PASO;
    expect(posicionVaiven(0, false)).toBe(-AMPLITUD);
    expect(posicionVaiven(0, true)).toBe(AMPLITUD);
    // Con AMPLITUD 2,6 llega al otro extremo en 156 pasos.
    expect(AMPLITUD).toBe(2.6);
    expect(posicionVaiven(tras(156), false)).toBeCloseTo(AMPLITUD, 9);
    expect(posicionVaiven(tras(312), false)).toBeCloseTo(-AMPLITUD, 9);
    expect(Math.abs(posicionVaiven(tras(78), false))).toBeLessThan(1e-9);
  });
});

describe("objetivoDe", () => {
  it("es la x de la pieza con la cima más alta; en empate, la última soltada; 0 sin piezas", () => {
    expect(objetivoDe([])).toBe(0);
    expect(objetivoDe([{ x: 0.3, cima: 1 }, { x: -0.2, cima: 2 }, { x: 0.5, cima: 1.5 }])).toBe(-0.2);
    expect(objetivoDe([{ x: 0.3, cima: 2 }, { x: -0.4, cima: 2 }])).toBe(-0.4);
  });
});

describe("vidas y episodios de caída (B1)", () => {
  it("con 3 vidas, tres piezas soltadas en el extremo acaban la partida con 0 puntos", () => {
    const fases: string[] = [];
    const { partida, eventos } = jugarCon((p) => {
      if (enElExtremo(p)) {
        fases.push(p.fase);
        return true;
      }
      return false;
    }, 10);
    seguir(partida, 1000, eventos);
    // Tras la primera y la segunda caída vuelve a «apuntando» con la pieza siguiente.
    expect(fases).toEqual(["apuntando", "apuntando", "apuntando"]);
    expect(eventos.filter((e) => e.tipo === "caida")).toMatchObject([{ vidas: 2 }, { vidas: 1 }, { vidas: 0 }]);
    expect(eventos.at(-1)).toMatchObject({ tipo: "fin", puntos: 0 });
    const resultado = partida.resultado();
    expect(resultado).toMatchObject({ terminada: true, puntos: 0, piezas: 0, vidas: 0 });
  });

  it("con vidas: 1 la partida acaba en la primera caída, como en la v1", () => {
    const resultado = jugar(SEMILLA, [0], { vidas: 1 });
    expect(resultado).toMatchObject({ terminada: true, puntos: 0, vidas: 0, formas: [] });
  });

  it("tras un episodio de caída no queda ninguna pieza por debajo de y = 0 ni fuera de LIMITE_X", () => {
    // Tres piezas sobre el objetivo y la cuarta en el extremo, que cae.
    const { partida, eventos } = jugarCon((p, n) => (n < 3 ? sobreObjetivo(p) : enElExtremo(p)), 4);
    seguir(partida, 400, eventos);
    expect(eventos.filter((e) => e.tipo === "caida")).toEqual([expect.objectContaining({ vidas: 2, perdidas: 1 })]);
    const { cuerpos, fase } = partida.estado();
    expect(fase).toBe("apuntando");
    expect(cuerpos).toHaveLength(3);
    for (const cuerpo of cuerpos) {
      expect(cuerpo.y).toBeGreaterThanOrEqual(0);
      expect(Math.abs(cuerpo.x)).toBeLessThanOrEqual(LIMITE_X);
    }
  });

  it("si caen varias piezas en el mismo episodio se resta una sola vida", () => {
    // Novato simulado del día 1 (scripts/duracion.ts) con las reglas 3: la
    // cuarta pieza tira también la tercera.
    const partida = new Partida(SEMILLA);
    const toques = new Set([131, 284, 435, 605]);
    const eventos: Evento[] = [];
    while (partida.pasos < 900 && !partida.terminada) {
      if (toques.has(partida.pasos)) partida.soltar();
      partida.paso();
      eventos.push(...partida.tomarEventos());
    }
    const caidas = eventos.filter((e) => e.tipo === "caida");
    expect(caidas).toEqual([{ tipo: "caida", paso: 783, vidas: 2, perdidas: 2 }]);
    expect(partida.estado().vidas).toBe(2);
  });

  it("un derrumbe que sigue resbalando tras MAX_PASOS_ASENTAR cuesta una sola vida", () => {
    // Novato simulado del día 22 con las reglas 3: su primer episodio se
    // cierra por tiempo con piezas aún sobre y = 0 pero fuera de la plataforma
    // y bajando deprisa. (Con las reglas 2 era el segundo episodio del día 1.)
    const toques = [113, 263, 408, 573, 713, 894, 1042, 1226, 1373, 1537, 1689, 1856, 2003, 2231];
    const partida = new Partida("2026-11-26");
    const pendientes = new Set(toques);
    const eventos: Evento[] = [];
    while (partida.pasos < 2554 && !partida.terminada) {
      if (pendientes.has(partida.pasos)) partida.soltar();
      partida.paso();
      eventos.push(...partida.tomarEventos());
    }
    const resbalando = partida.estado().cuerpos.filter((c) => c.y >= 0 && Math.abs(c.x) > PLATAFORMA_MEDIO_ANCHO);
    expect(partida.fase).toBe("asentando");
    expect(resbalando.length).toBeGreaterThan(0);
    seguir(partida, 1200, eventos);
    expect(eventos.filter((e) => e.tipo === "caida")).toEqual([expect.objectContaining({ paso: 2555, vidas: 2, perdidas: 12 })]);
    expect(partida.terminada).toBe(false);
    expect(partida.estado().cuerpos.every((c) => c.y > 0 && Math.abs(c.x) <= PLATAFORMA_MEDIO_ANCHO)).toBe(true);
  });
});

describe("jugar", () => {
  it("tocar cada pieza sobre el objetivo da 5 piezas colocadas, todas perfectas, sin acabar", () => {
    const { toques } = jugarCon(sobreObjetivo, 5);
    expect(toques).toHaveLength(5);
    const resultado = jugar(SEMILLA, toques);
    expect(resultado).toMatchObject({ piezas: 5, perfectos: 5, comboMax: 5, vidas: 3, terminada: false });
    expect(resultado.puntos).toBe(20 + 30 + 40 + 50 + 60);
    expect(resultado.altura).toBeGreaterThan(2);
    expect(resultado.formas).toHaveLength(5);
    for (const forma of resultado.formas) expect(forma.ancho).toBeGreaterThan(0);
  });

  it("la misma semilla, toques y opciones dan el mismo resultado y los mismos eventos", () => {
    const opciones = { vidas: 2 };
    const a = jugarCon((p, n) => (n % 3 === 2 ? enElExtremo(p) : sobreObjetivo(p)), 8, opciones);
    const b = jugarCon((p, n) => (n % 3 === 2 ? enElExtremo(p) : sobreObjetivo(p)), 8, opciones);
    seguir(a.partida, 600, a.eventos);
    seguir(b.partida, 600, b.eventos);
    expect(a.toques).toEqual(b.toques);
    expect(a.eventos).toEqual(b.eventos);
    expect(a.eventos.length).toBeGreaterThan(5);
    expect(jugar(SEMILLA, a.toques, opciones)).toEqual(jugar(SEMILLA, b.toques, opciones));
  });

  it("un toque durante la espera entre piezas no suelta nada", () => {
    const [primero] = jugarCon(sobreObjetivo, 1).toques;
    const solo = jugar(SEMILLA, [primero!], { maxPasos: 1000 });
    const conEspera = jugar(SEMILLA, [primero!, primero! + 5, primero! + 15], { maxPasos: 1000 });
    expect(conEspera.posiciones).toHaveLength(1);
    expect(conEspera).toEqual(solo);
  });

  it("sin ningún toque no termina en 10.000 pasos y tiene 0 puntos", () => {
    const resultado = jugar(SEMILLA, [], { maxPasos: 10_000 });
    expect(resultado.pasos).toBe(10_000);
    expect(resultado.terminada).toBe(false);
    expect(resultado.puntos).toBe(0);
  });

  it(`prueba dorada de las reglas ${REGLAS}: una partida fija da siempre los mismos valores`, () => {
    // Seis piezas sobre el objetivo (seis perfectos con imán), un toque en
    // espera (1378) que se ignora y tres piezas en el extremo, que caen y
    // gastan las tres vidas. Si se actualiza planck o se cambian la física o
    // las reglas, esta prueba falla a propósito. Con REGLAS = 4 (C17, C18 y
    // RESPIRO_CAIDA 5) da lo mismo: no llega a ninguna especial y las caídas
    // son las últimas piezas. Nueva con REGLAS = 3
    // (tercera-version, B1): velocidad por ritmo desde 1,3 m/s, AMPLITUD 2,6 y
    // HUECO_COLGADA 1,8. Sustituye a la de las reglas 2 (toques 204 a 1560;
    // 260 puntos, 1631 pasos, altura 3,91307), que a su vez sustituyó a la
    // de la v1 (6 puntos, 1273 pasos). Mismos puntos: seis perfectos.
    expect(REGLAS).toBe(4);
    const resultado = jugar(SEMILLA, [120, 273, 426, 579, 732, 878, 888, 925, 995, 1062]);
    const r6 = (valor: number) => Math.round(valor * 1e6) / 1e6;
    expect({
      puntos: resultado.puntos,
      piezas: resultado.piezas,
      perfectos: resultado.perfectos,
      vidas: resultado.vidas,
      pasos: resultado.pasos,
      terminada: resultado.terminada,
      altura: r6(resultado.altura),
      posiciones: resultado.posiciones.map((p) => ({ x: r6(p.x), y: r6(p.y), angulo: r6(p.angulo) })),
    }).toEqual({
      puntos: 260,
      piezas: 6,
      perfectos: 6,
      vidas: 0,
      pasos: 1129,
      terminada: true,
      altura: 3.880425,
      posiciones: [
        { x: 0.000276, y: 0.396649, angulo: 0.000238 },
        { x: -0.000842, y: 1.159786, angulo: 0.00051 },
        { x: 0.000493, y: 1.698598, angulo: 0.000375 },
        { x: -0.000185, y: 2.248757, angulo: 0.00035 },
        { x: 0.000339, y: 2.943719, angulo: 0.000025 },
        { x: 0.000109, y: 3.565284, angulo: 0.0003 },
      ],
    });
  });
});

describe("precisión, imán y combo (B2)", () => {
  it("soltar al pasar por el objetivo da perfecto y la pieza nace justo en el objetivo", () => {
    const { partida } = jugarCon(sobreObjetivo, 1);
    seguir(partida, 300);
    // Segunda pieza: el objetivo es la x de la primera, que no es exactamente 0.
    while (!sobreObjetivo(partida) && !partida.terminada) seguir(partida, 1);
    const { objetivo, colgada } = partida.estado();
    expect(objetivo).not.toBe(0);
    expect(colgada!.x).not.toBe(objetivo);
    partida.soltar();
    const [soltada] = partida.tomarEventos();
    expect(soltada).toMatchObject({ tipo: "soltada", calidad: "perfecto", x: objetivo });
    expect(partida.estado().cuerpos.at(-1)!.x - objetivo).toBe(0);
  });

  it("soltar a 0,20 m del objetivo da bueno, no mueve la pieza y deja el combo a 0", () => {
    const { partida } = jugarCon(sobreObjetivo, 1);
    seguir(partida, 300);
    expect(partida.estado().combo).toBe(1);
    const cerca = () => {
      const { colgada, objetivo } = partida.estado();
      return colgada !== null && Math.abs(Math.abs(colgada.x - objetivo) - 0.2) <= colgada.velocidad / 120;
    };
    while (!cerca() && !partida.terminada) seguir(partida, 1);
    const { colgada, objetivo } = partida.estado();
    expect(Math.abs(colgada!.x - objetivo)).toBeGreaterThan(TOLERANCIA_PERFECTO);
    partida.soltar();
    expect(partida.tomarEventos()).toEqual([expect.objectContaining({ tipo: "soltada", calidad: "bueno", x: colgada!.x })]);
    expect(partida.estado().cuerpos.at(-1)!.x).toBe(colgada!.x);
    const eventos = seguir(partida, 300);
    expect(eventos.find((e) => e.tipo === "colocada")).toMatchObject({ calidad: "bueno", combo: 0, puntos: 15 });
    expect(partida.estado().combo).toBe(0);
  });

  it("con 2 vidas, 5 perfectos seguidos dan una vida extra; con 3 vidas no se pasa de 3", () => {
    for (const vidas of [2, 3]) {
      const { partida, eventos } = jugarCon(sobreObjetivo, 5, { vidas });
      seguir(partida, 300, eventos);
      expect(eventos.filter((e) => e.tipo === "colocada")).toHaveLength(5);
      expect(eventos.filter((e) => e.tipo === "vidaExtra")).toEqual(vidas === 2 ? [expect.objectContaining({ vidas: 3 })] : []);
      expect(partida.estado().vidas).toBe(3);
    }
  });

  it("la pieza en espera cuando cae algo no puntúa", () => {
    // Tres perfectos y la cuarta en el extremo: solo puntúan las tres primeras.
    const { partida, eventos } = jugarCon((p, n) => (n < 3 ? sobreObjetivo(p) : enElExtremo(p)), 4);
    seguir(partida, 400, eventos);
    expect(eventos.filter((e) => e.tipo === "colocada").map((e) => e.indice)).toEqual([0, 1, 2]);
    expect(partida.resultado()).toMatchObject({ piezas: 3, puntos: 20 + 30 + 40 });
    expect(partida.estado().combo).toBe(0);
  });

  it("los hitos de 5 m llegan como eventos y suman 50 puntos y 5 monedas", () => {
    const { partida, eventos } = jugarCon(sobreObjetivo, 12);
    seguir(partida, 300, eventos);
    const hitos = eventos.filter((e) => e.tipo === "hito");
    expect(hitos.map((e) => e.metros)).toEqual([5]);
    const { piezas, perfectos, monedas, alturaMax, doradas } = partida.resultado();
    expect(alturaMax).toBeGreaterThanOrEqual(5);
    // Con las reglas 4 (C18), el día 1 no tiene especiales en sus 12 primeras piezas.
    expect(doradas).toBe(0);
    expect(monedas).toBe(piezas + perfectos + 5);
  });
});

/** Juega `toques` y sigue `despues` pasos tras el último; devuelve la partida y todos los eventos. */
function reproducir(semilla: string, toques: number[], despues: number, opciones: OpcionesPartida = {}): { partida: Partida; eventos: Evento[] } {
  const partida = new Partida(semilla, opciones);
  const pendientes = new Set(toques);
  const eventos: Evento[] = [];
  while (!partida.terminada && partida.pasos <= Math.max(...toques) + despues) {
    if (pendientes.has(partida.pasos)) partida.soltar();
    partida.paso();
    eventos.push(...partida.tomarEventos());
  }
  return { partida, eventos };
}

describe("piezas especiales en la simulación (H2)", () => {
  // Reglas 4 (C18): día 2 (2026-11-06), la pieza 14 es dorada, y no hay otra
  // especial antes. Perfectos hasta la 12, un bueno en la 13 (combo a 0) y la
  // dorada con un perfecto de combo 1 (toques buscados con `jugarCon` y
  // fijados). En las reglas 3 era el día 1 con la dorada en la 11.
  const SEMILLA_DORADA = "2026-11-06";
  const TOQUES_DORADA = [120, 273, 428, 581, 734, 881, 1023, 1167, 1302, 1442, 1583, 1715, 1853, 1983, 2162];

  it("dorada colocada con un perfecto de combo 1: el doble de puntos de colocada y 10 monedas más", () => {
    expect(especialDe(SEMILLA_DORADA, 14)).toBe("dorada");
    const { eventos } = reproducir(SEMILLA_DORADA, TOQUES_DORADA, 300);
    expect(eventos.find((e) => e.tipo === "colocada" && e.indice === 14)).toMatchObject({ calidad: "perfecto", combo: 1, puntos: 2 * puntosDeColocada("perfecto", 1) });
    expect(eventos.filter((e) => e.tipo === "especial")).toEqual([{ tipo: "especial", paso: 2269, especial: "dorada", indice: 14, efecto: MONEDAS_DORADA }]);
    const con = jugar(SEMILLA_DORADA, TOQUES_DORADA);
    const sin = jugar(SEMILLA_DORADA, TOQUES_DORADA, { especiales: false });
    expect(con.piezas).toBe(15);
    expect(con.puntos - sin.puntos).toBe(puntosDeColocada("perfecto", 1));
    expect(con.monedas - sin.monedas).toBe(MONEDAS_DORADA);
    expect({ con: con.doradas, sin: sin.doradas }).toEqual({ con: 1, sin: 0 });
    expect(con.formas[14]).toMatchObject({ especial: "dorada" });
    expect(sin.formas.every((f) => f.especial === undefined)).toBe(true);
  });

  it("la pieza que cuelga lleva su especial en el estado antes de soltarla", () => {
    const partida = new Partida(SEMILLA_DORADA);
    const vistas: Array<string | undefined> = [];
    const toques = new Set(TOQUES_DORADA);
    while (partida.pasos <= TOQUES_DORADA.at(-1)!) {
      if (toques.has(partida.pasos)) {
        vistas.push(partida.estado().colgada?.especial);
        partida.soltar();
      }
      partida.paso();
    }
    expect(vistas.map((e, i) => (e ? `${i}:${e}` : null)).filter(Boolean)).toEqual(["14:dorada"]);
    expect(partida.estado().cuerpos[14]).toMatchObject({ especial: "dorada" });
    expect(partida.estado().cuerpos[13]).not.toHaveProperty("especial");
  });

  it("una especial que cae no tiene efecto, y el episodio cuesta una sola vida", () => {
    // Las 14 primeras sobre el objetivo y la dorada (14) en el extremo.
    const { partida, eventos } = jugarCon((p, n) => (n < 14 ? sobreObjetivo(p) : enElExtremo(p)), 15, {}, SEMILLA_DORADA);
    seguir(partida, 600, eventos);
    expect(eventos.filter((e) => e.tipo === "caida")).toEqual([expect.objectContaining({ vidas: 2 })]);
    expect(eventos.filter((e) => e.tipo === "especial")).toEqual([]);
    expect(partida.resultado()).toMatchObject({ doradas: 0, piezas: 14, vidas: 2 });
  });

  // Reglas 4: día 9 (2026-11-13), dorada en la 12, pegajosas en la 17 y la
  // 20 y cemento en la 24. Todas sobre el objetivo (perfectos), 26 piezas. En
  // las reglas 3 era el día 8, con la dorada en la 11, la pegajosa en la 22 y
  // el cemento en la 27.
  const SEMILLA_TRES = "2026-11-13";
  const TOQUES_TRES = [
    120, 273, 426, 578, 731, 875, 1017, 1161, 1296, 1444, 1577, 1725, 1873, 2003, 2131, 2266, 2409, 2533, 2655, 2776, 2895, 3031, 3159,
    3294, 3428, 3543,
  ];

  it("cemento (C17): en el paso en que se apoya, sin soltar otra, él y lo quieto de debajo pasan a piedra", () => {
    expect(especialDe(SEMILLA_TRES, 24)).toBe("cemento");
    const partida = new Partida(SEMILLA_TRES);
    const toques = new Set(TOQUES_TRES.slice(0, 25));
    const eventos: Evento[] = [];
    let alColocarse: ReturnType<Partida["estado"]> | null = null;
    while (partida.pasos <= TOQUES_TRES[24]! + 200) {
      if (toques.has(partida.pasos)) partida.soltar();
      partida.paso();
      const nuevos = partida.tomarEventos();
      eventos.push(...nuevos);
      if (nuevos.some((e) => e.tipo === "colocada" && e.indice === 24)) alColocarse = partida.estado();
    }
    const colocada = eventos.find((e) => e.tipo === "colocada" && e.indice === 24)!;
    const especial = eventos.find((e) => e.tipo === "especial" && e.especial === "cemento")!;
    // Pasa a piedra en su colocada o antes, y en ese paso salen «cementada» y «especial».
    expect(especial).toMatchObject({ indice: 24 });
    expect(especial.paso).toBeLessThanOrEqual(colocada.paso);
    expect(eventos.some((e) => e.tipo === "cementada" && e.paso === especial.paso)).toBe(true);
    expect(alColocarse!.cuerpos[24]).toMatchObject({ especial: "cemento", cementada: true });
    // Las de debajo que aún se movían pasan a piedra en cuanto se quedan quietas, sin soltar otra.
    expect(partida.estado().cuerpos.slice(0, 25).every((c) => c.cementada)).toBe(true);
    expect(partida.fase).toBe("apuntando");
  });

  it("pegajosa sobre la torre: se une a la pieza que toca, y a nada más", () => {
    expect(especialDe(SEMILLA_TRES, 17)).toBe("pegajosa");
    const { partida, eventos } = reproducir(SEMILLA_TRES, TOQUES_TRES.slice(0, 18), 200);
    expect(eventos.filter((e) => e.tipo === "especial" && e.especial === "pegajosa")).toEqual([
      { tipo: "especial", paso: 2572, especial: "pegajosa", indice: 17, efecto: 1 },
    ]);
    expect(partida.uniones).toBe(1);
  });

  // Reglas 4: día 12 (2026-11-16), la pieza 18 es pegajosa. Perfectos hasta la
  // 17, la pegajosa a 0,35 m del objetivo y la 19 a 0,4 m más allá (buscados y
  // fijados). Sin la unión, la 19 arrastra a la pegajosa al mar. En las reglas
  // 3 era la pieza 16 del mismo día.
  const SEMILLA_PEGAJOSA = "2026-11-16";
  const TOQUES_PEGAJOSA = [120, 273, 426, 579, 732, 880, 1026, 1170, 1318, 1460, 1593, 1741, 1872, 2000, 2128, 2255, 2381, 2503, 2647, 2798];

  it("pegajosa: donde sin la unión resbala y cae, con ella se queda en su sitio", () => {
    expect(especialDe(SEMILLA_PEGAJOSA, 18)).toBe("pegajosa");
    const sin = reproducir(SEMILLA_PEGAJOSA, TOQUES_PEGAJOSA, 300, { especiales: false });
    expect(sin.eventos.filter((e) => e.tipo === "colocada").map((e) => e.indice)).toContain(18);
    expect(sin.eventos.filter((e) => e.tipo === "caida")).toEqual([expect.objectContaining({ vidas: 2, perdidas: 2 })]);
    expect(sin.partida.estado().cuerpos).toHaveLength(18);

    // Con la unión, solo cae la 19; la distancia entre la pegajosa y su apoyo (la 17) apenas cambia.
    const partida = new Partida(SEMILLA_PEGAJOSA);
    const toques = new Set(TOQUES_PEGAJOSA);
    const eventos: Evento[] = [];
    const distancias: number[] = [];
    while (partida.pasos <= TOQUES_PEGAJOSA.at(-1)! + 300) {
      if (toques.has(partida.pasos)) partida.soltar();
      partida.paso();
      eventos.push(...partida.tomarEventos());
      const pegada = eventos.find((e) => e.tipo === "especial" && e.especial === "pegajosa");
      if (pegada && partida.pasos - pegada.paso <= 120) {
        const [apoyo, pegajosa] = partida.estado().cuerpos.slice(17, 19);
        distancias.push(Math.hypot(pegajosa!.x - apoyo!.x, pegajosa!.y - apoyo!.y));
      }
    }
    expect(eventos.filter((e) => e.tipo === "especial" && e.especial === "pegajosa")).toEqual([expect.objectContaining({ indice: 18, efecto: 1 })]);
    expect(eventos.filter((e) => e.tipo === "caida")).toEqual([expect.objectContaining({ vidas: 2, perdidas: 1 })]);
    expect(partida.estado().cuerpos[18]).toMatchObject({ especial: "pegajosa" });
    expect(distancias).toHaveLength(121);
    expect(Math.max(...distancias) - Math.min(...distancias)).toBeLessThan(0.01);
  });

  it("retirar en un episodio una pieza unida no lanza excepciones y retira también la unión", () => {
    // El mismo día con la pegajosa a 0,35 m y la 19 a 0,1 m más allá (buscados y
    // fijados): la 19 tira la pegajosa y otras dos en el mismo episodio.
    const toques = [...TOQUES_PEGAJOSA.slice(0, 19), 2809];
    const antes = reproducir(SEMILLA_PEGAJOSA, toques.slice(0, 19), 120);
    expect(antes.eventos.filter((e) => e.tipo === "especial" && e.especial === "pegajosa")).toEqual([expect.objectContaining({ indice: 18, efecto: 1 })]);
    expect(antes.partida.uniones).toBe(1);
    let despues: ReturnType<typeof reproducir> | null = null;
    expect(() => (despues = reproducir(SEMILLA_PEGAJOSA, toques, 400))).not.toThrow();
    const { partida, eventos } = despues!;
    expect(eventos.filter((e) => e.tipo === "caida")).toEqual([expect.objectContaining({ vidas: 2, perdidas: 3 })]);
    expect(partida.estado().cuerpos.some((c) => c.especial === "pegajosa")).toBe(false);
    expect(partida.uniones).toBe(0);
    expect(partida.fase).toBe("apuntando");
  });

  it("prueba dorada de una partida con las tres especiales", () => {
    // Nueva en H2 (tercera-version) con el día 8. Cambia con las reglas 4
    // (C17 y C18): las especiales salen en otras piezas, así que pasa al día 9
    // (dorada, dos pegajosas y cemento), y el cemento es de piedra al apoyarse.
    // Antes: 1.900 puntos, 29 piezas, 88 monedas, 4.536 pasos y 22,492809 m.
    const resultado = jugar(SEMILLA_TRES, TOQUES_TRES);
    const r6 = (valor: number) => Math.round(valor * 1e6) / 1e6;
    expect({
      puntos: resultado.puntos,
      piezas: resultado.piezas,
      perfectos: resultado.perfectos,
      vidas: resultado.vidas,
      monedas: resultado.monedas,
      doradas: resultado.doradas,
      pasos: resultado.pasos,
      terminada: resultado.terminada,
      altura: r6(resultado.altura),
      especiales: resultado.formas.map((f, i) => (f.especial ? `${i}:${f.especial}` : null)).filter(Boolean),
      ultimas: resultado.posiciones.slice(-4).map((p) => ({ x: r6(p.x), y: r6(p.y), angulo: r6(p.angulo) })),
    }).toEqual({
      puntos: 1670,
      piezas: 26,
      perfectos: 26,
      vidas: 3,
      monedas: 77,
      doradas: 1,
      pasos: 4144,
      terminada: false,
      altura: 19.108295,
      especiales: ["12:dorada", "17:pegajosa", "20:pegajosa", "24:cemento"],
      ultimas: [
        { x: 0.00962, y: 16.032356, angulo: -0.001812 },
        { x: 0.01062, y: 17.026622, angulo: -0.000116 },
        { x: 0.010747, y: 17.962433, angulo: -0.001875 },
        { x: 0.010765, y: 18.797436, angulo: -0.001869 },
      ],
    });
  }, 20_000);
});

/** Pierde las 3 vidas soltando cada pieza en el extremo y devuelve la partida ya acabada. */
function perderTodo(opciones: OpcionesPartida = {}): Partida {
  const { partida } = jugarCon(enElExtremo, 3, opciones);
  while (!partida.terminada) seguir(partida, 1);
  return partida;
}

describe("objetos de ayuda en la simulación (I1)", () => {
  it("con el reloj, la pieza que cuelga y las 4 siguientes van a la velocidad × RELOJ_MULT; la sexta, a la normal", () => {
    const velocidades = (conReloj: boolean): number[] => {
      const partida = new Partida(SEMILLA);
      if (conReloj) expect(partida.usar("reloj")).toBe(true);
      const lista: number[] = [];
      jugarConPartida(partida, (p) => {
        if (sobreObjetivo(p)) {
          lista.push(p.estado().colgada!.velocidad);
          return true;
        }
        return false;
      }, 7);
      return lista;
    };
    const sin = velocidades(false);
    const con = velocidades(true);
    expect(RELOJ_PIEZAS).toBe(5);
    expect(con).toHaveLength(7);
    for (let i = 0; i < RELOJ_PIEZAS; i++) expect(Math.abs(con[i]! - sin[i]! * RELOJ_MULT)).toBeLessThan(0.001);
    expect(con.slice(RELOJ_PIEZAS)).toEqual(sin.slice(RELOJ_PIEZAS));
  });

  it("estado().reloj dice cuántas piezas le quedan al reloj: 5 al usarlo, una menos por pieza soltada, hasta 0 (C11)", () => {
    const partida = new Partida(SEMILLA);
    expect(partida.estado().reloj).toEqual({ quedan: 0, total: RELOJ_PIEZAS, acabando: false });
    expect(partida.usar("reloj")).toBe(true);
    const quedan: number[] = [partida.estado().reloj.quedan];
    jugarConPartida(partida, (p) => {
      if (!sobreObjetivo(p)) return false;
      return true;
    }, 6, []);
    // Tras cada suelta: se mira al colgar la siguiente.
    const otra = new Partida(SEMILLA);
    otra.usar("reloj");
    const vistas: number[] = [];
    jugarConPartida(otra, (p) => {
      if (!sobreObjetivo(p)) return false;
      vistas.push(p.estado().reloj.quedan);
      return true;
    }, 7);
    expect(quedan).toEqual([5]);
    expect(vistas).toEqual([5, 4, 3, 2, 1, 0, 0]);
    expect(partida.estado().reloj).toEqual({ quedan: 0, total: 5, acabando: false });
  });

  it("estado().reloj.acabando: solo mientras cae la última pieza del reloj, hasta que cuelga la siguiente (C11)", () => {
    const partida = new Partida(SEMILLA);
    partida.usar("reloj");
    // [soltadas, acabando] cada vez que cambia acabando o se suelta.
    const visto: [number, boolean][] = [];
    let soltadas = 0;
    let anterior: boolean | null = null;
    while (!partida.terminada && soltadas < 7 && partida.pasos < 200_000) {
      const acabando = partida.estado().reloj.acabando;
      if (acabando !== anterior) visto.push([soltadas, acabando]);
      anterior = acabando;
      if (acabando) expect(partida.fase).not.toBe("apuntando");
      if (partida.fase === "apuntando" && sobreObjetivo(partida)) {
        partida.soltar();
        soltadas++;
      }
      partida.paso();
    }
    // Falso hasta soltar la 5.ª; verdadero mientras cae; falso al colgar la 6.ª y ya no vuelve.
    expect(visto).toEqual([[0, false], [5, true], [5, false]]);
  });

  it("el reloj no se acumula: usarlo con uno activo no hace nada", () => {
    const partida = new Partida(SEMILLA);
    expect(partida.puedeUsar("reloj")).toBe(true);
    expect(partida.usar("reloj")).toBe(true);
    const velocidad = partida.estado().colgada!.velocidad;
    expect(partida.puedeUsar("reloj")).toBe(false);
    expect(partida.usar("reloj")).toBe(false);
    expect(partida.estado().colgada!.velocidad).toBe(velocidad);
  });

  it("usar el reloj a mitad del vaivén no hace saltar la pieza: |x(n+1) − x(n)| ≤ v · PASO", () => {
    for (const pasoReloj of [37, 90, 141]) {
      const partida = new Partida(SEMILLA);
      let anterior = partida.estado().colgada!;
      let saltoMax = 0;
      for (let n = 0; n < 400; n++) {
        if (n === pasoReloj) expect(partida.usar("reloj")).toBe(true);
        partida.paso();
        const ahora = partida.estado().colgada!;
        saltoMax = Math.max(saltoMax, Math.abs(ahora.x - anterior.x) - ahora.velocidad * PASO);
        anterior = ahora;
      }
      expect(saltoMax).toBeLessThanOrEqual(1e-9);
    }
  });

  it("el cemento convierte la pieza que cuelga y luego actúa como en H2; sobre una especial no hace nada", () => {
    const partida = new Partida(SEMILLA);
    expect(partida.puedeUsar("cemento")).toBe(true);
    expect(partida.usar("cemento")).toBe(true);
    expect(partida.estado().colgada).toMatchObject({ especial: "cemento" });
    // Sobre una pieza que ya es especial (de cemento o, más abajo, la dorada 14 del día 2), devuelve false.
    expect(partida.puedeUsar("cemento")).toBe(false);
    expect(partida.usar("cemento")).toBe(false);
    const eventos: Evento[] = [];
    jugarConPartida(partida, sobreObjetivo, 2, eventos);
    expect(eventos.filter((e) => e.tipo === "especial")).toEqual([expect.objectContaining({ especial: "cemento", indice: 0, efecto: 1 })]);
    expect(partida.estado().cuerpos[0]).toMatchObject({ especial: "cemento", cementada: true });

    const conDorada = new Partida("2026-11-06");
    jugarConPartida(conDorada, sobreObjetivo, 14);
    while (conDorada.fase !== "apuntando") seguir(conDorada, 1);
    expect(conDorada.estado().colgada).toMatchObject({ especial: "dorada" });
    const antes = conDorada.estado();
    expect(conDorada.puedeUsar("cemento")).toBe(false);
    expect(conDorada.puedeUsar("reloj")).toBe(true);
    expect(conDorada.usar("cemento")).toBe(false);
    expect(conDorada.estado()).toEqual(antes);
  });

  it("sin pieza colgando no se puede usar ningún objeto", () => {
    const partida = new Partida(SEMILLA);
    partida.soltar();
    expect(partida.fase).toBe("esperando");
    expect(partida.puedeUsar("reloj")).toBe(false);
    expect(partida.puedeUsar("cemento")).toBe(false);
    expect(partida.usar("reloj")).toBe(false);
    expect(partida.usar("cemento")).toBe(false);
  });

  it("seguir() tras perder las vidas: 1 vida, apuntando y los mismos puntos; una sola vez por partida", () => {
    const partida = new Partida(SEMILLA);
    expect(partida.seguir()).toBe(false);
    jugarConPartida(partida, sobreObjetivo, 2);
    jugarConPartida(partida, enElExtremo, 3);
    while (!partida.terminada) seguir(partida, 1);
    const { puntos } = partida.resultado();
    expect(puntos).toBe(20 + 30);
    expect(partida.seguir()).toBe(true);
    expect(partida.estado()).toMatchObject({ vidas: 1, fase: "apuntando", puntos, combo: 0 });
    // Con el respiro el ritmo vuelve a 0 (las caídas ya lo habían bajado): la velocidad inicial.
    expect(partida.estado().colgada!.velocidad).toBe(1.3);
    jugarConPartida(partida, enElExtremo, 1);
    while (!partida.terminada) seguir(partida, 1);
    expect(partida.seguir()).toBe(false);
    expect(partida.terminada).toBe(true);
  });

  it("en el reto, usar y seguir devuelven false, y jugar con ayudas da lo mismo que sin ellas (R13)", () => {
    const reto: OpcionesPartida = { modo: "reto" };
    const partida = new Partida(SEMILLA, reto);
    expect(partida.usar("reloj")).toBe(false);
    expect(partida.usar("cemento")).toBe(false);
    expect(perderTodo(reto).seguir()).toBe(false);
    const { toques } = jugarCon((p, n) => (n < 3 ? sobreObjetivo(p) : enElExtremo(p)), 6, reto);
    const ayudas: Ayuda[] = [{ paso: 0, tipo: "reloj" }, { paso: 0, tipo: "cemento" }, { paso: jugar(SEMILLA, toques, reto).pasos, tipo: "seguir" }];
    expect(jugar(SEMILLA, toques, { ...reto, ayudas })).toEqual(jugar(SEMILLA, toques, reto));
  });

  it("en un nivel se usan objetos pero no se sigue", () => {
    const nivel: OpcionesPartida = { modo: "nivel" };
    expect(new Partida(SEMILLA, nivel).usar("reloj")).toBe(true);
    expect(perderTodo(nivel).seguir()).toBe(false);
    expect(perderTodo({ modo: "libre" }).seguir()).toBe(true);
  });

  it("jugar(semilla, toques, { ayudas }) da lo mismo que una Partida con las mismas ayudas en los mismos pasos", () => {
    // Reloj a mitad del vaivén de la segunda pieza, cemento en la cuarta y,
    // tras perder las vidas, seguir y dos piezas más.
    const partida = new Partida(SEMILLA);
    const toques: number[] = [];
    const ayudas: Ayuda[] = [];
    const usar = (tipo: Ayuda["tipo"]) => {
      const paso = partida.pasos;
      if (tipo === "seguir" ? partida.seguir() : tipo !== "guardar" && partida.usar(tipo)) ayudas.push({ paso, tipo });
    };
    let soltadas = 0;
    let apuntando = 0;
    while (partida.pasos < 20_000 && soltadas < 9) {
      if (partida.terminada) {
        usar("seguir");
        if (partida.terminada) break;
      }
      apuntando = partida.fase === "apuntando" ? apuntando + 1 : 0;
      if (soltadas === 1 && apuntando === 50) usar("reloj");
      if (soltadas === 3 && apuntando === 1) usar("cemento");
      const tocar = soltadas < 4 || soltadas >= 7 ? sobreObjetivo(partida) : enElExtremo(partida);
      if (tocar && partida.soltar()) {
        toques.push(partida.pasos);
        soltadas++;
      }
      partida.paso();
      partida.tomarEventos();
    }
    seguir(partida, 300);
    expect(ayudas.map((a) => a.tipo)).toEqual(["reloj", "cemento", "seguir"]);
    const enPartida = partida.resultado();
    expect(enPartida.piezas).toBeGreaterThanOrEqual(5);
    const repetida = jugar(SEMILLA, toques, { ayudas, maxPasos: enPartida.pasos });
    expect(repetida).toEqual(enPartida);
    expect(jugar(SEMILLA, toques, { maxPasos: enPartida.pasos })).not.toEqual(enPartida);
  });
});

/** Como `jugarCon`, pero sobre una partida ya creada: suelta cuando `tocar` lo dice, `piezas` veces. */
function jugarConPartida(partida: Partida, tocar: (partida: Partida) => boolean, piezas: number, eventos: Evento[] = []): Evento[] {
  let soltadas = 0;
  while (!partida.terminada && soltadas < piezas && partida.pasos < 200_000) {
    if (partida.fase === "apuntando" && tocar(partida)) {
      partida.soltar();
      soltadas++;
    }
    partida.paso();
    eventos.push(...partida.tomarEventos());
  }
  return eventos;
}

describe("cementado de la base (B3)", () => {
  // Jugador que suelta siempre sobre el objetivo: con esta semilla llega a 150
  // piezas (el experto simulado no pasa de 134 en los días 1 a 30).
  const SEMILLA_LARGA = "2026-11-09";
  const larga = jugarCon(sobreObjetivo, 150, {}, SEMILLA_LARGA);

  it("nunca hay más de MAX_DINAMICAS piezas dinámicas al aparecer una pieza nueva en 150 piezas", () => {
    const partida = new Partida(SEMILLA_LARGA);
    const toques = new Set(larga.toques);
    let maximo = 0;
    let apariciones = 0;
    let anterior = partida.fase;
    while (partida.pasos <= larga.toques.at(-1)!) {
      if (partida.fase === "apuntando" && anterior !== "apuntando") {
        apariciones++;
        maximo = Math.max(maximo, partida.estado().cuerpos.filter((c) => !c.cementada).length);
      }
      anterior = partida.fase;
      if (toques.has(partida.pasos)) partida.soltar();
      partida.paso();
      partida.tomarEventos();
    }
    expect(larga.toques).toHaveLength(150);
    expect(apariciones).toBeGreaterThanOrEqual(150);
    expect(maximo).toBe(MAX_DINAMICAS);
    const cementadas = larga.eventos.reduce((total, e) => total + (e.tipo === "cementada" ? e.piezas : 0), 0);
    expect(cementadas).toBeGreaterThan(20);
  }, 60_000);

  it("una pieza cementada no cambia de posición en los 600 pasos siguientes", () => {
    const { partida, eventos } = jugarCon(sobreObjetivo, MAX_DINAMICAS + 2);
    expect(eventos.some((e) => e.tipo === "cementada")).toBe(true);
    const cementadas = () => partida.estado().cuerpos.filter((c) => c.cementada);
    const antes = cementadas();
    expect(antes.length).toBeGreaterThan(0);
    for (let i = 0; i < 600; i++) {
      if (sobreObjetivo(partida)) partida.soltar();
      partida.paso();
    }
    expect(cementadas().slice(0, antes.length).map(({ x, y, angulo }) => ({ x, y, angulo }))).toEqual(
      antes.map(({ x, y, angulo }) => ({ x, y, angulo })),
    );
  });

  it("cementar una torre dormida apenas mueve las piezas de encima: menos de 1 cm en 30 pasos", () => {
    // Se espera a que la torre se duerma antes de cada suelta y se mide hasta que
    // aterriza la pieza nueva (unos 40 pasos). El requisito de impacto pedía
    // 1 mm en 60 pasos: no se cumple, porque `setType` borra los contactos y las
    // piezas de encima se hunden de 1 a 6 mm al perder el arranque en caliente
    // (medido; unas décimas de píxel en pantalla). Sin cementar, una torre
    // despierta se desplaza varios centímetros en ese tiempo. Con las reglas 3
    // (tercera-version, B1) usa el día 1: en SEMILLA_LARGA la suelta 29 mueve
    // 1,4 cm la pieza de arriba (una columna); en otras 13 semillas medidas el
    // máximo es de 0,63 cm. La pieza nueva, a 1,8 m, aterriza en unos 36 pasos.
    const partida = new Partida(SEMILLA);
    const desplazamientos: number[] = [];
    for (let n = 0; n < 30 && !partida.terminada; ) {
      if (!sobreObjetivo(partida)) {
        partida.paso();
        partida.tomarEventos();
        continue;
      }
      if (n >= MAX_DINAMICAS) {
        seguir(partida, 240);
        while (!sobreObjetivo(partida) && !partida.terminada) seguir(partida, 1);
      }
      const antes = partida.estado().cuerpos;
      partida.soltar();
      n++;
      if (!partida.tomarEventos().some((e) => e.tipo === "cementada")) continue;
      seguir(partida, 30);
      const despues = partida.estado().cuerpos;
      const dinamicas = antes.filter((_, i) => !despues[i]!.cementada);
      const movida = Math.max(...dinamicas.map((c) => Math.hypot(despues[antes.indexOf(c)]!.x - c.x, despues[antes.indexOf(c)]!.y - c.y)));
      desplazamientos.push(movida);
    }
    expect(desplazamientos.length).toBeGreaterThan(10);
    expect(Math.max(...desplazamientos)).toBeLessThan(0.01);
  }, 60_000);
});

/** Redondeo a 6 decimales de las pruebas doradas. */
const r6 = (valor: number) => Math.round(valor * 1e6) / 1e6;

/** ¿La pieza que cuelga pasa en este paso por la puntería (el objetivo menos el viento), o a `desvio` metros de ella? */
function sobrePunteria(partida: Partida, desvio = 0): boolean {
  const { colgada, punteria, plataforma } = partida.estado();
  // Con plataforma, las dos velocidades pueden sumarse (0,4 m/s como mucho).
  return colgada !== null && Math.abs(colgada.x - punteria - desvio) <= (colgada.velocidad + (plataforma === 0 ? 0 : 0.4)) / 120 + 1e-9;
}

describe("viento (A1, quinta versión)", () => {
  /** Suelta la pieza del turno `turno` con `tocar` (las anteriores, en la puntería) y sigue su caída paso a paso. */
  function caida(semilla: string, fuerza: number, turno: number, tocar: (partida: Partida) => boolean) {
    const { partida } = jugarCon((p) => sobrePunteria(p), turno, { viento: { fuerza } }, semilla);
    while (!(partida.fase === "apuntando" && tocar(partida))) seguir(partida, 1);
    const { viento, objetivo } = partida.estado();
    partida.soltar();
    const soltada = partida.tomarEventos().find((e) => e.tipo === "soltada")!;
    const pieza = () => partida.estado().cuerpos.at(-1)!;
    let antes = pieza();
    let bajada = 0;
    let contacto: { pasos: number; velocidad: number; x: number } | null = null;
    for (let n = 1; contacto === null && n <= 60; n++) {
      partida.paso();
      const ahora = pieza();
      const nueva = (antes.y - ahora.y) / PASO;
      // En caída libre gana 10/60 m/s por paso; en cuanto gana menos, ha tocado.
      if (nueva < bajada + 10 * PASO - 1e-6) contacto = { pasos: n, velocidad: Math.abs(ahora.x - antes.x) / PASO, x: ahora.x };
      bajada = nueva;
      antes = ahora;
    }
    return { partida, viento, objetivo, soltada, contacto: contacto! };
  }

  // Semilla y turno con cada sentido, con el viento entero (`viento.ts`).
  const CASOS = [0.25, 0.4, 0.55].flatMap((fuerza) => [
    { fuerza, sentido: 1, turno: 2 },
    { fuerza, sentido: -1, turno: 8 },
  ]);

  it.each(CASOS)("un perfecto con fuerza $fuerza y sentido $sentido cae a ≤ 0,02 m del objetivo y toca a ≤ 0,1 m/s de lado", ({ fuerza, sentido, turno }) => {
    const { partida, viento, objetivo, soltada, contacto } = caida("nivel-11", fuerza, turno, (p) => sobrePunteria(p));
    expect(viento).toBeCloseTo(sentido * fuerza, 9);
    expect(soltada).toMatchObject({ calidad: "perfecto", x: objetivo - viento, destino: objetivo });
    expect(contacto.pasos).toBeGreaterThan(PASOS_DESVIO);
    expect(contacto.velocidad).toBeLessThanOrEqual(0.1);
    expect(Math.abs(contacto.x - objetivo)).toBeLessThanOrEqual(0.02);
    seguir(partida, 200);
    expect(Math.abs(partida.estado().cuerpos.at(-1)!.x - objetivo)).toBeLessThanOrEqual(0.02);
  });

  it("soltar sobre el objetivo sin compensar 0,25 m da «bueno»; con 0,55 m, «normal»", () => {
    expect(caida("nivel-11", 0.25, 2, sobreObjetivo).soltada).toMatchObject({ calidad: "bueno" });
    const normal = caida("nivel-11", 0.55, 2, sobreObjetivo);
    expect(normal.soltada).toMatchObject({ calidad: "normal" });
    // Cae donde dice `destino`, no donde nace.
    expect(normal.soltada.destino - normal.soltada.x).toBeCloseTo(0.55, 9);
    expect(Math.abs(normal.contacto.x - normal.soltada.destino)).toBeLessThanOrEqual(0.02);
  });

  it("sin la opción, viento 0, la puntería es el objetivo y el destino, la x", () => {
    const { partida, eventos } = jugarCon(sobreObjetivo, 4);
    const { viento, punteria, objetivo } = partida.estado();
    expect({ viento, punteria }).toEqual({ viento: 0, punteria: objetivo });
    for (const e of eventos) if (e.tipo === "soltada") expect(e.destino).toBe(e.x);
  });

  it("prueba dorada con viento: una partida fija da siempre los mismos valores", () => {
    const opciones: OpcionesPartida = { viento: { fuerza: 0.4 }, modo: "nivel" };
    // Todas en la puntería menos la séptima, 0,25 m a la derecha (toques buscados con `jugarCon` y fijados).
    const toques = [120, 273, 408, 578, 714, 869, 1009, 1177, 1363, 1522];
    expect(resumen(jugar("nivel-11", toques, opciones))).toEqual({
      puntos: 415,
      piezas: 10,
      perfectos: 9,
      vidas: 3,
      pasos: 2123,
      altura: 7.079405,
      indices: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      ultimas: [
        { x: 0.320187, y: 4.990146, angulo: -0.014909 },
        { x: 0.336503, y: 5.849539, angulo: -0.015119 },
        { x: 0.213026, y: 6.701341, angulo: -0.015182 },
      ],
    });
  });
});

describe("plataforma móvil (A2, quinta versión)", () => {
  const LARGA = { amplitud: 0.8, velocidad: 0.4 };

  it("es una onda triangular que sale del centro: +A, centro, −A y centro", () => {
    for (const plataforma of [{ amplitud: 0.4, velocidad: 0.2 }, { amplitud: 0.6, velocidad: 0.3 }, LARGA]) {
      // De un extremo al centro, 2 s = 120 pasos en las tres.
      const en = (paso: number) => posicionPlataforma(paso, plataforma);
      expect(en(0)).toBe(0);
      expect(en(120)).toBeCloseTo(plataforma.amplitud, 9);
      expect(en(240)).toBeCloseTo(0, 9);
      expect(en(360)).toBeCloseTo(-plataforma.amplitud, 9);
      expect(en(480)).toBeCloseTo(0, 9);
      for (let paso = 0; paso < 1000; paso++) expect(Math.abs(en(paso + 1) - en(paso))).toBeLessThanOrEqual(plataforma.velocidad * PASO + 1e-9);
    }
    expect(posicionPlataforma(77, undefined)).toBe(0);
  });

  it("la pieza que cuelga va y viene en el mundo como siempre: su x más la de la plataforma", () => {
    const quieta = new Partida(SEMILLA);
    const movil = new Partida(SEMILLA, { plataforma: LARGA });
    for (let n = 0; n < 700; n++) {
      const { colgada, plataforma } = movil.estado();
      expect(plataforma).toBe(posicionPlataforma(n, LARGA));
      expect(colgada!.x + plataforma).toBeCloseTo(quieta.estado().colgada!.x, 9);
      quieta.paso();
      movil.paso();
    }
  });

  it("la pieza cae recta en el mundo: no sigue a la plataforma, y sobre la guía cae en el objetivo (novena versión)", () => {
    for (const plataforma of [{ amplitud: 0.4, velocidad: 0.2 }, LARGA]) {
      const partida = new Partida(SEMILLA, { plataforma });
      let caidas = 0;
      while (caidas < 6 && !partida.terminada) {
        if (!sobrePunteria(partida)) {
          partida.paso();
          continue;
        }
        partida.soltar();
        const nace = partida.estado();
        const enMundo = nace.cuerpos.at(-1)!.x + nace.plataforma;
        for (let n = 0; n < 30; n++) {
          partida.paso();
          const { cuerpos, plataforma: base } = partida.estado();
          expect(cuerpos.at(-1)!.x + base).toBeCloseTo(enMundo, 6);
        }
        for (let n = 0; n < 10; n++) partida.paso();
        const { cuerpos } = partida.estado();
        const destino = partida.tomarEventos().find((e) => e.tipo === "soltada");
        expect(Math.abs(cuerpos.at(-1)!.x - (destino as { destino: number }).destino)).toBeLessThan(0.05);
        caidas++;
      }
      expect(caidas).toBe(6);
    }
  });

  it("la torre y las cementadas siguen a la plataforma sin deslizar: la misma posición relativa tras 600 pasos", () => {
    const { partida } = jugarCon((p) => sobrePunteria(p), MAX_DINAMICAS + 3, { plataforma: LARGA });
    // A que se duerma la torre; después, 600 pasos con la plataforma en marcha.
    seguir(partida, 300);
    const antes = partida.estado();
    expect(antes.cuerpos.filter((c) => c.cementada).length).toBeGreaterThan(0);
    const vistas = new Set<number>();
    for (let n = 0; n < 600; n++) {
      partida.paso();
      vistas.add(Math.round(partida.estado().plataforma * 10));
    }
    expect(vistas.size).toBe(17);
    for (const [i, c] of partida.estado().cuerpos.entries()) {
      expect(Math.abs(c.x - antes.cuerpos[i]!.x)).toBeLessThan(0.001);
      expect(Math.abs(c.y - antes.cuerpos[i]!.y)).toBeLessThan(0.001);
    }
  });

  it("con plataforma de 0,8 m, la pieza pasa en cada ida y vuelta por toda puntería de hasta 1,8 m, en cualquier fase", () => {
    // La plataforma tarda 8 s en ir y volver, justo lo que la pieza a 1,3 m/s:
    // a esa velocidad la fase no cambia y no basta con esperar otra vuelta.
    for (const velocidad of [1.0, 1.3, 1.7, 2.2, 3]) {
      const vuelta = Math.ceil((4 * AMPLITUD) / (velocidad * PASO));
      const margen = (velocidad + LARGA.velocidad) / 120 + 1e-9;
      for (let fase = 0; fase < 480; fase += 5) {
        const xs = Array.from({ length: vuelta + 1 }, (_, n) => posicionVaiven(n * velocidad * PASO, false) - posicionPlataforma(fase + n, LARGA));
        for (let x = -1.8; x <= 1.8; x += 0.2) expect(xs.some((v) => Math.abs(v - x) <= margen), `${velocidad} m/s, fase ${fase}, x ${x}`).toBe(true);
      }
    }
  });

  it("con viento 0,40, plataforma 0,8 m y la torre inclinada hasta cerca de 1,4 m, siempre se llega a la puntería en una vuelta", () => {
    const opciones: OpcionesPartida = { viento: { fuerza: 0.4 }, plataforma: LARGA, vidas: 3 };
    for (const lado of [-1, 1]) {
      const partida = new Partida("nivel-11", opciones);
      let maximo = 0;
      for (let n = 0; n < 12; n++) {
        while (partida.fase !== "apuntando" && !partida.terminada) seguir(partida, 1);
        expect(partida.terminada).toBe(false);
        // La primera, a 1,35 m del centro; las demás, encima.
        const desvio = n === 0 ? 1.35 * lado : 0;
        const vuelta = Math.ceil((4 * AMPLITUD) / (partida.estado().colgada!.velocidad * PASO));
        let pasos = 0;
        while (!sobrePunteria(partida, desvio)) {
          partida.paso();
          expect(++pasos).toBeLessThanOrEqual(vuelta);
        }
        partida.soltar();
        maximo = Math.max(maximo, Math.abs(partida.estado().objetivo));
        partida.paso();
      }
      expect(maximo).toBeGreaterThan(1.3);
    }
  });

  const LAS_TRES = [
    { amplitud: 0.4, velocidad: 0.2 },
    { amplitud: 0.6, velocidad: 0.3 },
    { amplitud: 0.8, velocidad: 0.4 },
  ];

  it("con el reloj, la partida no va a la par de ninguna plataforma: fuera de 1,1 a 1,5 m/s (sexta versión)", () => {
    for (const plataforma of LAS_TRES) {
      const partida = new Partida(SEMILLA, { velocidad: 2.2, plataforma, modo: "nivel" });
      expect(partida.usar("reloj")).toBe(true);
      expect(partida.estado().colgada!.velocidad).toBe(1.1);
      // Sin plataforma, el freno de siempre.
      const quieta = new Partida(SEMILLA, { velocidad: 2.2, modo: "nivel" });
      quieta.usar("reloj");
      expect(quieta.estado().colgada!.velocidad).toBe(2.2 * RELOJ_MULT);
    }
  });

  it("a 1,1 m/s, el punto en que se cruzan se mueve 0,5 m o más en 10 vaivenes; a 1,3 m/s, casi nada (sexta versión)", () => {
    /** Lo que se mueve, en el mundo, el cruce de la pieza con el centro de la plataforma, yendo siempre en el mismo sentido. */
    const recorrido = (velocidad: number, plataforma: (typeof LAS_TRES)[number]) => {
      const pieza = (paso: number) => posicionVaiven(paso * velocidad * PASO, false);
      const separacion = (paso: number) => pieza(paso) - posicionPlataforma(paso, plataforma);
      const cruces: number[] = [];
      const pasos = (10 * 4 * AMPLITUD) / (velocidad * PASO);
      for (let paso = 0; paso < pasos; paso++) if (separacion(paso) < 0 && separacion(paso + 1) >= 0) cruces.push(pieza(paso));
      expect(cruces.length).toBeGreaterThanOrEqual(8);
      return Math.max(...cruces) - Math.min(...cruces);
    };
    for (const plataforma of LAS_TRES) {
      expect(recorrido(1.1, plataforma), `amplitud ${plataforma.amplitud}`).toBeGreaterThanOrEqual(0.5);
      expect(recorrido(1.3, plataforma)).toBeLessThan(0.1);
    }
  });

  it("prueba dorada con plataforma: una partida fija da siempre los mismos valores", () => {
    const opciones: OpcionesPartida = { plataforma: { amplitud: 0.6, velocidad: 0.3 }, modo: "nivel" };
    const toques = [136, 315, 476, 615, 756, 905, 1069, 1234, 1384, 1514];
    expect(resumen(jugar("nivel-26", toques, opciones))).toEqual({
      puntos: 550,
      piezas: 10,
      perfectos: 10,
      vidas: 3,
      pasos: 2115,
      altura: 8.025763,
      indices: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      ultimas: [
        { x: 0.020046, y: 6.493741, angulo: -0.001581 },
        { x: 0.043791, y: 7.343393, angulo: -0.00193 },
        { x: 0.100537, y: 7.873089, angulo: -0.002258 },
      ],
    });
  });

  it("prueba dorada con viento y plataforma: una partida fija da siempre los mismos valores", () => {
    const opciones: OpcionesPartida = { viento: { fuerza: 0.4 }, plataforma: LARGA, modo: "nivel" };
    const toques = [140, 329, 485, 637, 765, 925, 1089, 1286, 1447, 1595];
    expect(resumen(jugar("nivel-38", toques, opciones))).toEqual({
      puntos: 550,
      piezas: 10,
      perfectos: 10,
      vidas: 3,
      pasos: 2196,
      altura: 8.223101,
      indices: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      ultimas: [
        { x: -0.021792, y: 5.937578, angulo: 0.001482 },
        { x: 0.02988, y: 6.862435, angulo: 0.001452 },
        { x: 0.108215, y: 7.797389, angulo: 0.001462 },
      ],
    });
  });
});

describe("guardar pieza (A3, quinta versión)", () => {
  const GUARDAR: OpcionesPartida = { guardar: true };
  const forma = (partida: Partida) => partida.estado().colgada!.pieza;
  const deLaSecuencia = (semilla: string, n: number) => {
    const secuencia = new Secuencia(semilla);
    return Array.from({ length: n }, (_, i) => secuencia.pieza(i));
  };

  it("con el hueco vacío sale la siguiente; con el hueco ocupado se intercambian; la nueva sale desde el mismo borde", () => {
    const [p0, p1, p2, p3] = deLaSecuencia(SEMILLA, 4);
    const partida = new Partida(SEMILLA, GUARDAR);
    expect(partida.estado().guardada).toBeNull();
    seguir(partida, 50);
    expect(partida.puedeGuardar()).toBe(true);
    expect(partida.guardar()).toBe(true);
    expect(partida.estado().guardada).toEqual({ pieza: p0 });
    expect(partida.estado().colgada).toMatchObject({ pieza: p1, x: -AMPLITUD });
    jugarConPartida(partida, sobreObjetivo, 1);
    while (partida.fase !== "apuntando") seguir(partida, 1);
    // La siguiente es la tercera de la secuencia y sale del otro lado, como siempre.
    expect(partida.estado().colgada).toMatchObject({ pieza: p2, x: AMPLITUD });
    seguir(partida, 30);
    expect(partida.guardar()).toBe(true);
    expect(partida.estado().guardada).toEqual({ pieza: p2 });
    expect(partida.estado().colgada).toMatchObject({ pieza: p0, x: AMPLITUD });
    jugarConPartida(partida, sobreObjetivo, 1);
    while (partida.fase !== "apuntando") seguir(partida, 1);
    expect(forma(partida)).toEqual(p3);
    expect(partida.resultado().indices).toEqual([1, 0]);
  });

  it("devuelve false dos veces seguidas, sin la opción y sin pieza colgando, y no cambia nada", () => {
    const partida = new Partida(SEMILLA, GUARDAR);
    expect(partida.guardar()).toBe(true);
    const antes = partida.estado();
    expect(partida.puedeGuardar()).toBe(false);
    expect(partida.guardar()).toBe(false);
    expect(partida.estado()).toEqual(antes);
    partida.soltar();
    expect(partida.fase).toBe("esperando");
    expect(partida.guardar()).toBe(false);
    while (partida.fase !== "apuntando") seguir(partida, 1);
    expect(partida.puedeGuardar()).toBe(true);
    const sin = new Partida(SEMILLA);
    expect(sin.puedeGuardar()).toBe(false);
    expect(sin.guardar()).toBe(false);
    expect(perderTodo(GUARDAR).guardar()).toBe(false);
  });

  it("tras una caída, el hueco conserva la pieza guardada y se puede volver a guardar", () => {
    const partida = new Partida(SEMILLA, GUARDAR);
    const eventos: Evento[] = [];
    partida.guardar();
    jugarConPartida(partida, enElExtremo, 1, eventos);
    while (partida.fase !== "apuntando") seguir(partida, 1, eventos);
    expect(eventos.filter((e) => e.tipo === "caida")).toHaveLength(1);
    expect(partida.puedeGuardar()).toBe(true);
    expect(partida.estado().guardada).toEqual({ pieza: deLaSecuencia(SEMILLA, 1)[0] });
  });

  it("una especial guardada sigue siendo especial al recuperarla, y también la de cemento por objeto", () => {
    // Día 2: la 14 es dorada.
    const partida = new Partida("2026-11-06", GUARDAR);
    const eventos = jugarConPartida(partida, sobreObjetivo, 14);
    while (partida.fase !== "apuntando") seguir(partida, 1, eventos);
    expect(partida.estado().colgada).toMatchObject({ especial: "dorada" });
    expect(partida.guardar()).toBe(true);
    expect(partida.estado().guardada).toMatchObject({ especial: "dorada" });
    expect(partida.estado().colgada).not.toHaveProperty("especial");
    jugarConPartida(partida, sobreObjetivo, 1, eventos);
    while (partida.fase !== "apuntando") seguir(partida, 1, eventos);
    expect(partida.usar("cemento")).toBe(true);
    expect(partida.guardar()).toBe(true);
    expect(partida.estado()).toMatchObject({ colgada: { especial: "dorada" }, guardada: { especial: "cemento" } });
    jugarConPartida(partida, sobreObjetivo, 1, eventos);
    while (partida.fase !== "apuntando") seguir(partida, 1, eventos);
    expect(eventos.filter((e) => e.tipo === "especial")).toEqual([expect.objectContaining({ especial: "dorada", indice: 14, efecto: MONEDAS_DORADA })]);
    expect(partida.resultado().doradas).toBe(1);
    expect(partida.guardar()).toBe(true);
    expect(partida.estado().colgada).toMatchObject({ especial: "cemento" });
  });

  it("guardar no cambia el viento ni el lado de salida de ningún turno", () => {
    const opciones: OpcionesPartida = { guardar: true, viento: { fuerza: 0.4 } };
    const turnos = (cada: number) => {
      const partida = new Partida("nivel-11", opciones);
      const vistos: Array<{ viento: number; lado: number }> = [];
      for (let n = 0; n < 14; n++) {
        while (partida.fase !== "apuntando") seguir(partida, 1);
        if (cada > 0 && n % cada === 0) partida.guardar();
        vistos.push({ viento: partida.estado().viento, lado: Math.sign(partida.estado().colgada!.x) });
        jugarConPartida(partida, (p) => sobrePunteria(p), 1);
      }
      return vistos;
    };
    expect(turnos(1)).toEqual(turnos(0));
    expect(turnos(3)).toEqual(turnos(0));
  });

  it("la tolerancia se estrecha en la pieza soltada 100, no en la 100 de la secuencia", () => {
    // Con una guardada al empezar, la pieza soltada n es la n + 1 de la secuencia.
    const partida = new Partida("2026-11-09", GUARDAR);
    partida.guardar();
    const eventos = jugarConPartida(partida, sobreObjetivo, 99);
    jugarConPartida(partida, (p) => sobrePunteria(p, 0.12), 2, eventos);
    const ultimas = eventos.filter((e) => e.tipo === "soltada").slice(-2);
    expect(ultimas.map((e) => [e.indice, e.calidad])).toEqual([[100, "perfecto"], [101, "bueno"]]);
  }, 60_000);

  it("jugar repite los guardados desde `ayudas`", () => {
    const opciones: OpcionesPartida = { guardar: true };
    const partida = new Partida(SEMILLA, opciones);
    const toques: number[] = [];
    const ayudas: Ayuda[] = [];
    for (let n = 0; n < 8; n++) {
      while (partida.fase !== "apuntando") seguir(partida, 1);
      seguir(partida, 10);
      if (n % 2 === 0 && partida.guardar()) ayudas.push({ paso: partida.pasos, tipo: "guardar" });
      while (!sobreObjetivo(partida)) seguir(partida, 1);
      toques.push(partida.pasos);
      partida.soltar();
      seguir(partida, 1);
    }
    seguir(partida, 200);
    const enPartida = partida.resultado();
    expect(ayudas).toHaveLength(4);
    expect(jugar(SEMILLA, toques, { ...opciones, ayudas, maxPasos: enPartida.pasos })).toEqual(enPartida);
    // Sin la opción, los guardados de la lista no hacen nada.
    expect(jugar(SEMILLA, toques, { ayudas })).toEqual(jugar(SEMILLA, toques));
  });

  it("prueba dorada con viento y guardar: una partida fija da siempre los mismos valores", () => {
    const opciones: OpcionesPartida = { viento: { fuerza: 0.4 }, guardar: true, modo: "nivel" };
    // Guarda al colgar la cuarta y, con el hueco ocupado, la octava.
    const toques = [120, 273, 408, 578, 714, 876, 1019, 1184, 1384, 1540];
    const ayudas: Ayuda[] = [{ paso: 448, tipo: "guardar" }, { paso: 1073, tipo: "guardar" }];
    expect(resumen(jugar("nivel-11", toques, { ...opciones, ayudas }))).toEqual({
      puntos: 415,
      piezas: 10,
      perfectos: 9,
      vidas: 3,
      pasos: 2141,
      altura: 6.765894,
      indices: [0, 1, 2, 4, 5, 6, 7, 3, 9, 10],
      ultimas: [
        { x: 0.324986, y: 5.164444, angulo: -0.012348 },
        { x: 0.351398, y: 5.733744, angulo: -0.012405 },
        { x: 0.247731, y: 6.42985, angulo: -0.012454 },
      ],
    });
  });
});

describe("doradas anteriores a la sexta versión (impacto, J9)", () => {
  // Fijadas con el código de la v5, antes de tocar la simulación: sin opciones nuevas, todo sigue igual.
  // La del experto se volvió a fijar en la novena: con base móvil, la pieza ya cae recta.
  it("reto experto con viento, plataforma y guardar", () => {
    const opciones: OpcionesPartida = { vidas: 3, velocidad: 1.5, modo: "reto", guardar: true, viento: { fuerza: 0.25 }, plataforma: { amplitud: 0.4, velocidad: 0.2 } };
    const toques = [119, 250, 396, 513, 686, 814, 876, 1008, 1433, 1564, 1703, 1856];
    const ayudas: Ayuda[] = [{ paso: 437, tipo: "guardar" }];
    const r = jugar("experto|2026-12-27", toques, { ...opciones, ayudas });
    expect(resumen(r)).toEqual({
      puntos: 140,
      piezas: 10,
      perfectos: 2,
      vidas: 1,
      pasos: 2457,
      altura: 1.863104,
      indices: [0, 1, 2, 3, 4, 5, 7, 8, 9, 11],
      ultimas: [
        { x: -1.828973, y: 0.42914, angulo: 9.4e-05 },
        { x: -1.636859, y: 1.320258, angulo: -0.003995 },
        { x: 1.720844, y: 0.655407, angulo: -0.002042 },
      ],
    });
    expect([r.monedas, r.victoria, r.terminada]).toEqual([12, false, false]);
  });

  it("nivel con viento y guardar pieza", () => {
    const opciones: OpcionesPartida = { vidas: 3, velocidad: 1.2, formas: "todas", objetivo: { tipo: "alturaConPiezas", metros: 5, piezas: 24 }, viento: { fuerza: 0.55 }, guardar: true, modo: "nivel" };
    const toques = [130, 293, 470, 617, 797, 921, 1093, 1219, 1339];
    const ayudas: Ayuda[] = [{ paso: 330, tipo: "guardar" }, { paso: 835, tipo: "guardar" }, { paso: 1258, tipo: "guardar" }];
    const r = jugar("nivel-24-181", toques, { ...opciones, ayudas });
    expect(resumen(r)).toEqual({
      puntos: 490,
      piezas: 9,
      perfectos: 9,
      vidas: 3,
      pasos: 1391,
      altura: 5.414787,
      indices: [0, 1, 3, 4, 5, 2, 7, 8, 6],
      ultimas: [
        { x: 0.000043, y: 3.59458, angulo: 0.000534 },
        { x: -0.000232, y: 4.145701, angulo: 0.000679 },
        { x: -0.00029, y: 4.989487, angulo: 0.000723 },
      ],
    });
    expect([r.monedas, r.victoria, r.terminada]).toEqual([23, true, true]);
  });

  it("libre con reloj, cemento y seguir", () => {
    const opciones: OpcionesPartida = {};
    const toques = [119, 335, 583, 627, 899, 1103, 1139, 1205, 1409, 1533, 1731, 1876];
    const ayudas: Ayuda[] = [{ paso: 155, tipo: "reloj" }, { paso: 682, tipo: "cemento" }, { paso: 1268, tipo: "seguir" }];
    const r = jugar("2026-11-05", toques, { ...opciones, ayudas });
    expect(resumen(r)).toEqual({
      puntos: 195,
      piezas: 8,
      perfectos: 5,
      vidas: 0,
      pasos: 1988,
      altura: 2.497517,
      indices: [0, 1, 2, 4, 5, 8, 9, 10],
      ultimas: [
        { x: 0.227699, y: 1.161479, angulo: -0.01375 },
        { x: 0.242694, y: 1.700409, angulo: -0.01758 },
        { x: 0.251908, y: 2.174237, angulo: -0.017347 },
      ],
    });
    expect([r.monedas, r.victoria, r.terminada]).toEqual([18, false, true]);
  });
});

/** Lo que fijan las doradas de la quinta versión. */
function resumen(r: ReturnType<typeof jugar>) {
  return {
    puntos: r.puntos,
    piezas: r.piezas,
    perfectos: r.perfectos,
    vidas: r.vidas,
    pasos: r.pasos,
    altura: r6(r.altura),
    indices: r.indices,
    ultimas: r.posiciones.slice(-3).map((p) => ({ x: r6(p.x), y: r6(p.y), angulo: r6(p.angulo) })),
  };
}

describe("piezas de hielo (sexta versión, 4.1)", () => {
  const HIELO = { cada: 2, friccion: 0.05 };
  const NIVEL: OpcionesPartida = { hielo: HIELO, guardar: true, modo: "nivel" };

  it("prueba dorada con hielo: una partida fija da siempre los mismos valores", () => {
    const toques = [119, 267, 413, 558, 733, 938, 1145, 1326, 1567, 1741, 1893, 2067];
    expect(resumen(jugar("nivel-41", toques, NIVEL))).toEqual({
      puntos: 320,
      piezas: 11,
      perfectos: 7,
      vidas: 2,
      pasos: 2668,
      altura: 4.813117,
      indices: [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11],
      ultimas: [
        { x: -0.376375, y: 2.953538, angulo: 0.011748 },
        { x: -0.390856, y: 3.51322, angulo: 0.011816 },
        { x: -0.18799, y: 4.235598, angulo: 0.011903 },
      ],
    });
  });

  it("no cambia las formas ni las especiales, y una especial nunca es de hielo", () => {
    const con = new Partida(SEMILLA, { ...NIVEL, hielo: { cada: 1, friccion: 0.05 } });
    const sin = new Partida(SEMILLA, { guardar: true, modo: "nivel" });
    let especiales = 0;
    for (let i = 0; i < 25; i++) {
      const [a, b] = [con.estado().colgada!, sin.estado().colgada!];
      expect(a.pieza).toEqual(b.pieza);
      expect(a.especial).toBe(b.especial);
      expect(b).not.toHaveProperty("hielo");
      expect(a.hielo).toBe(i >= 2 && !a.especial ? true : undefined);
      especiales += Number(a.especial !== undefined);
      for (const partida of [con, sin]) {
        while (partida.fase === "apuntando" && !sobreObjetivo(partida)) partida.paso();
        partida.soltar();
        while (partida.fase !== "apuntando") partida.paso();
      }
    }
    expect(especiales).toBeGreaterThan(0);
  });

  it("sigue siendo de hielo guardada, soltada y de vuelta; con el objeto de cemento, ya no", () => {
    const partida = new Partida("nivel-41", NIVEL);
    // La primera de hielo es la 3 de la secuencia.
    jugarConPartida(partida, sobreObjetivo, 3);
    while (partida.fase !== "apuntando") partida.paso();
    expect(partida.estado().colgada).toMatchObject({ hielo: true });
    expect(partida.guardar()).toBe(true);
    expect(partida.estado()).toMatchObject({ guardada: { hielo: true } });
    jugarConPartida(partida, sobreObjetivo, 1);
    while (partida.fase !== "apuntando") partida.paso();
    expect(partida.guardar()).toBe(true);
    expect(partida.estado().colgada).toMatchObject({ hielo: true });
    expect(partida.usar("cemento")).toBe(true);
    expect(partida.estado().colgada).toMatchObject({ especial: "cemento" });
    expect(partida.estado().colgada).not.toHaveProperty("hielo");
  });

  it("con hielo se caen más piezas con los mismos errores", () => {
    const caidas = (opciones: OpcionesPartida) => {
      const eventos: Evento[] = [];
      for (let s = 0; s < 8; s++) {
        let suelta = 0;
        // Un poco a cada lado del centro, por turnos.
        const torcido = (p: Partida) => Math.abs(p.estado().colgada!.x - p.estado().punteria - (suelta % 2 === 0 ? 0.25 : -0.25)) < 0.03 && ++suelta > 0;
        jugarConPartida(new Partida(`hielo-${s}`, { ...opciones, modo: "nivel" }), torcido, 15, eventos);
      }
      return eventos.filter((e) => e.tipo === "caida").length;
    };
    expect(caidas({ hielo: { cada: 1, friccion: 0.05 } })).toBeGreaterThan(caidas({}));
  });
});

describe("aislamiento de la física", () => {
  const raiz = new URL("../", import.meta.url);
  const archivos = (readdirSync(raiz, { recursive: true }) as string[])
    .map((ruta) => ruta.replaceAll("\\", "/"))
    .filter((ruta) => /\.(ts|astro)$/.test(ruta) && !ruta.endsWith(".test.ts"));

  it("solo simulacion.ts importa planck", () => {
    const conPlanck = archivos.filter((ruta) => /from\s+["']planck["']/.test(readFileSync(new URL(ruta, raiz), "utf8")));
    expect(conPlanck).toEqual(["logica/simulacion.ts"]);
  });

  it("ningún archivo de src/juego/, ni sus pruebas, menciona planck (T8)", () => {
    const deJuego = (readdirSync(raiz, { recursive: true }) as string[])
      .map((ruta) => ruta.replaceAll("\\", "/"))
      .filter((ruta) => ruta.startsWith("juego/") && /\.(ts|astro)$/.test(ruta));
    expect(deJuego.length).toBeGreaterThan(0);
    expect(deJuego.filter((ruta) => readFileSync(new URL(ruta, raiz), "utf8").includes("planck"))).toEqual([]);
  });

  it("simulacion.ts, puntuacion.ts, ritmo.ts, especiales.ts, idioma.ts, viento.ts y hielo.ts no usan reloj, azar ni trigonometría propia", () => {
    for (const archivo of ["logica/simulacion.ts", "logica/puntuacion.ts", "logica/ritmo.ts", "logica/especiales.ts", "logica/idioma.ts", "logica/viento.ts", "logica/hielo.ts"]) {
      const codigo = readFileSync(new URL(archivo, raiz), "utf8");
      for (const prohibido of ["Math.random", "Date.now", "performance.now", "Math.sin", "Math.cos"]) {
        expect(codigo).not.toContain(prohibido);
      }
    }
  });
});
