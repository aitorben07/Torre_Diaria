import { describe, expect, it } from "vitest";
import { blancoDe, jugarConPerfil, llegaA, PERFILES } from "../../scripts/duracion.ts";
import { PACIENCIA, PUNTOS_BANDADA, PUNTOS_BICHO, PUNTOS_JEFE_VENCIDO, visitaDe } from "./bichos.ts";
import { balanceoEn } from "./movimiento.ts";
import { DOS_TORRES, nivelPorNumero, opcionesDeNivel } from "./niveles.ts";
import { jugar, Partida, type Evento, type OpcionesPartida } from "./simulacion.ts";

/** Juega soltando cuando la pieza iría a parar a `apunta`, y devuelve los eventos y los toques. */
function jugarA(semilla: string, opciones: OpcionesPartida, apunta: (p: Partida) => number, sueltas: number) {
  const partida = new Partida(semilla, opciones);
  const eventos: Evento[] = [];
  const toques: number[] = [];
  while (toques.length < sueltas && !partida.terminada && partida.pasos < 40_000) {
    if (llegaA(partida, apunta(partida))) {
      toques.push(partida.pasos);
      partida.soltar();
    }
    partida.paso();
    eventos.push(...partida.tomarEventos());
  }
  while (partida.fase !== "apuntando" && !partida.terminada) {
    partida.paso();
    eventos.push(...partida.tomarEventos());
  }
  return { partida, eventos, toques };
}
const deBicho = (eventos: Evento[], que: string) => eventos.filter((e) => e.tipo === "bicho" && e.que === que);
const alBicho = (p: Partida) => p.estado().bicho?.x ?? p.estado().objetivo;
const alCentro = (p: Partida) => p.estado().objetivo;

describe("la despistada (novena versión)", () => {
  const opciones: OpcionesPartida = { bichos: { despistada: { desde: 2, cada: 2 } } };

  it("viene desde su altura, y aplastarla da puntos sin tocar el combo ni las vidas", () => {
    const { eventos, partida } = jugarA("gaviota-1", opciones, alBicho, 12);
    const aplastadas = deBicho(eventos, "aplastado");
    expect(aplastadas.length).toBeGreaterThan(0);
    expect(partida.resultado().bichos).toBe(aplastadas.length);
    for (const e of aplastadas) expect(e).toMatchObject({ bicho: "despistada", puntos: PUNTOS_BICHO.despistada });
    for (const e of deBicho(eventos, "llega")) expect((e as { y: number }).y).toBeGreaterThanOrEqual(1.9);
  });

  it("si la pieza no le cae encima, se va; nunca hay dos a la vez", () => {
    let vivas = 0;
    for (const semilla of ["a", "b", "c", "d"]) {
      vivas = 0;
      for (const e of jugarA(semilla, opciones, alCentro, 14).eventos) {
        if (e.tipo !== "bicho") continue;
        vivas += e.que === "llega" ? 1 : -1;
        expect(vivas === 0 || vivas === 1).toBe(true);
      }
    }
  });

  it("no cambia la torre: la misma partida con y sin ella acaba igual, salvo los puntos", () => {
    const { toques, partida } = jugarA("gaviota-2", opciones, alCentro, 14);
    const sin = jugar("gaviota-2", toques);
    const con = jugar("gaviota-2", toques, opciones);
    expect(con.posiciones).toEqual(sin.posiciones);
    expect(con.puntos - sin.puntos).toBe((con.bichos ?? 0) * PUNTOS_BICHO.despistada);
    expect(con.puntos).toBe(partida.resultado().puntos);
    expect(sin.bichos).toBeUndefined();
  });
});

