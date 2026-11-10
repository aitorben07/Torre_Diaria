// Revisión de las tres especiales con caídas, movimiento y objetos (C19), y
// el cemento al apoyarse (C17), con las reglas 4. Cada caso juega toques
// buscados con jugadores simulados y fijados; si cambian la física o las
// reglas, hay que volver a buscarlos.
import { World } from "planck";
import { describe, expect, it } from "vitest";
import { especialDe, MONEDAS_DORADA } from "./especiales.ts";
import { crearGenerador, fechaDeDia } from "./semilla.ts";
import { AMPLITUD, ESPERA_MAX, Partida, REGLAS, type Evento, type OpcionesPartida } from "./simulacion.ts";

/** ¿La pieza que cuelga pasa en este paso a `desvio` m del objetivo (lo más cerca posible)? */
function cerca(partida: Partida, desvio = 0): boolean {
  const { colgada, objetivo } = partida.estado();
  return colgada !== null && Math.abs(colgada.x - (objetivo + desvio)) <= colgada.velocidad / 120 + 1e-9;
}

function enElExtremo(partida: Partida): boolean {
  const { colgada } = partida.estado();
  return colgada !== null && Math.abs(Math.abs(colgada.x) - AMPLITUD) < 1e-9;
}

type Jugada = { partida: Partida; eventos: Evento[]; toques: number[] };

/** Juega soltando cuando `tocar` lo dice, hasta `piezas` soltadas, y sigue `despues` pasos. `cadaPaso` mira el estado tras cada paso. */
function jugarCon(
  semilla: string,
  tocar: (partida: Partida, soltadas: number) => boolean,
  piezas: number,
  { opciones = {}, despues = 0, partida = new Partida(semilla, opciones), cadaPaso }: { opciones?: OpcionesPartida; despues?: number; partida?: Partida; cadaPaso?: (partida: Partida, eventos: Evento[]) => void } = {},
): Jugada {
  const toques: number[] = [];
  const eventos: Evento[] = [];
  const avanzar = () => {
    partida.paso();
    const nuevos = partida.tomarEventos();
    eventos.push(...nuevos);
    cadaPaso?.(partida, nuevos);
  };
  while (!partida.terminada && toques.length < piezas && partida.pasos < 200_000) {
    if (partida.fase === "apuntando" && tocar(partida, toques.length)) {
      toques.push(partida.pasos);
      partida.soltar();
    }
    avanzar();
  }
  for (let i = 0; i < despues && !partida.terminada; i++) avanzar();
  return { partida, eventos, toques };
}

/** Juega `toques` fijados y sigue `despues` pasos tras el último. */
function reproducir(semilla: string, toques: readonly number[], despues: number, opciones: OpcionesPartida = {}): Jugada {
  const pendientes = new Set(toques);
  return jugarCon(semilla, (p) => pendientes.has(p.pasos), toques.length, { opciones, despues });
}

const especialesDe = (eventos: Evento[], especial?: string) =>
  eventos.filter((e): e is Extract<Evento, { tipo: "especial" }> => e.tipo === "especial" && (!especial || e.especial === especial));

// Día 2: dorada en la 14. Día 9: dorada en la 12, pegajosas en la 17 y la 20 y cemento en la 24.
const DIA_DORADA = "2026-11-06";
const DIA_TRES = "2026-11-13";
const TOQUES_TRES = [
  120, 273, 426, 578, 731, 875, 1017, 1161, 1296, 1444, 1577, 1725, 1873, 2003, 2131, 2266, 2409, 2533, 2655, 2776, 2895, 3031, 3159, 3294,
  3428, 3543,
];

describe("las tres especiales cuando caen antes de colocarse (C19)", () => {
  it.each([
    ["dorada", DIA_DORADA, 14],
    ["pegajosa", DIA_TRES, 17],
    ["cemento", DIA_TRES, 24],
  ] as const)("%s: sin efecto, y el episodio cuesta una sola vida", (especial, semilla, indice) => {
    expect(especialDe(semilla, indice)).toBe(especial);
    const { partida, eventos } = jugarCon(semilla, (p, n) => (n < indice ? cerca(p) : enElExtremo(p)), indice + 1, { despues: 600 });
    expect(eventos.filter((e) => e.tipo === "caida")).toEqual([expect.objectContaining({ vidas: 2 })]);
    expect(especialesDe(eventos, especial).filter((e) => e.indice === indice)).toEqual([]);
    expect(partida.estado().cuerpos.some((c) => c.especial === especial)).toBe(false);
    if (especial === "pegajosa") expect(partida.uniones).toBe(0);
  });
});

