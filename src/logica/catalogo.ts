// Catálogo de la colección (C3, Anexo 1, 4.4 y 5, con el recorte I1 de
// impacto): 6 temas de piezas que se compran con monedas, 3 escenarios que se
// desbloquean por altura en la partida libre o por racha, y el congelador de
// racha. Precios de los temas ×1,5 sobre los de la v2 (revisión final de la
// v3), y el Oro de 6.300 a 7.000 con las reglas 4 (C22: el experto simulado
// completaba el catálogo el día 6). La quinta versión añade Medianoche (F2) y tres
// temas que no se venden: se ganan con la racha (E4). `comprar` y `equipar`
// son puras: devuelven el mismo progreso si no se
// puede.
import { MAX_CONGELADORES } from "./diarios.ts";
import { condicionFuncion, nombreFuncion, siguienteFuncion } from "./funciones.ts";
import type { Progreso } from "./progreso.ts";
import { t, type Clave, type Idioma } from "./idioma.ts";

export type Tema = {
  tipo: "tema";
  id: string;
  nombre: string;
  /** En monedas; 0, gratis, salvo con `racha`. */
  precio: number;
  /** Mejor racha que lo desbloquea (E4, quinta versión): no se compra. */
  racha?: number;
};
export type EscenarioArticulo = {
  tipo: "escenario";
  id: string;
  nombre: string;
  /** El nombre con artículo, para las frases: «la Ciudad». */
  conArticulo: string;
  /** Metros de altura récord en la partida libre que lo desbloquean (0: gratis). */
  altura: number;
  /** Mejor racha que también lo desbloquea (0: gratis). */
  racha: number;
};
export type Consumible = { tipo: "consumible"; id: string; nombre: string; precio: number; maximo: number };
export type Articulo = Tema | EscenarioArticulo | Consumible;

export const PRECIO_CONGELADOR = 200;

export const TEMAS: readonly Tema[] = [
  { tipo: "tema", id: "riso", nombre: "Riso", precio: 0 },
  { tipo: "tema", id: "madera", nombre: "Madera", precio: 450 },
  { tipo: "tema", id: "caramelo", nombre: "Caramelo", precio: 1470 },
  { tipo: "tema", id: "neon", nombre: "Neón", precio: 2520 },
  { tipo: "tema", id: "marmol", nombre: "Mármol", precio: 3780 },
  { tipo: "tema", id: "oro", nombre: "Oro", precio: 7000 },
  { tipo: "tema", id: "medianoche", nombre: "Medianoche", precio: 9000 },
  { tipo: "tema", id: "coral", nombre: "Coral", precio: 0, racha: 30 },
  { tipo: "tema", id: "aurora", nombre: "Aurora", precio: 0, racha: 100 },
  { tipo: "tema", id: "cometa", nombre: "Cometa", precio: 0, racha: 365 },
];

export const ESCENARIOS: readonly EscenarioArticulo[] = [
  { tipo: "escenario", id: "puerto", nombre: "Puerto", conArticulo: "el Puerto", altura: 0, racha: 0 },
  { tipo: "escenario", id: "ciudad", nombre: "Ciudad", conArticulo: "la Ciudad", altura: 25, racha: 3 },
  { tipo: "escenario", id: "nubes", nombre: "Nubes", conArticulo: "las Nubes", altura: 50, racha: 7 },
];

export const CONGELADOR: Consumible = { tipo: "consumible", id: "congelador", nombre: "Congelador de racha", precio: PRECIO_CONGELADOR, maximo: MAX_CONGELADORES };

export const CATALOGO: readonly Articulo[] = [...TEMAS, ...ESCENARIOS, CONGELADOR];

export const TEMA_INICIAL = "riso";
export const ESCENARIO_INICIAL = "puerto";

export function articulo(id: string): Articulo | undefined {
  return CATALOGO.find((a) => a.id === id);
}

