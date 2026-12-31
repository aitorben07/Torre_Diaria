import { describe, expect, it } from "vitest";
import { AVISOS, NOVEDADES } from "./avisos.ts";
import { aTramos, CLAVE_PROGRESO, CLAVE_V5, CLAVE_V6, CLAVE_V7, deTramos, escribirProgreso, Guardado, leerProgreso, MAX_COBRADOS, MAX_OBJETO, MAX_TRANSACCIONES, normalizar, normalizarV6, progresoVacio, v5Vacio, v6Vacio, VERSION_PROGRESO, type Progreso } from "./progreso.ts";
import { cambiarV4, normalizarV4 } from "./progreso-v4.muestra.ts";
import { cambiarV5, GUARDADO_V5 } from "./progreso-v5.muestra.ts";
import { CLAVE, CLAVE_LIBRE, type Almacen } from "./registro.ts";

function almacenEnMemoria(): Almacen & { datos: Map<string, string>; escritas: string[] } {
  const datos = new Map<string, string>();
  const escritas: string[] = [];
  return {
    datos,
    escritas,
    getItem: (clave) => datos.get(clave) ?? null,
    setItem: (clave, valor) => {
      escritas.push(clave);
      datos.set(clave, valor);
    },
    removeItem: (clave) => void datos.delete(clave),
  };
}

const roto: Almacen = {
  getItem: () => {
    throw new Error("SecurityError");
  },
  setItem: () => {
    throw new Error("QuotaExceededError");
  },
  removeItem: () => {
    throw new Error("SecurityError");
  },
};

function lleno(): Progreso {
  const p = progresoVacio();
  p.monedas = 1234;
  p.catalogo = { comprados: ["madera", "caramelo"], equipado: { tema: "madera", escenario: "ciudad" } };
  p.libre = { record: 2310, alturaRecord: 27.125, partidas: 14 };
  p.diarios = {
    3: { puntos: 1240, piezas: 41, altura: 18.4, perfectos: 12, colocadas: "0-11,13-40", enSuDia: true, reglas: 2 },
    5: { puntos: 0, piezas: 7, altura: 3.1, perfectos: 0, colocadas: "", enSuDia: true, reglas: 1 },
  };
  p.racha = { actual: 2, mejor: 5, ultimoDia: 5, congeladores: 1 };
  p.niveles = { 1: 3, 2: 1 };
  p.ajustes = { sonido: false, vibracion: true, tutorialVisto: true, musica: false, idioma: "en" };
  p.estadisticas = { piezas: 500, perfectos: 120, comboMax: 9, alturaMax: 27.125, partidas: 18 };
  p.ultimaCobrada = "libre-abc";
  p.objetos = { reloj: 3, cemento: 9, corazon: 0, desbloqueados: ["reloj", "cemento"] };
  p.recompensas = { ultimoVideoMonedas: 1_794_000_000_000, diaObjetoVideo: 16, objetosVideo: 1 };
  p.compras = { transacciones: [{ id: "tx-1", producto: "monedas-1000", monedas: 1000, fecha: 1_794_000_000_000 }] };
  // Con «tutorial», la migración de los avisos (C23) no añade nada: leer devuelve lo mismo.
  p.vistos = ["tutorial", "dorada"];
  p.v5 = {
    primerDia: 3,
    misiones: { dia: 5, partidas: 2, piezas: 41, perfectos: 12, combo: 6, altura: 18.4, niveles: 1, cofre: true },
    cofres: 4,
    logros: ["piezas-1000", "racha-7"],
    experto: { 5: { puntos: 2310, altura: 21.5, piezas: 52, perfectos: 30, reglas: 4 } },
    medida: { ultimoDia: 5, fallos: 2 },
    ajustes: { medicion: true },
  };
  p.v6 = {
    mundos: ["ciudad"],
    derrotas: { nivel: 3, seguidas: 4 },
    tiendaVisto: 900,
    // El de hoy cobrado (`misiones.cofre`) está en la lista: leer no añade nada.
    cofres: [4, 5],
    semana: { numero: 1, marca: 740, ultima: "semana-abc", premiadas: [1] },
    equipado: { gancho: "gancho-ancla", estela: "estela-chispas", adorno: "farol" },
    temporada: { id: "invierno-2026", contadores: { partidas: 4, piezas: 120, perfectos: 30, retos: 2, cofres: 1, altura: 12.5 } },
    adornos: ["copo", "farol"],
  };
  return p;
}

/**
 * Un progreso v2 completo tal como lo guardaba la segunda versión (fijado:
 * no sale de `progresoVacio`, que ya es v3).
 */
const V2 = {
  version: 2,
  monedas: 1234,
  catalogo: { comprados: ["madera", "caramelo"], equipado: { tema: "madera", escenario: "ciudad" } },
  libre: { record: 2310, alturaRecord: 27.125, partidas: 14 },
  diarios: {
    3: { puntos: 1240, piezas: 41, altura: 18.4, perfectos: 12, colocadas: "0-11,13-40", enSuDia: true, reglas: 2 },
    5: { puntos: 0, piezas: 7, altura: 3.1, perfectos: 0, colocadas: "", enSuDia: true, reglas: 1 },
  },
  racha: { actual: 2, mejor: 5, ultimoDia: 5, congeladores: 1 },
  niveles: { 1: 3, 2: 1, 3: 0 },
  ajustes: { sonido: false, vibracion: true, tutorialVisto: true },
  estadisticas: { piezas: 500, perfectos: 120, comboMax: 9, alturaMax: 27.125 },
  ultimaCobrada: "libre-abc",
};

/**
 * Claves y tipos de `progresoVacio()` en la v2, fijados aquí (Decisión T31):
 * la v2 lee cada una con su tipo, así que si siguen igual en la v3, la v2
 * puede leer un guardado v3. `objeto` = objeto sin array.
 */