describe("el que pica (décima versión)", () => {
  const opciones: OpcionesPartida = { bichos: { carpintero: { desde: 1.5, cada: 3 } } };
  /** Lejos de él, pero sobre la torre. */
  const alOtroLado = (p: Partida) => {
    const { bicho, objetivo } = p.estado();
    return bicho ? objetivo - Math.sign(bicho.x - objetivo) * 0.28 : objetivo;
  };

  it(`sin aplastarlo en ${PACIENCIA} piezas se lleva la última, sin quitar vida; aplastado, no`, () => {
    let tiradas = 0;
    for (const semilla of ["p1", "p2", "p3", "p4", "p5", "p6"]) {
      const { eventos } = jugarA(semilla, opciones, alOtroLado, 14);
      for (const [i, e] of eventos.entries()) {
        if (e.tipo !== "tirada") continue;
        tiradas++;
        expect(eventos.slice(0, i).some((a) => a.tipo === "bicho" && a.que === "pica")).toBe(true);
        expect(eventos[i + 1]).toMatchObject({ tipo: "bicho", que: "huye" });
        expect(eventos.some((a) => a.tipo === "caida" && a.paso === e.paso)).toBe(false);
      }
    }
    expect(tiradas).toBeGreaterThan(0);
  });

  it("el jefe aguanta sus golpes, y al último acaba el nivel", () => {
    const jefe: OpcionesPartida = { vidas: 3, objetivo: { tipo: "jefe" }, bichos: { jefe: { desde: 0, vidas: 3 } }, formas: "faciles", modo: "nivel" };
    const { eventos, partida } = jugarA("jefe-1", jefe, (p) => blancoDe(p.estado()), 40);
    expect(partida.resultado()).toMatchObject({ victoria: true, bichos: 3 });
    expect(deBicho(eventos, "golpe")).toHaveLength(2);
    expect(deBicho(eventos, "aplastado")).toEqual([expect.objectContaining({ bicho: "jefe", puntos: PUNTOS_BICHO.jefe + PUNTOS_JEFE_VENCIDO })]);
  });
});

describe("con cemento", () => {
  it("también aplasta: el jefe se vence solo con cementos", () => {
    const partida = new Partida("jefe-cemento", { vidas: 3, objetivo: { tipo: "jefe" }, bichos: { jefe: { desde: 0, vidas: 3 }, despistada: { desde: 0, cada: 1 } }, formas: "faciles", modo: "nivel" });
    let pica = false;
    while (!partida.terminada && partida.pasos < 20_000) {
      const e = partida.estado();
      if (e.colgada && e.colgada.especial !== "cemento") partida.usar("cemento");
      if (llegaA(partida, blancoDe(partida.estado()))) partida.soltar();
      partida.paso();
      pica ||= partida.tomarEventos().some((x) => x.tipo === "bicho" && x.bicho === "despistada" && x.que === "pica");
    }
    expect(partida.resultado().victoria).toBe(true);
    expect(pica).toBe(false);
  });
});

describe("la bandada (décima versión)", () => {
  const opciones: OpcionesPartida = { bichos: { bandada: { desde: 1, cada: 2 } }, formas: "faciles" };
  it("se anuncia siempre antes; un perfecto la espanta y, si no, empuja un poco, casi nunca un cuarto de metro", () => {
    const { eventos } = jugarA("bandada-1", opciones, alCentro, 16);
    const suyas = eventos.filter((e) => e.tipo === "bandada");
    expect(suyas.filter((e) => e.que === "avisa").length).toBeGreaterThan(3);
    for (const [i, e] of suyas.entries()) if (e.que !== "avisa") expect(suyas[i - 1]).toMatchObject({ que: "avisa", lado: e.lado });
    for (const e of suyas.filter((x) => x.que === "espantada")) expect(e.puntos).toBe(PUNTOS_BANDADA);

    // Soltando un poco descentrado, a un lado y a otro: cuánto se mueve la pieza empujada en el segundo siguiente.
    let medidas = 0;
    let cerca = 0;
    for (const semilla of ["b1", "b2", "b3"]) {
      const partida = new Partida(semilla, opciones);
      let vigilada: { x: number; hasta: number; pieza: unknown } | null = null;
      let lado = 0.22;
      while (partida.pasos < 4000 && !partida.terminada) {
        const e = partida.estado();
        if (vigilada && partida.pasos >= vigilada.hasta) {
          const cuerpo = e.cuerpos.find((c) => c.pieza === vigilada!.pieza);
          if (cuerpo && Math.abs(cuerpo.x - vigilada.x) < 0.25) cerca++;
          vigilada = null;
          medidas++;
        }
        if (!vigilada && llegaA(partida, e.objetivo + lado)) {
          partida.soltar();
          lado = -lado;
        }
        partida.paso();
        const { cuerpos } = partida.estado();
        if (partida.tomarEventos().some((x) => x.tipo === "bandada" && x.que === "empuja")) vigilada = { x: cuerpos.at(-1)!.x, hasta: partida.pasos + 60, pieza: cuerpos.at(-1)!.pieza };
      }
    }
    expect(medidas).toBeGreaterThan(15);
    // Alguna, ya mal puesta, acaba de irse: no más de una de cada seis.
    expect(cerca / medidas).toBeGreaterThan(5 / 6);
  });
});

