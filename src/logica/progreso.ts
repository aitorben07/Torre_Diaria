// Progreso guardado v2 (C1) y v3 (C1 de la tercera versión): todo lo que el
// juego recuerda en el navegador va en una sola clave, `torre-diaria:progreso`,
// con su versión. Al leer se valida campo a campo, como en `registro.ts`: lo
// que no se entiende se ignora y, si nada se entiende, se empieza de cero sin
// borrar la clave hasta el primer guardado. Si el almacenamiento falla, el
// juego sigue con lo que tiene en memoria (G10). Cada guardado relee la clave y
// aplica el cambio sobre lo leído, así dos pestañas no se pisan las monedas
// (impacto, 2.4). La v3 solo añade campos: ninguno de la v2 cambia de nombre
// ni de tipo, así que el código de la v2 aún lee un guardado v3 (Decisión
// T31), aunque al guardar borra lo nuevo.
//
// Lo de la quinta versión va en `Progreso.v5` y se guarda aparte, solo en
// `torre-diaria:v5` (B1): una pestaña con la v4 no conoce esa clave y no puede
// borrarla. Depende de la principal: si esta falta o no se entiende, `v5`
// empieza vacío. Las monedas y los objetos ganados siguen en la principal, así
// que se escribe antes `v5` (lo ya cobrado): un fallo a medias pierde un
// premio, pero no lo paga dos veces.
//
// Lo de la sexta va en `Progreso.v6` y en `torre-diaria:v6`, por lo mismo. Las
// claves se escriben juntas o no cambia ninguna (J1 de su impacto). Lo de la
// séptima, igual, en `Progreso.v7` y en `torre-diaria:v7`.
import { avisosHeredados } from "./avisos.ts";
import { leerRegistroLibre, leerResultadoV1, type Almacen } from "./registro.ts";

export const CLAVE_PROGRESO = "torre-diaria:progreso";
export const VERSION_PROGRESO = 3;
export const CLAVE_V5 = "torre-diaria:v5";
export const CLAVE_V6 = "torre-diaria:v6";
export const CLAVE_V7 = "torre-diaria:v7";

/** Objetos de ayuda (Anexo H): como mucho `MAX_OBJETO` de cada uno. */
export const OBJETOS = ["reloj", "cemento", "corazon"] as const;
export type Objeto = (typeof OBJETOS)[number];
export const MAX_OBJETO = 9;
/** Compras acreditadas que se recuerdan (las más recientes). */
export const MAX_TRANSACCIONES = 50;
/** Avisos ya vistos: hay 15 (`AVISOS`, C23 y B1 de la quinta versión); no puede subir de 16, el tope de la v4. */
const MAX_VISTOS = 16;
/** Logros ya pagados: el tope es contra datos raros. */
const MAX_LOGROS = 64;
/** Cofres y premios de la semana que se recuerdan: los últimos cobrados. */
export const MAX_COBRADOS = 16;
/** Mundos abiertos por herencia, y adornos: el tope es contra datos raros. */
const MAX_LISTA_V6 = 64;
/** Mayor número de día que se acepta. */
const DIA_MAXIMO = 999_999;
/** 2100-01-01 en ms: una fecha mayor no es real (vídeos y compras). */
const FECHA_MAXIMA = 4_102_444_800_000;

/**
 * Compra con dinero ya acreditada (C1, impacto: con producto y monedas, para
 * saber cuántas monedas compradas quedan sin gastar). `fecha` en ms.
 */
export type Transaccion = { id: string; producto: string; monedas: number; fecha: number };

/** Idioma elegido en Ajustes (C29): automático, español o inglés. */
export type AjusteIdioma = "auto" | "es" | "en";

/** Un día del reto ya jugado: su intento oficial (D1). */
export type DiaJugado = {
  puntos: number;
  piezas: number;
  altura: number;
  perfectos: number;
  /** Índices de las piezas colocadas, como tramos: `"0-11,13-40"` (impacto, C1). */
  colocadas: string;
  /** Jugado el mismo día UTC: cuenta para la racha. */
  enSuDia: boolean;
  /** 1: jugado con la v1 (sin puntos de la v2, sin medalla); 2 o más: versión de las reglas con que se jugó (`REGLAS` en las nuevas). */
  reglas: number;
};

/** Un día del reto experto ya jugado (B1, quinta versión): su intento oficial. */
export type DiaExperto = { puntos: number; altura: number; piezas: number; perfectos: number; reglas: number };

