// Funciones que se abren al avanzar en los niveles (quinta versión, B2). No se
// guarda nada: se deducen de `progreso.niveles`, así que quien ya había
// completado el nivel las tiene al abrir. Puro.
import { t, type Clave, type Idioma } from "./idioma.ts";
import { nivelPasado } from "./niveles.ts";
import type { Progreso } from "./progreso.ts";

export type Funcion = "misiones" | "guardar" | "experto";

/** Cada función, con el nivel que hay que completar. En orden. */
export const FUNCIONES: ReadonlyArray<{ id: Funcion; nivel: number }> = [
  { id: "misiones", nivel: 5 },
  { id: "guardar", nivel: 10 },
  { id: "experto", nivel: 25 },
];

const NOMBRES: Readonly<Record<Funcion, Clave>> = { misiones: "funcionMisiones", guardar: "funcionGuardar", experto: "funcionExperto" };

export function funcionAbierta(p: Progreso, id: Funcion): boolean {
  return FUNCIONES.some((f) => f.id === id && nivelPasado(p, f.nivel));
}

/** «Misiones diarias», «Guardar pieza», «Reto experto». */
export function nombreFuncion(id: Funcion, idioma: Idioma = "es"): string {
  return t(idioma, NOMBRES[id]);
}

/** Nivel que hay que pasar para abrirla, para lo que se ve con candado. */
export function nivelDeFuncion(id: Funcion): number {
  return FUNCIONES.find((f) => f.id === id)!.nivel;
}