describe("grúa, balcones y torres", () => {
  it("el balanceo es suave, no pasa de su amplitud y vuelve a su sitio", () => {
    const grua = { amplitud: 0.5, periodo: 120 };
    for (let n = 0; n < 240; n++) {
      expect(Math.abs(balanceoEn(n, grua).x)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(balanceoEn(n + 1, grua).x - balanceoEn(n, grua).x)).toBeLessThan(0.03);
    }
    expect(balanceoEn(30, grua).x).toBeCloseTo(0.5);
    expect(balanceoEn(90, grua).x).toBeCloseTo(-0.5);
    expect(balanceoEn(120, grua).x).toBe(0);
    expect(balanceoEn(7, undefined).x).toBe(0);
  });

  it("cada amiga sube a bordo una vez, cuando la torre llega a su balcón y se queda quieta, y es una pieza más", () => {
    const { eventos, partida } = jugarA("balcones-1", { vidas: 3, formas: "faciles", balcones: [1.6, 3], objetivo: { tipo: "balcones", balcones: 2 }, modo: "nivel" }, (p) => blancoDe(p.estado()), 30);
    const suben = eventos.filter((e) => e.tipo === "aBordo");
    expect(suben.map((e) => e.balcon)).toEqual([0, 1]);
    for (const e of suben) {
      expect(e.y).toBeGreaterThanOrEqual([1.6, 3][e.balcon]! - 0.35);
      // Sube en el paso en que se coloca una pieza, no mientras vuela.
      expect(eventos.some((x) => x.tipo === "colocada" && x.paso === e.paso)).toBe(true);
    }
    expect(partida.estado().balcones!.every((b) => b.subida)).toBe(true);
    expect(partida.resultado().victoria).toBe(true);
  });

  it("con dos torres, se gana cuando las dos llegan", () => {
    const opciones: OpcionesPartida = { vidas: 3, formas: "faciles", torres: [{ x: -1.9, medio: 1.1 }, { x: 1.9, medio: 1.1 }], objetivo: { tipo: "torres", metros: 3 }, modo: "nivel" };
    const { partida } = jugarA("torres-1", opciones, (p) => blancoDe(p.estado()), 40);
    expect(partida.resultado().victoria).toBe(true);
    expect(partida.estado().columnas!.every((c) => c.altura >= 3)).toBe(true);
    expect(jugarConPerfil("torres-1", PERFILES[2]!, opciones).victoria).toBe(true);
  });

  it.each([false, true])("un tablón entre las dos bases no vale: cae y quita una vida (de cemento: %s)", (cemento) => {
    const partida = new Partida("puente", { vidas: 1, torres: DOS_TORRES, objetivo: { tipo: "torres", metros: 3 }, modo: "nivel" });
    while (!partida.terminada && partida.pasos < 20_000) {
      const { colgada } = partida.estado();
      if (colgada && Math.abs(colgada.x) < 0.05) {
        if (cemento) partida.usar("cemento");
        partida.soltar();
      }
      partida.paso();
    }
    expect(partida.resultado()).toMatchObject({ victoria: false, vidas: 0, piezas: 0 });
    expect(partida.estado().cuerpos.filter((c) => Math.abs(c.x) < 0.6 && c.y > 0)).toEqual([]);
  });

  it("con base móvil y dos torres, soltar cuando toca lleva la pieza al centro de la suya", () => {
    const opciones: OpcionesPartida = { vidas: 3, formas: "faciles", torres: DOS_TORRES, plataforma: { amplitud: 0.6, velocidad: 0.3 }, velocidad: 1.6, objetivo: { tipo: "torres", metros: 9 }, modo: "nivel" };
    // Las primeras, todas a la derecha, para que quede más alta; después, a las dos.
    let n = 0;
    const { eventos, partida } = jugarA("guias", opciones, (p) => p.estado().columnas![n < 5 || n % 2 === 0 ? 1 : 0]!.x, 1);
    while (n < 13 && !partida.terminada) {
      if (llegaA(partida, partida.estado().columnas![n < 5 || n % 2 === 0 ? 1 : 0]!.x)) {
        partida.soltar();
        n++;
      }
      partida.paso();
      eventos.push(...partida.tomarEventos());
    }
    const colocadas = eventos.filter((e) => e.tipo === "colocada");
    expect(colocadas.length).toBeGreaterThanOrEqual(11);
    expect(colocadas.filter((e) => e.calidad === "perfecto").length).toBeGreaterThan(colocadas.length / 2);
  });

  it("quién viene solo depende de la semilla, el turno y la altura", () => {
    const bichos = { despistada: { desde: 5, cada: 4 } };
    const turnos = Array.from({ length: 40 }, (_, t) => visitaDe("x", t, 6, bichos));
    expect(turnos.filter(Boolean)).toHaveLength(10);
    expect(Array.from({ length: 40 }, (_, t) => visitaDe("x", t, 4.9, bichos)).some(Boolean)).toBe(false);
  });
});
