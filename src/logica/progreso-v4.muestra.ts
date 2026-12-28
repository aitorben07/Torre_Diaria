// Copia fija, solo para las pruebas, del `normalizar` de la cuarta versión
// (`progreso.ts` en bc351d3) y de cómo guardaba: hay quien tendrá una pestaña
// vieja abierta, o volverá a la v4, con un guardado de la quinta (B1). No hay
// que ponerla al día: es lo que hace la v4 ya publicada.
import { CLAVE_PROGRESO, deTramos, MAX_OBJETO, MAX_TRANSACCIONES, OBJETOS, type DiaJugado, type Objeto, type Progreso, type Transaccion } from "./progreso.ts";
import type { Almacen } from "./registro.ts";

export type ProgresoV4 = Omit<Progreso, "v5" | "v6" | "v7">;

const MAX_VISTOS = 16;
const FECHA_MAXIMA = 4_102_444_800_000;

function progresoVacioV4(): ProgresoV4 {
  return {
    version: 3,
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
  };
}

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

export function normalizarV4(valor: unknown): ProgresoV4 | null {
  if (!esObjeto(valor) || entero(valor.version, 0) < 2) return null;
  const p = progresoVacioV4();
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
      diaObjetoVideo: dia <= 999_999 ? dia : 0,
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
  p.vistos = [...new Set([...avisosHeredadosV4(p), ...p.vistos])].slice(0, MAX_VISTOS);
  return p;
}

function avisosHeredadosV4(p: ProgresoV4): string[] {
  if (p.vistos.includes("tutorial") || (!p.ajustes.tutorialVisto && p.estadisticas.partidas <= 0)) return [];
  return ["tutorial", ...p.objetos.desbloqueados.map((objeto) => `objeto-${objeto}`)];
}

/** `Guardado.cambiar` de la v4: relee la clave, aplica el cambio y la escribe entera. */
export function cambiarV4(almacen: Almacen, cambio: (p: ProgresoV4) => ProgresoV4): void {
  const p = normalizarV4(JSON.parse(almacen.getItem(CLAVE_PROGRESO)!))!;
  almacen.setItem(CLAVE_PROGRESO, JSON.stringify({ ...cambio(p), version: 3 }));
}