describe("colocadas y retiradas después en una caída (C19)", () => {
  it("dorada: conserva los puntos y las monedas ganados", () => {
    // La dorada a 0,3 m y la 15 a 0,3 m más allá: tira la dorada y cae con ella (buscados y fijados).
    const toques = [120, 273, 428, 581, 734, 881, 1023, 1167, 1302, 1442, 1583, 1715, 1853, 1992, 2140, 2246];
    let alActuar: { puntos: number; monedas: number } | null = null;
    const pendientes = new Set(toques);
    const { partida, eventos } = jugarCon(DIA_DORADA, (p) => pendientes.has(p.pasos), toques.length, {
      despues: 400,
      cadaPaso: (p, nuevos) => {
        if (especialesDe(nuevos, "dorada").length > 0) alActuar = { puntos: p.resultado().puntos, monedas: p.resultado().monedas };
      },
    });
    expect(especialesDe(eventos, "dorada")).toEqual([expect.objectContaining({ indice: 14, efecto: MONEDAS_DORADA })]);
    expect(eventos.filter((e) => e.tipo === "caida")).toEqual([expect.objectContaining({ perdidas: 2 })]);
    expect(partida.estado().cuerpos.some((c) => c.especial === "dorada")).toBe(false);
    const final = partida.resultado();
    expect(final.doradas).toBe(1);
    expect(final.puntos).toBeGreaterThanOrEqual(alActuar!.puntos);
    expect(final.monedas).toBeGreaterThanOrEqual(alActuar!.monedas);
  });

  it("pegajosa: al retirarla desaparece su unión, sin excepciones", () => {
    // Día 12: pegajosa en la 18 a 0,35 m y la 19 a 0,1 m más allá (buscados y fijados).
    const toques = [120, 273, 426, 579, 732, 880, 1026, 1170, 1318, 1460, 1593, 1741, 1872, 2000, 2128, 2255, 2381, 2503, 2647, 2809];
    const { partida, eventos } = reproducir("2026-11-16", toques, 400);
    expect(especialesDe(eventos, "pegajosa")).toEqual([expect.objectContaining({ indice: 18, efecto: 1 })]);
    expect(eventos.filter((e) => e.tipo === "caida")).toEqual([expect.objectContaining({ perdidas: 3 })]);
    expect(partida.uniones).toBe(0);
  });

  it("pegajosa: con dos uniones, retirar las piezas de una deja la otra", () => {
    // Día 9 con las dos pegajosas (17 y 20) unidas y, tras la 26, tres piezas en el extremo que caen solas.
    const { partida } = jugarCon(DIA_TRES, (p, n) => (n < 26 ? cerca(p) : enElExtremo(p)), 27, { despues: 600 });
    expect(partida.estado().cuerpos.filter((c) => c.especial === "pegajosa")).toHaveLength(2);
    expect(partida.uniones).toBe(2);
  });

  it("cemento: la piedra no se retira ni se mueve", () => {
    const { partida } = reproducir(DIA_TRES, TOQUES_TRES, 200);
    const antes = partida.estado().cuerpos.filter((c) => c.cementada);
    expect(antes.some((c) => c.especial === "cemento")).toBe(true);
    const eventos = jugarCon(DIA_TRES, enElExtremo, 1, { partida, despues: 600 }).eventos;
    expect(eventos.filter((e) => e.tipo === "caida")).toHaveLength(1);
    const despues = partida.estado().cuerpos.filter((c) => c.cementada);
    expect(despues.slice(0, antes.length).map(({ x, y, angulo }) => ({ x, y, angulo }))).toEqual(antes.map(({ x, y, angulo }) => ({ x, y, angulo })));
  });
});

