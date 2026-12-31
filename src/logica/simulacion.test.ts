import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { especialDe, MONEDAS_DORADA } from "./especiales.ts";
import { Secuencia } from "./piezas.ts";
import { CABLE, CABLE_CORTO, onda, plataformaEn } from "./movimiento.ts";
import { puntosDeColocada, TOLERANCIA_PERFECTO } from "./puntuacion.ts";
import { RELOJ_MULT } from "./ritmo.ts";
import {
  AMPLITUD,
  jugar,
  LIMITE_X,
  MARCHA,
  MAX_DINAMICAS,
  objetivoDe,
  PASO,
  Partida,
  pasoDe,
  REGLAS,
  RELOJ_PIEZAS,
  type Ayuda,
  type Evento,
  type OpcionesPartida,
} from "./simulacion.ts";

const SEMILLA = "2026-11-05";

/** Lo lejos que acabaría la pieza de `blanco` si se soltara dentro de `n` pasos. */
function errorEn(partida: Partida, blanco: number, n = 0): number {
  return Math.abs(partida.destinoDesde(partida.pasos + n, partida.estado().altura) - blanco);
}

/** ¿Es este el mejor paso de esta pasada para que la pieza acabe a `desvio` metros del objetivo? */
function sobreObjetivo(partida: Partida, desvio = 0): boolean {
  if (partida.fase !== "apuntando") return false;
  const blanco = partida.estado().objetivo + desvio;
  const error = errorEn(partida, blanco);
  return error < 0.05 && error <= errorEn(partida, blanco, 1);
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
  while (!partida.terminada && toques.length < piezas && partida.pasos < 30_000) {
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

describe("la carga (duodécima versión)", () => {
  /** x, inclinación y paso de la que cuelga, durante `pasos`. */
  const recorrido = (opciones: OpcionesPartida, pasos: number) => {
    const partida = new Partida(SEMILLA, opciones);
    return Array.from({ length: pasos }, () => {
      const { x, angulo } = partida.estado().colgada!;
      partida.paso();
      return { x, angulo };
    });
  };

  it("se mece como un péndulo: sale parada de un extremo, corre por el centro y frena en el otro", () => {
    const partida = new Partida(SEMILLA);
    const { velocidad } = partida.estado().colgada!;
    const xs = recorrido({}, 600).map((c) => c.x);
    const media = velocidad * MARCHA * PASO;
    expect(xs[0]).toBe(-AMPLITUD);
    expect(xs[1]! - xs[0]!).toBeLessThan(media * 0.05);
    const pasos = xs.slice(1).map((x, i) => Math.abs(x - xs[i]!));
    expect(Math.max(...pasos)).toBeCloseTo(media * 1.5, 3);
    expect(Math.max(...xs)).toBeCloseTo(AMPLITUD, 3);
    // Ni saltos ni tirones: la velocidad cambia muy poco de un paso a otro.
    for (let i = 1; i < pasos.length; i++) expect(Math.abs(pasos[i]! - pasos[i - 1]!)).toBeLessThan(media * 0.05);
  });

  it("se inclina según lo apartada que está, más con la grúa que se balancea", () => {
    for (const { x, angulo } of recorrido({}, 400)) expect(angulo).toBeCloseTo(x / CABLE, 9);
    const grua = { amplitud: 0.5, periodo: 140 };
    recorrido({ grua }, 400).forEach(({ x, angulo }, n) => {
      const corto = grua.amplitud * onda(n / grua.periodo).x;
      expect(angulo).toBeCloseTo((x - corto) / CABLE + corto / CABLE_CORTO, 9);
    });
  });

  it.each([{}, { grua: { amplitud: 0.5, periodo: 140 } }, { plataforma: { amplitud: 0.8, velocidad: 0.4 } }, { viento: { fuerza: 0.55 } }] as OpcionesPartida[])("al soltarla no se recoloca: sigue con su sitio, su velocidad, su inclinación y su giro (%j)", (opciones) => {
    for (const espera of [40, 95, 120, 170, 210]) {
      const partida = new Partida(SEMILLA, opciones);
      const enMundo = () => {
        const e = partida.estado();
        const { x, y, angulo } = e.colgada ?? e.cuerpos.at(-1)!;
        return { x: x + e.plataforma, y, angulo };
      };
      for (let n = 0; n < espera - 1; n++) partida.paso();
      const antes = enMundo();
      partida.paso();
      const justo = enMundo();
      partida.soltar();
      expect(enMundo().x).toBeCloseTo(justo.x, 9);
      expect(enMundo().angulo).toBeCloseTo(justo.angulo, 9);
      let previo = justo;
      // Al aire, lo mismo de lado en cada paso: no cae a plomo.
      for (let n = 0; n < 15; n++) {
        partida.paso();
        const ahora = enMundo();
        expect(ahora.x - previo.x).toBeCloseTo(justo.x - antes.x, 2);
        expect(ahora.angulo - previo.angulo).toBeCloseTo(justo.angulo - antes.angulo, 2);
        previo = ahora;
      }
      expect(previo.x - justo.x).toBeCloseTo(15 * (justo.x - antes.x), 1);
    }
  });

  it("lo pesado va algo más despacio que lo ligero", () => {
    const vistas = Array.from({ length: 40 }, (_, i) => new Partida(`peso-${i}`).estado().colgada!).sort((a, b) => a.kilos - b.kilos);
    expect(vistas[0]!.kilos).toBeLessThan(vistas.at(-1)!.kilos / 2);
    for (let i = 1; i < vistas.length; i++) if (vistas[i]!.kilos > vistas[i - 1]!.kilos + 1) expect(vistas[i]!.velocidad).toBeLessThanOrEqual(vistas[i - 1]!.velocidad);
    expect(vistas.at(-1)!.velocidad).toBeLessThan(vistas[0]!.velocidad);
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

  it("un cemento se mide como las demás: sobre la de debajo, no sobre el centro de la base", () => {
    for (let i = 0; i < 12; i++) {
      const partida = new Partida(`cemento-${i}`);
      const eventos = jugarConPartida(partida, (p) => sobreObjetivo(p, -0.6), 1);
      seguir(partida, 150, eventos);
      partida.usar("cemento");
      jugarConPartida(partida, (p) => sobreObjetivo(p), 1, eventos);
      seguir(partida, 150, eventos);
      const [debajo, cemento] = partida.estado().cuerpos;
      const colocada = eventos.find((e) => e.tipo === "colocada" && e.indice === 1);
      if (!colocada || !cemento) continue;
      expect(Math.abs(debajo!.x)).toBeGreaterThan(0.4);
      if (Math.abs(cemento.x - debajo!.x) < TOLERANCIA_PERFECTO - 0.02) expect(colocada, `semilla ${i}`).toMatchObject({ calidad: "perfecto" });
    }
  });

  it("el viento suelta la pieza en cuanto se posa, aunque otra esté cayendo", () => {
    type PorDentro = { enEspera: { tocado: boolean; soltada: { cuerpo: unknown } } | null; toca(cuerpo: unknown): boolean };
    let medidas = 0;
    for (let i = 0; i < 40; i++) {
      const partida = new Partida(`posada-${i}`, { viento: { fuerza: 0.55 } });
      const dentro = partida as unknown as PorDentro;
      for (let n = 0; n < 12 && !partida.terminada && partida.pasos < 8000; ) {
        if (sobreObjetivo(partida, 0.3)) {
          partida.soltar();
          n++;
        }
        partida.paso();
        if (partida.fase !== "asentando" || !dentro.enEspera || !dentro.toca(dentro.enEspera.soltada.cuerpo)) continue;
        // En el paso en que empieza a caer algo se sale antes: cuenta desde el siguiente.
        partida.paso();
        if (dentro.enEspera) expect(dentro.enEspera.tocado).toBe(true);
        medidas++;
      }
    }
    expect(medidas).toBeGreaterThan(0);
  });

  it("con la torre alta, una que falla y aún va cayendo no cuenta como colocada aunque tarde", () => {
    const { partida, eventos } = jugarCon((p, n) => {
      if (n % 3 === 2) p.usar("cemento");
      return n < 24 ? sobreObjetivo(p) : enElExtremo(p);
    }, 25, {}, "2026-11-13");
    expect(partida.estado().altura).toBeGreaterThan(14);
    seguir(partida, 300, eventos);
    expect(eventos.filter((e) => e.tipo === "colocada")).toHaveLength(24);
    expect(eventos.filter((e) => e.tipo === "caida")).toHaveLength(1);
  });

  it("si caen varias piezas en el mismo episodio se resta una sola vida", () => {
    // Se amontonan cada vez más al borde hasta que se vienen abajo varias a la vez.
    let varias = 0;
    for (let s = 0; s < 12; s++) {
      const { partida, eventos } = jugarCon((p, n) => sobreObjetivo(p, n % 4 === 0 ? 0 : 0.3), 30, {}, `derrumbe-${s}`);
      seguir(partida, 600, eventos);
      const caidas = eventos.filter((e) => e.tipo === "caida");
      expect(caidas.map((e) => e.vidas)).toEqual([2, 1, 0].slice(0, caidas.length));
      varias += caidas.filter((e) => e.perdidas > 1).length;
      expect(partida.estado().cuerpos.every((c) => c.y > 0)).toBe(true);
    }
    expect(varias).toBeGreaterThan(3);
  }, 30_000);

});

describe("jugar", () => {
  it("tocar cada pieza sobre el objetivo da 5 piezas colocadas, todas perfectas, sin acabar", () => {
    const { toques } = jugarCon((p) => sobreObjetivo(p), 5);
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
    const [primero] = jugarCon((p) => sobreObjetivo(p), 1).toques;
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
    // Seis piezas sobre el objetivo y tres en el extremo, que caen y gastan las
    // tres vidas. Si se actualiza planck o se cambian la física o las reglas,
    // esta prueba falla a propósito.
    expect(REGLAS).toBe(5);
    const { toques } = jugarCon((p, n) => (n < 6 ? sobreObjetivo(p) : enElExtremo(p)), 9);
    const resultado = jugar(SEMILLA, toques);
    expect(resultado.terminada).toBe(true);
    expect({ toques, ...resumen(resultado) }).toMatchInlineSnapshot(`
      {
        "altura": 3.91801,
        "indices": [
          0,
          1,
          2,
          3,
          4,
          5,
        ],
        "pasos": 1279,
        "perfectos": 6,
        "piezas": 6,
        "puntos": 260,
        "toques": [
          153,
          320,
          490,
          657,
          829,
          1000,
          1045,
          1124,
          1203,
        ],
        "ultimas": [
          {
            "angulo": 0.011213,
            "x": -0.015429,
            "y": 2.271055,
          },
          {
            "angulo": 0.012,
            "x": -0.071379,
            "y": 2.970054,
          },
          {
            "angulo": 0.014138,
            "x": -0.027074,
            "y": 3.596387,
          },
        ],
        "vidas": 0,
      }
    `);
  });
});

describe("precisión y combo (B2)", () => {
  it("lo bien que queda se mide donde se para, sobre la que tiene debajo, y no la mueve", () => {
    let perfectas = 0;
    for (let s = 0; s < 6; s++) {
      const partida = new Partida(`calidad-${s}`);
      for (let n = 0; n < 6 && !partida.terminada; n++) {
        const eventos = jugarConPartida(partida, (p) => sobreObjetivo(p, [0, 0.12, 0.25, -0.3][n % 4]!), 1);
        while (partida.fase === "esperando") seguir(partida, 1, eventos);
        const colocada = eventos.find((e) => e.tipo === "colocada");
        if (!colocada) continue;
        const cuerpos = partida.estado().cuerpos;
        const debajo = cuerpos.length > 1 ? cuerpos.at(-2)!.x : 0;
        const lejos = Math.abs(cuerpos.at(-1)!.x - debajo);
        // Con el margen de lo que aún se mueva al contarse.
        if (lejos < TOLERANCIA_PERFECTO - 0.01) expect(colocada.calidad).toBe("perfecto");
        if (lejos > TOLERANCIA_PERFECTO + 0.01) expect(colocada.calidad).not.toBe("perfecto");
        perfectas += Number(colocada.calidad === "perfecto");
      }
    }
    expect(perfectas).toBeGreaterThan(8);
  }, 20_000);

  it("caer a 0,27 m del centro da bueno y deja el combo a 0", () => {
    const { partida } = jugarCon((p) => sobreObjetivo(p), 1);
    seguir(partida, 300);
    expect(partida.estado().combo).toBe(1);
    const eventos = jugarConPartida(partida, (p) => sobreObjetivo(p, 0.27), 1);
    seguir(partida, 300, eventos);
    expect(eventos.find((e) => e.tipo === "colocada")).toMatchObject({ calidad: "bueno", combo: 0, puntos: 15 });
    expect(partida.estado().combo).toBe(0);
  });

  it("con 2 vidas, 5 perfectos seguidos dan una vida extra; con 3 vidas no se pasa de 3", () => {
    for (const vidas of [2, 3]) {
      const { partida, eventos } = jugarCon((p) => sobreObjetivo(p), 5, { vidas });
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
    const { partida, eventos } = jugarCon((p) => sobreObjetivo(p), 12);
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
  // Las especiales salen de la semilla: se busca una con la que se quiere probar
  // pronto y se juega sobre el objetivo hasta ella.
  /** Primera semilla con la especial `tipo` en la pieza `indice`; si no es cemento (sale desde la 24), sin otras antes. */
  const semillaCon = (tipo: string, indice: number): string => {
    for (let i = 0; i < 5000; i++) {
      const semilla = `especial-${i}`;
      const antes = Array.from({ length: indice }, (_, n) => especialDe(semilla, n)).some(Boolean);
      if (especialDe(semilla, indice) === tipo && (tipo === "cemento" || !antes)) return semilla;
    }
    throw new Error(`sin semilla para ${tipo}`);
  };
  const PRIMERA = 11;
  const PEGAJOSA = 18;
  const CEMENTO = 24;

  it("dorada colocada con un perfecto: el doble de puntos de colocada y 10 monedas más", () => {
    const semilla = semillaCon("dorada", PRIMERA);
    const { partida, toques, eventos } = jugarCon((p) => sobreObjetivo(p), PRIMERA + 1, {}, semilla);
    seguir(partida, 300, eventos);
    const colocada = eventos.find((e) => e.tipo === "colocada" && e.indice === PRIMERA)!;
    expect(colocada).toMatchObject({ calidad: "perfecto" });
    const suyos = puntosDeColocada("perfecto", (colocada as { combo: number }).combo);
    expect(colocada).toMatchObject({ puntos: 2 * suyos });
    expect(eventos.filter((e) => e.tipo === "especial")).toEqual([expect.objectContaining({ especial: "dorada", indice: PRIMERA, efecto: MONEDAS_DORADA })]);
    const [con, sin] = [jugar(semilla, toques), jugar(semilla, toques, { especiales: false })];
    expect(con.puntos - sin.puntos).toBe(suyos);
    expect(con.monedas - sin.monedas).toBe(MONEDAS_DORADA);
    expect({ con: con.doradas, sin: sin.doradas }).toEqual({ con: 1, sin: 0 });
    expect(con.formas.at(-1)).toMatchObject({ especial: "dorada" });
    expect(sin.formas.every((f) => f.especial === undefined)).toBe(true);
  });

  it("la pieza que cuelga lleva su especial en el estado antes de soltarla", () => {
    const { partida } = jugarCon((p) => sobreObjetivo(p), PRIMERA, {}, semillaCon("dorada", PRIMERA));
    while (partida.fase !== "apuntando" && !partida.terminada) seguir(partida, 1);
    expect(partida.estado().colgada).toMatchObject({ especial: "dorada" });
    partida.soltar();
    expect(partida.estado().cuerpos.at(-1)).toMatchObject({ especial: "dorada" });
    expect(partida.estado().cuerpos.at(-2)).not.toHaveProperty("especial");
  });

  it("una especial que cae no tiene efecto, y el episodio cuesta una sola vida", () => {
    const { partida, eventos } = jugarCon((p, n) => (n < PRIMERA ? sobreObjetivo(p) : enElExtremo(p)), PRIMERA + 1, {}, semillaCon("dorada", PRIMERA));
    const { vidas } = partida.estado();
    seguir(partida, 600, eventos);
    expect(eventos.filter((e) => e.tipo === "especial")).toEqual([]);
    expect(partida.resultado()).toMatchObject({ doradas: 0, vidas: vidas - 1 });
  });

  it("cemento (C17): al apoyarse, sin soltar otra, él y lo quieto de debajo pasan a piedra", () => {
    const { partida, eventos } = jugarCon((p) => sobreObjetivo(p), CEMENTO + 1, {}, semillaCon("cemento", CEMENTO));
    seguir(partida, 250, eventos);
    const colocada = eventos.find((e) => e.tipo === "colocada" && e.indice === CEMENTO)!;
    const especial = eventos.find((e) => e.tipo === "especial" && e.especial === "cemento")!;
    // Pasa a piedra en su colocada o antes, y en ese paso salen «cementada» y «especial».
    expect(especial).toMatchObject({ indice: CEMENTO });
    expect(especial.paso).toBeLessThanOrEqual(colocada.paso);
    expect(eventos.some((e) => e.tipo === "cementada" && e.paso === especial.paso)).toBe(true);
    expect(partida.estado().cuerpos.at(-1)).toMatchObject({ especial: "cemento", cementada: true });
    // Las de debajo que aún se movían pasan a piedra en cuanto se quedan quietas, sin soltar otra.
    expect(partida.estado().cuerpos.every((c) => c.cementada)).toBe(true);
    expect(partida.fase).toBe("apuntando");
  });

  it("pegajosa sobre la torre: se une a la pieza que toca, y a nada más", () => {
    const { partida, eventos } = jugarCon((p) => sobreObjetivo(p), PEGAJOSA + 1, {}, semillaCon("pegajosa", PEGAJOSA));
    seguir(partida, 250, eventos);
    expect(eventos.filter((e) => e.tipo === "especial")).toEqual([expect.objectContaining({ especial: "pegajosa", indice: PEGAJOSA, efecto: 1 })]);
    expect(partida.uniones).toBe(1);
    // Unida, la distancia a su apoyo no cambia.
    const distancia = () => {
      const [apoyo, pegajosa] = partida.estado().cuerpos.slice(-2);
      return Math.hypot(pegajosa!.x - apoyo!.x, pegajosa!.y - apoyo!.y);
    };
    const antes = distancia();
    seguir(partida, 120);
    expect(Math.abs(distancia() - antes)).toBeLessThan(0.01);
  });

  it("pegajosa muy fuera del centro: se sostiene más veces que sin la unión, y al caer se lleva la unión", () => {
    const caidas = { con: 0, sin: 0 };
    let retiradas = 0;
    const semillas: string[] = [];
    for (let i = 0; semillas.length < 16; i++) if (especialDe(`pega-${i}`, 16) === "pegajosa") semillas.push(`pega-${i}`);
    for (const semilla of semillas) {
      for (const caso of ["con", "sin"] as const) {
        const partida = new Partida(semilla, { especiales: caso === "con" });
        jugarConPartida(partida, (p) => sobreObjetivo(p), 16);
        while (partida.fase !== "apuntando" && !partida.terminada) seguir(partida, 1);
        if (partida.terminada) continue;
        const fuera = partida.estado().colgada!.pieza.ancho * 0.5 + 0.02;
        const eventos = jugarConPartida(partida, (p) => sobreObjetivo(p, fuera), 1);
        seguir(partida, 400, eventos);
        const cae = eventos.some((e) => e.tipo === "caida");
        caidas[caso] += Number(cae);
        if (caso === "con" && cae) {
          expect(partida.uniones).toBe(0);
          retiradas++;
        }
      }
    }
    expect(caidas.con).toBeLessThan(caidas.sin);
    expect(retiradas).toBeGreaterThan(0);
  }, 30_000);

  it("prueba dorada de una partida con las tres especiales", () => {
    const { toques } = jugarCon((p) => sobreObjetivo(p), 26, {}, "2026-11-13");
    const resultado = jugar("2026-11-13", toques);
    expect(new Set(resultado.formas.map((f) => f.especial).filter(Boolean)).size).toBe(3);
    expect({ monedas: resultado.monedas, doradas: resultado.doradas, ...resumen(resultado) }).toMatchInlineSnapshot(`
      {
        "altura": 19.248213,
        "doradas": 1,
        "indices": [
          0,
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10,
          11,
          12,
          13,
          14,
          15,
          16,
          17,
          18,
          19,
          20,
          21,
          22,
          23,
          24,
          25,
        ],
        "monedas": 77,
        "pasos": 4521,
        "perfectos": 26,
        "piezas": 26,
        "puntos": 1670,
        "ultimas": [
          {
            "angulo": -0.026609,
            "x": 0.044074,
            "y": 17.146351,
          },
          {
            "angulo": -0.028717,
            "x": 0.003621,
            "y": 18.092688,
          },
          {
            "angulo": -0.02219,
            "x": 0.082118,
            "y": 18.928081,
          },
        ],
        "vidas": 3,
      }
    `);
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
    while (!partida.terminada && soltadas < 7 && partida.pasos < 30_000) {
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

  it("usar el reloj a mitad del vaivén no hace saltar la pieza: |x(n+1) − x(n)| no pasa de lo que corre por el centro", () => {
    for (const pasoReloj of [37, 90, 141]) {
      const partida = new Partida(SEMILLA);
      let anterior = partida.estado().colgada!;
      let saltoMax = 0;
      for (let n = 0; n < 400; n++) {
        if (n === pasoReloj) expect(partida.usar("reloj")).toBe(true);
        partida.paso();
        const ahora = partida.estado().colgada!;
        saltoMax = Math.max(saltoMax, Math.abs(ahora.x - anterior.x) - Math.max(ahora.velocidad, anterior.velocidad) * MARCHA * 1.5 * PASO);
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
    jugarConPartida(partida, (p) => sobreObjetivo(p), 2, eventos);
    expect(eventos.filter((e) => e.tipo === "especial")).toEqual([expect.objectContaining({ especial: "cemento", indice: 0, efecto: 1 })]);
    expect(partida.estado().cuerpos[0]).toMatchObject({ especial: "cemento", cementada: true });

    const conDorada = new Partida("2026-11-06");
    jugarConPartida(conDorada, (p) => sobreObjetivo(p), 14);
    while (conDorada.fase !== "apuntando" && !conDorada.terminada) seguir(conDorada, 1);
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
    jugarConPartida(partida, (p) => sobreObjetivo(p), 2);
    jugarConPartida(partida, enElExtremo, 3);
    while (!partida.terminada) seguir(partida, 1);
    const { puntos } = partida.resultado();
    expect(puntos).toBe(20 + 30);
    expect(partida.seguir()).toBe(true);
    expect(partida.estado()).toMatchObject({ vidas: 1, fase: "apuntando", puntos, combo: 0 });
    // Con el respiro el ritmo vuelve a 0 (las caídas ya lo habían bajado): la velocidad inicial.
    expect(partida.estado().colgada!.velocidad).toBeCloseTo(1.3 * pasoDe(partida.estado().colgada!.pieza), 9);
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
  while (!partida.terminada && soltadas < piezas && partida.pasos < 30_000) {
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
  // Jugador que suelta siempre sobre el objetivo: con esta semilla pasa de 60 piezas.
  const SEMILLA_LARGA = "2026-11-09";
  const larga = jugarCon((p) => sobreObjetivo(p), 60, {}, SEMILLA_LARGA);

  it("nunca hay más de MAX_DINAMICAS piezas dinámicas al aparecer una pieza nueva en 60 piezas", () => {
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
    expect(larga.toques).toHaveLength(60);
    expect(apariciones).toBeGreaterThanOrEqual(60);
    expect(maximo).toBe(MAX_DINAMICAS);
    const cementadas = larga.eventos.reduce((total, e) => total + (e.tipo === "cementada" ? e.piezas : 0), 0);
    expect(cementadas).toBeGreaterThan(20);
  }, 60_000);

  it("una pieza cementada no cambia de posición en los 600 pasos siguientes", () => {
    const { partida, eventos } = jugarCon((p) => sobreObjetivo(p), MAX_DINAMICAS + 2);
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

  it("cementar una torre dormida apenas mueve las piezas de encima: menos de 1 cm en 20 pasos", () => {
    // Se espera a que la torre se duerma antes de cada suelta y se mide hasta
    // poco antes de que aterrice la nueva (unos 29 pasos): `setType` borra los
    // contactos y las de encima se hunden unos milímetros.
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
      seguir(partida, 20);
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

describe("viento (A1, quinta versión)", () => {
  /** Cae la pieza del turno `turno` y devuelve su x en cada paso hasta tocar, sin contar su propia velocidad. */
  function empuje(semilla: string, fuerza: number, turno: number): { viento: number; kilos: number; desvios: number[] } {
    const partida = new Partida(semilla, { viento: { fuerza } });
    jugarConPartida(partida, (p) => sobreObjetivo(p), turno);
    while (partida.fase !== "apuntando" && !partida.terminada) seguir(partida, 1);
    seguir(partida, 60);
    const antes = partida.estado().colgada!.x;
    partida.paso();
    const { viento, colgada } = partida.estado();
    const v = colgada!.x - antes;
    partida.soltar();
    const desvios = Array.from({ length: 24 }, (_, n) => {
      partida.paso();
      return partida.estado().cuerpos.at(-1)!.x - colgada!.x - v * (n + 1);
    });
    return { viento, kilos: colgada!.kilos, desvios };
  }

  it("empuja la pieza todo el rato que vuela, cada vez más lejos y hacia su lado", () => {
    for (const fuerza of [0.25, 0.4, 0.55]) {
      for (const turno of [2, 8]) {
        const { viento, desvios } = empuje("nivel-11", fuerza, turno);
        expect(Math.abs(viento)).toBeGreaterThan(0);
        const avances = desvios.map((d) => d * Math.sign(viento));
        for (let n = 2; n < avances.length; n++) {
          expect(avances[n]!).toBeGreaterThan(avances[n - 1]!);
          // Y cada vez más deprisa: es una fuerza, no un empujón.
          expect(avances[n]! - avances[n - 1]!).toBeGreaterThan(avances[n - 1]! - avances[n - 2]! - 1e-6);
        }
      }
    }
  });

  it("sin viento, sigue recta; y apuntando con `destino`, se acierta con él", () => {
    for (const d of empuje("nivel-11", 0.4, 0).desvios) expect(Math.abs(d)).toBeLessThan(0.01);
    const { eventos } = jugarCon((p) => sobreObjetivo(p), 12, { viento: { fuerza: 0.4 } }, "nivel-11");
    expect(eventos.filter((e) => e.tipo === "colocada").length).toBeGreaterThanOrEqual(9);
  });

  it("prueba dorada con viento: una partida fija da siempre los mismos valores", () => {
    const opciones: OpcionesPartida = { viento: { fuerza: 0.4 }, modo: "nivel" };
    const { toques } = jugarCon((p) => sobreObjetivo(p), 10, opciones, "nivel-11");
    expect(resumen(jugar("nivel-11", toques, opciones))).toMatchInlineSnapshot(`
      {
        "altura": 7.073467,
        "indices": [
          0,
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
        ],
        "pasos": 2298,
        "perfectos": 10,
        "piezas": 10,
        "puntos": 550,
        "ultimas": [
          {
            "angulo": 0.010994,
            "x": -0.151969,
            "y": 4.987402,
          },
          {
            "angulo": 0.01881,
            "x": -0.301051,
            "y": 5.843298,
          },
          {
            "angulo": 0.019825,
            "x": -0.26597,
            "y": 6.693229,
          },
        ],
        "vidas": 3,
      }
    `);
  });
});

describe("plataforma móvil (A2, quinta versión)", () => {
  const LARGA = { amplitud: 0.8, velocidad: 0.4 };

  it("va y viene como un barco: sale del centro, frena en los extremos y no da tirones", () => {
    for (const plataforma of [{ amplitud: 0.4, velocidad: 0.2 }, { amplitud: 0.6, velocidad: 0.3 }, LARGA]) {
      // De un extremo al centro, 2 s = 120 pasos en las tres.
      const en = (paso: number) => plataformaEn(paso, plataforma);
      expect(en(0).x).toBe(0);
      expect(en(120).x).toBeCloseTo(plataforma.amplitud, 9);
      expect(en(120).v).toBeCloseTo(0, 9);
      expect(en(240).x).toBeCloseTo(0, 9);
      expect(en(360).x).toBeCloseTo(-plataforma.amplitud, 9);
      for (let paso = 0; paso < 1000; paso++) {
        expect((en(paso + 1).x - en(paso).x) / PASO).toBeCloseTo(en(paso + 0.5).v, 2);
        expect(Math.abs(en(paso + 1).v - en(paso).v)).toBeLessThan(0.02);
      }
    }
    expect(plataformaEn(77, undefined)).toEqual({ x: 0, v: 0 });
  });

  it("la pieza que cuelga va y viene en el mundo como siempre: su x más la de la plataforma", () => {
    const quieta = new Partida(SEMILLA);
    const movil = new Partida(SEMILLA, { plataforma: LARGA });
    for (let n = 0; n < 700; n++) {
      const { colgada, plataforma } = movil.estado();
      expect(plataforma).toBe(plataformaEn(n, LARGA).x);
      expect(colgada!.x + plataforma).toBeCloseTo(quieta.estado().colgada!.x, 9);
      quieta.paso();
      movil.paso();
    }
  });

  it("lo que vuela no sigue a la base; al tocarla, el rozamiento la arrastra", () => {
    // El vuelo, en «al soltarla no se recoloca»; aquí, que al posarse se queda con la base.
    const partida = new Partida(SEMILLA, { plataforma: LARGA });
    jugarConPartida(partida, (p) => sobreObjetivo(p), 4);
    while (partida.fase !== "apuntando" && !partida.terminada) seguir(partida, 1);
    expect(partida.estado().cuerpos).toHaveLength(4);
    const antes = partida.estado().cuerpos.map((c) => c.x);
    seguir(partida, 480);
    for (const [i, c] of partida.estado().cuerpos.entries()) expect(Math.abs(c.x - antes[i]!)).toBeLessThan(0.02);
  });

  it("la torre y las cementadas siguen a la plataforma sin deslizar: la misma posición relativa tras 600 pasos", () => {
    const { partida } = jugarCon((p) => sobreObjetivo(p), MAX_DINAMICAS + 3, { plataforma: LARGA });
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
      // Las sostiene el rozamiento, no un truco: ceden unos milímetros.
      expect(Math.abs(c.x - antes.cuerpos[i]!.x)).toBeLessThan(0.01);
      expect(Math.abs(c.y - antes.cuerpos[i]!.y)).toBeLessThan(0.01);
    }
  });

  it("con viento 0,40, plataforma 0,8 m y la torre a 1 m del centro, siempre se llega a ella en dos vueltas", () => {
    for (const lado of [-1, 1]) {
      const partida = new Partida("nivel-11", { viento: { fuerza: 0.4 }, plataforma: LARGA });
      let maximo = 0;
      for (let n = 0; n < 10; n++) {
        while (partida.fase !== "apuntando" && !partida.terminada) seguir(partida, 1);
        if (partida.terminada) break;
        const { objetivo, altura, colgada } = partida.estado();
        maximo = Math.max(maximo, Math.abs(objetivo));
        // La primera, a 1 m del centro; las demás, encima.
        const blanco = objetivo + (n === 0 ? lado : 0);
        const vueltas = Math.ceil((8 * AMPLITUD) / (colgada!.velocidad * MARCHA * PASO));
        const llega = Array.from({ length: vueltas }, (_, i) => Math.abs(partida.destinoDesde(partida.pasos + i, altura) - blanco)).findIndex((d) => d < 0.08);
        expect(llega).toBeGreaterThanOrEqual(0);
        seguir(partida, llega);
        partida.soltar();
        partida.paso();
      }
      expect(maximo).toBeGreaterThan(0.9);
    }
  });

  const LAS_TRES = [
    { amplitud: 0.4, velocidad: 0.2 },
    { amplitud: 0.6, velocidad: 0.3 },
    { amplitud: 0.8, velocidad: 0.4 },
  ];

  it("prueba dorada con plataforma: una partida fija da siempre los mismos valores", () => {
    const opciones: OpcionesPartida = { plataforma: { amplitud: 0.6, velocidad: 0.3 }, modo: "nivel" };
    const { toques } = jugarCon((p) => sobreObjetivo(p), 10, opciones, "nivel-26");
    expect(resumen(jugar("nivel-26", toques, opciones))).toMatchInlineSnapshot(`
      {
        "altura": 8.052689,
        "indices": [
          0,
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
        ],
        "pasos": 2395,
        "perfectos": 10,
        "piezas": 10,
        "puntos": 550,
        "ultimas": [
          {
            "angulo": -0.015265,
            "x": 0.073083,
            "y": 6.498646,
          },
          {
            "angulo": -0.015843,
            "x": 0.017048,
            "y": 7.349346,
          },
          {
            "angulo": -0.021366,
            "x": 0.093148,
            "y": 7.87954,
          },
        ],
        "vidas": 3,
      }
    `);
  });

  it("prueba dorada con viento y plataforma: una partida fija da siempre los mismos valores", () => {
    const opciones: OpcionesPartida = { viento: { fuerza: 0.4 }, plataforma: LARGA, modo: "nivel" };
    const { toques } = jugarCon((p) => sobreObjetivo(p), 10, opciones, "nivel-38");
    expect(resumen(jugar("nivel-38", toques, opciones))).toMatchInlineSnapshot(`
      {
        "altura": 8.223465,
        "indices": [
          0,
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
        ],
        "pasos": 2526,
        "perfectos": 9,
        "piezas": 10,
        "puntos": 465,
        "ultimas": [
          {
            "angulo": -0.007125,
            "x": 0.06782,
            "y": 5.935283,
          },
          {
            "angulo": -0.006804,
            "x": -0.129105,
            "y": 6.861263,
          },
          {
            "angulo": -0.006735,
            "x": -0.083168,
            "y": 7.79568,
          },
        ],
        "vidas": 3,
      }
    `);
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
    jugarConPartida(partida, (p) => sobreObjetivo(p), 1);
    while (partida.fase !== "apuntando" && !partida.terminada) seguir(partida, 1);
    // La siguiente es la tercera de la secuencia y sale del otro lado, como siempre.
    expect(partida.estado().colgada).toMatchObject({ pieza: p2, x: AMPLITUD });
    seguir(partida, 30);
    expect(partida.guardar()).toBe(true);
    expect(partida.estado().guardada).toEqual({ pieza: p2 });
    expect(partida.estado().colgada).toMatchObject({ pieza: p0, x: AMPLITUD });
    jugarConPartida(partida, (p) => sobreObjetivo(p), 1);
    while (partida.fase !== "apuntando" && !partida.terminada) seguir(partida, 1);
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
    while (partida.fase !== "apuntando" && !partida.terminada) seguir(partida, 1);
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
    while (partida.fase !== "apuntando" && !partida.terminada) seguir(partida, 1, eventos);
    expect(eventos.filter((e) => e.tipo === "caida")).toHaveLength(1);
    expect(partida.puedeGuardar()).toBe(true);
    expect(partida.estado().guardada).toEqual({ pieza: deLaSecuencia(SEMILLA, 1)[0] });
  });

  it("una especial guardada sigue siendo especial al recuperarla, y también la de cemento por objeto", () => {
    // Día 2: la 14 es dorada.
    const partida = new Partida("2026-11-06", GUARDAR);
    const eventos = jugarConPartida(partida, (p) => sobreObjetivo(p), 14);
    while (partida.fase !== "apuntando" && !partida.terminada) seguir(partida, 1, eventos);
    expect(partida.estado().colgada).toMatchObject({ especial: "dorada" });
    expect(partida.guardar()).toBe(true);
    expect(partida.estado().guardada).toMatchObject({ especial: "dorada" });
    expect(partida.estado().colgada).not.toHaveProperty("especial");
    jugarConPartida(partida, (p) => sobreObjetivo(p), 1, eventos);
    while (partida.fase !== "apuntando" && !partida.terminada) seguir(partida, 1, eventos);
    expect(partida.usar("cemento")).toBe(true);
    expect(partida.guardar()).toBe(true);
    expect(partida.estado()).toMatchObject({ colgada: { especial: "dorada" }, guardada: { especial: "cemento" } });
    jugarConPartida(partida, (p) => sobreObjetivo(p), 1, eventos);
    while (partida.fase !== "apuntando" && !partida.terminada) seguir(partida, 1, eventos);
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
        while (partida.fase !== "apuntando" && !partida.terminada) seguir(partida, 1);
        if (cada > 0 && n % cada === 0) partida.guardar();
        vistos.push({ viento: partida.estado().viento, lado: Math.sign(partida.estado().colgada!.x) });
        jugarConPartida(partida, (p) => sobreObjetivo(p), 1);
      }
      return vistos;
    };
    expect(turnos(1)).toEqual(turnos(0));
    expect(turnos(3)).toEqual(turnos(0));
  });


  it("jugar repite los guardados desde `ayudas`", () => {
    const opciones: OpcionesPartida = { guardar: true };
    const partida = new Partida(SEMILLA, opciones);
    const toques: number[] = [];
    const ayudas: Ayuda[] = [];
    for (let n = 0; n < 8; n++) {
      while (partida.fase !== "apuntando" && !partida.terminada) seguir(partida, 1);
      seguir(partida, 10);
      if (n % 2 === 0 && partida.guardar()) ayudas.push({ paso: partida.pasos, tipo: "guardar" });
      while (!sobreObjetivo(partida) && !partida.terminada) seguir(partida, 1);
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
    const partida = new Partida("nivel-11", opciones);
    const toques: number[] = [];
    const ayudas: Ayuda[] = [];
    for (let n = 0; n < 10 && !partida.terminada; n++) {
      while (partida.fase !== "apuntando" && !partida.terminada) seguir(partida, 1);
      if ((n === 3 || n === 7) && partida.guardar()) ayudas.push({ paso: partida.pasos, tipo: "guardar" });
      while (!sobreObjetivo(partida) && !partida.terminada) seguir(partida, 1);
      toques.push(partida.pasos);
      partida.soltar();
      seguir(partida, 1);
    }
    expect(ayudas).toHaveLength(2);
    expect(resumen(jugar("nivel-11", toques, { ...opciones, ayudas }))).toMatchInlineSnapshot(`
      {
        "altura": 6.763038,
        "indices": [
          0,
          1,
          2,
          4,
          5,
          6,
          7,
          3,
          9,
          10,
        ],
        "pasos": 2270,
        "perfectos": 10,
        "piezas": 10,
        "puntos": 550,
        "ultimas": [
          {
            "angulo": 0.013789,
            "x": -0.425288,
            "y": 5.161328,
          },
          {
            "angulo": 0.013892,
            "x": -0.473325,
            "y": 5.729974,
          },
          {
            "angulo": 0.013922,
            "x": -0.350653,
            "y": 6.426386,
          },
        ],
        "vidas": 3,
      }
    `);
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
    const { toques } = jugarCon((p) => sobreObjetivo(p), 12, NIVEL, "nivel-41");
    expect(resumen(jugar("nivel-41", toques, NIVEL))).toMatchInlineSnapshot(`
      {
        "altura": 9.379791,
        "indices": [
          0,
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10,
          11,
        ],
        "pasos": 2643,
        "perfectos": 12,
        "piezas": 12,
        "puntos": 730,
        "ultimas": [
          {
            "angulo": -0.00127,
            "x": 0.308969,
            "y": 7.521067,
          },
          {
            "angulo": -0.000517,
            "x": 0.243131,
            "y": 8.080713,
          },
          {
            "angulo": 0.010096,
            "x": 0.305129,
            "y": 8.802649,
          },
        ],
        "vidas": 3,
      }
    `);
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
        while (partida.fase !== "apuntando" && !partida.terminada) partida.paso();
      }
    }
    expect(especiales).toBeGreaterThan(0);
  });

  it("sigue siendo de hielo guardada, soltada y de vuelta; con el objeto de cemento, ya no", () => {
    const partida = new Partida("nivel-41", NIVEL);
    // La primera de hielo es la 3 de la secuencia.
    jugarConPartida(partida, (p) => sobreObjetivo(p), 3);
    while (partida.fase !== "apuntando" && !partida.terminada) partida.paso();
    expect(partida.estado().colgada).toMatchObject({ hielo: true });
    expect(partida.guardar()).toBe(true);
    expect(partida.estado()).toMatchObject({ guardada: { hielo: true } });
    jugarConPartida(partida, (p) => sobreObjetivo(p), 1);
    while (partida.fase !== "apuntando" && !partida.terminada) partida.paso();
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
        const torcido = (p: Partida) => sobreObjetivo(p, suelta % 2 === 0 ? 0.25 : -0.25) && ++suelta > 0;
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

  it("simulacion.ts, puntuacion.ts, ritmo.ts, especiales.ts, idioma.ts, viento.ts, hielo.ts, movimiento.ts y bultos.ts no usan reloj, azar ni trigonometría propia", () => {
    for (const archivo of ["logica/simulacion.ts", "logica/puntuacion.ts", "logica/ritmo.ts", "logica/especiales.ts", "logica/idioma.ts", "logica/viento.ts", "logica/hielo.ts", "logica/movimiento.ts", "logica/bultos.ts"]) {
      const codigo = readFileSync(new URL(archivo, raiz), "utf8");
      for (const prohibido of ["Math.random", "Date.now", "performance.now", "Math.sin", "Math.cos"]) {
        expect(codigo).not.toContain(prohibido);
      }
    }
  });
});
