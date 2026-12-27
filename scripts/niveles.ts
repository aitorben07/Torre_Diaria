// Validación de los niveles (E2) con los jugadores simulados de `duracion.ts`:
// cada perfil juega cada nivel `INTENTOS` veces, con errores distintos en cada
// intento. De ahí salen los umbrales de estrellas (S26; los de una estrella y
// los que van por piezas, de la sexta versión): los calcula `umbrales`.
// Los mundos de la quinta versión (C) se miden con más intentos y con sus
// propios requisitos: dificultad de cada nivel, reparto por mundo y duración.
import { DERROTAS_FRENO, estrellasDe, MUNDOS, NIVELES, nivelesDe, opcionesDeNivel, type Mundo, type Nivel } from "../src/logica/niveles.ts";
import { jugarConPerfil, mediana, percentil, PERFILES, type Medida, type Perfil } from "./duracion.ts";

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

const redondear10 = (puntos: number): number => Math.floor(puntos / 10) * 10;

export type Umbrales = Pick<Nivel, "p1" | "p2" | "p3">;

/**
 * Umbrales propuestos para un nivel; `null` si el medio o el experto no ganan
 * nunca o no hay hueco para los tres. Salen de sus victorias:
 * - Por puntos, redondeados a 50 hacia abajo: `p3`, la mediana del experto;
 *   `p2`, la del medio, al menos 50 menos; `p1`, el percentil 25 del medio, sin
 *   pasar de 0,8 · `p2`. Con `p3` de 100 o menos, `p2` y `p1` van de 10 en 10 y
 *   `p2` queda 30 por debajo: con 50 menos, cualquier victoria daría una estrella.
 * - Por piezas: `p3`, la mediana del experto y una más; `p2`, la del medio, al
 *   menos una más; `p1`, el percentil 75 del medio, al menos dos más.
 */
export function umbrales({ estrellasPor }: Pick<Nivel, "estrellasPor">, medio: MedidaNivel, experto: MedidaNivel): Umbrales | null {
  const alGanar = (m: MedidaNivel) => m.medidas.filter((x) => x.victoria).map((x) => x[estrellasPor]);
  const [delMedio, delExperto] = [alGanar(medio), alGanar(experto)];
  if (delMedio.length === 0 || delExperto.length === 0) return null;
  if (estrellasPor === "piezas") {
    const p3 = Math.floor(mediana(delExperto)) + 1;
    const p2 = Math.max(Math.floor(mediana(delMedio)), p3 + 1);
    return { p1: Math.max(percentil(delMedio, 0.75), p2 + 2), p2, p3 };
  }
  const p3 = redondear50(mediana(delExperto));
  const [redondear, hueco] = p3 <= 100 ? [redondear10, 30] : [redondear50, 50];
  const p2 = Math.min(redondear(mediana(delMedio)), p3 - hueco);
  const p1 = (p2 <= 100 ? redondear10 : redondear50)(Math.min(percentil(delMedio, 0.25), 0.8 * p2));
  return p1 > 0 ? { p1, p2, p3 } : null;
}

/**
 * Requisitos del Puerto, los de E2 con el recorte de impacto: el novato gana los niveles 1 a 5
 * en 6 de 10 o más y el 7, en 4 (sexta versión); el medio gana cada nivel en 6 de 10 o más, salvo el jefe
 * (4 de 10); el experto saca 3 estrellas en 3 de 10 o más en cada nivel; y la
 * mediana de duración de las partidas ganadas por el medio va de 30 a 120 s.
 */
