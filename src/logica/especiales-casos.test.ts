// Revisión de las tres especiales con caídas, movimiento y objetos (C19), y
// el cemento al apoyarse (C17). Los casos se buscan jugando, sin toques
// fijados: si cambian la física o las reglas, siguen valiendo.
import { World } from "planck";
import { describe, expect, it } from "vitest";
import { llegaA } from "../../scripts/duracion.ts";
import { especialDe, MONEDAS_DORADA } from "./especiales.ts";
import { crearGenerador, fechaDeDia } from "./semilla.ts";
import { AMPLITUD, ESPERA_MAX, Partida, REGLAS, type Evento, type OpcionesPartida } from "./simulacion.ts";

/** ¿Es este el mejor paso de la pasada para caer a `desvio` m del objetivo? */
const cerca = (partida: Partida, desvio = 0): boolean => llegaA(partida, partida.estado().objetivo + desvio);

/** Como `cerca`, con cemento en una de cada tres piezas corrientes para que la torre aguante hasta la especial que se prueba. */
function firme(partida: Partida, n: number): boolean {
  if (n % 3 === 2) partida.usar("cemento");
  return cerca(partida);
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

const especialesDe = (eventos: Evento[], especial?: string) =>
  eventos.filter((e): e is Extract<Evento, { tipo: "especial" }> => e.tipo === "especial" && (!especial || e.especial === especial));

// Día 2: dorada en la 14. Día 9: dorada en la 12, pegajosas en la 17 y la 20 y cemento en la 24.
const DIA_DORADA = "2026-11-06";
const DIA_TRES = "2026-11-13";
/** Piezas de `DIA_TRES` hasta pasadas sus cuatro especiales. */
const PIEZAS_TRES = 26;

describe("las tres especiales cuando caen antes de colocarse (C19)", () => {
  it.each([
    ["dorada", DIA_DORADA, 14],
    ["pegajosa", DIA_TRES, 17],
    ["cemento", DIA_TRES, 24],
  ] as const)("%s: sin efecto, y el episodio cuesta una sola vida", (especial, semilla, indice) => {
    expect(especialDe(semilla, indice)).toBe(especial);
    const { partida, eventos } = jugarCon(semilla, (p, n) => (n < indice ? firme(p, n) : enElExtremo(p)), indice + 1, { despues: 600 });
    expect(eventos.filter((e) => e.tipo === "caida")).toEqual([expect.objectContaining({ vidas: 2 })]);
    expect(especialesDe(eventos, especial).filter((e) => e.indice === indice)).toEqual([]);
    expect(partida.resultado().indices).not.toContain(indice);
    if (especial === "pegajosa") expect(partida.uniones).toBe(0);
  });
});

describe("colocadas y retiradas después en una caída (C19)", () => {
  /** Pone la especial `indice` descentrada y sigue cargando de ese lado hasta que cae; devuelve la primera partida en que pasa. */
  function hastaQueCaiga(tipo: "dorada" | "pegajosa") {
    for (let i = 0; i < 400; i++) {
      const semilla = `retirada-${i}`;
      const indice = tipo === "dorada" ? 9 : 17;
      if (especialDe(semilla, indice) !== tipo) continue;
      let alActuar: { puntos: number; monedas: number } | null = null;
      const { partida, eventos } = jugarCon(semilla, (p, n) => (n < indice ? firme(p, n) : cerca(p, 0.3)), indice + 4, {
        despues: 400,
        cadaPaso: (p, nuevos) => {
          if (especialesDe(nuevos, tipo).length > 0) alActuar = { puntos: p.resultado().puntos, monedas: p.resultado().monedas };
        },
      });
      if (alActuar && !partida.estado().cuerpos.some((c) => c.especial === tipo)) return { partida, eventos, alActuar: alActuar as { puntos: number; monedas: number } };
    }
    throw new Error("no cae nunca");
  }

  it("dorada: conserva los puntos y las monedas ganados", () => {
    const { partida, eventos, alActuar } = hastaQueCaiga("dorada");
    expect(especialesDe(eventos, "dorada")[0]).toMatchObject({ indice: 9, efecto: MONEDAS_DORADA });
    const final = partida.resultado();
    expect(final.doradas).toBeGreaterThanOrEqual(1);
    expect(final.puntos).toBeGreaterThanOrEqual(alActuar.puntos);
    expect(final.monedas).toBeGreaterThanOrEqual(alActuar.monedas);
  }, 20_000);

  it("pegajosa: al retirarla desaparece su unión, sin excepciones", () => {
    expect(hastaQueCaiga("pegajosa").partida.uniones).toBe(0);
  }, 20_000);

  it("pegajosa: con dos uniones, retirar las piezas de una deja la otra", () => {
    // Día 9 con las dos pegajosas (17 y 20) unidas y, tras la 26, una pieza en el extremo que cae sola.
    const { partida } = jugarCon(DIA_TRES, (p, n) => (n < 26 ? firme(p, n) : enElExtremo(p)), 27, { despues: 600 });
    expect(partida.estado().cuerpos.filter((c) => c.especial === "pegajosa")).toHaveLength(2);
    expect(partida.uniones).toBe(2);
  });

  it("cemento: la piedra no se retira ni se mueve", () => {
    const { partida } = jugarCon(DIA_TRES, firme, PIEZAS_TRES, { despues: 200 });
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
    jugarCon(DIA_TRES, firme, 30, {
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
    const { partida } = jugarCon(DIA_TRES, (p, n) => (n < 17 || n > 26 ? firme(p, n) : cerca(p)), 40, {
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
    const sin = jugarCon(DIA_TRES, firme, 26, { despues: 300 });
    const partida = new Partida(DIA_TRES);
    const con = jugarCon(DIA_TRES, (p, n) => {
      if (p.puedeUsar("reloj")) p.usar("reloj");
      return firme(p, n);
    }, 26, { partida, despues: 300 });
    const resumen = (eventos: Evento[]) => especialesDe(eventos).filter((e) => especialDe(DIA_TRES, e.indice)).map((e) => `${e.indice}:${e.especial}:${e.especial === "cemento" ? e.efecto > 0 : e.efecto}`);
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
    jugarCon(DIA_TRES, firme, PIEZAS_TRES, { partida });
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
    let indice = PIEZAS_TRES + enExtremo.toques.length;
    expect(partida.estado().colgada?.especial).toBe(especialDe(DIA_TRES, indice) ?? undefined);
    expect(partida.uniones).toBe(uniones);
    const ahora = partida.estado().cuerpos.filter((c) => piedra.has(c.pieza));
    expect(ahora).toHaveLength(piedra.size);
    for (const c of ahora) expect({ x: c.x, y: c.y, angulo: c.angulo }).toEqual(piedra.get(c.pieza));
    // Y siguen saliendo por índice: suelta hasta la siguiente especial y la comprueba.
    const primera = indice;
    while (especialDe(DIA_TRES, indice) === null) indice++;
    const { eventos } = jugarCon(DIA_TRES, firme, indice - primera + 1, { partida, despues: 200 });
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

  /** Busca, con un jugador que apila torcido, una especial `tipo` que se coloca por tiempo. */
  function porTiempo(tipo: "dorada" | "pegajosa" | "cemento", vale: (enLaColocada: boolean) => boolean = () => true) {
    for (let i = 0; i < 600; i++) {
      const semilla = `tiempo-${i}`;
      const azar = crearGenerador(`${semilla}|casos`);
      // El cemento, con el objeto en la quinta: sale antes.
      const indice = tipo === "cemento" ? 4 : tipo === "dorada" ? 9 : 17;
      if (tipo !== "cemento" && especialDe(semilla, indice) !== tipo) continue;
      const desvio = (azar() * 2 - 1) * 0.55;
      let enLaColocada: boolean | null = null;
      const { partida, eventos } = jugarCon(semilla, (p, n) => {
        if (n < indice) return tipo === "cemento" ? cerca(p) : firme(p, n);
        if (tipo === "cemento") p.usar("cemento");
        return cerca(p, desvio);
      }, indice + 1, {
        despues: 400,
        cadaPaso: (p, nuevos) => {
          if (nuevos.some((e) => e.tipo === "colocada" && e.indice === indice)) enLaColocada = p.estado().cuerpos.at(-1)!.cementada === true;
        },
      });
      if (enLaColocada === null || espera(eventos, indice).pasos < ESPERA_MAX || !vale(enLaColocada)) continue;
      return { partida, eventos, indice, colocada: espera(eventos, indice).colocada };
    }
    throw new Error("ninguna se coloca por tiempo");
  }

  it.each(["dorada", "pegajosa"] as const)("%s: cuenta igual", (tipo) => {
    const { eventos, indice, colocada } = porTiempo(tipo);
    const [especial] = especialesDe(eventos, tipo).filter((e) => e.indice === indice);
    expect(especial).toMatchObject({ paso: colocada.paso });
    expect(especial!.efecto).toBeGreaterThanOrEqual(1);
  }, 30_000);

  it("cemento: espera a ir despacio para pasar a piedra (C17), y si resbala al mar no hace nada", () => {
    const { eventos, indice, colocada } = porTiempo("cemento", (piedra) => !piedra);
    for (const e of especialesDe(eventos, "cemento").filter((x) => x.indice === indice)) expect(e.paso).toBeGreaterThan(colocada.paso);
  }, 30_000);
});

describe("cemento al apoyarse (C17)", () => {
  it("findNewContacts sigue existiendo en planck (no está en sus tipos; simulacion.ts lo llama)", () => {
    expect(typeof (new World() as unknown as { findNewContacts?: unknown }).findNewContacts).toBe("function");
  });

  it("en los 10 pasos siguientes al cementado, ninguna pieza en pie baja más de 1 mm", () => {
    let bajada = 0;
    let desde: number | null = null;
    let antes: Map<object, number> | null = null;
    jugarCon(DIA_TRES, firme, 25, {
      despues: 200,
      cadaPaso: (p, nuevos) => {
        const estado = p.estado();
        if (desde === null && especialesDe(nuevos, "cemento").some((e) => e.indice === 24)) {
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

  it("días 1 a 30 con el cemento del objeto en cada pieza: mediana ≤ 5 y p90 ≤ 30 pasos entre el primer contacto y la piedra", () => {
    expect(REGLAS).toBe(5);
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
    // Llega con inercia: la que cae torcida tarda más en frenar.
    expect(percentil(0.9)).toBeLessThanOrEqual(30);
  }, 120_000);
});
