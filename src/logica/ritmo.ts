// Ritmo de la partida (B1 de la tercera versión, Anexo J con los cambios de
// impacto): la velocidad del vaivén ya no es un dato fijo de cada pieza de la
// secuencia. La `Partida` lleva un «ritmo» que sube al soltar y baja al caer o
// al seguir, y calcula la velocidad de cada pieza al colgarla. Puro y
// determinista: sin reloj ni azar.

/** Velocidad de la primera pieza, en m/s, si la partida no pide otra (los niveles sí). */
export const VEL_INICIAL = 1.3;
/** Lo que sube la velocidad por cada punto de ritmo (cada pieza soltada). */
export const VEL_INCREMENTO = 0.025;
export const VEL_TOPE = 3.4;
/**
 * Puntos de ritmo que se quitan tras una caída: la siguiente va más despacio.
 * 5 desde las reglas 4 (C22): con 4, el novato simulado bajaba a 59,8 s de
 * mediana (mínimo, 60).
 */
export const RESPIRO_CAIDA = 5;
/** Puntos de ritmo que se quitan al seguir tras perder la última vida (I1). */
export const RESPIRO_SEGUIR = 8;
/** Con este combo o más, la partida va «en racha» y la velocidad se multiplica por `RACHA_MULT`. */
export const RACHA_COMBO = 5;
export const RACHA_MULT = 1.08;
/** El reloj de arena (I1) multiplica la velocidad por esto. */
export const RELOJ_MULT = 0.6;

/** Lo que mueve el ritmo. */
export type EventoRitmo = "soltada" | "caida" | "seguir";

/** Ritmo tras `evento`; `respiro` es lo que quita una caída. Nunca baja de 0, así que la velocidad base nunca baja de la inicial. */
export function siguienteRitmo(ritmo: number, evento: EventoRitmo, respiro: number = RESPIRO_CAIDA): number {
  switch (evento) {
    case "soltada":
      return ritmo + 1;
    case "caida":
      return Math.max(0, ritmo - respiro);
    case "seguir":
      return Math.max(0, ritmo - RESPIRO_SEGUIR);
  }
}

/**
 * Entre estas velocidades la pieza y la plataforma móvil van casi a la par (a
 * 1,3 m/s las dos tardan 8 s en ir y volver): se cruzan siempre en el mismo
 * sitio. Con el reloj, una velocidad de este tramo baja a `desde` (sexta versión).
 */
export const PAREJAS = { desde: 1.1, hasta: 1.5 } as const;

export type OpcionesVelocidad = {
  /** Velocidad de la primera pieza de la partida (por defecto `VEL_INICIAL`). */
  inicial?: number;
  /** Combo al colgar la pieza: con `RACHA_COMBO` o más, va en racha. */
  combo?: number;
  /** Con el reloj de arena activo. */
  reloj?: boolean;
  /** Con plataforma móvil: solo cuenta con el reloj. */
  plataforma?: boolean;
  /** Lo que multiplica ir en racha (por defecto `RACHA_MULT`). */
  racha?: number;
  /** Velocidad máxima (por defecto `VEL_TOPE`). */
  tope?: number;
};

function centesimas(valor: number): number {
  return Math.round(valor * 100) / 100;
}

/**
 * Velocidad de la pieza que se cuelga con este ritmo:
 * `min(VEL_TOPE, centésimas((inicial + VEL_INCREMENTO · ritmo) · racha)) · reloj`.
 * Sin velocidad mínima (impacto, B1): con el ritmo ≥ 0, la base no baja de la
 * inicial, y el reloj multiplica después sin redondear, para que frene
 * exactamente `RELOJ_MULT`, salvo para no ir a la par de la plataforma (`PAREJAS`).
 */
export function velocidadDe(ritmo: number, { inicial = VEL_INICIAL, combo = 0, reloj = false, plataforma = false, racha: enRacha = RACHA_MULT, tope = VEL_TOPE }: OpcionesVelocidad = {}): number {
  const racha = combo >= RACHA_COMBO ? enRacha : 1;
  const base = Math.min(tope, centesimas((inicial + VEL_INCREMENTO * Math.max(0, ritmo)) * racha));
  if (!reloj) return base;
  const frenada = base * RELOJ_MULT;
  return plataforma && frenada > PAREJAS.desde && frenada < PAREJAS.hasta ? PAREJAS.desde : frenada;
}