/** Lo que añade la quinta versión (B1): se guarda en `CLAVE_V5`. */
export type ProgresoV5 = {
  /** Número del día de la primera partida, o 0 si no se sabe. No sale del navegador. */
  primerDia: number;
  /**
   * Lo hecho en el día `dia`, para las misiones: sumas, salvo `combo` y
   * `altura`, que son lo mejor en una partida. `niveles`: los ganados, también
   * repetidos. `cofre`: ya entregado.
   */
  misiones: { dia: number; partidas: number; piezas: number; perfectos: number; combo: number; altura: number; niveles: number; cofre: boolean };
  /** Cofres entregados en total. */
  cofres: number;
  /** Logros ya pagados. */
  logros: string[];
  /** Por número de día, como `diarios`. */
  experto: Record<number, DiaExperto>;
  /** Medición anónima: último día enviado y derrotas en el nivel pendiente desde entonces. */
  medida: { ultimoDia: number; fallos: number };
  /** `medicion`: la persona ha encendido las estadísticas anónimas. */
  ajustes: { medicion: boolean };
};

/** Lo que añade la séptima versión: se guarda en `CLAVE_V7`. */
export type ProgresoV7 = {
  /** Escenas de la historia ya vistas o saltadas. */
  escenas: string[];
  /** Cajas perdidas rescatadas, por el tema que dan. */
  rescatadas: string[];
  /** Novedades ya explicadas (décima versión, `NOVEDADES` de `avisos.ts`). */
  avisos: string[];
};

/** Lo que añade la sexta versión: se guarda en `CLAVE_V6`. */
export type ProgresoV6 = {
  /** Mundos abiertos sin contar estrellas: los que ya se podían jugar antes de que hubiera puertas. */
  mundos: string[];
  /** Derrotas seguidas en el nivel `nivel`, para la ayuda. */
  derrotas: { nivel: number; seguidas: number };
  /** El precio más alto que se podía pagar al abrir la Tienda por última vez. */
  tiendaVisto: number;
  /** Días con el cofre ya cobrado, por orden de cobro: los últimos `MAX_COBRADOS`. */
  cofres: number[];
  /** Regla de la semana: `marca`, la mejor de la semana `numero`; `ultima`, la última partida cobrada; `premiadas`, como `cofres`. */
  semana: { numero: number; marca: number; ultima: string; premiadas: number[] };
  /** Gancho, estela y adorno en uso; `adorno` vacío, ninguno. */
  equipado: { gancho: string; estela: string; adorno: string };
  /** Lo hecho en la temporada `id`: sumas, salvo `altura`, que es la mejor en una partida. */
  temporada: { id: string; contadores: { partidas: number; piezas: number; perfectos: number; retos: number; cofres: number; altura: number } };
  /** Adornos ganados. */
  adornos: string[];
};

export type Progreso = {
  version: number;
  monedas: number;
  catalogo: { comprados: string[]; equipado: { tema: string; escenario: string } };
  libre: { record: number; alturaRecord: number; partidas: number };
  /** Por número de día. */
  diarios: Record<number, DiaJugado>;
  racha: { actual: number; mejor: number; ultimoDia: number; congeladores: number };
  /** Estrellas por nivel (bloque E). Desde la sexta versión, 0 es «pasado sin estrellas». */
  niveles: Record<number, number>;
  /**
   * `sonido` son los efectos; desde la v3 la música va aparte (Decisión T7).
   * `idioma` (C29): `"auto"` sigue al navegador; `"es"` o `"en"`, el elegido en Ajustes.
   */
  ajustes: { sonido: boolean; vibracion: boolean; tutorialVisto: boolean; musica: boolean; idioma: AjusteIdioma };
  /** `partidas` (v3): libres, oficiales y de nivel terminadas; desbloquea objetos. */
  estadisticas: { piezas: number; perfectos: number; comboMax: number; alturaMax: number; partidas: number };
  /** Identificador (`PartidaAcabada.id`) de la última partida libre cobrada: la misma partida no se cobra dos veces (C2). */
  ultimaCobrada: string;
  /** Inventario de objetos de ayuda y los ya desbloqueados (v3). */
  objetos: Record<Objeto, number> & { desbloqueados: Objeto[] };
  /** Vídeos con premio (v3): ms del último de monedas, día del último objeto por vídeo y cuántos ese día. */
  recompensas: { ultimoVideoMonedas: number; diaObjetoVideo: number; objetosVideo: number };
  /** Compras con dinero acreditadas (v3), como mucho `MAX_TRANSACCIONES`, la más reciente al final. */
  compras: { transacciones: Transaccion[] };
  /** Avisos ya vistos en este navegador: las especiales (v3), el tutorial y las novedades (C23, `avisos.ts`). */
  vistos: string[];
  /** Lo de la quinta versión, que se guarda aparte (`CLAVE_V5`). */
  v5: ProgresoV5;
  /** Lo de la sexta versión, que se guarda aparte (`CLAVE_V6`). */
  v6: ProgresoV6;
  /** Lo de la séptima, que se guarda aparte (`CLAVE_V7`). */
  v7: ProgresoV7;
};

