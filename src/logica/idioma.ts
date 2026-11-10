// Textos por idioma (C1, R16): español e inglés, con las mismas claves. Puro:
// sin `navigator`, `window` ni reloj. El idioma lo elige la página con
// `elegirIdioma(navigator.languages)` y se pasa a cada función.
import { ES, type Clave, type Texto } from "./textos/es.ts";
import { EN } from "./textos/en.ts";

export type Idioma = "es" | "en";
export type { Clave };

export const DICCIONARIOS: Record<Idioma, Record<Clave, Texto>> = { es: ES, en: EN };

/** Lenguas que se juegan en español: el castellano y las de España que lo hablan a la vez (V19). */
const FAMILIA_ES = new Set(["es", "ca", "gl", "eu"]);

/**
 * La primera lengua de la lista que sea de la familia del español da `es`, y
 * la primera inglesa, `en`; las demás se saltan. Sin ninguna, inglés (C29).
 */
export function elegirIdioma(lenguas: readonly string[]): Idioma {
  for (const lengua of lenguas) {
    const base = String(lengua).toLowerCase().split(/[-_]/)[0] ?? "";
    if (FAMILIA_ES.has(base)) return "es";
    if (base === "en") return "en";
  }
  return "en";
}

/** Entero con separador de miles desde 4 cifras: «1.240» en español y «1,240» en inglés (sin `Intl`). */
export function formatearNumero(numero: number, idioma: Idioma = "es"): string {
  const valor = Number.isFinite(numero) ? Math.trunc(numero) : 0;
  const cifras = String(Math.abs(valor)).replace(/\B(?=(\d{3})+$)/g, idioma === "es" ? "." : ",");
  return valor < 0 ? `-${cifras}` : cifras;
}

/** Altura en metros con una cifra decimal: «3,4 m» y «3.4 m». */
export function formatearAltura(altura: number, idioma: Idioma = "es"): string {
  const valor = Number.isFinite(altura) && altura > 0 ? altura : 0;
  const texto = valor.toFixed(1);
  return `${idioma === "es" ? texto.replace(".", ",") : texto} m`;
}

export type Valores = Readonly<Record<string, string | number>>;

/**
 * Texto de `clave` en `idioma`, con `{nombre}` sustituido por su valor. Los
 * números se escriben con `formatearNumero`. Si el texto tiene plural, elige
 * `uno` con `n === 1` y `otros` con lo demás.
 */
export function t(idioma: Idioma, clave: Clave, valores: Valores = {}): string {
  const texto = DICCIONARIOS[idioma][clave] ?? ES[clave];
  const plantilla = typeof texto === "string" ? texto : valores.n === 1 ? texto.uno : texto.otros;
  return plantilla.replace(/\{(\w+)\}/g, (entera, nombre: string) => {
    const valor = valores[nombre];
    if (valor === undefined) return entera;
    return typeof valor === "number" ? formatearNumero(valor, idioma) : valor;
  });
}
