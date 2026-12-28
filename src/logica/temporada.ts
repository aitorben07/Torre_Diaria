// Temporada de invierno (sexta versión, 5.2): del 1 de diciembre al último día
// de febrero (UTC), jugar da adornos para el pie de la torre. Son solo
// dibujo: no cambian la partida. Los contadores (`v6.temporada`) valen para una
// temporada; lo ganado (`v6.adornos`) se queda y se usa todo el año. Al volver
// el invierno siguiente se cuenta de cero para los que falten. Puro: el día
// llega de fuera.
import { t, type Clave, type Idioma } from "./idioma.ts";
import type { PartidaContada } from "./misiones.ts";
import type { Progreso } from "./progreso.ts";
import { fechaDeDia } from "./semilla.ts";

type Contador = keyof Progreso["v6"]["temporada"]["contadores"];
export type Adorno = { id: string; nombre: Clave; cuenta: Contador; meta: number };

/** Los ocho, de lo más rápido a lo más largo. */
export const ADORNOS: readonly Adorno[] = [
  { id: "adorno-copo", nombre: "adornoCopo", cuenta: "partidas", meta: 1 },
  { id: "adorno-bufanda", nombre: "adornoBufanda", cuenta: "piezas", meta: 100 },
  { id: "adorno-farol", nombre: "adornoFarol", cuenta: "retos", meta: 3 },
  { id: "adorno-chocolate", nombre: "adornoChocolate", cuenta: "perfectos", meta: 50 },
  { id: "adorno-pino", nombre: "adornoPino", cuenta: "cofres", meta: 3 },
  { id: "adorno-trineo", nombre: "adornoTrineo", cuenta: "altura", meta: 15 },
  { id: "adorno-muneco", nombre: "adornoMuneco", cuenta: "piezas", meta: 600 },
  { id: "adorno-estrella", nombre: "adornoEstrella", cuenta: "retos", meta: 10 },
];

const CONDICION: Readonly<Record<Contador, Clave>> = {
  partidas: "misionPartidas",
  piezas: "objetivoPiezas",
  perfectos: "objetivoPerfectos",
  retos: "logroRetos",
  cofres: "logroCofres",
  altura: "misionAltura",
};

/** Temporada del día `dia`, con el año en que empieza («invierno-2026» llega a febrero de 2027), o `null`. */
export function temporadaDe(dia: number): string | null {
  const [anio, mes] = fechaDeDia(dia).split("-").map(Number) as [number, number];
  if (mes === 12) return `invierno-${anio}`;
  return mes <= 2 ? `invierno-${anio - 1}` : null;
}

/** Último día de la temporada en la que está `dia`: el último de febrero. */
export function finTemporada(dia: number): number {
  let ultimo = dia;
  while (temporadaDe(ultimo + 1) === temporadaDe(dia)) ultimo++;
  return ultimo;
}

export function nombreAdorno(adorno: Adorno, idioma: Idioma = "es"): string {
  return t(idioma, adorno.nombre);
}

export function condicionAdorno({ cuenta, meta }: Adorno, idioma: Idioma = "es"): string {
  return t(idioma, CONDICION[cuenta], { n: meta });
}

export const adornoPorId = (id: string): Adorno | null => ADORNOS.find((a) => a.id === id) ?? null;

/** El adorno en uso, si se tiene; si no, "". */
export function adornoEquipado(p: Progreso): string {
  const { equipado, adornos } = p.v6;
  return adornos.includes(equipado.adorno) && adornoPorId(equipado.adorno) ? equipado.adorno : "";
}

/** Pone un adorno ganado, o ninguno con "". */
export function equiparAdorno(p: Progreso, id: string): Progreso {
  if (id !== "" && !(p.v6.adornos.includes(id) && adornoPorId(id))) return p;
  return { ...p, v6: { ...p.v6, equipado: { ...p.v6.equipado, adorno: id } } };
}

export type EstadoAdorno = Adorno & { ganado: boolean; /** Lo que se lleva esta temporada, sin pasar de la meta. */ lleva: number };

export function estadoAdornos(p: Progreso, dia: number): EstadoAdorno[] {
  const { id, contadores } = p.v6.temporada;
  const vale = id !== "" && id === temporadaDe(dia);
  return ADORNOS.map((a) => {
    const ganado = p.v6.adornos.includes(a.id);
    return { ...a, ganado, lleva: ganado ? a.meta : vale ? Math.min(a.meta, Math.floor(contadores[a.cuenta])) : 0 };
  });
}

/**
 * Suma una partida empezada el día `dia` y da los adornos que se ganen. `retos`
 * y `cofres`: los conseguidos con ella. Fuera de temporada no cambia nada.
 */
export function contarTemporada(p: Progreso, dia: number, partida: PartidaContada, retos: number, cofres: number): { progreso: Progreso; nuevos: Adorno[] } {
  const id = temporadaDe(dia);
  if (!id) return { progreso: p, nuevos: [] };
  const { temporada } = p.v6;
  const c = temporada.id === id ? temporada.contadores : { partidas: 0, piezas: 0, perfectos: 0, retos: 0, cofres: 0, altura: 0 };
  const contadores = {
    partidas: c.partidas + 1,
    piezas: c.piezas + partida.piezas,
    perfectos: c.perfectos + partida.perfectos,
    retos: c.retos + retos,
    cofres: c.cofres + cofres,
    altura: Math.max(c.altura, partida.alturaMax),
  };
  const nuevos = ADORNOS.filter((a) => contadores[a.cuenta] >= a.meta && !p.v6.adornos.includes(a.id));
  const adornos = nuevos.length > 0 ? [...p.v6.adornos, ...nuevos.map((a) => a.id)] : p.v6.adornos;
  return { progreso: { ...p, v6: { ...p.v6, temporada: { id, contadores }, adornos } }, nuevos };
}