const CLAVES_V2: Record<string, string> = {
  version: "number",
  monedas: "number",
  catalogo: "objeto",
  "catalogo.comprados": "array",
  "catalogo.equipado": "objeto",
  "catalogo.equipado.tema": "string",
  "catalogo.equipado.escenario": "string",
  libre: "objeto",
  "libre.record": "number",
  "libre.alturaRecord": "number",
  "libre.partidas": "number",
  diarios: "objeto",
  racha: "objeto",
  "racha.actual": "number",
  "racha.mejor": "number",
  "racha.ultimoDia": "number",
  "racha.congeladores": "number",
  niveles: "objeto",
  ajustes: "objeto",
  "ajustes.sonido": "boolean",
  "ajustes.vibracion": "boolean",
  "ajustes.tutorialVisto": "boolean",
  estadisticas: "objeto",
  "estadisticas.piezas": "number",
  "estadisticas.perfectos": "number",
  "estadisticas.comboMax": "number",
  "estadisticas.alturaMax": "number",
  ultimaCobrada: "string",
};

/** Tipo de `ruta` («a.b») dentro de `valor`, con la misma notación que `CLAVES_V2`. */
function tipoEn(valor: unknown, ruta: string): string {
  let actual: unknown = valor;
  for (const parte of ruta.split(".")) actual = (actual as Record<string, unknown> | undefined)?.[parte];
  if (Array.isArray(actual)) return "array";
  if (actual === null) return "null";
  return typeof actual === "object" ? "objeto" : typeof actual;
}

function leerTexto(texto: string): Progreso {
  const almacen = almacenEnMemoria();
  almacen.datos.set(CLAVE_PROGRESO, texto);
  return leerProgreso(almacen);
}

describe("tramos de índices (impacto, C1)", () => {
  it("convierte índices en tramos y vuelve", () => {
    const indices = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 40];
    expect(aTramos(indices)).toBe("0-11,13-15,40");
    expect(deTramos("0-11,13-15,40")).toEqual(indices);
    expect(aTramos([])).toBe("");
    expect(deTramos("")).toEqual([]);
  });

  it.each(["a", "1-", "-1", "3-1", "5,2", "1,,2", "1-2-3", "1 ,2", "99999"])("rechaza %j", (texto) => {
    expect(deTramos(texto)).toBeNull();
  });
});

