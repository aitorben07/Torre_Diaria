// Catálogo de la colección (C3, Anexo 1, 4.4 y 5, con el recorte I1 de
// impacto): los temas de piezas que se compran con monedas, 4 escenarios que se
// desbloquean por altura en la partida libre o por racha, y el congelador de
// racha. Precios de los temas ×1,5 sobre los de la v2 (revisión final de la
// v3), y el Oro de 6.300 a 7.000 con las reglas 4 (C22: el experto simulado
// completaba el catálogo el día 6). La quinta versión añade Medianoche (F2) y tres
// temas que no se venden: se ganan con la racha (E4). La sexta amplía el álbum
// sin tocar esos precios: tres temas más y, para la grúa, ganchos y estelas, que
// solo cambian el dibujo. `comprar` y `equipar`
// son puras: devuelven el mismo progreso si no se
// puede.
import { MAX_CONGELADORES } from "./diarios.ts";
import type { Progreso } from "./progreso.ts";
import { PERDIDAS, rescatada, TESORO } from "./perdidas.ts";
import { t, type Clave, type Idioma } from "./idioma.ts";

export type Tema = {
  tipo: "tema";
  id: string;
  nombre: string;
  /** En monedas; 0, gratis, salvo con `racha`. */
  precio: number;
  /** Mejor racha que lo desbloquea (E4, quinta versión): no se compra. */
  racha?: number;
  /** Se gana en las Cajas perdidas (séptima versión): rescatando la suya o las ocho. Tampoco se compra, y no da ventaja. */
  caja?: "suya" | "todas";
};
export type EscenarioArticulo = {
  tipo: "escenario";
  id: string;
  nombre: string;
  /** Metros de altura récord en la partida libre que lo desbloquean (0: gratis). */
  altura: number;
  /** Mejor racha que también lo desbloquea (0: gratis). */
  racha: number;
};
/** Lo que se le pone a la grúa (sexta versión): el gancho y la estela de la pieza al caer. Con el prefijo en el id (J6): todo lo comprado va en una lista. */
export type Grua = { tipo: "gancho" | "estela"; id: string; nombre: string; /** En monedas; 0, gratis. */ precio: number };
export type Consumible = { tipo: "consumible"; id: string; nombre: string; precio: number; maximo: number };
export type Articulo = Tema | EscenarioArticulo | Grua | Consumible;

export const PRECIO_CONGELADOR = 200;

export const TEMAS: readonly Tema[] = [
  { tipo: "tema", id: "riso", nombre: "Riso", precio: 0 },
  { tipo: "tema", id: "madera", nombre: "Madera", precio: 450 },
  { tipo: "tema", id: "caramelo", nombre: "Caramelo", precio: 1470 },
  { tipo: "tema", id: "neon", nombre: "Neón", precio: 2520 },
  { tipo: "tema", id: "tiza", nombre: "Tiza", precio: 3000 },
  { tipo: "tema", id: "marmol", nombre: "Mármol", precio: 3780 },
  { tipo: "tema", id: "oro", nombre: "Oro", precio: 7000 },
  { tipo: "tema", id: "medianoche", nombre: "Medianoche", precio: 9000 },
  { tipo: "tema", id: "vidriera", nombre: "Vidriera", precio: 11000 },
  { tipo: "tema", id: "volcan", nombre: "Volcán", precio: 14000 },
  { tipo: "tema", id: "coral", nombre: "Coral", precio: 0, racha: 30 },
  { tipo: "tema", id: "aurora", nombre: "Aurora", precio: 0, racha: 100 },
  { tipo: "tema", id: "cometa", nombre: "Cometa", precio: 0, racha: 365 },
  { tipo: "tema", id: "faro", nombre: "Faro", precio: 0, caja: "suya" },
  { tipo: "tema", id: "marinero", nombre: "Marinero", precio: 0, caja: "suya" },
  { tipo: "tema", id: "ladrillo", nombre: "Ladrillo", precio: 0, caja: "suya" },
  { tipo: "tema", id: "periodico", nombre: "Periódico", precio: 0, caja: "suya" },
  { tipo: "tema", id: "algodon", nombre: "Algodón", precio: 0, caja: "suya" },
  { tipo: "tema", id: "globo", nombre: "Globo", precio: 0, caja: "suya" },
  { tipo: "tema", id: "escarcha", nombre: "Escarcha", precio: 0, caja: "suya" },
  { tipo: "tema", id: "pinguino", nombre: "Pingüino", precio: 0, caja: "suya" },
  { tipo: "tema", id: TESORO, nombre: "Tesoro", precio: 0, caja: "todas" },
];