export function fallos(medidas: MedidaNivel[]): string[] {
  const de = (perfil: string) => medidas.filter((m) => m.perfil === perfil);
  const errores: string[] = [];
  for (const m of de("novato")) if (m.nivel <= 5 && m.ganadas < 6) errores.push(`novato gana el nivel ${m.nivel} ${m.ganadas}/10`);
  for (const m of de("novato")) if (m.nivel === 7 && m.ganadas < 4) errores.push(`novato gana el nivel 7 ${m.ganadas}/10`);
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

/** Estrellas que pedirá la puerta del Glaciar, tras el 40. Pasa a `MUNDOS` cuando exista el mundo. */
export const PUERTA_GLACIAR = 75;
/** Derrotas con las que el novato se mide con toda la ayuda, y desde qué nivel (sexta versión). */
export const AYUDA_MAXIMA = DERROTAS_FRENO;
export const NIVEL_AYUDADO = 8;
/** El novato, con toda la ayuda, gana cada nivel en 3 de 20 o más. */
export const AYUDADAS_MIN = 0.15;
/** No llegan a `AYUDADAS_MIN`: requisito no cumplido, con sus cifras en `mediciones.md` de la sexta versión. */
export const SIN_LLEGAR: readonly number[] = [25, 38, 39, 40];

/** Niveles donde al novato no le basta la ayuda, fuera de los ya sabidos. */
export function fallosDeAyuda(ayudado: readonly MedidaNivel[]): string[] {
  return ayudado.filter((m) => m.ganadas < AYUDADAS_MIN * m.intentos && !SIN_LLEGAR.includes(m.nivel)).map((m) => `novato con ayuda gana el nivel ${m.nivel} ${m.ganadas}/${m.intentos}`);
}

/** Las puertas que hay que medir: el último nivel de antes y las estrellas que piden. */
export const PUERTAS: ReadonlyArray<{ tras: number; estrellas: number }> = [
  ...MUNDOS.filter((m) => m.estrellas > 0).map((m) => ({ tras: m.desde - 1, estrellas: m.estrellas })),
  { tras: 40, estrellas: PUERTA_GLACIAR },
];
export const RECORRIDOS = 10;
/** Niveles que se pueden repetir como mucho para abrir una puerta, y en cuántos recorridos. */
export const REPETIR_MAX = 3;
export const RECORRIDOS_MIN = 8;

/** Al llegar a una puerta: estrellas que se llevan y partidas repetidas hasta abrirla (`null` si no se abre en 50). */
export type EnPuerta = { tras: number; estrellas: number; repetidas: number | null };

/**
 * Un jugador que pasa los niveles en orden, con las estrellas de su primera
 * victoria en cada uno, y en cada puerta repite los de menos estrellas hasta
 * abrirla. `medidas`: las de un perfil, por orden de nivel; no juega nada: el
 * recorrido `r` empieza cada nivel por el intento `r` y sigue por los demás.
 */
export function recorrer(medidas: readonly MedidaNivel[], r: number, puertas: typeof PUERTAS = PUERTAS): EnPuerta[] {
  const estrellas = new Map<number, number>();
  const jugadas = new Map<number, number>();
  const jugar = (m: MedidaNivel): Medida => {
    const n = jugadas.get(m.nivel) ?? 0;
    jugadas.set(m.nivel, n + 1);
    const medida = m.medidas[(r + n) % m.medidas.length]!;
    if (medida.victoria) estrellas.set(m.nivel, Math.max(estrellas.get(m.nivel) ?? 0, estrellasDe(NIVELES[m.nivel - 1]!, medida)));
    return medida;
  };
  const total = () => [...estrellas.values()].reduce((suma, n) => suma + n, 0);
  const enPuertas: EnPuerta[] = [];
  for (const m of medidas) {
    while (!jugar(m).victoria) if (jugadas.get(m.nivel)! > m.medidas.length) throw new Error(`No gana nunca el nivel ${m.nivel}`);
    const puerta = puertas.find((p) => p.tras === m.nivel);
    if (!puerta) continue;
    const alLlegar = total();
    const repetidos = new Map<number, number>();
    let repetidas = 0;
    while (total() < puerta.estrellas && repetidas < 50) {
      // El de menos estrellas y, entre iguales, el que menos se haya repetido.
      const pasados = medidas.filter((x) => estrellas.has(x.nivel) && estrellas.get(x.nivel)! < 3);
      const elegido = pasados.sort((a, b) => estrellas.get(a.nivel)! - estrellas.get(b.nivel)! || (repetidos.get(a.nivel) ?? 0) - (repetidos.get(b.nivel) ?? 0) || a.nivel - b.nivel)[0]!;
      jugar(elegido);
      repetidos.set(elegido.nivel, (repetidos.get(elegido.nivel) ?? 0) + 1);
      repetidas++;
    }
    enPuertas.push({ tras: puerta.tras, estrellas: alLlegar, repetidas: total() >= puerta.estrellas ? repetidas : null });
  }
  return enPuertas;
}

/** Los recorridos del medio puerta a puerta, y si alguna pide repetir demasiado. */
export function medirPuertas(medio: readonly MedidaNivel[]): Array<{ tras: number; pide: number; estrellas: number[]; repetidas: Array<number | null>; bien: boolean }> {
  const recorridos = Array.from({ length: RECORRIDOS }, (_, r) => recorrer(medio, r));
  return PUERTAS.filter((p) => medio.some((m) => m.nivel === p.tras)).map(({ tras, estrellas: pide }) => {
    const llegadas = recorridos.map((r) => r.find((p) => p.tras === tras)!);
    const repetidas = llegadas.map((l) => l.repetidas);
    return { tras, pide, estrellas: llegadas.map((l) => l.estrellas), repetidas, bien: repetidas.filter((n) => n !== null && n <= REPETIR_MAX).length >= RECORRIDOS_MIN };
  });
}

export function medirTodo(niveles: readonly Nivel[] = NIVELES): MedidaNivel[] {
  return niveles.flatMap((nivel) => PERFILES.map((perfil) => medirNivel(nivel, perfil, intentosDe(nivel))));
}
