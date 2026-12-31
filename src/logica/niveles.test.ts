import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { llegaA } from "../../scripts/duracion.ts";
import { PREMIO_ESTRELLA, PREMIO_MUNDO } from "./economia.ts";
import {
  contarDerrota,
  derrotasSeguidas,
  estrellasDe,
  mundoAbierto,
  mundoDe,
  MUNDOS,
  NIVELES,
  nivelesDe,
  nivelDisponible,
  nivelPasado,
  nivelPorNumero,
  opcionesDeNivel,
  registrarNivel,
  textoObjetivo,
  totalEstrellas,
  ultimoDisponible,
} from "./niveles.ts";
import { especialDe } from "./especiales.ts";
import { METROS_HITO, PUNTOS_COLOCADA, PUNTOS_HITO } from "./puntuacion.ts";
import { generarSecuencia, Secuencia } from "./piezas.ts";
import { CLAVE_PROGRESO, Guardado, progresoVacio, type Progreso } from "./progreso.ts";
import { evaluarObjetivo, jugar, Partida, pasoDe, type Evento } from "./simulacion.ts";

const conEstrellas = (niveles: Record<number, number>): Progreso => ({ ...progresoVacio(), niveles });

describe("tabla de niveles (E1)", () => {
  it("hay 55 niveles en cuatro mundos, cada uno con objetivo válido, tres umbrales en orden y semilla distinta", () => {
    expect(NIVELES).toHaveLength(55);
    expect(new Set(NIVELES.map((n) => n.semilla)).size).toBe(55);
    expect(MUNDOS.map(({ id }) => nivelesDe(id).map((n) => n.numero))).toEqual([
      Array.from({ length: 10 }, (_, i) => i + 1),
      Array.from({ length: 15 }, (_, i) => i + 11),
      Array.from({ length: 15 }, (_, i) => i + 26),
      Array.from({ length: 15 }, (_, i) => i + 41),
    ]);
    for (const [i, nivel] of NIVELES.entries()) {
      expect(nivel.numero).toBe(i + 1);
      expect(nivel.semilla).toMatch(new RegExp(`^nivel-${i + 1}${i < 3 || i === 4 ? "" : "-\\d+"}$`));
      // Por piezas, menos es mejor.
      const [primero, segundo, tercero] = nivel.estrellasPor === "puntos" ? [nivel.p1, nivel.p2, nivel.p3] : [nivel.p3, nivel.p2, nivel.p1];
      expect(primero).toBeGreaterThan(0);
      expect(primero).toBeLessThan(segundo);
      expect(segundo).toBeLessThan(tercero);
      expect(nivel.vidas).toBeGreaterThanOrEqual(1);
      expect(nivel.vidas).toBeLessThanOrEqual(3);
      const valores = Object.entries(nivel.objetivo).filter(([clave]) => clave !== "tipo").map(([, valor]) => valor);
      if (nivel.objetivo.tipo !== "jefe") expect(valores.length).toBeGreaterThan(0);
      for (const valor of valores) expect(Number.isInteger(valor) && (valor as number) > 0).toBe(true);
    }
    expect(NIVELES.filter((n) => n.jefe).map((n) => n.numero)).toEqual([10, 25, 40, 55]);
  });

  it("cada objetivo nuevo lleva lo que hace falta para cumplirlo, y cada mundo acaba en batalla (décima versión)", () => {
    expect(nivelesDe("puerto").map((n) => textoObjetivo(n))).toEqual([
      "Coloca 5 piezas",
      "Llega a 3 m",
      "Haz 4 perfectos",
      "Recoge a 3 amigas",
      "Haz un combo de 4",
      "Llega a 7 m",
      "Aplasta 3 bichos",
      "Coloca 12 piezas",
      "Recoge a 4 amigas",
      "Vence al jefe",
    ]);
    for (const n of NIVELES) {
      const { objetivo: o, bichos, balcones } = n;
      if (o.tipo === "balcones") expect(balcones, `nivel ${n.numero}`).toHaveLength(o.balcones);
      if (o.tipo === "bichos") expect(bichos?.despistada ?? bichos?.carpintero, `nivel ${n.numero}`).toBeDefined();
      expect(o.tipo === "jefe", `nivel ${n.numero}`).toBe(n.jefe);
      expect(bichos?.jefe !== undefined, `nivel ${n.numero}`).toBe(n.jefe);
      if (balcones) expect(opcionesDeNivel(n).balcones).toEqual(balcones);
      expect(n.torres !== undefined, `nivel ${n.numero}`).toBe(o.tipo === "torres");
    }
  });

  it("cada 5 niveles como mucho hay algo nuevo hasta el 26, y cada novedad se estrena sola", () => {
    const de = (n: (typeof NIVELES)[number]) => [n.viento && "viento", n.plataforma && "base", n.hielo && "hielo", n.grua && "grua", n.balcones && "balcones", n.torres && "torres", n.bichos?.despistada && "despistado", n.bichos?.carpintero && "pica", n.bichos?.bandada && "bandada", n.bichos?.jefe && "jefe"].filter(Boolean) as string[];
    const vistas = new Map<string, number>();
    for (const n of NIVELES) {
      const nuevas = de(n).filter((x) => !vistas.has(x));
      expect(nuevas.length, `nivel ${n.numero}`).toBeLessThanOrEqual(1);
      for (const x of nuevas) vistas.set(x, n.numero);
    }
    expect(Object.fromEntries(vistas)).toEqual({ balcones: 4, grua: 6, despistado: 7, base: 8, jefe: 10, viento: 11, pica: 14, bandada: 18, torres: 20, hielo: 41 });
  });

  it("el objetivo de cada nivel cabe en una frase de 40 caracteres como mucho (E3)", () => {
    for (const nivel of NIVELES) expect(textoObjetivo(nivel).length).toBeLessThanOrEqual(40);
    // Y con números grandes también.
    expect(textoObjetivo({ vidas: 1, objetivo: { tipo: "alturaConPiezas", metros: 100, piezas: 120 } }).length).toBeLessThanOrEqual(40);
  });

  it("sin opciones de nivel la secuencia es la de siempre; con ellas cambian las formas", () => {
    const deSiempre = generarSecuencia("2026-11-20", 50);
    const conDefecto = new Secuencia("2026-11-20", {});
    expect(deSiempre.map((_, i) => conDefecto.pieza(i))).toEqual(deSiempre);
    const faciles = new Secuencia("nivel-1", { formas: "faciles" });
    for (let i = 0; i < 200; i++) expect(["bloque", "tablon", "cuadrado"]).toContain(faciles.pieza(i).forma);
  });

  it("la velocidad del nivel es la de su primera pieza (B1 de la tercera versión)", () => {
    const partida = new Partida("nivel-1", { velocidad: 0.9, formas: "faciles" });
    const { velocidad, pieza } = partida.estado().colgada!;
    expect(velocidad / pasoDe(pieza)).toBeCloseTo(0.9, 9);
  });

  it("los niveles 1 a 3 no tienen piezas especiales; desde el 4, sí (H1)", () => {
    expect(NIVELES.map((n) => opcionesDeNivel(n).especiales ?? true)).toEqual(NIVELES.map((n) => n.numero > 3));
  });
});