describe("guardado v2 (C1)", () => {
  it("guardar y leer devuelve los mismos datos", () => {
    const almacen = almacenEnMemoria();
    expect(escribirProgreso(almacen, lleno())).toBe(true);
    expect(leerProgreso(almacen)).toEqual(lleno());
  });

  it("sin nada guardado da el progreso vacío", () => {
    expect(leerProgreso(almacenEnMemoria())).toEqual(progresoVacio());
  });

  it("con solo la clave v1 del día 3, el día queda jugado con reglas 1, sin puntos ni racha, y la clave v1 sigue", () => {
    const almacen = almacenEnMemoria();
    const v1 = JSON.stringify({ dia: 3, puntos: 7, altura: 4.2, formas: [{ forma: "bloque", color: 0 }] });
    almacen.datos.set(CLAVE, v1);
    const p = leerProgreso(almacen);
    expect(p.diarios[3]).toEqual({ puntos: 0, piezas: 7, altura: 4.2, perfectos: 0, colocadas: "", enSuDia: true, reglas: 1 });
    expect(p.monedas).toBe(0);
    expect(p.racha.actual).toBe(0);
    const guardado = new Guardado(almacen);
    guardado.cambiar((q) => ({ ...q, monedas: q.monedas + 5 }));
    expect(almacen.datos.get(CLAVE)).toBe(v1);
    expect(leerProgreso(almacen).diarios[3]?.reglas).toBe(1);
  });

  it("migra el récord libre y el aviso visto de torre-diaria:libre", () => {
    const almacen = almacenEnMemoria();
    almacen.datos.set(CLAVE_LIBRE, JSON.stringify({ record: 540, tutorialVisto: true }));
    const p = leerProgreso(almacen);
    expect(p.libre.record).toBe(540);
    expect(p.ajustes.tutorialVisto).toBe(true);
  });

  it.each([
    "{no es json",
    "null",
    "[]",
    "42",
    JSON.stringify({ version: 1, monedas: 5 }),
    JSON.stringify({ version: "2", monedas: 5 }),
    JSON.stringify({ version: 2, monedas: -5, libre: "x", racha: [], ajustes: null }),
    JSON.stringify({ version: 2, catalogo: { comprados: [1, "<b>", "madera"], equipado: { tema: 7 } } }),
    JSON.stringify({ version: 2, diarios: { "0": {}, abc: {}, "3": { puntos: "1" }, "4": { puntos: 1, piezas: 1, colocadas: "3-1", enSuDia: true, reglas: 2 } } }),
    JSON.stringify({ version: 99, monedas: 30, futuro: { algo: true } }),
  ])("con datos corruptos o desconocidos no hay excepción y el progreso es válido: %s", (texto) => {
    const almacen = almacenEnMemoria();
    almacen.datos.set(CLAVE_PROGRESO, texto);
    const p = leerProgreso(almacen);
    expect(p.version).toBe(VERSION_PROGRESO);
    expect(p.monedas).toBeGreaterThanOrEqual(0);
    expect(Object.keys(p.diarios)).toEqual([]);
    expect(p.catalogo.comprados.every((id) => /^[a-z]+$/.test(id))).toBe(true);
    // La clave no se toca hasta el primer guardado.
    expect(almacen.datos.get(CLAVE_PROGRESO)).toBe(texto);
  });

  it("de una versión mayor conserva lo legible", () => {
    const almacen = almacenEnMemoria();
    almacen.datos.set(CLAVE_PROGRESO, JSON.stringify({ version: 99, monedas: 30, futuro: true }));
    expect(leerProgreso(almacen).monedas).toBe(30);
  });

  it("con un almacén que lanza al leer y al escribir, funciona en memoria y guardar devuelve false (G10)", () => {
    const guardado = new Guardado(roto);
    expect(guardado.actual).toEqual(progresoVacio());
    expect(guardado.cambiar((p) => ({ ...p, monedas: p.monedas + 50 }))).toBe(false);
    expect(guardado.cambiar((p) => ({ ...p, monedas: p.monedas + 30 }))).toBe(false);
    expect(guardado.actual.monedas).toBe(80);
    expect(new Guardado(null).cambiar((p) => p)).toBe(false);
  });

  it("al guardar la primera vez escribe torre-diaria:v6 y la principal; después, solo lo que cambia", () => {
    const almacen = almacenEnMemoria();
    almacen.datos.set(CLAVE, JSON.stringify({ dia: 3, puntos: 7, altura: 4.2, formas: [] }));
    almacen.datos.set(CLAVE_LIBRE, JSON.stringify({ record: 540, tutorialVisto: true }));
    const guardado = new Guardado(almacen);
    guardado.cambiar((p) => ({ ...p, monedas: 10 }));
    guardado.cambiar((p) => ({ ...p, ajustes: { ...p.ajustes, sonido: false } }));
    expect(almacen.escritas).toEqual([CLAVE_V6, CLAVE_PROGRESO, CLAVE_PROGRESO]);
    expect(CLAVE_PROGRESO.startsWith("torre-diaria:")).toBe(true);
  });

  it("con dos pestañas que ganan 50 y 30 monedas, quedan +80", () => {
    const almacen = almacenEnMemoria();
    escribirProgreso(almacen, { ...progresoVacio(), monedas: 100 });
    const una = new Guardado(almacen);
    const otra = new Guardado(almacen);
    una.cambiar((p) => ({ ...p, monedas: p.monedas + 50 }));
    otra.cambiar((p) => ({ ...p, monedas: p.monedas + 30 }));
    expect(leerProgreso(almacen).monedas).toBe(180);
    expect(una.releer().monedas).toBe(180);
  });

  it("365 días de experto, también del reto experto, el inventario lleno y 50 compras ocupan 100 KB o menos entre las claves", () => {
    const p = progresoVacio();
    for (let dia = 1; dia <= 365; dia++) {
      // Una partida larga de experto: 180 piezas con dos caídas por medio.
      const indices = [...Array.from({ length: 60 }, (_, i) => i), ...Array.from({ length: 60 }, (_, i) => i + 62), ...Array.from({ length: 60 }, (_, i) => i + 125)];
      p.diarios[dia] = { puntos: 12_345, piezas: 180, altura: 47.123, perfectos: 126, colocadas: aTramos(indices), enSuDia: dia % 3 !== 0, reglas: 3 };
    }
    p.objetos = { reloj: MAX_OBJETO, cemento: MAX_OBJETO, corazon: MAX_OBJETO, desbloqueados: ["reloj", "cemento", "corazon"] };
    p.recompensas = { ultimoVideoMonedas: 1_794_000_000_000, diaObjetoVideo: 365, objetosVideo: 1 };
    p.compras.transacciones = Array.from({ length: MAX_TRANSACCIONES }, (_, i) => ({
      id: `pi_3Q${String(i).padStart(4, "0")}abcdefghijklmnopqrstuv`,
      producto: "monedas-8000",
      monedas: 8000,
      fecha: 1_794_000_000_000 + i,
    }));
    p.vistos = [...AVISOS];
    p.estadisticas.partidas = 9999;
    for (let dia = 1; dia <= 365; dia++) p.v5.experto[dia] = { puntos: 12_345, altura: 47.123, piezas: 180, perfectos: 126, reglas: 4 };
    p.v5.misiones = { dia: 365, partidas: 99, piezas: 9999, perfectos: 9999, combo: 180, altura: 47.123, niveles: 40, cofre: true };
    p.v5.logros = Array.from({ length: 15 }, (_, i) => `logro-de-nombre-largo-${i}`);
    for (let n = 1; n <= 55; n++) p.niveles[n] = 3;
    p.catalogo.comprados = Array.from({ length: 24 }, (_, i) => `gancho-de-nombre-largo${i}`);
    p.v6 = {
      mundos: ["ciudad", "nubes"],
      derrotas: { nivel: 55, seguidas: 99 },
      tiendaVisto: 14_000,
      cofres: Array.from({ length: MAX_COBRADOS }, (_, i) => 350 + i),
      semana: { numero: 60, marca: 99_999, ultima: "x".repeat(64), premiadas: Array.from({ length: MAX_COBRADOS }, (_, i) => 45 + i) },
      equipado: { gancho: "gancho-de-nombre-largo-1", estela: "estela-de-nombre-largo-1", adorno: "adorno-de-nombre-largo-1" },
      temporada: { id: "invierno-2026", contadores: { partidas: 9999, piezas: 99_999, perfectos: 99_999, retos: 90, cofres: 90, altura: 47.123 } },
      adornos: Array.from({ length: 8 }, (_, i) => `adorno-de-nombre-largo-${i}`),
    };
    p.v7 = { escenas: ["puerto", "ciudad", "nubes", "glaciar", "final"], rescatadas: Array.from({ length: 8 }, (_, i) => `caja-de-nombre-${i}`), avisos: [...NOVEDADES] };
    const almacen = almacenEnMemoria();
    escribirProgreso(almacen, p);
    const bytes = [CLAVE_PROGRESO, CLAVE_V5, CLAVE_V6, CLAVE_V7].reduce((suma, clave) => suma + new TextEncoder().encode(almacen.datos.get(clave)!).length, 0);
    expect(bytes).toBeLessThanOrEqual(100 * 1024);
    const leido = leerProgreso(almacen);
    expect(Object.keys(leido.diarios)).toHaveLength(365);
    expect(leido.compras.transacciones).toHaveLength(MAX_TRANSACCIONES);
    expect(leido).toEqual({ ...p, vistos: ["tutorial", ...p.vistos.filter((v) => v !== "tutorial")] });
  });
});