export function v5Vacio(): ProgresoV5 {
  return {
    primerDia: 0,
    misiones: { dia: 0, partidas: 0, piezas: 0, perfectos: 0, combo: 0, altura: 0, niveles: 0, cofre: false },
    cofres: 0,
    logros: [],
    experto: {},
    medida: { ultimoDia: 0, fallos: 0 },
    ajustes: { medicion: false },
  };
}

export function v6Vacio(): ProgresoV6 {
  return {
    mundos: [],
    derrotas: { nivel: 0, seguidas: 0 },
    tiendaVisto: 0,
    cofres: [],
    semana: { numero: 0, marca: 0, ultima: "", premiadas: [] },
    equipado: { gancho: "gancho-clasico", estela: "estela-ninguna", adorno: "" },
    temporada: { id: "", contadores: { partidas: 0, piezas: 0, perfectos: 0, retos: 0, cofres: 0, altura: 0 } },
    adornos: [],
  };
}

export function v7Vacio(): ProgresoV7 {
  return { escenas: [], rescatadas: [], avisos: [] };
}

export function progresoVacio(): Progreso {
  return {
    version: VERSION_PROGRESO,
    monedas: 0,
    catalogo: { comprados: [], equipado: { tema: "riso", escenario: "puerto" } },
    libre: { record: 0, alturaRecord: 0, partidas: 0 },
    diarios: {},
    racha: { actual: 0, mejor: 0, ultimoDia: 0, congeladores: 0 },
    niveles: {},
    ajustes: { sonido: true, vibracion: true, tutorialVisto: false, musica: true, idioma: "auto" },
    estadisticas: { piezas: 0, perfectos: 0, comboMax: 0, alturaMax: 0, partidas: 0 },
    ultimaCobrada: "",
    objetos: { reloj: 0, cemento: 0, corazon: 0, desbloqueados: [] },
    recompensas: { ultimoVideoMonedas: 0, diaObjetoVideo: 0, objetosVideo: 0 },
    compras: { transacciones: [] },
    vistos: [],
    v5: v5Vacio(),
    v6: v6Vacio(),
    v7: v7Vacio(),
  };
}

// --- Tramos de índices ---------------------------------------------------

const TRAMOS = /^(?:\d{1,4}(?:-\d{1,4})?(?:,\d{1,4}(?:-\d{1,4})?)*)?$/;
/** Más no cabe en una partida real (600 piezas como mucho): es un límite contra datos raros. */
const LARGO_MAXIMO_TRAMOS = 4000;

/** Índices crecientes a tramos: `[0, 1, 2, 5, 7, 8]` da `"0-2,5,7-8"`. */
export function aTramos(indices: readonly number[]): string {
  const partes: string[] = [];
  let i = 0;
  while (i < indices.length) {
    const desde = indices[i]!;
    let hasta = desde;
    while (i + 1 < indices.length && indices[i + 1] === hasta + 1) hasta = indices[++i]!;
    partes.push(desde === hasta ? String(desde) : `${desde}-${hasta}`);
    i++;
  }
  return partes.join(",");
}

/** Inversa de `aTramos`. Con un texto mal formado o desordenado, `null`. */
export function deTramos(texto: string): number[] | null {
  if (texto.length > LARGO_MAXIMO_TRAMOS || !TRAMOS.test(texto)) return null;
  if (texto === "") return [];
  const indices: number[] = [];
  for (const parte of texto.split(",")) {
    const [desde, hasta = desde] = parte.split("-").map(Number) as [number, number?];
    if (hasta < desde || (indices.length > 0 && desde <= indices[indices.length - 1]!)) return null;
    for (let n = desde; n <= hasta; n++) indices.push(n);
  }
  return indices;
}

