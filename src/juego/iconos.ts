// Trazados SVG que se usan en más de un sitio. Solo datos: lo importa también
// `index.astro` al compilar.

/** Candado de 24 × 24 de lo que aún no se ha abierto. */
export const RUTA_CANDADO = "M7 10.5V8a5 5 0 0 1 10 0v2.5M5.5 10.5h13v10h-13z";

/** Corazón de 24 × 24: el objeto corazón de la Tienda y cada vida del HUD (C5). */
export const RUTA_CORAZON = "M12 20.5S3.5 15 3.5 9.2A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8.5 2.2C20.5 15 12 20.5 12 20.5z";

/**
 * Símbolos de 24 × 24 de lo que cambia una partida (sexta versión): manga de
 * viento, bloque que se mueve, copo de hielo y la bandeja de guardar. Cada
 * trazado, con su clase; los colores, en `.simbolo` (estilos.css).
 */
export const SIMBOLOS = {
  viento: [
    ["linea", "M4 22V2.5"],
    ["cuerpo", "M4 4.5l16.5 2.9v5.2L4 15.5z"],
    ["franja", "M9 5.4v9.2l4.4-.8V6.2zM17.4 6.9v6.2l3.1-.5V7.4z"],
  ],
  plataforma: [
    ["cuerpo", "M7 3.5h10v8.5H7z"],
    ["linea", "M3 18.2h18M6.2 15l-3.2 3.2 3.2 3.2M17.8 15l3.2 3.2-3.2 3.2"],
  ],
  hielo: [["copo", "M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5M9.4 3.9 12 6.2l2.6-2.3M9.4 20.1l2.6-2.3 2.6 2.3M4 11l3.3-1.1L6.6 6.5M20 13l-3.3 1.1.7 3.4M4 13l3.3 1.1-.7 3.4M20 11l-3.3-1.1.7-3.4"]],
  guardar: [
    ["cuerpo", "M3.5 13v7h17v-7h-4.5l-1.5 2.5h-5L8 13z"],
    ["linea", "M12 3v8M8.5 7.8 12 11.3l3.5-3.5"],
  ],
} as const satisfies Record<string, ReadonlyArray<readonly [string, string]>>;
export type Simbolo = keyof typeof SIMBOLOS;