describe("mundos (C de la quinta versión)", () => {
  it("los niveles 1, 2, 3 y 5 son los de siempre: semilla y opciones", () => {
    const comun = { modo: "nivel", vidas: 3 };
    expect([1, 2, 3, 5].map((n) => ({ semilla: nivelPorNumero(n)!.semilla, opciones: opcionesDeNivel(nivelPorNumero(n)!) }))).toEqual([
      { semilla: "nivel-1", opciones: { ...comun, velocidad: 1.1, formas: "faciles", objetivo: { tipo: "piezas", piezas: 5 }, especiales: false } },
      { semilla: "nivel-2", opciones: { ...comun, velocidad: 1.1, formas: "faciles", objetivo: { tipo: "altura", metros: 3 }, especiales: false } },
      { semilla: "nivel-3", opciones: { ...comun, velocidad: 1.1, formas: "faciles", objetivo: { tipo: "perfectos", perfectos: 4 }, especiales: false } },
      { semilla: "nivel-5", opciones: { ...comun, velocidad: 1.0, formas: "todas", objetivo: { tipo: "combo", combo: 4 } } },
    ]);
  });

  it("cada mundo tiene lo suyo: viento la Ciudad, base móvil las Nubes y hielo el Glaciar, cada vez más (menos en las dos torres del 54); desde el 11 se puede guardar", () => {
    expect(nivelesDe("ciudad").every((n) => n.viento)).toBe(true);
    expect(nivelesDe("nubes").every((n) => n.plataforma)).toBe(true);
    expect(nivelesDe("glaciar").map((n) => opcionesDeNivel(n).hielo?.cada)).toEqual([4, 4, 4, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2, 3, 2]);
    expect(NIVELES.filter((n) => n.numero <= 40 && n.hielo)).toEqual([]);
    for (const n of NIVELES) expect(opcionesDeNivel(n).guardar, `nivel ${n.numero}`).toBe(n.numero >= 11 ? true : undefined);
  });

  it("con plataforma móvil la pieza va siempre a más de 1,3 m/s: a esa velocidad se cruzan siempre en el mismo sitio", () => {
    for (const n of NIVELES.filter((n) => n.plataforma)) expect(n.velocidad, `nivel ${n.numero}`).toBeGreaterThan(1.3);
  });

  it("cada mundo nuevo tiene 5 tipos de objetivo o más, ninguno en más de 4 niveles ni dos veces seguidas", () => {
    for (const mundo of ["ciudad", "nubes", "glaciar"] as const) {
      const tipos = nivelesDe(mundo).map((n) => n.objetivo.tipo);
      const veces = new Map<string, number>();
      for (const tipo of tipos) veces.set(tipo, (veces.get(tipo) ?? 0) + 1);
      expect(veces.size, mundo).toBeGreaterThanOrEqual(5);
      expect(Math.max(...veces.values()), mundo).toBeLessThanOrEqual(4);
      expect(tipos.filter((tipo, i) => i > 0 && tipo === tipos[i - 1]), mundo).toEqual([]);
    }
  });

  it("mundoDe da el mundo de cada nivel", () => {
    expect([1, 10, 11, 25, 26, 40, 41, 55].map((n) => mundoDe(n).id)).toEqual(["puerto", "puerto", "ciudad", "ciudad", "nubes", "nubes", "glaciar", "glaciar"]);
  });
});