/** ¿Cumple el progreso la condición del escenario? Altura récord en libre o mejor racha. */
export function desbloqueado(p: Progreso, escenario: EscenarioArticulo): boolean {
  return escenario.altura === 0 || p.libre.alturaRecord >= escenario.altura || p.racha.mejor >= escenario.racha;
}

/** ¿Se puede equipar? Temas gratis, comprados o ganados con la racha; escenarios desbloqueados. */
export function loTiene(p: Progreso, id: string): boolean {
  const a = articulo(id);
  if (!a) return false;
  if (a.tipo === "tema" && a.racha) return p.racha.mejor >= a.racha;
  if (a.tipo === "tema") return a.precio === 0 || p.catalogo.comprados.includes(id);
  if (a.tipo === "escenario") return desbloqueado(p, a);
  return p.racha.congeladores > 0;
}

/**
 * Compra un tema o un congelador. Sin monedas suficientes, si ya se tiene (o
 * hay `maximo` congeladores) o si es un escenario o un tema de racha, devuelve
 * el mismo progreso.
 */
export function comprar(p: Progreso, id: string): Progreso {
  const a = articulo(id);
  if (!a || a.tipo === "escenario" || p.monedas < a.precio) return p;
  if (a.tipo === "consumible") {
    if (p.racha.congeladores >= a.maximo) return p;
    return { ...p, monedas: p.monedas - a.precio, racha: { ...p.racha, congeladores: p.racha.congeladores + 1 } };
  }
  if (a.racha || loTiene(p, id)) return p;
  return { ...p, monedas: p.monedas - a.precio, catalogo: { ...p.catalogo, comprados: [...p.catalogo.comprados, id] } };
}

/** Equipa un tema o escenario que se tenga; si no, devuelve el mismo progreso. */
export function equipar(p: Progreso, id: string): Progreso {
  const a = articulo(id);
  if (!a || a.tipo === "consumible" || !loTiene(p, id)) return p;
  const equipado = a.tipo === "tema" ? { ...p.catalogo.equipado, tema: id } : { ...p.catalogo.equipado, escenario: id };
  return { ...p, catalogo: { ...p.catalogo, equipado } };
}

/** Lo equipado si se tiene; si no (datos viejos o a mano), lo inicial. */
export function equipado(p: Progreso): { tema: string; escenario: string } {
  const { tema, escenario } = p.catalogo.equipado;
  return {
    tema: articulo(tema)?.tipo === "tema" && loTiene(p, tema) ? tema : TEMA_INICIAL,
    escenario: articulo(escenario)?.tipo === "escenario" && loTiene(p, escenario) ? escenario : ESCENARIO_INICIAL,
  };
}

/** Escenarios desbloqueados en `despues` que no lo estaban en `antes` (aviso en el fin). */
export function nuevosEscenarios(antes: Progreso, despues: Progreso): EscenarioArticulo[] {
  return ESCENARIOS.filter((e) => !desbloqueado(antes, e) && desbloqueado(despues, e));
}

/** Temas de racha ganados en `despues` que no lo estaban en `antes` (E4), también para el aviso del fin. */
export function nuevosTemas(antes: Progreso, despues: Progreso): Tema[] {
  return TEMAS.filter((a) => a.racha && !loTiene(antes, a.id) && loTiene(despues, a.id));
}

/** Siguiente escenario que se desbloquea por racha («Racha de 3: Ciudad»), o `null` si ya están todos. */
export function siguienteDesbloqueoRacha(p: Progreso): EscenarioArticulo | null {
  return ESCENARIOS.find((e) => !desbloqueado(p, e)) ?? null;
}

/**
 * Un próximo desbloqueo (C9): qué es (tema, escenario o función, B2 de la quinta versión), su nombre, la
 * condición que falta y si ya se puede (un tema que ya se puede comprar). La
 * pantalla lo pinta siempre igual: «Próximo desbloqueo» (o «Ya puedes
 * comprar») y debajo «Nombre: condición».
 */
export type Desbloqueo = { tipo: "tema" | "escenario" | "funcion"; nombre: string; condicion: string; listo: boolean };