// --- Validación ------------------------------------------------------------

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function entero(valor: unknown, porDefecto: number): number {
  return typeof valor === "number" && Number.isInteger(valor) && valor >= 0 && valor <= Number.MAX_SAFE_INTEGER ? valor : porDefecto;
}

function real(valor: unknown, porDefecto: number): number {
  return typeof valor === "number" && Number.isFinite(valor) && valor >= 0 ? valor : porDefecto;
}

function booleano(valor: unknown, porDefecto: boolean): boolean {
  return typeof valor === "boolean" ? valor : porDefecto;
}

/** Ids del catálogo: letras minúsculas, cifras y guiones, cortos. */
function esId(valor: unknown): valor is string {
  return typeof valor === "string" && /^[a-z0-9-]{1,24}$/.test(valor);
}

function esObjetoDeAyuda(valor: unknown): valor is Objeto {
  return typeof valor === "string" && (OBJETOS as readonly string[]).includes(valor);
}

/** Id de transacción del proveedor: corto y sin caracteres raros. */
function esIdTransaccion(valor: unknown): valor is string {
  return typeof valor === "string" && /^[A-Za-z0-9_.:-]{1,64}$/.test(valor);
}

function leerTransaccion(valor: unknown): Transaccion | null {
  if (!esObjeto(valor) || !esIdTransaccion(valor.id) || !esId(valor.producto)) return null;
  const monedas = entero(valor.monedas, -1);
  const fecha = entero(valor.fecha, -1);
  if (monedas < 0 || fecha < 0 || fecha > FECHA_MAXIMA) return null;
  return { id: valor.id, producto: valor.producto, monedas, fecha };
}

function leerDia(valor: unknown): DiaJugado | null {
  if (!esObjeto(valor)) return null;
  const colocadas = typeof valor.colocadas === "string" && deTramos(valor.colocadas) !== null ? valor.colocadas : null;
  const reglas = entero(valor.reglas, -1);
  if (colocadas === null || reglas < 1 || typeof valor.enSuDia !== "boolean") return null;
  const puntos = entero(valor.puntos, -1);
  const piezas = entero(valor.piezas, -1);
  if (puntos < 0 || piezas < 0) return null;
  return {
    puntos,
    piezas,
    altura: real(valor.altura, 0),
    perfectos: entero(valor.perfectos, 0),
    colocadas,
    enSuDia: valor.enSuDia,
    reglas,
  };
}

/** Número de día del reto, o 0 si no es posible. */
function leerNumeroDia(valor: unknown): number {
  const dia = entero(valor, 0);
  return dia <= DIA_MAXIMO ? dia : 0;
}

function leerDiaExperto(valor: unknown): DiaExperto | null {
  if (!esObjeto(valor)) return null;
  const puntos = entero(valor.puntos, -1);
  const reglas = entero(valor.reglas, -1);
  if (puntos < 0 || reglas < 1) return null;
  return { puntos, altura: real(valor.altura, 0), piezas: entero(valor.piezas, 0), perfectos: entero(valor.perfectos, 0), reglas };
}

/** Lo legible de lo guardado en `CLAVE_V5` (B1), campo a campo; lo demás, vacío. */
export function normalizarV5(valor: unknown): ProgresoV5 {
  const v5 = v5Vacio();
  if (!esObjeto(valor)) return v5;
  v5.primerDia = leerNumeroDia(valor.primerDia);
  if (esObjeto(valor.misiones)) {
    const m = valor.misiones;
    v5.misiones = {
      dia: leerNumeroDia(m.dia),
      partidas: entero(m.partidas, 0),
      piezas: entero(m.piezas, 0),
      perfectos: entero(m.perfectos, 0),
      combo: entero(m.combo, 0),
      altura: real(m.altura, 0),
      niveles: entero(m.niveles, 0),
      cofre: booleano(m.cofre, false),
    };
  }
  v5.cofres = entero(valor.cofres, 0);
  if (Array.isArray(valor.logros)) v5.logros = [...new Set(valor.logros.filter(esId))].slice(0, MAX_LOGROS);
  if (esObjeto(valor.experto)) {
    for (const [clave, dia] of Object.entries(valor.experto)) {
      const leido = leerDiaExperto(dia);
      if (/^[1-9]\d{0,5}$/.test(clave) && leido) v5.experto[Number(clave)] = leido;
    }
  }
  if (esObjeto(valor.medida)) v5.medida = { ultimoDia: leerNumeroDia(valor.medida.ultimoDia), fallos: entero(valor.medida.fallos, 0) };
  if (esObjeto(valor.ajustes)) v5.ajustes.medicion = booleano(valor.ajustes.medicion, false);
  return v5;
}