describe("guardado v3 con migración aditiva (C1, tercera versión)", () => {
  it("un progreso v2 completo se lee como v3 con los mismos valores de la v2 y los nuevos por defecto", () => {
    const p = leerTexto(JSON.stringify(V2));
    expect(p.version).toBe(3);
    const { objetos, recompensas, compras, vistos, v5, v6, v7, ...resto } = p;
    expect(resto).toEqual({
      ...V2,
      version: 3,
      niveles: { 1: 3, 2: 1, 3: 0 },
      // Sin idioma guardado (la v2), automático (C29).
      ajustes: { ...V2.ajustes, musica: false, idioma: "auto" },
      // 14 libres + 2 días + 2 niveles con estrellas (el 3, con 0, no cuenta).
      estadisticas: { ...V2.estadisticas, partidas: 18 },
    });
    expect(v5).toEqual(v5Vacio());
    expect(v6).toEqual(v6Vacio());
    expect(v7).toEqual({ escenas: [], rescatadas: [], avisos: [] });
    expect({ objetos, recompensas, compras, vistos }).toEqual({
      objetos: progresoVacio().objetos,
      recompensas: progresoVacio().recompensas,
      compras: progresoVacio().compras,
      // Con partidas jugadas, el tutorial se lee como visto (C23).
      vistos: ["tutorial"],
    });
  });

  it("guardar y leer un v3 lleno devuelve lo mismo", () => {
    const almacen = almacenEnMemoria();
    escribirProgreso(almacen, lleno());
    expect(leerProgreso(almacen)).toEqual(lleno());
    expect(JSON.parse(almacen.datos.get(CLAVE_PROGRESO)!).version).toBe(3);
  });

  it.each([true, false])("con ajustes.sonido %s en la v2, la música queda igual", (sonido) => {
    const p = leerTexto(JSON.stringify({ ...V2, ajustes: { ...V2.ajustes, sonido } }));
    expect(p.ajustes.musica).toBe(sonido);
    expect(p.ajustes.sonido).toBe(sonido);
  });

  it("ajustes.idioma ausente o con un valor raro se lee como «auto»; «es» y «en» se conservan (C29)", () => {
    expect(leerTexto(JSON.stringify({ ...V2, version: 3 })).ajustes.idioma).toBe("auto");
    for (const raro of ["fr", "EN", "", 3, null, true, ["en"], { es: true }]) {
      expect(leerTexto(JSON.stringify({ ...V2, version: 3, ajustes: { ...V2.ajustes, idioma: raro } })).ajustes.idioma, String(raro)).toBe("auto");
    }
    for (const idioma of ["auto", "es", "en"] as const) {
      expect(leerTexto(JSON.stringify({ ...V2, version: 3, ajustes: { ...V2.ajustes, idioma } })).ajustes.idioma).toBe(idioma);
    }
  });

  it("en la v3 la música se guarda aparte del sonido", () => {
    const p = leerTexto(JSON.stringify({ ...V2, version: 3, ajustes: { ...V2.ajustes, sonido: false, musica: true } }));
    expect(p.ajustes).toMatchObject({ sonido: false, musica: true });
  });

  it("estadisticas.partidas migrado = partidas libres + días jugados + niveles con estrellas", () => {
    expect(leerTexto(JSON.stringify(V2)).estadisticas.partidas).toBe(14 + 2 + 2);
    expect(leerTexto(JSON.stringify({ version: 2 })).estadisticas.partidas).toBe(0);
    // En la v3 manda el valor guardado.
    expect(leerTexto(JSON.stringify({ ...V2, version: 3, estadisticas: { ...V2.estadisticas, partidas: 40 } })).estadisticas.partidas).toBe(40);
  });

  it("todas las claves y tipos de la v2 siguen en la v3 con el mismo tipo", () => {
    for (const [ruta, tipo] of Object.entries(CLAVES_V2)) {
      expect(tipoEn(progresoVacio(), ruta), ruta).toBe(tipo);
      expect(tipoEn(lleno(), ruta), ruta).toBe(tipo);
    }
  });

  it("lo que lee la v2 de un guardado v3 (sus claves) conserva monedas, diarios, racha, niveles y catálogo", () => {
    // La v2 lee solo las claves de CLAVES_V2 con su tipo y acepta version ≥ 2.
    const guardado = JSON.parse(JSON.stringify(lleno())) as Record<string, unknown>;
    expect(guardado.version).toBeGreaterThanOrEqual(2);
    const v2 = Object.fromEntries(Object.keys(CLAVES_V2).filter((r) => !r.includes(".")).map((clave) => [clave, guardado[clave]]));
    const original = lleno();
    expect(v2).toMatchObject({
      monedas: original.monedas,
      diarios: JSON.parse(JSON.stringify(original.diarios)),
      racha: original.racha,
      niveles: JSON.parse(JSON.stringify(original.niveles)),
      catalogo: original.catalogo,
    });
  });

  it.each([
    ["objetos negativos o de más de 9", { objetos: { reloj: -3, cemento: 40, corazon: 2.5, desbloqueados: ["reloj", "bomba", "reloj", 7] } }],
    ["objetos de tipo erróneo", { objetos: "muchos" }],
    ["vídeo con fecha imposible", { recompensas: { ultimoVideoMonedas: 1e20, diaObjetoVideo: 5_000_000, objetosVideo: 99 } }],
    ["vídeo con fecha futura", { recompensas: { ultimoVideoMonedas: 4_000_000_000_000, diaObjetoVideo: 99_999, objetosVideo: 1 } }],
    ["vídeo con tipos erróneos", { recompensas: { ultimoVideoMonedas: "ayer", diaObjetoVideo: null, objetosVideo: -1 } }],
    ["más de 50 transacciones", { compras: { transacciones: Array.from({ length: 80 }, (_, i) => ({ id: `t${i}`, producto: "monedas-1000", monedas: 1000, fecha: i })) } }],
    ["transacciones repetidas o raras", { compras: { transacciones: [{ id: "t1", producto: "monedas-1000", monedas: 1000, fecha: 1 }, { id: "t1", producto: "monedas-1000", monedas: 1000, fecha: 2 }, { id: "<img>", producto: "x", monedas: 1, fecha: 1 }, { id: "t2", producto: "monedas-1000", monedas: -5, fecha: 1 }, "t3", null] } }],
    ["compras de tipo erróneo", { compras: { transacciones: "t1", loteInicio: true } }],
    ["vistos raros", { vistos: ["dorada", "dorada", "<b>", 3, ...Array.from({ length: 40 }, (_, i) => `tipo-${i}`)] }],
    ["vistos de tipo erróneo", { vistos: { dorada: true } }],
    ["versión 99", { version: 99 }],
    ["música y partidas de tipo erróneo", { ajustes: { sonido: true, musica: "sí" }, estadisticas: { partidas: -4 } }],
  ])("con %s no hay excepción y el progreso es válido y acotado", (_caso, raro) => {
    const p = leerTexto(JSON.stringify({ ...V2, version: 3, ...raro }));
    expect(p.version).toBe(VERSION_PROGRESO);
    expect(p.monedas).toBe(V2.monedas);
    for (const objeto of ["reloj", "cemento", "corazon"] as const) {
      expect(Number.isInteger(p.objetos[objeto])).toBe(true);
      expect(p.objetos[objeto]).toBeGreaterThanOrEqual(0);
      expect(p.objetos[objeto]).toBeLessThanOrEqual(MAX_OBJETO);
    }
    expect(new Set(p.objetos.desbloqueados).size).toBe(p.objetos.desbloqueados.length);
    expect(p.objetos.desbloqueados.every((o) => ["reloj", "cemento", "corazon"].includes(o))).toBe(true);
    expect(p.recompensas.ultimoVideoMonedas).toBeLessThanOrEqual(4_102_444_800_000);
    expect(p.recompensas.objetosVideo).toBeLessThanOrEqual(MAX_OBJETO);
    expect(p.compras.transacciones.length).toBeLessThanOrEqual(MAX_TRANSACCIONES);
    expect(new Set(p.compras.transacciones.map((t) => t.id)).size).toBe(p.compras.transacciones.length);
    expect(p.compras.transacciones.every((t) => t.monedas >= 0 && /^[a-z0-9-]+$/.test(t.producto))).toBe(true);
    expect(p.vistos.length).toBeLessThanOrEqual(16);
    expect(p.vistos.every((v) => /^[a-z0-9-]+$/.test(v))).toBe(true);
    expect(typeof p.ajustes.musica).toBe("boolean");
    expect(p.estadisticas.partidas).toBeGreaterThanOrEqual(0);
  });

  it("con más de 50 transacciones se quedan las 50 más recientes", () => {
    const transacciones = Array.from({ length: 80 }, (_, i) => ({ id: `t${i}`, producto: "monedas-1000", monedas: 1000, fecha: i }));
    const p = normalizar({ ...V2, version: 3, compras: { transacciones } })!;
    expect(p.compras.transacciones.map((t) => t.id)).toEqual(transacciones.slice(30).map((t) => t.id));
  });

  it("con un almacén que lanza, los campos v3 cambian en memoria (R10)", () => {
    const guardado = new Guardado(roto);
    expect(guardado.cambiar((p) => ({ ...p, objetos: { ...p.objetos, reloj: 2 }, vistos: ["dorada"] }))).toBe(false);
    expect(guardado.actual.objetos.reloj).toBe(2);
    expect(guardado.actual.vistos).toEqual(["dorada"]);
    expect(guardado.actual.ajustes.musica).toBe(true);
  });
});