describe("la torre se mueve tras colocarla (C19)", () => {
  it("pegajosa: la distancia a la pieza unida varía menos de 1 cm en 300 pasos; cemento: la piedra no se mueve", () => {
    const distancias: number[] = [];
    let piedra: Map<object, { x: number; y: number; angulo: number }> | null = null;
    let piedraMax = 0;
    let pegada: number | null = null;
    jugarCon(DIA_TRES, (p) => cerca(p), 30, {
      despues: 300,
      cadaPaso: (p, nuevos) => {
        const estado = p.estado();
        if (pegada === null && especialesDe(nuevos, "pegajosa").some((e) => e.indice === 17)) pegada = p.pasos;
        if (pegada !== null && p.pasos - pegada <= 300) {
          const [apoyo, pegajosa] = estado.cuerpos.slice(16, 18);
          distancias.push(Math.hypot(pegajosa!.x - apoyo!.x, pegajosa!.y - apoyo!.y));
        }
        if (!piedra && especialesDe(nuevos, "cemento").length > 0) piedra = new Map(estado.cuerpos.filter((c) => c.cementada).map((c) => [c.pieza, c]));
        if (piedra) {
          for (const c of estado.cuerpos) {
            const antes = piedra.get(c.pieza);
            if (antes) piedraMax = Math.max(piedraMax, Math.abs(c.x - antes.x), Math.abs(c.y - antes.y), Math.abs(c.angulo - antes.angulo));
          }
        }
      },
    });
    expect(distancias).toHaveLength(301);
    expect(Math.max(...distancias) - Math.min(...distancias)).toBeLessThan(0.01);
    expect(piedra!.size).toBeGreaterThan(0);
    expect(piedraMax).toBeLessThanOrEqual(1e-9);
  }, 20_000);

  it("pegajosa: cuando la base se cementa por MAX_DINAMICAS, las uniones siguen", () => {
    let uniones = 0;
    let bajan = false;
    const { partida } = jugarCon(DIA_TRES, (p) => cerca(p), 40, {
      cadaPaso: (p) => {
        if (p.uniones < uniones) bajan = true;
        uniones = p.uniones;
      },
    });
    const cuerpos = partida.estado().cuerpos;
    expect(cuerpos[17]).toMatchObject({ especial: "pegajosa", cementada: true });
    expect(cuerpos[20]).toMatchObject({ especial: "pegajosa", cementada: true });
    expect(partida.uniones).toBe(2);
    expect(bajan).toBe(false);
  }, 20_000);
});