describe("objetivos de la partida (E1)", () => {
  const marca = { piezas: 0, altura: 0, perfectos: 0, combo: 0, puntos: 0 };

  it("cada tipo se cumple al llegar a su cifra", () => {
    expect(evaluarObjetivo({ tipo: "piezas", piezas: 5 }, { ...marca, piezas: 4 })).toBe("sigue");
    expect(evaluarObjetivo({ tipo: "piezas", piezas: 5 }, { ...marca, piezas: 5 })).toBe("cumplido");
    expect(evaluarObjetivo({ tipo: "altura", metros: 3 }, { ...marca, altura: 3.01 })).toBe("cumplido");
    expect(evaluarObjetivo({ tipo: "perfectos", perfectos: 2 }, { ...marca, perfectos: 1 })).toBe("sigue");
    expect(evaluarObjetivo({ tipo: "combo", combo: 3 }, { ...marca, combo: 3 })).toBe("cumplido");
    expect(evaluarObjetivo({ tipo: "puntos", puntos: 400 }, { ...marca, puntos: 399 })).toBe("sigue");
  });

  it("«8 m con como mucho 12 piezas» se pierde al colocar la 12 sin llegar", () => {
    const objetivo = { tipo: "alturaConPiezas", metros: 8, piezas: 12 } as const;
    expect(evaluarObjetivo(objetivo, { ...marca, piezas: 11, altura: 7 })).toBe("sigue");
    expect(evaluarObjetivo(objetivo, { ...marca, piezas: 12, altura: 7.9 })).toBe("fallado");
    expect(evaluarObjetivo(objetivo, { ...marca, piezas: 12, altura: 8 })).toBe("cumplido");
  });

  it("«coloca 5 piezas» acaba con victoria justo cuando la quinta cuenta como colocada", () => {
    const nivel = nivelPorNumero(1)!;
    const partida = new Partida(nivel.semilla, opcionesDeNivel(nivel));
    const eventos: Evento[] = [];
    while (!partida.terminada && partida.pasos < 20_000) {
      const { colgada, objetivo } = partida.estado();
      if (colgada && Math.abs(colgada.x - objetivo) < 0.3) partida.soltar();
      partida.paso();
      const nuevos = partida.tomarEventos();
      eventos.push(...nuevos);
      // Hasta la quinta, la partida sigue.
      if (eventos.filter((e) => e.tipo === "colocada").length < 5) expect(partida.terminada).toBe(false);
    }
    const colocadas = eventos.filter((e) => e.tipo === "colocada");
    expect(colocadas).toHaveLength(5);
    const fin = eventos.at(-1)!;
    expect(fin).toMatchObject({ tipo: "fin", victoria: true, paso: colocadas[4]!.paso });
    expect(partida.resultado()).toMatchObject({ victoria: true, piezas: 5, terminada: true });
  });

  it("sin vidas el nivel acaba sin victoria", () => {
    const nivel = nivelPorNumero(17)!;
    // Una sola vida y la primera pieza soltada en el extremo: cae y se acaba.
    const r = jugar(nivel.semilla, [0], { ...opcionesDeNivel(nivel), grua: undefined, vidas: 1, maxPasos: 5000 });
    expect(r).toMatchObject({ terminada: true, victoria: false, vidas: 0 });
  });

  it("prueba dorada del nivel 1: semilla, toques y resultado fijados", () => {
    // Cinco piezas a donde está la torre; si cambian la física, las piezas o
    // las reglas, falla a propósito.
    const nivel = nivelPorNumero(1)!;
    expect(nivel.velocidad).toBe(1.1);
    const partida = new Partida(nivel.semilla, opcionesDeNivel(nivel));
    const toques: number[] = [];
    while (!partida.terminada && partida.pasos < 10_000) {
      if (llegaA(partida, partida.estado().objetivo) && partida.soltar()) toques.push(partida.pasos);
      partida.paso();
    }
    const r = jugar(nivel.semilla, toques, opcionesDeNivel(nivel));
    expect({ toques, puntos: r.puntos, piezas: r.piezas, perfectos: r.perfectos, comboMax: r.comboMax, pasos: r.pasos, victoria: r.victoria, altura: Math.round(r.altura * 1e6) / 1e6 }).toMatchInlineSnapshot(`
      {
        "altura": 4.113846,
        "comboMax": 5,
        "pasos": 1061,
        "perfectos": 5,
        "piezas": 5,
        "puntos": 200,
        "toques": [
          174,
          379,
          578,
          778,
          1010,
        ],
        "victoria": true,
      }
    `);
  });
});

