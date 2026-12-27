// Logros (quinta versión, E4): se calculan con lo que ya se guarda y se pagan
// una sola vez, también los que ya se tenían al llegar esta versión. Los
// pagados quedan en `v5.logros`; su identificador no se puede cambiar, porque
// se volverían a pagar. Las estrellas de cada mundo son solo insignia: el mundo
// ya da sus 200 monedas. Puro.
import { medallaDe } from "./diarios.ts";
import { t, type Clave, type Idioma } from "./idioma.ts";
import { ESTRELLAS_POR_NIVEL, estrellasGuardadas, NIVELES, nivelesDe, nivelPasado, type Mundo } from "./niveles.ts";
import type { Progreso } from "./progreso.ts";

export type Logro = {
  id: string;
  /** Monedas al conseguirlo; 0, solo insignia. */
  monedas: number;
  meta: number;
  /** Lo que se lleva, sin tope. */
  valor(p: Progreso): number;
  texto: Clave;
  /** Nombre del mundo, en los de sus estrellas. */
  mundo?: Clave;
};

export const MONEDAS_LOGRO = 100;
export const MONEDAS_LOGRO_GRANDE = 250;

const piezas = (p: Progreso) => p.estadisticas.piezas;
const perfectos = (p: Progreso) => p.estadisticas.perfectos;
const altura = (p: Progreso) => Math.floor(p.estadisticas.alturaMax);
const estrellas = (id: string, mundo: Mundo, nombre: Clave): Logro => ({
  id,
  monedas: 0,
  meta: nivelesDe(mundo).length * ESTRELLAS_POR_NIVEL,
  valor: (p) => nivelesDe(mundo).reduce((suma, n) => suma + estrellasGuardadas(p, n.numero), 0),
  texto: "logroEstrellas",
  mundo: nombre,
});

export const LOGROS: readonly Logro[] = [
  { id: "piezas-1000", monedas: MONEDAS_LOGRO, meta: 1000, valor: piezas, texto: "objetivoPiezas" },
  { id: "perfectos-500", monedas: MONEDAS_LOGRO, meta: 500, valor: perfectos, texto: "objetivoPerfectos" },
  { id: "altura-50", monedas: MONEDAS_LOGRO, meta: 50, valor: altura, texto: "misionAltura" },
  { id: "combo-15", monedas: MONEDAS_LOGRO, meta: 15, valor: (p) => p.estadisticas.comboMax, texto: "objetivoCombo" },
  { id: "racha-7", monedas: MONEDAS_LOGRO, meta: 7, valor: (p) => p.racha.mejor, texto: "logroRacha" },
  { id: "cofres-10", monedas: MONEDAS_LOGRO, meta: 10, valor: (p) => p.v5.cofres, texto: "logroCofres" },
  { id: "piezas-10000", monedas: MONEDAS_LOGRO_GRANDE, meta: 10_000, valor: piezas, texto: "objetivoPiezas" },
  { id: "perfectos-5000", monedas: MONEDAS_LOGRO_GRANDE, meta: 5000, valor: perfectos, texto: "objetivoPerfectos" },
  { id: "altura-100", monedas: MONEDAS_LOGRO_GRANDE, meta: 100, valor: altura, texto: "misionAltura" },
  { id: "retos-100", monedas: MONEDAS_LOGRO_GRANDE, meta: 100, valor: (p) => Object.keys(p.diarios).length, texto: "logroRetos" },
  { id: "oros-10", monedas: MONEDAS_LOGRO_GRANDE, meta: 10, valor: (p) => Object.values(p.diarios).filter((d) => medallaDe(d) === "oro").length, texto: "logroOros" },
  { id: "niveles-40", monedas: MONEDAS_LOGRO_GRANDE, meta: 40, valor: (p) => NIVELES.filter((n) => n.numero <= 40 && nivelPasado(p, n.numero)).length, texto: "logroNiveles" },
  { id: "niveles-55", monedas: MONEDAS_LOGRO_GRANDE, meta: 55, valor: (p) => NIVELES.filter((n) => n.numero <= 55 && nivelPasado(p, n.numero)).length, texto: "logroNiveles" },
  estrellas("estrellas-puerto", "puerto", "escenarioPuerto"),
  estrellas("estrellas-ciudad", "ciudad", "escenarioCiudad"),
  estrellas("estrellas-nubes", "nubes", "escenarioNubes"),
  estrellas("estrellas-glaciar", "glaciar", "escenarioGlaciar"),
];

/** ¿Conseguido? Uno ya pagado lo sigue estando. */
export function logroConseguido(p: Progreso, logro: Logro): boolean {
  return p.v5.logros.includes(logro.id) || logro.valor(p) >= logro.meta;
}

/** «Coloca 1.000 piezas», «Todas las estrellas: Ciudad». */
export function textoLogro({ texto, meta, mundo }: Logro, idioma: Idioma = "es"): string {
  return t(idioma, texto, { n: meta, ...(mundo ? { mundo: t(idioma, mundo) } : {}) });
}

/**
 * Paga los logros conseguidos que faltan por pagar y los marca. Va en el mismo
 * `Guardado.cambiar` que la partida que los consigue; al abrir la página, los
 * de antes. Sin ninguno nuevo, devuelve el mismo progreso.
 */
export function cobrarLogros(p: Progreso): { progreso: Progreso; nuevos: Logro[]; monedas: number } {
  const nuevos = LOGROS.filter((l) => l.monedas > 0 && !p.v5.logros.includes(l.id) && l.valor(p) >= l.meta);
  if (nuevos.length === 0) return { progreso: p, nuevos, monedas: 0 };
  const monedas = nuevos.reduce((suma, l) => suma + l.monedas, 0);
  return { progreso: { ...p, monedas: p.monedas + monedas, v5: { ...p.v5, logros: [...p.v5.logros, ...nuevos.map((l) => l.id)] } }, nuevos, monedas };
}