describe("objetos y seguir (C19)", () => {
  it("con el reloj de arena activo salen las mismas especiales en los mismos índices, con el mismo efecto", () => {
    const sin = jugarCon(DIA_TRES, (p) => cerca(p), 26, { despues: 300 });
    const partida = new Partida(DIA_TRES);
    const con = jugarCon(DIA_TRES, (p) => {
      if (p.puedeUsar("reloj")) p.usar("reloj");
      return cerca(p);
    }, 26, { partida, despues: 300 });
    const resumen = (eventos: Evento[]) => especialesDe(eventos).map((e) => `${e.indice}:${e.especial}:${e.especial === "cemento" ? e.efecto > 0 : e.efecto}`);
    expect(resumen(con.eventos)).toEqual(resumen(sin.eventos));
    expect(resumen(con.eventos)).toEqual(["12:dorada:10", "17:pegajosa:1", "20:pegajosa:1", "24:cemento:true"]);
  }, 20_000);

  it("el cemento del objeto sobre la pieza que cuelga actúa igual que una especial de cemento (C17)", () => {
    const partida = new Partida("2026-11-05");
    let alColocarse: ReturnType<Partida["estado"]> | null = null;
    const { eventos } = jugarCon("2026-11-05", (p, n) => {
      if (n === 5 && p.puedeUsar("cemento")) p.usar("cemento");
      return cerca(p);
    }, 6, {
      partida,
      despues: 200,
      cadaPaso: (p, nuevos) => {
        if (nuevos.some((e) => e.tipo === "colocada" && e.indice === 5)) alColocarse = p.estado();
      },
    });
    const colocada = eventos.find((e) => e.tipo === "colocada" && e.indice === 5)!;
    const [especial] = especialesDe(eventos, "cemento");
    expect(especial).toMatchObject({ indice: 5 });
    expect(especial!.paso).toBeLessThanOrEqual(colocada.paso);
    expect(eventos.some((e) => e.tipo === "cementada" && e.paso === especial!.paso)).toBe(true);
    expect(alColocarse!.cuerpos[5]).toMatchObject({ especial: "cemento", cementada: true });
    expect(partida.estado().cuerpos.slice(0, 6).every((c) => c.cementada)).toBe(true);
  });

  it("tras «Seguir», las especiales siguen por índice, las uniones de antes siguen y la piedra no se mueve", () => {
    const partida = new Partida(DIA_TRES);
    const pendientes = new Set(TOQUES_TRES);
    jugarCon(DIA_TRES, (p) => pendientes.has(p.pasos), TOQUES_TRES.length, { partida });
    // Antes de soltar la primera de las tres en el extremo (al colgarla, la pieza está en el extremo).
    let uniones = -1;
    let piedra = new Map<object, { x: number; y: number; angulo: number }>();
    const enExtremo = jugarCon(DIA_TRES, (p) => {
      if (uniones < 0 && enElExtremo(p)) {
        uniones = p.uniones;
        piedra = new Map(p.estado().cuerpos.filter((c) => c.cementada).map((c) => [c.pieza, { x: c.x, y: c.y, angulo: c.angulo }]));
      }
      return enElExtremo(p);
    }, 10, { partida, despues: 600 });
    expect(uniones).toBe(2);
    expect(partida.terminada).toBe(true);
    expect(partida.seguir()).toBe(true);
    // Cuelga la pieza siguiente a la última soltada, con su especial por índice.
    let indice = TOQUES_TRES.length + enExtremo.toques.length;
    expect(partida.estado().colgada?.especial).toBe(especialDe(DIA_TRES, indice) ?? undefined);
    expect(partida.uniones).toBe(uniones);
    const ahora = partida.estado().cuerpos.filter((c) => piedra.has(c.pieza));
    expect(ahora).toHaveLength(piedra.size);
    for (const c of ahora) expect({ x: c.x, y: c.y, angulo: c.angulo }).toEqual(piedra.get(c.pieza));
    // Y siguen saliendo por índice: suelta hasta la siguiente especial y la comprueba.
    const primera = indice;
    while (especialDe(DIA_TRES, indice) === null) indice++;
    const { eventos } = jugarCon(DIA_TRES, (p) => cerca(p), indice - primera + 1, { partida, despues: 200 });
    expect(eventos.filter((e) => e.tipo === "soltada").map((e) => e.indice).at(-1)).toBe(indice);
    expect(especialesDe(eventos).map((e) => e.indice)).toContain(indice);
  }, 20_000);
});