/** Ids válidos y sin repetir. */
function leerIds(valor: unknown): string[] {
  return Array.isArray(valor) ? [...new Set(valor.filter(esId))].slice(0, MAX_LISTA_V6) : [];
}

/**
 * Números de día o de semana ya cobrados. Se quedan los últimos por orden de
 * cobro, no los mayores (J5 de impacto): con el reloj adelantado muchas veces,
 * los futuros echarían al de hoy, que se volvería a cobrar.
 */
function leerCobrados(valor: unknown): number[] {
  const esNumero = (n: unknown): n is number => entero(n, -1) >= 0 && (n as number) <= DIA_MAXIMO;
  return Array.isArray(valor) ? [...new Set(valor.filter(esNumero))].slice(-MAX_COBRADOS) : [];
}

/** Lo legible de lo guardado en `CLAVE_V6`, campo a campo; `null` si no es un objeto. */
export function normalizarV6(valor: unknown): ProgresoV6 | null {
  if (!esObjeto(valor)) return null;
  const v6 = v6Vacio();
  v6.mundos = leerIds(valor.mundos);
  if (esObjeto(valor.derrotas)) v6.derrotas = { nivel: entero(valor.derrotas.nivel, 0), seguidas: entero(valor.derrotas.seguidas, 0) };
  v6.tiendaVisto = entero(valor.tiendaVisto, 0);
  v6.cofres = leerCobrados(valor.cofres);
  if (esObjeto(valor.semana)) {
    const s = valor.semana;
    v6.semana = {
      numero: leerNumeroDia(s.numero),
      marca: entero(s.marca, 0),
      ultima: typeof s.ultima === "string" && s.ultima.length <= 64 ? s.ultima : "",
      premiadas: leerCobrados(s.premiadas),
    };
  }
  if (esObjeto(valor.equipado)) {
    const { gancho, estela, adorno } = valor.equipado;
    if (esId(gancho)) v6.equipado.gancho = gancho;
    if (esId(estela)) v6.equipado.estela = estela;
    if (esId(adorno)) v6.equipado.adorno = adorno;
  }
  if (esObjeto(valor.temporada)) {
    const c = esObjeto(valor.temporada.contadores) ? valor.temporada.contadores : {};
    v6.temporada = {
      id: esId(valor.temporada.id) ? valor.temporada.id : "",
      contadores: {
        partidas: entero(c.partidas, 0),
        piezas: entero(c.piezas, 0),
        perfectos: entero(c.perfectos, 0),
        retos: entero(c.retos, 0),
        cofres: entero(c.cofres, 0),
        altura: real(c.altura, 0),
      },
    };
  }
  v6.adornos = leerIds(valor.adornos);
  return v6;
}

/** Lo legible de lo guardado en `CLAVE_V7`; lo que no se entiende, vacío. */
export function normalizarV7(valor: unknown): ProgresoV7 {
  return esObjeto(valor) ? { escenas: leerIds(valor.escenas), rescatadas: leerIds(valor.rescatadas), avisos: leerIds(valor.avisos) } : v7Vacio();
}