export const ESCENARIOS: readonly EscenarioArticulo[] = [
  { tipo: "escenario", id: "puerto", nombre: "Puerto", altura: 0, racha: 0 },
  { tipo: "escenario", id: "ciudad", nombre: "Ciudad", altura: 25, racha: 3 },
  { tipo: "escenario", id: "nubes", nombre: "Nubes", altura: 50, racha: 7 },
  { tipo: "escenario", id: "glaciar", nombre: "Glaciar", altura: 75, racha: 14 },
];

export const GANCHOS: readonly Grua[] = [
  { tipo: "gancho", id: "gancho-clasico", nombre: "Clásico", precio: 0 },
  { tipo: "gancho", id: "gancho-ancla", nombre: "Ancla", precio: 800 },
  { tipo: "gancho", id: "gancho-iman", nombre: "Imán", precio: 1600 },
  { tipo: "gancho", id: "gancho-mano", nombre: "Mano", precio: 2600 },
  { tipo: "gancho", id: "gancho-garra", nombre: "Garra", precio: 4000 },
  { tipo: "gancho", id: "gancho-corona", nombre: "Corona", precio: 6000 },
];

export const ESTELAS: readonly Grua[] = [
  { tipo: "estela", id: "estela-ninguna", nombre: "Ninguna", precio: 0 },
  { tipo: "estela", id: "estela-puntos", nombre: "Puntos", precio: 1000 },
  { tipo: "estela", id: "estela-burbujas", nombre: "Burbujas", precio: 2000 },
  { tipo: "estela", id: "estela-chispas", nombre: "Chispas", precio: 3500 },
  { tipo: "estela", id: "estela-arcoiris", nombre: "Arcoíris", precio: 6000 },
];

export const CONGELADOR: Consumible = { tipo: "consumible", id: "congelador", nombre: "Congelador de racha", precio: PRECIO_CONGELADOR, maximo: MAX_CONGELADORES };

export const CATALOGO: readonly Articulo[] = [...TEMAS, ...ESCENARIOS, ...GANCHOS, ...ESTELAS, CONGELADOR];

export const TEMA_INICIAL = "riso";
export const ESCENARIO_INICIAL = "puerto";
export const GANCHO_INICIAL = "gancho-clasico";
export const ESTELA_INICIAL = "estela-ninguna";

export function articulo(id: string): Articulo | undefined {
  return CATALOGO.find((a) => a.id === id);
}

/** ¿Cumple el progreso la condición del escenario? Altura récord en libre o mejor racha. */
export function desbloqueado(p: Progreso, escenario: EscenarioArticulo): boolean {
  return escenario.altura === 0 || p.libre.alturaRecord >= escenario.altura || p.racha.mejor >= escenario.racha;
}

/** ¿Se puede equipar? Temas, ganchos y estelas gratis o comprados, temas ganados con la racha y escenarios desbloqueados. */
export function loTiene(p: Progreso, id: string): boolean {
  const a = articulo(id);
  if (!a) return false;
  if (a.tipo === "tema" && a.racha) return p.racha.mejor >= a.racha;
  if (a.tipo === "tema" && a.caja) return a.caja === "todas" ? PERDIDAS.every((c) => rescatada(p, c.id)) : rescatada(p, id);
  if (a.tipo === "escenario") return desbloqueado(p, a);
  if (a.tipo === "consumible") return p.racha.congeladores > 0;
  return a.precio === 0 || p.catalogo.comprados.includes(id);
}

/**
 * Compra un tema, un gancho, una estela o un congelador. Sin monedas suficientes, si ya se tiene (o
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
  if ((a.tipo === "tema" && (a.racha || a.caja)) || loTiene(p, id)) return p;
  return { ...p, monedas: p.monedas - a.precio, catalogo: { ...p.catalogo, comprados: [...p.catalogo.comprados, id] } };
}

/** Equipa un tema, un escenario, un gancho o una estela que se tenga; si no, devuelve el mismo progreso. */
export function equipar(p: Progreso, id: string): Progreso {
  const a = articulo(id);
  if (!a || a.tipo === "consumible" || !loTiene(p, id)) return p;
  if (a.tipo === "gancho" || a.tipo === "estela") return { ...p, v6: { ...p.v6, equipado: { ...p.v6.equipado, [a.tipo]: id } } };
  const equipado = a.tipo === "tema" ? { ...p.catalogo.equipado, tema: id } : { ...p.catalogo.equipado, escenario: id };
  return { ...p, catalogo: { ...p.catalogo, equipado } };
}