describe("colocadas por tiempo (ESPERA_MAX) aún deslizando (C19)", () => {
  /** Colocada de `indice` y cuántos pasos esperó desde su suelta. */
  const espera = (eventos: Evento[], indice: number) => {
    const soltada = eventos.find((e) => e.tipo === "soltada" && e.indice === indice)!;
    const colocada = eventos.find((e) => e.tipo === "colocada" && e.indice === indice)!;
    return { colocada, pasos: colocada.paso - soltada.paso };
  };

  it("dorada: cuenta igual", () => {
    // Día 6 con un jugador de ±0,2 m (buscado y fijado): la dorada 14 se coloca por tiempo.
    const toques = [127, 276, 423, 577, 732, 869, 1017, 1164, 1305, 1434, 1570, 1716, 2002, 2144, 2367];
    const { eventos } = reproducir("2026-11-10", toques, 300);
    const { colocada, pasos } = espera(eventos, 14);
    expect(pasos).toBeGreaterThanOrEqual(ESPERA_MAX);
    expect(especialesDe(eventos, "dorada")).toContainEqual(expect.objectContaining({ indice: 14, efecto: MONEDAS_DORADA, paso: colocada.paso }));
  });

  it("pegajosa: se une igual", () => {
    // Día 24 con un jugador de ±0,2 m (buscado y fijado): la pegajosa 28 se coloca por tiempo.
    const toques = [
      120, 281, 427, 596, 746, 924, 1062, 1239, 1393, 1612, 1769, 2287, 2384, 2573, 2683, 2867, 2987, 3168, 3294, 3486, 3671, 3849, 4260,
      4440, 4539, 4726, 4825, 5032, 5163,
    ];
    const { eventos } = reproducir("2026-11-28", toques, 150);
    const { colocada, pasos } = espera(eventos, 28);
    expect(pasos).toBeGreaterThanOrEqual(ESPERA_MAX);
    const [pegajosa] = especialesDe(eventos, "pegajosa").filter((e) => e.indice === 28);
    expect(pegajosa).toMatchObject({ paso: colocada.paso });
    expect(pegajosa!.efecto).toBeGreaterThanOrEqual(1);
  });

  it("cemento: espera a ir despacio para pasar a piedra (C17)", () => {
    // Día 3 con un jugador de ±0,45 m y el cemento del objeto en las piezas 0
    // y 3 (buscados y fijados): el cemento 3 se coloca por tiempo aún deslizando.
    const toques = [101, 285, 425, 584];
    let enLaColocada: boolean | null = null;
    const pendientes = new Set(toques);
    const { partida, eventos } = jugarCon("2026-11-07", (p, n) => {
      if ((n === 0 || n === 3) && p.puedeUsar("cemento")) p.usar("cemento");
      return pendientes.has(p.pasos);
    }, toques.length, {
      despues: 300,
      cadaPaso: (p, nuevos) => {
        if (nuevos.some((e) => e.tipo === "colocada" && e.indice === 3)) enLaColocada = p.estado().cuerpos[3]!.cementada === true;
      },
    });
    const { colocada, pasos } = espera(eventos, 3);
    expect(pasos).toBeGreaterThanOrEqual(ESPERA_MAX);
    expect(enLaColocada).toBe(false);
    const [cemento] = especialesDe(eventos, "cemento").filter((e) => e.indice === 3);
    expect(cemento!.paso).toBeGreaterThan(colocada.paso);
    expect(partida.estado().cuerpos[3]).toMatchObject({ especial: "cemento", cementada: true });
  });

  it("cemento: si se coloca por tiempo y luego resbala al mar, no hace nada", () => {
    // Día 1 con un jugador de ±0,1 m (buscado y fijado): el cemento 25 se coloca por tiempo y cae de la cima.
    const toques = [
      123, 278, 428, 579, 732, 874, 1024, 1168, 1312, 1459, 1591, 1737, 1865, 1996, 2131, 2264, 2410, 2542, 2676, 2807, 2932, 3061, 3181,
      3293, 3435, 3574,
    ];
    const { eventos } = reproducir("2026-11-05", toques, 600);
    expect(espera(eventos, 25).pasos).toBeGreaterThanOrEqual(ESPERA_MAX);
    expect(especialesDe(eventos, "cemento").filter((e) => e.indice === 25)).toEqual([]);
    expect(eventos.filter((e) => e.tipo === "caida")).toHaveLength(1);
  });
});