describe("lo de la quinta versión, en torre-diaria:v5 (B1)", () => {
  /** Un v3 real: lo que hay hoy en el navegador de un jugador, sin `v5`. */
  const guardadoHoy = () => {
    const { v5: _v5, v6: _v6, v7: _v7, ...v3 } = lleno();
    return JSON.stringify(v3);
  };
  /** Almacén que falla al escribir la vez número `n` (desde 1). */
  const queFalla = (n: number) => {
    const almacen = almacenEnMemoria();
    let veces = 0;
    const setItem = almacen.setItem;
    const activar = () => {
      almacen.setItem = (clave, valor) => {
        if (++veces === n) throw new Error("QuotaExceededError");
        setItem(clave, valor);
      };
    };
    return { almacen, activar };
  };
  /** Como pagarán el cofre y los logros: marca en `v5` y monedas en la principal, una sola vez. */
  const pagarLogro = (p: Progreso): Progreso =>
    p.v5.logros.includes("piezas-1000") ? p : { ...p, monedas: p.monedas + 100, v5: { ...p.v5, logros: [...p.v5.logros, "piezas-1000"] } };

  it("un guardado de hoy se lee igual campo a campo, con v5 vacío, y leer no escribe nada", () => {
    const almacen = almacenEnMemoria();
    almacen.datos.set(CLAVE_PROGRESO, guardadoHoy());
    expect(new Guardado(almacen).actual).toEqual({ ...lleno(), v5: v5Vacio(), v6: v6Vacio() });
    expect(almacen.escritas).toEqual([]);
  });

  it("v5 va solo en su clave: la principal no lo lleva, y si no cambia no se vuelve a escribir", () => {
    const almacen = almacenEnMemoria();
    escribirProgreso(almacen, lleno());
    expect(almacen.escritas).toEqual([CLAVE_V6, CLAVE_V5, CLAVE_PROGRESO]);
    expect(JSON.parse(almacen.datos.get(CLAVE_PROGRESO)!)).not.toHaveProperty("v5");
    expect(JSON.parse(almacen.datos.get(CLAVE_V5)!)).toEqual(JSON.parse(JSON.stringify(lleno().v5)));
    new Guardado(almacen).cambiar((p) => ({ ...p, monedas: p.monedas + 1 }));
    expect(almacen.escritas).toEqual([CLAVE_V6, CLAVE_V5, CLAVE_PROGRESO, CLAVE_PROGRESO]);
    // Un `v5` metido en la principal no se lee.
    almacen.datos.delete(CLAVE_V5);
    almacen.datos.set(CLAVE_PROGRESO, JSON.stringify(lleno()));
    expect(leerProgreso(almacen).v5).toEqual(v5Vacio());
  });

  it("si falla la escritura de v5, no cambia ninguna", () => {
    const { almacen, activar } = queFalla(2);
    almacen.datos.set(CLAVE_PROGRESO, guardadoHoy());
    activar();
    const guardado = new Guardado(almacen);
    expect(guardado.cambiar(pagarLogro)).toBe(false);
    expect(leerProgreso(almacen)).toEqual({ ...lleno(), v5: v5Vacio(), v6: v6Vacio() });
    // El cambio sigue en memoria, y al repetirlo se paga una vez.
    expect(guardado.actual.monedas).toBe(1334);
    expect(guardado.cambiar(pagarLogro)).toBe(true);
    expect(leerProgreso(almacen).monedas).toBe(1334);
  });

  it.each([true, false])("si falla la principal, v5 vuelve a como estaba (con v5 anterior: %s) y el premio no queda marcado sin pagar", (conAnterior) => {
    const { almacen, activar } = queFalla(3);
    almacen.datos.set(CLAVE_PROGRESO, guardadoHoy());
    const anterior = { ...v5Vacio(), cofres: 3 };
    if (conAnterior) almacen.datos.set(CLAVE_V5, JSON.stringify(anterior));
    activar();
    const guardado = new Guardado(almacen);
    expect(guardado.cambiar(pagarLogro)).toBe(false);
    expect(leerProgreso(almacen)).toEqual({ ...lleno(), v5: conAnterior ? anterior : v5Vacio(), v6: v6Vacio() });
    expect(guardado.cambiar(pagarLogro)).toBe(true);
    expect(guardado.cambiar(pagarLogro)).toBe(true);
    expect(leerProgreso(almacen)).toMatchObject({ monedas: 1334, v5: { logros: ["piezas-1000"] } });
  });

  it("dos pestañas de la v5 pagan un logro una sola vez y no se pisan", () => {
    const almacen = almacenEnMemoria();
    almacen.datos.set(CLAVE_PROGRESO, guardadoHoy());
    const una = new Guardado(almacen);
    const otra = new Guardado(almacen);
    una.cambiar(pagarLogro);
    otra.cambiar(pagarLogro);
    otra.cambiar((p) => ({ ...p, v5: { ...p.v5, cofres: p.v5.cofres + 1 } }));
    una.cambiar((p) => ({ ...p, v5: { ...p.v5, cofres: p.v5.cofres + 1 } }));
    expect(otra.releer()).toMatchObject({ monedas: 1334, v5: { logros: ["piezas-1000"], cofres: 2 } });
  });

  it("una pestaña de la v4 que guarda en medio, o volver a la v4, no pierde v5 ni hace pagar dos veces", () => {
    const almacen = almacenEnMemoria();
    escribirProgreso(almacen, lleno());
    const guardado = new Guardado(almacen);
    guardado.cambiar((p) => ({ ...p, v5: { ...p.v5, logros: [] } }));
    guardado.cambiar(pagarLogro);
    const esperado = guardado.actual;
    cambiarV4(almacen, (p) => ({ ...p, monedas: p.monedas + 7 }));
    expect(leerProgreso(almacen)).toEqual({ ...esperado, monedas: esperado.monedas + 7 });
    guardado.cambiar(pagarLogro);
    expect(guardado.actual.monedas).toBe(1234 + 100 + 7);
    // La v4 lee todo lo suyo de lo que guarda la v5, también con los 15 avisos.
    guardado.cambiar((p) => ({ ...p, vistos: [...AVISOS] }));
    const { v5: _v5, v6: _v6, v7: _v7, ...suyo } = guardado.actual;
    expect(normalizarV4(JSON.parse(almacen.datos.get(CLAVE_PROGRESO)!))).toEqual(suyo);
  });

  it.each([
    ["falta", null],
    ["no se entiende", "{no es json"],
  ])("si la principal %s, v5 empieza vacío, y al guardar se quita el que quedaba", (_caso, principal) => {
    const almacen = almacenEnMemoria();
    almacen.datos.set(CLAVE_V5, JSON.stringify(lleno().v5));
    if (principal !== null) almacen.datos.set(CLAVE_PROGRESO, principal);
    const guardado = new Guardado(almacen);
    expect(guardado.actual).toEqual(progresoVacio());
    guardado.cambiar((p) => ({ ...p, monedas: 5 }));
    expect(leerProgreso(almacen)).toEqual({ ...progresoVacio(), monedas: 5 });
  });

  it.each([
    ["corrupto", "{no es json"],
    ["de otro tipo", "[1,2]"],
    [
      "con campos raros",
      JSON.stringify({ primerDia: -4, misiones: { dia: "hoy", piezas: 1.5, combo: null, cofre: "sí" }, cofres: "3", logros: ["<b>", "a", "a", 7], experto: { 0: {}, abc: {}, 4: { puntos: "1" }, 6: { puntos: 5, reglas: 4 } }, medida: 3, ajustes: { medicion: 1 } }),
    ],
  ])("con v5 %s no hay excepción, el resto del progreso sigue y v5 es válido", (_caso, texto) => {
    const almacen = almacenEnMemoria();
    escribirProgreso(almacen, lleno());
    almacen.datos.set(CLAVE_V5, texto);
    const p = leerProgreso(almacen);
    expect(p).toEqual({ ...lleno(), v5: p.v5 });
    const raro = texto.includes("primerDia");
    expect(p.v5).toEqual(raro ? { ...v5Vacio(), logros: ["a"], experto: { 6: { puntos: 5, altura: 0, piezas: 0, perfectos: 0, reglas: 4 } } } : v5Vacio());
  });
});

