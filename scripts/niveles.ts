// Validación de los niveles (E2) con los jugadores simulados de `duracion.ts`:
// cada perfil juega cada nivel `INTENTOS` veces, con errores distintos en cada
// intento. De ahí salen los umbrales de estrellas (S26): `p2`, la mediana de
// puntos del medio cuando gana, y `p3`, la del experto, redondeadas a 50 hacia
// abajo para que la mitad de las victorias del experto lleguen. A estas
// velocidades el medio y el experto simulados aciertan casi siempre y empatan:
// entonces `p2` queda 50 por debajo de `p3`.
// Los mundos de la quinta versión (C) se miden con más intentos y con sus
// propios requisitos: dificultad de cada nivel, reparto por mundo y duración.
import { estrellasDe, NIVELES, nivelesDe, opcionesDeNivel, type Mundo, type Nivel } from "../src/logica/niveles.ts";
import { jugarConPerfil, mediana, PERFILES, type Medida, type Perfil } from "./duracion.ts";

export const INTENTOS = 10;
/** Intentos por perfil en los niveles de Ciudad y Nubes (C2): sus cifras son porcentajes más finos. */
export const INTENTOS_NUEVOS = 20;

export function intentosDe(nivel: Pick<Nivel, "mundo">): number {
  return nivel.mundo === "puerto" ? INTENTOS : INTENTOS_NUEVOS;
}

export type MedidaNivel = {
  nivel: number;
  perfil: string;
  intentos: number;
  ganadas: number;
  tresEstrellas: number;
  /** Mediana de los puntos y de la duración de las partidas ganadas (`null` si no gana ninguna). */
  puntosGanadas: number | null;
  segundosGanadas: number | null;
  medidas: Medida[];
};

export function medirNivel(nivel: Nivel, perfil: Perfil, intentos: number = INTENTOS): MedidaNivel {
  return resumir(nivel, perfil, Array.from({ length: intentos }, (_, i) => jugarConPerfil(nivel.semilla, perfil, opcionesDeNivel(nivel), i + 1)));
}

/** Resume las partidas ya jugadas de un perfil en un nivel. */
export function resumir(nivel: Nivel, perfil: Perfil, medidas: Medida[]): MedidaNivel {
  const ganadas = medidas.filter((m) => m.victoria);
  return {
    nivel: nivel.numero,
    perfil: perfil.nombre,
    intentos: medidas.length,
    ganadas: ganadas.length,
    tresEstrellas: medidas.filter((m) => estrellasDe(nivel, m) === 3).length,
    puntosGanadas: ganadas.length > 0 ? mediana(ganadas.map((m) => m.puntos)) : null,
    segundosGanadas: ganadas.length > 0 ? mediana(ganadas.map((m) => m.segundos)) : null,
    medidas,
  };
}

export const redondear50 = (puntos: number): number => Math.floor(puntos / 50) * 50;

/** Umbrales propuestos para un nivel; `null` si el medio o el experto no ganan nunca o no hay hueco para dos umbrales. */
export function umbrales(medio: MedidaNivel, experto: MedidaNivel): { p2: number; p3: number } | null {
  if (medio.puntosGanadas === null || experto.puntosGanadas === null) return null;
  const p3 = redondear50(experto.puntosGanadas);
  const p2 = Math.min(redondear50(medio.puntosGanadas), p3 - 50);
  return p2 > 0 ? { p2, p3 } : null;
}

/**
 * Requisitos del Puerto, los de E2 con el recorte de impacto: el novato gana los niveles 1 a 5
 * en 6 de 10 o más; el medio gana cada nivel en 6 de 10 o más, salvo el jefe
 * (4 de 10); el experto saca 3 estrellas en 3 de 10 o más en cada nivel; y la
 * mediana de duración de las partidas ganadas por el medio va de 30 a 120 s.
 */
export function fallos(medidas: MedidaNivel[]): string[] {
  const de = (perfil: string) => medidas.filter((m) => m.perfil === perfil);
  const errores: string[] = [];
  for (const m of de("novato")) if (m.nivel <= 5 && m.ganadas < 6) errores.push(`novato gana el nivel ${m.nivel} ${m.ganadas}/10`);
  for (const m of de("medio")) {
    const minimo = NIVELES[m.nivel - 1]!.jefe ? 4 : 6;
    if (m.ganadas < minimo) errores.push(`medio gana el nivel ${m.nivel} ${m.ganadas}/10 (< ${minimo})`);
  }
  for (const m of de("experto")) if (m.tresEstrellas < 3) errores.push(`experto con 3 estrellas en el nivel ${m.nivel} ${m.tresEstrellas}/10`);
  const segundos = de("medio").flatMap((m) => m.medidas.filter((x) => x.victoria).map((x) => x.segundos));
  const duracion = segundos.length > 0 ? mediana(segundos) : 0;
  if (duracion < 30 || duracion > 120) errores.push(`duración mediana del medio al ganar ${duracion.toFixed(1)} s (fuera de 30 a 120)`);
  return errores;
}