/** Lo equipado si se tiene; si no (datos viejos o a mano), lo inicial. */
export function equipado(p: Progreso): { tema: string; escenario: string; gancho: string; estela: string } {
  const { tema, escenario } = p.catalogo.equipado;
  const { gancho, estela } = p.v6.equipado;
  return {
    tema: articulo(tema)?.tipo === "tema" && loTiene(p, tema) ? tema : TEMA_INICIAL,
    escenario: articulo(escenario)?.tipo === "escenario" && loTiene(p, escenario) ? escenario : ESCENARIO_INICIAL,
    gancho: articulo(gancho)?.tipo === "gancho" && loTiene(p, gancho) ? gancho : GANCHO_INICIAL,
    estela: articulo(estela)?.tipo === "estela" && loTiene(p, estela) ? estela : ESTELA_INICIAL,
  };
}

/** Escenarios desbloqueados en `despues` que no lo estaban en `antes` (aviso en el fin). */
export function nuevosEscenarios(antes: Progreso, despues: Progreso): EscenarioArticulo[] {
  return ESCENARIOS.filter((e) => !desbloqueado(antes, e) && desbloqueado(despues, e));
}

/** Temas de racha o de Cajas perdidas ganados en `despues` que no lo estaban en `antes` (E4), también para el aviso del fin. */
export function nuevosTemas(antes: Progreso, despues: Progreso): Tema[] {
  return TEMAS.filter((a) => (a.racha || a.caja) && !loTiene(antes, a.id) && loTiene(despues, a.id));
}

/**
 * ¿Hay algo a la venta que se pueda pagar y que no se podía al abrir la Tienda
 * por última vez? Es el punto de su tarjeta en el inicio (sexta versión). Los
 * consumibles no cuentan: están siempre.
 */
export function hayNovedadEnTienda(p: Progreso): boolean {
  return precioMaximo(p) > p.v6.tiendaVisto;
}

/** Al abrir la Tienda: se recuerda lo más caro que se puede pagar. Sin cambios, devuelve el mismo progreso. */
export function verTienda(p: Progreso): Progreso {
  const tiendaVisto = precioMaximo(p);
  return tiendaVisto === p.v6.tiendaVisto ? p : { ...p, v6: { ...p.v6, tiendaVisto } };
}

/** Precio de lo más caro sin comprar que se puede pagar; 0, nada. */
function precioMaximo(p: Progreso): number {
  return Math.max(0, ...CATALOGO.map((a) => ("precio" in a && a.tipo !== "consumible" && a.precio <= p.monedas && !loTiene(p, a.id) ? a.precio : 0)));
}

/** Nombre de un artículo del catálogo en `idioma` (C27); el `nombre` del catálogo es el español. */
export function nombreDe(articulo: { id: string }, idioma: Idioma = "es"): string {
  const clave = NOMBRES[articulo.id];
  return clave ? t(idioma, clave) : articulo.id;
}

const NOMBRES: Readonly<Record<string, Clave>> = {
  riso: "temaRiso",
  madera: "temaMadera",
  caramelo: "temaCaramelo",
  neon: "temaNeon",
  marmol: "temaMarmol",
  oro: "temaOro",
  medianoche: "temaMedianoche",
  tiza: "temaTiza",
  vidriera: "temaVidriera",
  volcan: "temaVolcan",
  coral: "temaCoral",
  aurora: "temaAurora",
  cometa: "temaCometa",
  faro: "temaFaro",
  marinero: "temaMarinero",
  ladrillo: "temaLadrillo",
  periodico: "temaPeriodico",
  algodon: "temaAlgodon",
  globo: "temaGlobo",
  escarcha: "temaEscarcha",
  pinguino: "temaPinguino",
  tesoro: "temaTesoro",
  puerto: "escenarioPuerto",
  ciudad: "escenarioCiudad",
  nubes: "escenarioNubes",
  glaciar: "escenarioGlaciar",
  "gancho-clasico": "ganchoClasico",
  "gancho-ancla": "ganchoAncla",
  "gancho-iman": "ganchoIman",
  "gancho-mano": "ganchoMano",
  "gancho-garra": "ganchoGarra",
  "gancho-corona": "ganchoCorona",
  "estela-ninguna": "estelaNinguna",
  "estela-puntos": "estelaPuntos",
  "estela-burbujas": "estelaBurbujas",
  "estela-chispas": "estelaChispas",
  "estela-arcoiris": "estelaArcoiris",
  congelador: "congelador",
};

/** Un hito de la racha: los días y el escenario o el tema que da. */
export type HitoRacha = { dias: number; articulo: EscenarioArticulo | Tema };

/** Lo que da la racha, por días: 3, 7, 14, 30, 100 y 365. */
export const HITOS_RACHA: readonly HitoRacha[] = [...ESCENARIOS, ...TEMAS]
  .flatMap((articulo) => (articulo.racha ? [{ dias: articulo.racha, articulo }] : []))
  .sort((a, b) => a.dias - b.dias);