describe("lo de la sexta versión, en torre-diaria:v6", () => {
  const CLAVES = [CLAVE_V6, CLAVE_V5, CLAVE_PROGRESO];
  const conGuardadoV5 = () => {
    const almacen = almacenEnMemoria();
    almacen.datos.set(CLAVE_PROGRESO, GUARDADO_V5.principal);
    almacen.datos.set(CLAVE_V5, GUARDADO_V5.v5);
    return almacen;
  };
  const conNiveles = (hasta: number, resto: Record<number, number> = {}) => ({
    ...progresoVacio(),
    niveles: { ...Object.fromEntries(Array.from({ length: hasta }, (_, i) => [i + 1, 1])), ...resto },
  });

  it("un guardado real de la v5 se lee sin perder nada, con la Ciudad abierta y el cofre de hoy apuntado", () => {
    const almacen = conGuardadoV5();
    const { v5, v6, v7: _v7, ...principal } = new Guardado(almacen).actual;
    expect(principal).toEqual(JSON.parse(GUARDADO_V5.principal));
    expect(v5).toEqual(JSON.parse(GUARDADO_V5.v5));
    expect(v6).toEqual({ ...v6Vacio(), mundos: ["ciudad"], cofres: [49] });
    expect(almacen.escritas).toEqual([]);
  });

  it("la v5 lee y reescribe un guardado de la v6 sin tocar v6 ni perder los niveles 41 y más, el 0 ni las compras", () => {
    const almacen = conGuardadoV5();
    const guardado = new Guardado(almacen);
    guardado.cambiar((p) => ({
      ...p,
      niveles: { ...p.niveles, 13: 0, 41: 2, 55: 0 },
      catalogo: { comprados: [...p.catalogo.comprados, "gancho-ancla", "volcan"], equipado: { tema: "volcan", escenario: "glaciar" } },
      v6: { ...lleno().v6, cofres: [49] },
    }));
    const antes = guardado.actual;
    const textoV6 = almacen.datos.get(CLAVE_V6);
    cambiarV5(almacen, (p) => ({ ...p, monedas: p.monedas + 7, v5: { ...p.v5, cofres: p.v5.cofres + 1 } }));
    expect(almacen.datos.get(CLAVE_V6)).toBe(textoV6);
    expect(guardado.releer()).toEqual({ ...antes, monedas: antes.monedas + 7, v5: { ...antes.v5, cofres: antes.v5.cofres + 1 } });
  });

  it("un cofre cobrado por una pestaña con la v5 queda apuntado al leer (J4)", () => {
    const almacen = conGuardadoV5();
    new Guardado(almacen).fijarV6();
    cambiarV5(almacen, (p) => ({ ...p, v5: { ...p.v5, misiones: { ...p.v5.misiones, dia: 50 } } }));
    expect(leerProgreso(almacen).v6.cofres).toEqual([49, 50]);
  });

  it.each(CLAVES.flatMap((clave) => [false, true].map((conV6) => [clave, conV6] as const)))("si falla al escribir %s (con v6 anterior: %s), las tres quedan como estaban", (falla, conV6) => {
    const almacen = conGuardadoV5();
    if (conV6) new Guardado(almacen).fijarV6();
    const antes = new Map(almacen.datos);
    const { setItem } = almacen;
    let quedan = 1;
    almacen.setItem = (clave, valor) => {
      if (clave === falla && quedan-- > 0) throw new Error("QuotaExceededError");
      setItem(clave, valor);
    };
    const guardado = new Guardado(almacen);
    const cambio = (p: Progreso): Progreso => ({ ...p, monedas: p.monedas + 1, v5: { ...p.v5, cofres: 9 }, v6: { ...p.v6, tiendaVisto: 450 } });
    expect(guardado.cambiar(cambio)).toBe(false);
    expect(almacen.datos).toEqual(antes);
    expect(almacen.datos.has(CLAVE_V6)).toBe(conV6);
    // Al repetirlo se guarda.
    expect(guardado.cambiar(cambio)).toBe(true);
    expect(leerProgreso(almacen)).toMatchObject({ monedas: 2311, v5: { cofres: 9 }, v6: { tiendaVisto: 450 } });
  });

  it("si al restaurar falla una clave, las otras se restauran igual (J1)", () => {
    const almacen = conGuardadoV5();
    const { setItem } = almacen;
    almacen.setItem = (clave, valor) => {
      if (clave === CLAVE_PROGRESO) throw new Error("QuotaExceededError");
      setItem(clave, valor);
    };
    almacen.removeItem = () => {
      throw new Error("SecurityError");
    };
    expect(escribirProgreso(almacen, lleno())).toBe(false);
    expect(almacen.datos.get(CLAVE_V5)).toBe(GUARDADO_V5.v5);
    expect(almacen.datos.get(CLAVE_PROGRESO)).toBe(GUARDADO_V5.principal);
  });

  it("sin v6 se heredan la Ciudad con el 10 y las Nubes con el 25; ningún mundo más, y un 0 no hereda (J3)", () => {
    const heredados = (p: Progreso) => {
      const almacen = almacenEnMemoria();
      const { v5: _v5, v6: _v6, v7: _v7, ...principal } = p;
      almacen.datos.set(CLAVE_PROGRESO, JSON.stringify(principal));
      return leerProgreso(almacen).v6.mundos;
    };
    expect(heredados(conNiveles(9))).toEqual([]);
    expect(heredados(conNiveles(9, { 10: 0 }))).toEqual([]);
    expect(heredados(conNiveles(10))).toEqual(["ciudad"]);
    expect(heredados(conNiveles(25))).toEqual(["ciudad", "nubes"]);
    expect(heredados(conNiveles(40))).toEqual(["ciudad", "nubes"]);
  });

  it("un jugador nuevo guarda v6 desde el primer cambio y no hereda la Ciudad al pasar el 10 (J2)", () => {
    const almacen = almacenEnMemoria();
    const guardado = new Guardado(almacen);
    guardado.fijarV6();
    expect(almacen.escritas).toEqual([]);
    guardado.cambiar((p) => ({ ...p, monedas: 1 }));
    expect(almacen.datos.get(CLAVE_V6)).toBe(JSON.stringify(v6Vacio()));
    guardado.cambiar((p) => ({ ...p, niveles: conNiveles(10).niveles }));
    expect(leerProgreso(almacen).v6.mundos).toEqual([]);
  });

  it("fijarV6 guarda lo heredado al abrir, una sola vez, y también con una v6 ilegible", () => {
    const almacen = conGuardadoV5();
    new Guardado(almacen).fijarV6();
    expect(almacen.escritas).toEqual([CLAVE_V6, CLAVE_PROGRESO]);
    new Guardado(almacen).fijarV6();
    expect(almacen.escritas).toHaveLength(2);
    for (const texto of ["{no es json", "[1]", "null"]) {
      almacen.datos.set(CLAVE_V6, texto);
      new Guardado(almacen).fijarV6();
      expect(JSON.parse(almacen.datos.get(CLAVE_V6)!)).toMatchObject({ mundos: ["ciudad"] });
    }
  });

  it("si la principal falta o no se entiende, v6 empieza vacío", () => {
    for (const principal of [null, "{no es json"]) {
      const almacen = almacenEnMemoria();
      almacen.datos.set(CLAVE_V6, JSON.stringify(lleno().v6));
      if (principal) almacen.datos.set(CLAVE_PROGRESO, principal);
      expect(leerProgreso(almacen).v6).toEqual(v6Vacio());
    }
  });

  it("se valida campo a campo, y de los cobrados quedan los 16 últimos por orden de cobro (J5)", () => {
    expect(normalizarV6({ ...lleno().v6, raro: 1 })).toEqual(lleno().v6);
    expect(
      normalizarV6({ mundos: ["ciudad", "<b>", "ciudad"], derrotas: 3, tiendaVisto: -1, cofres: ["1", 2.5, -3, 7, 7], semana: { numero: "x", ultima: "x".repeat(65) }, equipado: { gancho: "ANCLA" }, temporada: { id: 4, contadores: [1] }, adornos: "copo" }),
    ).toEqual({ ...v6Vacio(), mundos: ["ciudad"], cofres: [7] });
    const futuros = Array.from({ length: MAX_COBRADOS }, (_, i) => 900 + i);
    expect(normalizarV6({ cofres: [...futuros, 50] })!.cofres).toEqual([...futuros.slice(1), 50]);
  });
});

