// Texto de la tarjeta para copiar o compartir, sin emojis (F2, S18): lo
// vistoso es la imagen (F1). El origen llega de fuera (`location.origin` en la
// página), sin dirección fija en el código (D10).
import { formatearAltura as formatearAlturaEn, formatearNumero as formatearNumeroEn, t, type Idioma } from "./idioma.ts";
import { crearLibre, crearReto } from "./reto.ts";

/** Altura en metros con una cifra decimal y coma: 3,4 m (en inglés, 3.4 m). */
export function formatearAltura(altura: number, idioma: Idioma = "es"): string {
  return formatearAlturaEn(altura, idioma);
}

export function formatearPiezas(piezas: number, idioma: Idioma = "es"): string {
  return t(idioma, "piezas", { n: piezas });
}

/**
 * Entero con punto de miles desde 4 cifras: 999, 1.240, 123.456 (A1). Sin
 * `Intl`, que en español no separa los números de 4 cifras («1240»). En
 * inglés, con coma: 1,240 (C1).
 */
export function formatearNumero(numero: number, idioma: Idioma = "es"): string {
  return formatearNumeroEn(numero, idioma);
}

/** Puntos de la v2 (B2): «1 punto», «260 puntos», «1.240 puntos». */
export function formatearPuntos(puntos: number, idioma: Idioma = "es"): string {
  return t(idioma, "puntos", { n: puntos });
}

/** Texto de la tarjeta (F2, S18): sin emojis, una línea con el resultado y otra con el enlace. */
export type DatosTarjeta =
  | {
      modo: "diario";
      dia: number;
      puntos: number;
      altura: number;
      /** Día jugado con la v1: la marca son piezas (C1). */
      enPiezas?: boolean;
      /** Repetición de un día ya jugado (no cuenta): sus puntos no son los oficiales. */
      repeticion?: boolean;
      /** Racha de hoy, solo en el oficial de hoy; 0 o sin ella, no se escribe. */
      racha?: number;
      origen: string;
    }
  | {
      modo: "libre";
      /** Código de la partida libre (`?libre=<código>.<puntos>`); sin él, se enlaza la página principal. */
      codigo: string | null;
      puntos: number;
      altura: number;
      origen: string;
    }
  /** Reto experto (E3, quinta versión): nunca lleva `?reto=`, que es del clásico. */
  | { modo: "experto"; dia: number; puntos: number; altura: number; origen: string }
  /** Regla de la semana (sexta versión), con el nombre de la regla. */
  | { modo: "semana"; regla: string; puntos: number; altura: number; origen: string }
  /** Caja perdida (séptima versión): solo cuenta si se ha rescatado. */
  | { modo: "perdida"; victoria: boolean; origen: string }
  | { modo: "nivel"; nivel: number; estrellas: number; victoria: boolean; origen: string };

function frase(datos: DatosTarjeta, idioma: Idioma): string {
  // Los números de nivel y de día van tal cual (sin separador de miles), como en la v3.
  if (datos.modo === "nivel") {
    if (!datos.victoria) return t(idioma, "tarjetaNivelSinSuperar", { nivel: String(datos.nivel) });
    return t(idioma, "tarjetaNivel", { nivel: String(datos.nivel), n: datos.estrellas });
  }
  if (datos.modo === "perdida") return t(idioma, datos.victoria ? "tarjetaCaja" : "tarjetaCajaSinRescatar");
  const altura = formatearAltura(datos.altura, idioma);
  if (datos.modo === "libre") return t(idioma, "tarjetaLibre", { puntos: formatearPuntos(datos.puntos, idioma), altura });
  if (datos.modo === "experto") return t(idioma, "tarjetaExperto", { dia: String(datos.dia), marca: formatearPuntos(datos.puntos, idioma), altura });
  if (datos.modo === "semana") return t(idioma, "tarjetaSemana", { regla: datos.regla, marca: formatearPuntos(datos.puntos, idioma), altura });
  const marca = datos.enPiezas ? formatearPiezas(datos.puntos, idioma) : formatearPuntos(datos.puntos, idioma);
  const racha = datos.racha ?? 0;
  if (racha > 0) return t(idioma, "tarjetaDiaRacha", { dia: String(datos.dia), marca, altura, n: racha });
  return t(idioma, "tarjetaDia", { dia: String(datos.dia), marca, altura });
}

/** El enlace no cambia con el idioma (C27): solo la frase de delante. */
function enlace(datos: DatosTarjeta, idioma: Idioma): string {
  if (datos.modo === "nivel" || datos.modo === "perdida") return t(idioma, "enlaceJuega", { url: `${datos.origen}/` });
  if (datos.modo === "libre") return t(idioma, "enlaceSuperas", { url: `${datos.origen}/${datos.codigo ? crearLibre(datos.codigo, datos.puntos) : ""}` });
  if (datos.modo === "experto" || datos.modo === "semana") return t(idioma, "enlaceSuperas", { url: `${datos.origen}/` });
  // En piezas (v1) o en una repetición la cifra no son puntos oficiales: se enlaza la página principal.
  if (datos.enPiezas || datos.repeticion) return t(idioma, "enlaceSuperas", { url: `${datos.origen}/` });
  return t(idioma, "enlaceSuperas", { url: `${datos.origen}/${crearReto(datos.dia, datos.puntos)}` });
}

export function generarTarjeta(datos: DatosTarjeta, idioma: Idioma = "es"): string {
  return `${frase(datos, idioma)}\n${enlace(datos, idioma)}`;
}