/** Niveles que faltan, como mucho, para que el siguiente objetivo sea una función (B2). */
export const CERCA_FUNCION = 3;

/**
 * El siguiente objetivo más cercano (Anexo 1, 2.6): una función a la que le
 * falten `CERCA_FUNCION` niveles o menos (B2); si no, un tema que ya se puede
 * comprar, o el que esté más cerca entre el tema más barato que falta y el
 * siguiente escenario por altura. `null` si no queda nada.
 */
export function siguienteObjetivo(p: Progreso, idioma: Idioma = "es"): Desbloqueo | null {
  const funcion = siguienteFuncion(p);
  if (funcion && funcion.faltan <= CERCA_FUNCION) {
    return { tipo: "funcion", nombre: nombreFuncion(funcion.id, idioma), condicion: condicionFuncion(funcion.id, idioma), listo: false };
  }
  const tema = TEMAS.find((a) => a.precio > 0 && !loTiene(p, a.id));
  const escenario = ESCENARIOS.find((e) => !desbloqueado(p, e));
  if (tema && p.monedas >= tema.precio) return { tipo: "tema", nombre: nombreDe(tema, idioma), condicion: t(idioma, "condicionTemaListo"), listo: true };
  const faltaTema = tema ? (tema.precio - p.monedas) / tema.precio : Infinity;
  const faltaEscenario = escenario ? (escenario.altura - p.libre.alturaRecord) / escenario.altura : Infinity;
  if (tema && faltaTema <= faltaEscenario) {
    return { tipo: "tema", nombre: nombreDe(tema, idioma), condicion: t(idioma, "condicionMonedas", { n: tema.precio - p.monedas }), listo: false };
  }
  if (escenario) return { tipo: "escenario", nombre: nombreDe(escenario, idioma), condicion: t(idioma, "condicionAltura", { n: escenario.altura }), listo: false };
  return null;
}

/** El siguiente escenario por racha como próximo desbloqueo («Ciudad: racha de 3», C9), o `null`. */
export function desbloqueoPorRacha(p: Progreso, idioma: Idioma = "es"): Desbloqueo | null {
  const escenario = siguienteDesbloqueoRacha(p);
  return escenario ? { tipo: "escenario", nombre: nombreDe(escenario, idioma), condicion: t(idioma, "condicionRacha", { n: escenario.racha }), listo: false } : null;
}

/** Nombre de un tema, de un escenario o del congelador en `idioma` (C27); el `nombre` del catálogo es el español. */
export function nombreDe(articulo: { id: string }, idioma: Idioma = "es"): string {
  const clave = NOMBRES[articulo.id];
  return clave ? t(idioma, clave) : articulo.id;
}

/** «el Puerto», «the Harbor»: el escenario con su artículo, para las frases (C27). */
export function conArticuloDe(escenario: { id: string }, idioma: Idioma = "es"): string {
  const clave = ARTICULOS[escenario.id];
  return clave ? t(idioma, clave) : escenario.id;
}

const NOMBRES: Readonly<Record<string, Clave>> = {
  riso: "temaRiso",
  madera: "temaMadera",
  caramelo: "temaCaramelo",
  neon: "temaNeon",
  marmol: "temaMarmol",
  oro: "temaOro",
  medianoche: "temaMedianoche",
  coral: "temaCoral",
  aurora: "temaAurora",
  cometa: "temaCometa",
  puerto: "escenarioPuerto",
  ciudad: "escenarioCiudad",
  nubes: "escenarioNubes",
  congelador: "congelador",
};

const ARTICULOS: Readonly<Record<string, Clave>> = { puerto: "articuloPuerto", ciudad: "articuloCiudad", nubes: "articuloNubes" };

/** «Ciudad: llega a 25 m»: el texto de un próximo desbloqueo, sin su etiqueta. */
export function textoDesbloqueo(d: Desbloqueo): string {
  return `${d.nombre}: ${d.condicion}`;
}
