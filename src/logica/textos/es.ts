// Diccionario en español (C1). Es la referencia: sus claves dan el tipo
// `Clave`, y el inglés tiene que tener exactamente las mismas.

/** Un texto, o dos si cambia con el número `n`: `uno` para 1 y `otros` para lo demás. */
export type Texto = string | { readonly uno: string; readonly otros: string };

export const ES = {
  puntos: { uno: "{n} punto", otros: "{n} puntos" },
  piezas: { uno: "{n} pieza", otros: "{n} piezas" },
} as const satisfies Record<string, Texto>;

export type Clave = keyof typeof ES;
