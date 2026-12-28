// Copia del progreso (sexta versión, 5.3): un archivo JSON que se guarda y se
// recupera a mano, sin servidor. El archivo puede venir de cualquier sitio, así
// que se mira entero antes de tocar nada: tamaño, formato, versión y suma, y
// después los mismos normalizadores que el guardado, campo a campo. La suma
// avisa de un archivo dañado; no impide cambiarlo a propósito. El permiso de
// medición no viaja: cada navegador conserva el suyo (J14 de impacto).
import { progresoDePartes, VERSION_PROGRESO, type Progreso } from "./progreso.ts";
import { fechaDeDia } from "./semilla.ts";

const FORMATO = "torre-diaria";
/** 2 desde la séptima versión, que añade `v7`; las de la 1 se siguen leyendo. */
export const VERSION_COPIA = 2;
/** Bytes de un archivo, como mucho: una copia de un año ocupa unos 70 KB. */
export const MAX_COPIA = 1_000_000;

export type FalloCopia = "noEsCopia" | "danada" | "masNueva";

/** CRC-32 (el de zip), en hexadecimal. */
export function sumaDe(texto: string): string {
  let crc = 0xffffffff;
  for (const byte of new TextEncoder().encode(texto)) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, "0");
}

export function nombreCopia(hoy: number): string {
  return `torre-diaria-${fechaDeDia(hoy)}.json`;
}

export function textoCopia(p: Progreso, hoy: number): string {
  const { v5, v6, v7, ...principal } = p;
  const { medida: _medida, ajustes: _ajustes, ...v5SinMedida } = v5;
  const datos = { formato: FORMATO, version: VERSION_COPIA, fecha: fechaDeDia(hoy), progreso: { ...principal, version: VERSION_PROGRESO }, v5: v5SinMedida, v6, v7 };
  return JSON.stringify({ ...datos, suma: sumaDe(JSON.stringify(datos)) });
}

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** El progreso de una copia, ya validado, o por qué no vale. */
export function leerCopia(texto: string): Progreso | FalloCopia {
  if (texto.length > MAX_COPIA) return "noEsCopia";
  let valor: unknown;
  try {
    valor = JSON.parse(texto);
  } catch {
    return "noEsCopia";
  }
  if (!esObjeto(valor) || valor.formato !== FORMATO || typeof valor.version !== "number" || !Number.isInteger(valor.version) || valor.version < 1) return "noEsCopia";
  const { version } = valor;
  if (version > VERSION_COPIA) return "masNueva";
  const { formato, fecha, progreso, v5, v6, v7, suma } = valor;
  // Sin alguna de las partes, lo ya cobrado se volvería a pagar y se abrirían mundos de más (J14).
  if (!esObjeto(progreso) || !esObjeto(v5) || !esObjeto(v6) || (version >= 2 && !esObjeto(v7))) return "danada";
  if (suma !== sumaDe(JSON.stringify({ formato, version, fecha, progreso, v5, v6, ...(version >= 2 && { v7 }) }))) return "danada";
  if (typeof progreso.version === "number" && progreso.version > VERSION_PROGRESO) return "masNueva";
  return progresoDePartes(progreso, v5, v6, v7) ?? "danada";
}

/** Lo que queda al recuperar `copia`: todo lo suyo, salvo el permiso y los datos de medición de este navegador. */
export function conCopia(actual: Progreso, copia: Progreso): Progreso {
  const { medida, ajustes } = actual.v5;
  return { ...copia, v5: { ...copia.v5, medida, ajustes: { ...copia.v5.ajustes, medicion: ajustes.medicion } } };
}
