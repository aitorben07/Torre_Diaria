// Diccionario en español (C1). Es la referencia: sus claves dan el tipo
// `Clave`, y el inglés tiene que tener exactamente las mismas.

/** Un texto, o dos si cambia con el número `n`: `uno` para 1 y `otros` para lo demás. */
export type Texto = string | { readonly uno: string; readonly otros: string };

export const ES = {
  puntos: { uno: "{n} punto", otros: "{n} puntos" },
  piezas: { uno: "{n} pieza", otros: "{n} piezas" },
  // Ajustes (C4)
  version: "Versión {n}",
  // Retos (C21)
  cuentaAtrasHoras: "{horas} h {minutos} min",
  cuentaAtrasMinutos: "{minutos} min",
  nuevoRetoEn: "Nuevo reto en {tiempo}",
  diaNoJugado: "no jugado",
} as const satisfies Record<string, Texto>;

export type Clave = keyof typeof ES;