describe("ayuda por derrotas seguidas (sexta versión)", () => {
  const conDerrotas = (numero: number, derrotas: number) => opcionesDeNivel(nivelPorNumero(numero)!, derrotas);

  it("con 3, una vida más sin pasar de 3; con 6, además la pieza más lenta y medio viento; antes del 4, nada", () => {
    const nivel = opcionesDeNivel(nivelPorNumero(23)!);
    expect(nivel).toMatchObject({ vidas: 3, velocidad: 1.5, viento: { fuerza: 0.4 }, grua: { amplitud: 0.5, periodo: 140 } });
    for (const n of [0, 1, 2]) expect(conDerrotas(23, n)).toEqual(nivel);
    for (const n of [3, 5]) expect(conDerrotas(17, n)).toEqual({ ...opcionesDeNivel(nivelPorNumero(17)!), vidas: 3 });
    for (const n of [6, 60]) expect(conDerrotas(23, n)).toEqual({ ...nivel, vidas: 3, velocidad: 0.7, viento: { fuerza: 0.2 }, grua: { amplitud: 0.25, periodo: 140 } });
    // Con 3 vidas ya no hay sitio para otra; sin viento, el campo no aparece.
    expect(conDerrotas(9, 3)).toEqual(opcionesDeNivel(nivelPorNumero(9)!));
    expect(conDerrotas(8, 6)).toEqual({ ...opcionesDeNivel(nivelPorNumero(8)!), velocidad: 0.7 });
    // La grúa se balancea la mitad (décima versión).
    expect(conDerrotas(6, 6).grua).toEqual({ amplitud: 0.175, periodo: 160 });
    for (const n of [1, 2, 3]) expect(conDerrotas(n, 9)).toEqual(opcionesDeNivel(nivelPorNumero(n)!));
  });

  it("con plataforma, la pieza ayudada no va a la par de la plataforma: fuera de 1,1 a 1,5 m/s", () => {
    for (const n of NIVELES.filter((n) => n.plataforma)) {
      const { velocidad } = conDerrotas(n.numero, 6);
      expect(velocidad! <= 1.1 || velocidad! >= 1.5, `nivel ${n.numero}`).toBe(true);
    }
  });

  it("cuenta las seguidas en un mismo nivel, y ganar las pone a 0", () => {
    let p = progresoVacio();
    for (let i = 0; i < 3; i++) p = contarDerrota(p, 9, false);
    expect(derrotasSeguidas(p, 9)).toBe(3);
    expect(derrotasSeguidas(p, 10)).toBe(0);
    // Perder en otro empieza de nuevo.
    expect(contarDerrota(p, 10, false).v6.derrotas).toEqual({ nivel: 10, seguidas: 1 });
    const ganado = contarDerrota(p, 9, true);
    expect(ganado.v6.derrotas).toEqual({ nivel: 0, seguidas: 0 });
    expect(contarDerrota(ganado, 9, true)).toBe(ganado);
  });
});