/** Lo legible de un valor ya analizado como JSON (la clave principal, sin `v5`, `v6` ni `v7`); `null` si no es un progreso. */
export function normalizar(valor: unknown): Progreso | null {
  if (!esObjeto(valor) || entero(valor.version, 0) < 2) return null;
  const p = progresoVacio();
  p.monedas = entero(valor.monedas, 0);
  if (esObjeto(valor.catalogo)) {
    const { comprados, equipado } = valor.catalogo;
    if (Array.isArray(comprados)) p.catalogo.comprados = [...new Set(comprados.filter(esId))];
    if (esObjeto(equipado)) {
      if (esId(equipado.tema)) p.catalogo.equipado.tema = equipado.tema;
      if (esId(equipado.escenario)) p.catalogo.equipado.escenario = equipado.escenario;
    }
  }
  if (esObjeto(valor.libre)) {
    p.libre = {
      record: entero(valor.libre.record, 0),
      alturaRecord: real(valor.libre.alturaRecord, 0),
      partidas: entero(valor.libre.partidas, 0),
    };
  }
  if (esObjeto(valor.diarios)) {
    for (const [clave, dia] of Object.entries(valor.diarios)) {
      const numero = Number(clave);
      const leido = leerDia(dia);
      if (/^[1-9]\d{0,5}$/.test(clave) && leido) p.diarios[numero] = leido;
    }
  }
  if (esObjeto(valor.racha)) {
    const r = valor.racha;
    p.racha = {
      actual: entero(r.actual, 0),
      mejor: entero(r.mejor, 0),
      ultimoDia: entero(r.ultimoDia, 0),
      congeladores: Math.min(2, entero(r.congeladores, 0)),
    };
  }
  if (esObjeto(valor.niveles)) {
    for (const [clave, estrellas] of Object.entries(valor.niveles)) {
      const n = entero(estrellas, -1);
      if (/^[1-9]\d{0,2}$/.test(clave) && n >= 0 && n <= 3) p.niveles[Number(clave)] = n;
    }
  }
  if (esObjeto(valor.ajustes)) {
    const a = valor.ajustes;
    const sonido = booleano(a.sonido, true);
    p.ajustes = {
      sonido,
      vibracion: booleano(a.vibracion, true),
      tutorialVisto: booleano(a.tutorialVisto, false),
      // Sin música guardada (la v2), la del sonido: quien lo silenció no oye música de repente.
      musica: booleano(a.musica, sonido),
      // Ausente (hasta la v3) o con un valor raro, automático (C29).
      idioma: a.idioma === "es" || a.idioma === "en" ? a.idioma : "auto",
    };
  }
  // Sin partidas guardadas (la v2): libres, días jugados y niveles con estrellas.
  const partidasV2 = p.libre.partidas + Object.keys(p.diarios).length + Object.values(p.niveles).filter((n) => n > 0).length;
  p.estadisticas.partidas = partidasV2;
  if (esObjeto(valor.estadisticas)) {
    const e = valor.estadisticas;
    p.estadisticas = {
      piezas: entero(e.piezas, 0),
      perfectos: entero(e.perfectos, 0),
      comboMax: entero(e.comboMax, 0),
      alturaMax: real(e.alturaMax, 0),
      partidas: entero(e.partidas, partidasV2),
    };
  }
  if (typeof valor.ultimaCobrada === "string" && valor.ultimaCobrada.length <= 64) p.ultimaCobrada = valor.ultimaCobrada;
  if (esObjeto(valor.objetos)) {
    const o = valor.objetos;
    for (const objeto of OBJETOS) p.objetos[objeto] = Math.min(MAX_OBJETO, entero(o[objeto], 0));
    if (Array.isArray(o.desbloqueados)) p.objetos.desbloqueados = [...new Set(o.desbloqueados.filter(esObjetoDeAyuda))];
  }
  if (esObjeto(valor.recompensas)) {
    const r = valor.recompensas;
    // Una fecha posterior a 2100 no es real. Una solo futura se queda: la
    // política de vídeos (K2) la trata con la hora de ese momento.
    const ultimo = entero(r.ultimoVideoMonedas, 0);
    const dia = entero(r.diaObjetoVideo, 0);
    p.recompensas = {
      ultimoVideoMonedas: ultimo <= FECHA_MAXIMA ? ultimo : 0,
      diaObjetoVideo: dia <= DIA_MAXIMO ? dia : 0,
      objetosVideo: Math.min(MAX_OBJETO, entero(r.objetosVideo, 0)),
    };
  }
  if (esObjeto(valor.compras) && Array.isArray(valor.compras.transacciones)) {
    const ids = new Set<string>();
    const transacciones: Transaccion[] = [];
    for (const t of valor.compras.transacciones) {
      const leida = leerTransaccion(t);
      if (!leida || ids.has(leida.id)) continue;
      ids.add(leida.id);
      transacciones.push(leida);
    }
    // Las más recientes van al final: si sobran, se quitan las primeras.
    p.compras.transacciones = transacciones.slice(-MAX_TRANSACCIONES);
  }
  if (Array.isArray(valor.vistos)) p.vistos = [...new Set(valor.vistos.filter(esId))];
  // Los avisos que ya conoce quien jugó en la v3 (C23) van delante, para que el tope no los quite.
  p.vistos = [...new Set([...avisosHeredados(p), ...p.vistos])].slice(0, MAX_VISTOS);
  return p;
}

// --- Lectura, migración y escritura -----------------------------------------

/** Lo que hay en `CLAVE_V5`; si no existe o está corrupto, vacío. */
function leerV5(almacen: Almacen): ProgresoV5 {
  const texto = almacen.getItem(CLAVE_V5);
  if (texto === null) return v5Vacio();
  try {
    return normalizarV5(JSON.parse(texto));
  } catch {
    return v5Vacio();
  }
}