describe("cemento al apoyarse (C17)", () => {
  it("findNewContacts sigue existiendo en planck (no está en sus tipos; simulacion.ts lo llama)", () => {
    expect(typeof (new World() as unknown as { findNewContacts?: unknown }).findNewContacts).toBe("function");
  });

  it("en los 10 pasos siguientes al cementado, ninguna pieza en pie baja más de 1 mm", () => {
    let bajada = 0;
    let desde: number | null = null;
    let antes: Map<object, number> | null = null;
    const pendientes = new Set(TOQUES_TRES.slice(0, 25));
    jugarCon(DIA_TRES, (p) => pendientes.has(p.pasos), 25, {
      despues: 200,
      cadaPaso: (p, nuevos) => {
        const estado = p.estado();
        if (desde === null && especialesDe(nuevos, "cemento").length > 0) {
          desde = p.pasos;
          antes = new Map(estado.cuerpos.filter((c) => c.y >= 0).map((c) => [c.pieza, c.y]));
        } else if (desde !== null && antes && p.pasos - desde <= 10) {
          for (const c of estado.cuerpos) {
            const y = antes.get(c.pieza);
            if (y !== undefined) bajada = Math.max(bajada, y - c.y);
          }
        }
      },
    });
    expect(desde).not.toBeNull();
    expect(antes!.size).toBe(25);
    // Medido al hacer C17: si lo de debajo solo pasara a piedra quieto (< 0,05 m/s),
    // la pieza bajo el cemento saltaría 9,5 mm con la búsqueda de contactos y
    // hasta 24,7 mm sin ella. Con `UMBRAL_CEMENTO` y la búsqueda, 0.
    expect(bajada).toBeLessThanOrEqual(0.001);
  });

  it("lo de debajo que aún iba deprisa pasa a piedra en cuanto frena, sin soltar otra y nunca en «asentando»", () => {
    // Día 3 con un jugador de ±0,3 m y el cemento del objeto en las piezas 0 y
    // 3 (buscados y fijados): al apoyarse el cemento 3, una pieza de debajo aún va deprisa.
    const toques = [123, 263, 417, 578];
    const pendientes = new Set(toques);
    let desde: number | null = null;
    const despues: { paso: number; fase: string; piezas: number }[] = [];
    const { partida, eventos } = jugarCon("2026-11-07", (p, n) => {
      if ((n === 0 || n === 3) && p.puedeUsar("cemento")) p.usar("cemento");
      return pendientes.has(p.pasos);
    }, toques.length, {
      despues: 300,
      cadaPaso: (p, nuevos) => {
        const [cemento] = especialesDe(nuevos, "cemento").filter((e) => e.indice === 3);
        if (cemento) desde = cemento.paso;
        else if (desde !== null) for (const e of nuevos) if (e.tipo === "cementada") despues.push({ paso: e.paso, fase: p.fase, piezas: e.piezas });
      },
    });
    expect(desde).not.toBeNull();
    expect(despues.length).toBeGreaterThan(0);
    expect(despues.map((d) => d.fase)).not.toContain("asentando");
    expect(eventos.filter((e) => e.tipo === "soltada" && e.paso >= desde!)).toEqual([]);
    expect(partida.estado().cuerpos.slice(0, 4).every((c) => c.cementada)).toBe(true);
  });

  it("días 1 a 30 con el cemento del objeto en cada pieza: mediana ≤ 5 y p90 ≤ 15 pasos entre el primer contacto y la piedra", () => {
    expect(REGLAS).toBe(4);
    const pasos: number[] = [];
    for (let dia = 1; dia <= 30; dia++) {
      for (const error of [0, 0.25, 0.6]) {
        const semilla = fechaDeDia(dia);
        const azar = crearGenerador(`${semilla}|casos|${error}`);
        let desvio = 0;
        let contacto: number | null = null;
        jugarCon(semilla, (p) => {
          if (p.puedeUsar("cemento")) p.usar("cemento");
          if (!cerca(p, desvio)) return false;
          desvio = (azar() * 2 - 1) * error;
          contacto = null;
          return true;
        }, 30, {
          cadaPaso: (p, nuevos) => {
            // Lo interno de la partida, solo para medir: cuándo la pieza en espera toca la torre.
            const enEspera = (p as unknown as { enEspera: { tocado: boolean } | null }).enEspera;
            if (especialesDe(nuevos, "cemento").length > 0) {
              // Si no se vio el contacto en un paso anterior, tocó en este (la colocada ya vació la espera).
              pasos.push(contacto === null ? 0 : p.pasos - contacto);
              contacto = null;
            } else if (contacto === null && enEspera?.tocado) contacto = p.pasos;
          },
        });
      }
    }
    pasos.sort((a, b) => a - b);
    const percentil = (q: number) => pasos[Math.min(pasos.length - 1, Math.floor(q * pasos.length))]!;
    expect(pasos.length).toBeGreaterThan(500);
    expect(percentil(0.5)).toBeLessThanOrEqual(5);
    expect(percentil(0.9)).toBeLessThanOrEqual(15);
  }, 120_000);
});