describe("lo de la séptima versión, en torre-diaria:v7", () => {
  const conEscena = (p: Progreso): Progreso => ({ ...p, v7: { ...p.v7, escenas: [...p.v7.escenas, "puerto"] } });

  it("solo se escribe al cambiar, y las pestañas anteriores no la tocan", () => {
    const almacen = almacenEnMemoria();
    const guardado = new Guardado(almacen);
    guardado.cambiar((p) => ({ ...p, monedas: 5 }));
    expect(almacen.datos.has(CLAVE_V7)).toBe(false);
    guardado.cambiar(conEscena);
    expect(JSON.parse(almacen.datos.get(CLAVE_V7)!)).toEqual({ escenas: ["puerto"], rescatadas: [], avisos: [] });
    expect(JSON.parse(almacen.datos.get(CLAVE_PROGRESO)!)).not.toHaveProperty("v7");
    expect(leerProgreso(almacen).v7.escenas).toEqual(["puerto"]);
  });

  it("si falla una de las otras, vuelve a como estaba", () => {
    const almacen = almacenEnMemoria();
    escribirProgreso(almacen, lleno());
    const antes = new Map(almacen.datos);
    const { setItem } = almacen;
    almacen.setItem = (clave, valor) => {
      if (clave === CLAVE_PROGRESO) throw new Error("QuotaExceededError");
      setItem(clave, valor);
    };
    expect(new Guardado(almacen).cambiar(conEscena)).toBe(false);
    expect(almacen.datos).toEqual(antes);
  });

  it("ilegible o con datos raros, se queda con lo que se entiende", () => {
    const almacen = almacenEnMemoria();
    escribirProgreso(almacen, lleno());
    for (const [texto, escenas] of [["{", []], ["7", []], ['{"escenas":["puerto",3,"<b>","puerto"],"rescatadas":"x"}', ["puerto"]]] as const) {
      almacen.datos.set(CLAVE_V7, texto);
      expect(leerProgreso(almacen).v7).toEqual({ escenas, rescatadas: [], avisos: [] });
    }
  });
});