/** Lo que hay en `CLAVE_V7`; si no existe o está corrupto, vacío. */
function leerV7(almacen: Almacen): ProgresoV7 {
  try {
    return normalizarV7(JSON.parse(almacen.getItem(CLAVE_V7) ?? "null"));
  } catch {
    return v7Vacio();
  }
}

/** Lo que hay en `CLAVE_V6`, o `null` si no existe o está corrupto. */
function leerV6(almacen: Almacen): ProgresoV6 | null {
  const texto = almacen.getItem(CLAVE_V6);
  if (texto === null) return null;
  try {
    return normalizarV6(JSON.parse(texto));
  } catch {
    return null;
  }
}

/**
 * Mundos que hasta la v5 se abrían al completar un nivel. Lista fija, no
 * `MUNDOS` (J3 de impacto): los que lleguen después piden su puerta a todos.
 */
const MUNDOS_HEREDADOS = [
  { mundo: "ciudad", nivel: 10 },
  { mundo: "nubes", nivel: 25 },
] as const;

/**
 * El `v6` de un progreso ya leído. Si aún no hay ninguno, empieza vacío y con
 * los mundos que ya se podían jugar. Apunta también el cofre que haya cobrado
 * una pestaña con la v5, que no conoce `cofres` (J4 de impacto).
 */
function completarV6(guardado: ProgresoV6 | null, principal: Progreso, { misiones }: ProgresoV5): ProgresoV6 {
  const v6 = guardado ?? { ...v6Vacio(), mundos: MUNDOS_HEREDADOS.filter((m) => (principal.niveles[m.nivel] ?? 0) >= 1).map((m) => m.mundo) };
  if (!misiones.cofre || misiones.dia === 0 || v6.cofres.includes(misiones.dia)) return v6;
  return { ...v6, cofres: [...v6.cofres, misiones.dia].slice(-MAX_COBRADOS) };
}

/** Un progreso a partir de sus partes ya analizadas como JSON (la copia, 5.3 de la sexta versión); `null` si alguna no se entiende. */
export function progresoDePartes(principal: unknown, valorV5: unknown, valorV6: unknown, valorV7: unknown): Progreso | null {
  const p = normalizar(principal);
  const v6 = normalizarV6(valorV6);
  if (!p || !v6) return null;
  const v5 = normalizarV5(valorV5);
  return { ...p, v5, v6: completarV6(v6, p, v5), v7: normalizarV7(valorV7) };
}

/** Lo que hay en la clave (v2 o v3), con su `v5`, su `v6` y su `v7`: el progreso, `"falta"` si no existe o `"ilegible"` si falla o está corrupta. */
function leerClave(almacen: Almacen | null): Progreso | "falta" | "ilegible" {
  try {
    const texto = almacen?.getItem(CLAVE_PROGRESO);
    if (texto === null || texto === undefined) return almacen ? "falta" : "ilegible";
    const p = normalizar(JSON.parse(texto));
    if (!p) return "ilegible";
    const v5 = leerV5(almacen!);
    return { ...p, v5, v6: completarV6(leerV6(almacen!), p, v5), v7: leerV7(almacen!) };
  } catch {
    return "ilegible";
  }
}

/**
 * Progreso creado a partir de lo que guardaba la v1 (I2, impacto 2.4): el día
 * jugado queda marcado con `reglas: 1`, sin convertir puntos, sin medalla, sin
 * monedas y sin racha. También el récord libre y el aviso visto que guardaba
 * `torre-diaria:libre`. Las claves viejas no se borran (S20).
 */
export function migrar(almacen: Almacen | null): Progreso {
  const p = progresoVacio();
  const v1 = leerResultadoV1(almacen);
  if (v1) {
    p.diarios[v1.dia] = {
      puntos: 0,
      piezas: v1.puntos,
      altura: v1.altura,
      perfectos: 0,
      colocadas: "",
      enSuDia: true,
      reglas: 1,
    };
  }
  const libre = leerRegistroLibre(almacen);
  p.libre.record = libre.record;
  p.ajustes.tutorialVisto = libre.tutorialVisto;
  // Quien ya vio el aviso de la v1 no ve el tutorial (C23).
  p.vistos = avisosHeredados(p);
  return p;
}

/** Progreso guardado; si no hay clave v2, el migrado de la v1; si no se puede leer, uno vacío. */
export function leerProgreso(almacen: Almacen | null): Progreso {
  const leido = leerClave(almacen);
  if (leido === "falta") return migrar(almacen);
  if (leido === "ilegible") return progresoVacio();
  return leido;
}