describe("estrellas, desbloqueo y premios (E1)", () => {
  const nivel = nivelPorNumero(8)!;

  it("por puntos, 1, 2 y 3 estrellas con p1, p2 y p3; sin llegar a p1 o sin cumplir, ninguna", () => {
    const con = (puntos: number, victoria = true) => estrellasDe(nivel, { victoria, puntos, piezas: 14 });
    expect(nivel.estrellasPor).toBe("puntos");
    expect([nivel.p1 - 1, nivel.p1, nivel.p2 - 1, nivel.p2, nivel.p3 - 1, nivel.p3].map((n) => con(n))).toEqual([0, 1, 1, 2, 2, 3]);
    expect(con(99_999, false)).toBe(0);
  });

  it("en los que no van de colocar o subir cuentan las piezas, y menos es mejor", () => {
    for (const n of NIVELES) expect(n.estrellasPor === "puntos", `nivel ${n.numero}`).toBe(["piezas", "altura", "alturaConPiezas"].includes(n.objetivo.tipo));
    const dieciseis = nivelPorNumero(16)!;
    const con = (piezas: number, victoria = true) => estrellasDe(dieciseis, { victoria, puntos: 750, piezas });
    expect([dieciseis.p1 + 1, dieciseis.p1, dieciseis.p2 + 1, dieciseis.p2, dieciseis.p3 + 1, dieciseis.p3].map((n) => con(n))).toEqual([0, 1, 1, 2, 2, 3]);
    expect(con(1, false)).toBe(0);
  });

  it("en todos los niveles se puede ganar con 0 estrellas", () => {
    for (const n of NIVELES) {
      // Todas las piezas mal puestas (sin perfectos ni buenos), una encima de otra, hasta cumplir el objetivo.
      const secuencia = new Secuencia(n.semilla, { formas: n.formas });
      const marca = { piezas: 0, altura: 0, perfectos: 0, combo: 0, puntos: 0 };
      if (n.estrellasPor === "piezas") {
        // Un acierto que llega tarde: el objetivo se cumple con más piezas de las que pide la primera estrella.
        Object.assign(marca, { piezas: n.p1 + 1, perfectos: 100, combo: 100, puntos: 9999, balcones: 9, bichos: 99, jefe: true, torres: 99 });
      } else {
        while (evaluarObjetivo(n.objetivo, marca) === "sigue") {
          const especial = opcionesDeNivel(n).especiales === false ? null : especialDe(n.semilla, marca.piezas);
          marca.altura += secuencia.pieza(marca.piezas).alto;
          marca.puntos += PUNTOS_COLOCADA * (especial === "dorada" ? 2 : 1);
          marca.piezas++;
        }
        marca.puntos += PUNTOS_HITO * Math.floor(marca.altura / METROS_HITO);
      }
      expect(evaluarObjetivo(n.objetivo, marca), `nivel ${n.numero}`).toBe("cumplido");
      expect(estrellasDe(n, { ...marca, victoria: true }), `nivel ${n.numero}`).toBe(0);
    }
  });

  it("con progreso nuevo solo está el nivel 1; el n+1 se abre al completar el n", () => {
    const nuevo = progresoVacio();
    expect(NIVELES.filter((n) => nivelDisponible(nuevo, n.numero)).map((n) => n.numero)).toEqual([1]);
    expect(ultimoDisponible(nuevo)).toBe(1);
    const conTres = conEstrellas({ 1: 1, 2: 3, 3: 2 });
    expect(nivelDisponible(conTres, 4)).toBe(true);
    expect(nivelDisponible(conTres, 5)).toBe(false);
    expect(ultimoDisponible(conTres)).toBe(4);
    expect(nivelDisponible(conTres, 11)).toBe(false);
    expect(nivelDisponible(conTres, 0)).toBe(false);
  });

  it("con el 10 pasado, el 11 se abre con 15 estrellas; con el 25, el 26 con 30, y con el 40, el 41 con 45", () => {
    /** Niveles 1 a `hasta` pasados con `total` estrellas entre todos. */
    const pasados = (hasta: number, total: number) => {
      const niveles: Record<number, number> = {};
      for (let n = 1, quedan = total; n <= hasta; n++) quedan -= niveles[n] = Math.min(3, quedan);
      return conEstrellas(niveles);
    };
    for (const [hasta, estrellas, mundo] of [[10, 15, "ciudad"], [25, 30, "nubes"], [40, 45, "glaciar"]] as const) {
      const cerrado = pasados(hasta, estrellas - 1);
      expect([totalEstrellas(cerrado), mundoAbierto(cerrado, mundo), nivelDisponible(cerrado, hasta + 1), ultimoDisponible(cerrado)]).toEqual([estrellas - 1, false, false, hasta]);
      const abierto = pasados(hasta, estrellas);
      expect([totalEstrellas(abierto), mundoAbierto(abierto, mundo), nivelDisponible(abierto, hasta + 1), ultimoDisponible(abierto)]).toEqual([estrellas, true, true, hasta + 1]);
      // Con las estrellas pero sin pasar el anterior, la puerta está abierta y el nivel no.
      const { [hasta]: _ultimo, ...sinPasar } = pasados(hasta - 1, estrellas).niveles;
      expect(nivelDisponible(conEstrellas(sinPasar), hasta + 1)).toBe(false);
    }
    expect(mundoAbierto(progresoVacio(), "puerto")).toBe(true);
  });

  it("quien ya había entrado en un mundo, o lo hereda de la v5, entra con cualquier número de estrellas", () => {
    const heredado = { ...conEstrellas(Object.fromEntries(Array.from({ length: 25 }, (_, i) => [i + 1, 1]))), v6: { ...progresoVacio().v6, mundos: ["ciudad", "nubes"] } };
    expect(totalEstrellas(heredado)).toBe(25);
    expect(nivelDisponible(heredado, 11) && nivelDisponible(heredado, 26)).toBe(true);
    // Pasado algún nivel de dentro, también sin herencia.
    expect(nivelDisponible(conEstrellas({ 10: 0, 11: 0 }), 11)).toBe(true);
    expect(nivelDisponible(conEstrellas({ 10: 0 }), 11)).toBe(false);
    // Un guardado con huecos no deja abierto un mundo tras una puerta cerrada.
    expect(mundoAbierto(conEstrellas({ 30: 3 }), "ciudad")).toBe(true);
  });

  it("quien ya jugó los 40 niveles conserva todo y entra en el Glaciar con 45 estrellas; con menos, ve su puerta y no pierde nada", () => {
    const con = (estrellas: number) => conEstrellas(Object.fromEntries(Array.from({ length: 40 }, (_, i) => [i + 1, estrellas])));
    expect([totalEstrellas(con(2)), ultimoDisponible(con(2))]).toEqual([80, 41]);
    const corto = { ...con(1), v6: { ...progresoVacio().v6, mundos: ["ciudad", "nubes"] } };
    expect([totalEstrellas(corto), ultimoDisponible(corto), mundoAbierto(corto, "glaciar")]).toEqual([40, 40, false]);
    expect(NIVELES.filter((n) => nivelDisponible(corto, n.numero))).toHaveLength(40);
  });

  it("un guardado de la v5 con el 10 superado y 14 estrellas o menos sigue entrando en la Ciudad tras guardar y recargar", () => {
    const datos = new Map([[CLAVE_PROGRESO, JSON.stringify({ version: 3, niveles: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, 1])) })]]);
    const almacen = { getItem: (clave: string) => datos.get(clave) ?? null, setItem: (clave: string, texto: string) => void datos.set(clave, texto), removeItem: (clave: string) => void datos.delete(clave) };
    const guardado = new Guardado(almacen);
    expect(nivelDisponible(guardado.actual, 11)).toBe(true);
    guardado.cambiar((p) => ({ ...p, monedas: 5 }));
    expect(nivelDisponible(new Guardado(almacen).actual, 11)).toBe(true);
    // Alguien nuevo con las mismas estrellas, no.
    datos.clear();
    const nuevo = new Guardado(almacen);
    nuevo.cambiar((p) => ({ ...p, monedas: 5 }));
    nuevo.cambiar((p) => ({ ...p, niveles: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, 1])) }));
    expect(nivelDisponible(new Guardado(almacen).actual, 11)).toBe(false);
  });

  it("mejorar de 1 a 3 estrellas da el premio de 2 estrellas nuevas, y repetir con 3 no da nada", () => {
    const primera = registrarNivel({ ...progresoVacio(), monedas: 10 }, 4, 1, true);
    expect(primera).toMatchObject({ nuevas: 1, monedas: PREMIO_ESTRELLA });
    expect(primera.progreso.monedas).toBe(10 + PREMIO_ESTRELLA);
    const mejor = registrarNivel(primera.progreso, 4, 3, true);
    expect(mejor).toMatchObject({ nuevas: 2, monedas: 2 * PREMIO_ESTRELLA });
    expect(mejor.progreso.niveles[4]).toBe(3);
    const repetir = registrarNivel(mejor.progreso, 4, 3, true);
    expect(repetir).toMatchObject({ nuevas: 0, monedas: 0 });
    expect(repetir.progreso).toBe(mejor.progreso);
    // Peor que la mejor marca: tampoco cambia nada.
    expect(registrarNivel(mejor.progreso, 4, 1, true).progreso).toBe(mejor.progreso);
  });

  it("ganar con 0 estrellas pasa el nivel, abre el siguiente y no paga; repetir con 2 paga 2 y un peor resultado no baja la marca (D4 de la sexta versión)", () => {
    const cero = registrarNivel(progresoVacio(), 1, 0, true);
    expect(cero).toMatchObject({ nuevas: 0, monedas: 0, mundoCompletado: false });
    expect(cero.progreso.niveles).toEqual({ 1: 0 });
    expect(nivelPasado(cero.progreso, 1)).toBe(true);
    expect(ultimoDisponible(cero.progreso)).toBe(2);
    // Repetir con 0 no cambia nada.
    expect(registrarNivel(cero.progreso, 1, 0, true).progreso).toBe(cero.progreso);
    const dos = registrarNivel(cero.progreso, 1, 2, true);
    expect(dos).toMatchObject({ nuevas: 2, monedas: 2 * PREMIO_ESTRELLA });
    expect(registrarNivel(dos.progreso, 1, 0, true).progreso).toBe(dos.progreso);
  });

  it("una derrota no guarda nada", () => {
    const p = progresoVacio();
    expect(registrarNivel(p, 1, 0, false).progreso).toBe(p);
    expect(nivelDisponible(p, 2)).toBe(false);
  });

  it("ningún código toma las estrellas guardadas como «pasado»", () => {
    const raiz = new URL("../../", import.meta.url);
    const archivos = ["src", "scripts"].flatMap((carpeta) => (readdirSync(new URL(`${carpeta}/`, raiz), { recursive: true }) as string[]).map((ruta) => `${carpeta}/${ruta.replaceAll("\\", "/")}`)).filter((ruta) => ruta.endsWith(".ts") && !ruta.endsWith(".test.ts"));
    const raros = archivos.filter((ruta) => /estrellasGuardadas\([^)]*\)\s*(>=\s*1|>\s*0|===\s*0)/.test(readFileSync(new URL(ruta, raiz), "utf8")));
    expect(raros).toEqual([]);
  });

  it("cada mundo con 3 estrellas en todos sus niveles da +200 una sola vez, sin esperar a los demás", () => {
    for (const { id, hasta } of MUNDOS) {
      const casi = conEstrellas(Object.fromEntries(nivelesDe(id).map((n) => [n.numero, n.numero === hasta ? 2 : 3])));
      const completo = registrarNivel(casi, hasta, 3, true);
      expect(completo, id).toMatchObject({ nuevas: 1, mundoCompletado: true, monedas: PREMIO_ESTRELLA + PREMIO_MUNDO });
      expect(totalEstrellas(completo.progreso), id).toBe(3 * nivelesDe(id).length);
      expect(registrarNivel(completo.progreso, hasta, 3, true).monedas, id).toBe(0);
      // Las estrellas de otro mundo no lo completan otra vez.
      const otro = id === "puerto" ? 11 : 1;
      expect(registrarNivel(completo.progreso, otro, 3, true).mundoCompletado, id).toBe(false);
    }
  });

  it("no guarda niveles que no existen", () => {
    const p = progresoVacio();
    expect(registrarNivel(p, 56, 3, true).progreso).toBe(p);
    expect(registrarNivel(p, 0, 3, true).progreso).toBe(p);
  });
});
