// Funciones que se abren al avanzar en los niveles (quinta versión, B2). No se
// guarda nada: se deducen de `progreso.niveles`, así que quien ya había
// completado el nivel las tiene al abrir. Puro.
import { t, type Clave, type Idioma } from "./idioma.ts";
import { estrellasGuardadas } from "./niveles.ts";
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
  return FUNCIONES.some((f) => f.id === id && estrellasGuardadas(p, f.nivel) >= 1);
}

/** La primera función sin abrir y los niveles que faltan por completar, o `null` si están todas. */
export function siguienteFuncion(p: Progreso): { id: Funcion; nivel: number; faltan: number } | null {
  const funcion = FUNCIONES.find((f) => !funcionAbierta(p, f.id));
  if (!funcion) return null;
  let completados = 0;
  while (completados < funcion.nivel && estrellasGuardadas(p, completados + 1) >= 1) completados++;
  return { ...funcion, faltan: funcion.nivel - completados };
}

/** «Misiones diarias», «Guardar pieza», «Reto experto». */
export function nombreFuncion(id: Funcion, idioma: Idioma = "es"): string {
  return t(idioma, NOMBRES[id]);
}

/** «completa el nivel 25»: la condición de una función, para lo que se ve con candado. */
export function condicionFuncion(id: Funcion, idioma: Idioma = "es"): string {
  return t(idioma, "condicionNivel", { nivel: FUNCIONES.find((f) => f.id === id)!.nivel });
}