/**
 * Escribe `v7`, `v6`, `v5` y la principal, sin ellos, en ese orden: lo ya cobrado va
 * antes que las monedas. Las tres primeras se escriben solo si cambian; `v6`, también
 * si no existe, aunque sea igual al vacío: sin la clave, un jugador nuevo
 * parecería uno de la v5 y heredaría los mundos (J2 de impacto). Si falla
 * alguna, todas quedan como estaban. Devuelve `false` si no se ha podido.
 */
export function escribirProgreso(almacen: Almacen | null, progreso: Progreso): boolean {
  if (!almacen) return false;
  const { v5, v6, v7, ...principal } = progreso;
  try {
    const antes = [CLAVE_V7, CLAVE_V6, CLAVE_V5, CLAVE_PROGRESO].map((clave) => ({ clave, texto: almacen.getItem(clave) }));
    const textoV7 = JSON.stringify(v7);
    const textoV6 = JSON.stringify(v6);
    const textoV5 = JSON.stringify(v5);
    try {
      if (textoV7 !== (antes[0]!.texto ?? JSON.stringify(v7Vacio()))) almacen.setItem(CLAVE_V7, textoV7);
      if (textoV6 !== antes[1]!.texto) almacen.setItem(CLAVE_V6, textoV6);
      // También quita lo que quedase de una principal borrada: `v5` depende de ella.
      if (textoV5 !== (antes[2]!.texto ?? JSON.stringify(v5Vacio()))) almacen.setItem(CLAVE_V5, textoV5);
      almacen.setItem(CLAVE_PROGRESO, JSON.stringify({ ...principal, version: VERSION_PROGRESO }));
    } catch (error) {
      for (const { clave, texto } of antes) restaurar(almacen, clave, texto);
      throw error;
    }
    return true;
  } catch {
    return false;
  }
}

/** Deja una clave como estaba (`null`: no existía). Si falla, sigue: quedan otras por restaurar. */
function restaurar(almacen: Almacen, clave: string, texto: string | null): void {
  try {
    if (almacen.getItem(clave) === texto) return;
    if (texto === null) almacen.removeItem(clave);
    else almacen.setItem(clave, texto);
  } catch {
    // Nada más que hacer con esta clave.
  }
}

/** Un cambio puro del progreso: recibe uno y devuelve otro, sin tocar el que recibe. */
export type Cambio = (progreso: Progreso) => Progreso;

/**
 * El progreso de la página. `cambiar` relee las claves, aplica el cambio sobre lo
 * leído y lo guarda; si no se puede leer, lo aplica sobre la copia en memoria.
 */
export class Guardado {
  private memoria: Progreso;
  // Sin propiedades en el constructor: los scripts de Node cargan este archivo sin compilar.
  private readonly almacen: Almacen | null;

  constructor(almacen: Almacen | null) {
    this.almacen = almacen;
    this.memoria = leerProgreso(almacen);
  }

  get actual(): Progreso {
    return this.memoria;
  }

  /** Vuelve a leer la clave (otra pestaña puede haber guardado). */
  releer(): Progreso {
    const leido = leerClave(this.almacen);
    if (typeof leido !== "string") this.memoria = leido;
    return this.memoria;
  }

  /**
   * Al abrir la página: si hay progreso y aún no tiene `v6`, lo guarda ya, para
   * fijar los mundos heredados antes de que se pase otro nivel (J3 de impacto).
   */
  fijarV6(): void {
    if (typeof leerClave(this.almacen) !== "string" && leerV6(this.almacen!) === null) this.cambiar((p) => p);
  }

  /** Aplica `cambio` y guarda. Devuelve `false` si no se ha podido guardar (el cambio queda en memoria). */
  cambiar(cambio: Cambio): boolean {
    const leido = leerClave(this.almacen);
    this.memoria = cambio(typeof leido === "string" ? this.memoria : leido);
    return escribirProgreso(this.almacen, this.memoria);
  }

  /** Como `cambiar`, pero todo o nada: si no se puede guardar, devuelve `false` y tampoco cambia lo que hay en memoria (la copia, 5.3). */
  sustituir(cambio: Cambio): boolean {
    const nuevo = cambio(this.releer());
    if (!escribirProgreso(this.almacen, nuevo)) return false;
    this.memoria = nuevo;
    return true;
  }
}