export type Dificultad = "facil" | "medio" | "dificil";

/** Dificultad según la parte de partidas que gana el medio (C3), o `null` si gana menos de 4 de cada 10. */
export function dificultadDe(medio: Pick<MedidaNivel, "ganadas" | "intentos">): Dificultad | null {
  const parte = medio.ganadas / medio.intentos;
  if (parte >= 0.9) return "facil";
  if (parte >= 0.6) return "medio";
  return parte >= 0.4 ? "dificil" : null;
}

/** Niveles que enseñan la mecánica de su mundo: el novato tiene que ganarlos (C3). */
export const NIVELES_DE_APRENDER: readonly number[] = [11, 12, 13, 26, 27, 28];
/** Niveles de cada dificultad en los mundos nuevos, con el jefe (C3). */
export const REPARTO: Readonly<Record<Exclude<Mundo, "puerto">, Readonly<Record<Dificultad, number>>>> = {
  ciudad: { facil: 6, medio: 6, dificil: 3 },
  nubes: { facil: 4, medio: 7, dificil: 4 },
};

/** Requisitos de C3 para un nivel de Ciudad o Nubes, con las medidas de los tres perfiles. */
export function fallosDeNivel(nivel: Nivel, novato: MedidaNivel, medio: MedidaNivel, experto: MedidaNivel): string[] {
  const errores: string[] = [];
  const cifra = (m: MedidaNivel, n: number = m.ganadas) => `${n}/${m.intentos}`;
  if (experto.ganadas < 0.7 * experto.intentos) errores.push(`experto gana el nivel ${nivel.numero} ${cifra(experto)}`);
  if (experto.tresEstrellas < 0.3 * experto.intentos) errores.push(`experto con 3 estrellas en el nivel ${nivel.numero} ${cifra(experto, experto.tresEstrellas)}`);
  if (NIVELES_DE_APRENDER.includes(nivel.numero) && novato.ganadas < 0.6 * novato.intentos) errores.push(`novato gana el nivel ${nivel.numero} ${cifra(novato)}`);
  if (!dificultadDe(medio)) errores.push(`medio gana el nivel ${nivel.numero} ${cifra(medio)}`);
  const [min, max] = nivel.jefe ? [60, 150] : [20, 120];
  const segundos = medio.segundosGanadas ?? 0;
  if (segundos < min || segundos > max) errores.push(`duración mediana del medio en el nivel ${nivel.numero} ${segundos.toFixed(1)} s (fuera de ${min} a ${max})`);
  return errores;
}

/** Requisitos de C3 para un mundo entero: los de cada nivel, el reparto de dificultad y nunca dos difíciles seguidos, salvo antes del jefe. */
export function fallosDeMundo(mundo: Exclude<Mundo, "puerto">, medidas: MedidaNivel[]): string[] {
  const niveles = nivelesDe(mundo);
  const de = (nivel: Nivel, perfil: string) => medidas.find((m) => m.nivel === nivel.numero && m.perfil === perfil)!;
  const errores = niveles.flatMap((nivel) => fallosDeNivel(nivel, de(nivel, "novato"), de(nivel, "medio"), de(nivel, "experto")));
  const dificultades = niveles.map((nivel) => dificultadDe(de(nivel, "medio")));
  for (const [dificultad, esperados] of Object.entries(REPARTO[mundo])) {
    const hay = dificultades.filter((d) => d === dificultad).length;
    if (hay !== esperados) errores.push(`${mundo}: ${hay} niveles de dificultad «${dificultad}» (deben ser ${esperados})`);
  }
  for (const [i, nivel] of niveles.entries()) {
    if (i > 0 && !nivel.jefe && dificultades[i] === "dificil" && dificultades[i - 1] === "dificil") errores.push(`${mundo}: difíciles seguidos, ${nivel.numero - 1} y ${nivel.numero}`);
  }
  return errores;
}

export function medirTodo(niveles: readonly Nivel[] = NIVELES): MedidaNivel[] {
  return niveles.flatMap((nivel) => PERFILES.map((perfil) => medirNivel(nivel, perfil, intentosDe(nivel))));
}
