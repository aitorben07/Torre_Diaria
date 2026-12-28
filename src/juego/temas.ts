// Paleta «Riso» (Anexo 1, 1.2), temas de piezas y escenarios. La misma tabla
// da los colores del lienzo y las variables de `estilos.css` (una prueba
// comprueba que coinciden), así que un color se cambia en los dos sitios.
import type { Especial } from "../logica/especiales.ts";

/** Colores de tinta y papel de la interfaz. En CSS: `--papel`, `--tinta`, etc. */
export const COLORES = {
  papel: "#F3EAD7",
  papelOscuro: "#E2D3B5",
  tinta: "#1E1B33",
  rosa: "#FF4F8B",
  amarillo: "#FFC93C",
  turquesa: "#12A4A0",
  azul: "#2F5DDB",
  naranja: "#FF7A3D",
  verde: "#3BB273",
  violeta: "#7A5CC7",
  piedra: "#B9AE98",
  estrella: "#FFF3C4",
  /** Medallas del reto diario (D1). */
  plata: "#C3C7D4",
  bronce: "#D99A5E",
  /** Cielo del Puerto a 0 y a 30 m (Anexo 1, 1.2), también en el mapa de niveles (E3). */
  amanecer: "#FBD9C0",
  tarde: "#9ED3E0",
} as const;

export type NombreColor = keyof typeof COLORES;

/** Tipografía del lienzo; hasta que carga, el lienzo no escribe texto (impacto, A3). */
export const FAMILIA = '"Bricolage Grotesque Variable", system-ui, sans-serif';

/** Nombre de la variable CSS de cada color: `papelOscuro` da `--papel-oscuro`. */
export function variableCss(nombre: NombreColor): string {
  return `--${nombre.replace(/[A-Z]/g, (letra) => `-${letra.toLowerCase()}`)}`;
}

/**
 * Pares de texto y fondo que usa la interfaz, con el tamaño mínimo del texto
 * en px. WCAG pide 4,5:1 para texto normal y 3:1 desde 24 px (A1).
 */
export const PARES_TEXTO: ReadonlyArray<{ texto: NombreColor; fondo: NombreColor; px: number; uso: string }> = [
  { texto: "tinta", fondo: "papel", px: 14, uso: "textos y paneles" },
  { texto: "tinta", fondo: "papelOscuro", px: 14, uso: "tarjeta de texto" },
  { texto: "tinta", fondo: "rosa", px: 16, uso: "botón principal" },
  { texto: "tinta", fondo: "amarillo", px: 14, uso: "avisos destacados y combo" },
  { texto: "papel", fondo: "tinta", px: 16, uso: "aviso del primer toque" },
  { texto: "tinta", fondo: "estrella", px: 14, uso: "récord" },
  { texto: "tinta", fondo: "plata", px: 14, uso: "medalla de plata" },
  { texto: "tinta", fondo: "bronce", px: 14, uso: "medalla de bronce" },
  { texto: "tinta", fondo: "turquesa", px: 14, uso: "pestaña elegida y congelador" },
];

/** Luminancia relativa WCAG de un color `#RRGGBB`. */
export function luminancia(hex: string): number {
  const canal = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
}

export function contraste(a: string, b: string): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x) as [number, number];
  return (claro + 0.05) / (oscuro + 0.05);
}

/** Mezcla `a` con `b` en proporción `t` (0 = `a`, 1 = `b`). Colores `#RRGGBB`. */
export function mezclar(a: string, b: string, t: number): string {
  const canal = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  const partes = [1, 3, 5].map((i) => Math.round(canal(a, i) + (canal(b, i) - canal(a, i)) * t));
  return `#${partes.map((c) => c.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

/** El color oscurecido en `t` (0,35 = 35 % más oscuro), para la sombra de impresión. */
export function oscurecer(hex: string, t: number): string {
  return mezclar(hex, "#000000", t);
}

/**
 * Colores de las piezas y de su dibujo (A2). Los temas de la colección (C3)
 * son otras entradas de este tipo; `dibujo.ts` solo lee sus campos.
 */
export type Tema = {
  id: string;
  nombre: string;
  /** Un color por índice de `PALETA` de `piezas.ts` (7). */
  piezas: readonly string[];
  /** Contorno y ojos. */
  contorno: string;
  /** Puntos de la trama de la mitad superior. */
  trama: string;
  /** Piezas cementadas de la base. */
  piedra: string;
  /** Bloque y cuadrado con ojos. */
  ojos: boolean;
  /** Dibujo encima del color: vetas de madera o de mármol, rayas de caramelo, trazos de tiza, plomos de vidriera o grietas de lava. */
  textura?: { tipo: "madera" | "marmol" | "rayas" | "tiza" | "vidriera" | "lava" | "franjas" | "rayitas" | "ladrillo" | "letras" | "rizos" | "gajos" | "copos" | "panza" | "remaches"; color: string };
  /** Línea de luz por dentro del contorno (neón, oro). */
  filo?: string;
};

export const TEMA_RISO: Tema = {
  id: "riso",
  nombre: "Riso",
  piezas: [COLORES.rosa, COLORES.amarillo, COLORES.turquesa, COLORES.azul, COLORES.naranja, COLORES.verde, COLORES.violeta],
  contorno: COLORES.tinta,
  trama: COLORES.papel,
  piedra: COLORES.piedra,
  ojos: true,
};

/** Madera (C3): tonos de pino, nogal y roble, con vetas. */
export const TEMA_MADERA: Tema = {
  id: "madera",
  nombre: "Madera",
  piezas: ["#D9984F", "#E8B86A", "#B5773D", "#8C5A2B", "#C98A4B", "#A86B35", "#7A4A22"],
  contorno: "#3B2414",
  trama: COLORES.papel,
  piedra: COLORES.piedra,
  ojos: true,
  textura: { tipo: "madera", color: "#5E3A1C" },
};

/** Caramelo (C3): pasteles con rayas de papel, como caramelos de feria. */
export const TEMA_CARAMELO: Tema = {
  id: "caramelo",
  nombre: "Caramelo",
  piezas: ["#FF8FB8", "#FFD36E", "#7FD8D2", "#9DB7FF", "#FFB08A", "#9EE6A8", "#C6A8FF"],
  contorno: "#5A2A4A",
  trama: COLORES.papel,
  piedra: "#E7C9C9",
  ojos: true,
  textura: { tipo: "rayas", color: COLORES.papel },
};

/** Neón (C3): tintas fluorescentes con un filo de luz. */
export const TEMA_NEON: Tema = {
  id: "neon",
  nombre: "Neón",
  piezas: ["#FF2E88", "#F2FF3A", "#00E5C7", "#3D7BFF", "#FF8A00", "#39FF6A", "#B44CFF"],
  contorno: "#120F24",
  trama: "#FFFFFF",
  piedra: "#6E6A86",
  ojos: true,
  filo: "#FFFFFF",
};

/** Mármol (C3): piedras claras con vetas grises; sin ojos, como estatuas. */
export const TEMA_MARMOL: Tema = {
  id: "marmol",
  nombre: "Mármol",
  piezas: ["#F1ECE4", "#DCD5CA", "#E9DFD3", "#CFD3D6", "#EADBD2", "#D7DDD3", "#DDD5E3"],
  contorno: "#3A3631",
  trama: "#FFFFFF",
  piedra: COLORES.piedra,
  ojos: false,
  textura: { tipo: "marmol", color: "#8F877C" },
};

/** Oro (C3): dorados con brillo. */
export const TEMA_ORO: Tema = {
  id: "oro",
  nombre: "Oro",
  piezas: ["#FFC93C", "#E8A92A", "#F5D76E", "#D4961F", "#FFE08A", "#C9881A", "#F0B84A"],
  contorno: "#3B2A0A",
  trama: COLORES.estrella,
  piedra: "#B79E6A",
  ojos: true,
  filo: COLORES.estrella,
};

/** Medianoche (F2, quinta versión): azules y violetas de noche con un filo de luna. */
export const TEMA_MEDIANOCHE: Tema = {
  id: "medianoche",
  nombre: "Medianoche",
  piezas: ["#4B4FA8", "#6A5BC4", "#3A6EA5", "#7F74D6", "#34579B", "#5A8AC9", "#8E6FC0"],
  contorno: "#0E0C24",
  trama: "#C9D4FF",
  piedra: "#7D7F9E",
  ojos: true,
  filo: "#FFF1B8",
};

/** Tiza (sexta versión): pasteles empolvados, coloreados a trazos. */
export const TEMA_TIZA: Tema = {
  id: "tiza",
  nombre: "Tiza",
  piezas: ["#E88C9B", "#EFD27A", "#7FC0A3", "#83AEDB", "#EDA873", "#A9CB78", "#AE97D3"],
  contorno: "#33403C",
  trama: "#FFFFFF",
  piedra: "#A9B3AC",
  ojos: true,
  textura: { tipo: "tiza", color: "#FFFFFF" },
};

/** Vidriera (sexta versión): cristales de color unidos con plomo; sin ojos, como los mármoles. */
export const TEMA_VIDRIERA: Tema = {
  id: "vidriera",
  nombre: "Vidriera",
  piezas: ["#E0475B", "#F4B63C", "#35B58C", "#4C86E0", "#EE7F3B", "#5FC3D6", "#A768CF"],
  contorno: "#211C30",
  trama: "#FFFFFF",
  piedra: "#A8A2AE",
  ojos: false,
  textura: { tipo: "vidriera", color: "#211C30" },
};

/** Volcán (sexta versión): roca tostada con grietas de lava. */
export const TEMA_VOLCAN: Tema = {
  id: "volcan",
  nombre: "Volcán",
  piezas: ["#C4523A", "#8E7470", "#E0703A", "#A3605A", "#B8806A", "#D9883F", "#94697C"],
  contorno: "#24100E",
  trama: "#FFD9A0",
  piedra: "#8F8580",
  ojos: true,
  textura: { tipo: "lava", color: "#FFD24A" },
};

/** Coral (E4, racha de 30): corales vivos y agua clara. */
export const TEMA_CORAL: Tema = {
  id: "coral",
  nombre: "Coral",
  piezas: ["#FF6F61", "#FFB199", "#2EC4B6", "#FF8C69", "#F9C6B5", "#7FDCD0", "#E8505B"],
  contorno: "#4A1C2A",
  trama: COLORES.papel,
  piedra: "#D9C2B0",
  ojos: true,
};

/** Aurora (E4, racha de 100): verdes y violetas de aurora boreal, con luz. */
export const TEMA_AURORA: Tema = {
  id: "aurora",
  nombre: "Aurora",
  piezas: ["#3DDC97", "#8CF5C5", "#4CC9D9", "#9B7BFF", "#C39BFF", "#5FE0B7", "#6F8CFF"],
  contorno: "#14213D",
  trama: "#FFFFFF",
  piedra: "#8FA3B0",
  ojos: true,
  filo: "#E9FFF6",
};

/** Cometa (E4, racha de 365): hielo y fuego con estelas doradas. */
export const TEMA_COMETA: Tema = {
  id: "cometa",
  nombre: "Cometa",
  piezas: ["#FFB627", "#A9D6F5", "#FF7B54", "#6FA8DC", "#FFD56B", "#D3ECFA", "#F0564A"],
  contorno: "#1B2A49",
  trama: "#FFFFFF",
  piedra: "#93A1B5",
  ojos: true,
  textura: { tipo: "rayas", color: "#FFF6DA" },
  filo: "#FFF6DA",
};

/** Los que se ganan en las Cajas perdidas (séptima versión), dos por mundo, y el Tesoro, con las ocho. */
const TEMAS_PERDIDAS: readonly Tema[] = [
  { id: "faro", nombre: "Faro", piezas: ["#D93A3A", "#E8574A", "#D43A4C", "#F06A52", "#CC4448", "#E04848", "#D8553F"], contorno: "#241423", trama: "#FFFFFF", piedra: COLORES.piedra, ojos: true, textura: { tipo: "franjas", color: "#FFF8EA" } },
  { id: "marinero", nombre: "Marinero", piezas: ["#F7F4EC", "#E9F0F6", "#FFF1DC", "#DDE8F2", "#F4EDE2", "#E4EDE9", "#F1E6EA"], contorno: "#16274A", trama: "#FFFFFF", piedra: "#AEB6C2", ojos: true, textura: { tipo: "rayitas", color: "#2B4C8C" } },
  { id: "ladrillo", nombre: "Ladrillo", piezas: ["#C8643F", "#D98A5B", "#B5523A", "#E09A6A", "#BF7350", "#A85A45", "#CF7A4A"], contorno: "#3A1D18", trama: "#FFE3C2", piedra: COLORES.piedra, ojos: true, textura: { tipo: "ladrillo", color: "#F3DEC4" } },
  { id: "periodico", nombre: "Periódico", piezas: ["#F2EEE3", "#E4DFD0", "#F6E9D2", "#D9D8D0", "#EFE3DB", "#E1E5E0", "#EAE4EE"], contorno: "#23232B", trama: "#FFFFFF", piedra: "#A5A39B", ojos: true, textura: { tipo: "letras", color: "#4A4A55" } },
  { id: "algodon", nombre: "Algodón", piezas: ["#FFC4DE", "#C9E4FF", "#FFDCEB", "#B8D8F8", "#E3D2FF", "#FFD0C9", "#D2F0EC"], contorno: "#5B4A78", trama: "#FFFFFF", piedra: "#CFC8D8", ojos: true, textura: { tipo: "rizos", color: "#FFFFFF" } },
  { id: "globo", nombre: "Globo", piezas: ["#F2545B", "#F7B32B", "#2D9CDB", "#27AE8F", "#F2994A", "#7BC950", "#9B5DE5"], contorno: "#2A1E3F", trama: "#FFFFFF", piedra: "#B5AEBE", ojos: true, textura: { tipo: "gajos", color: "#FFF6E0" } },
  { id: "escarcha", nombre: "Escarcha", piezas: ["#8FC9E8", "#B7E0F0", "#7AB4DC", "#A9CFEF", "#96D6DE", "#C4D9F2", "#84BFD6"], contorno: "#1D3557", trama: "#FFFFFF", piedra: "#9FB3C2", ojos: true, textura: { tipo: "copos", color: "#FFFFFF" }, filo: "#FFFFFF" },
  { id: "pinguino", nombre: "Pingüino", piezas: ["#3F5573", "#4E6A8C", "#38506B", "#5A7390", "#46607F", "#54627E", "#3D6480"], contorno: "#101828", trama: "#C9DDF2", piedra: "#93A1B5", ojos: true, textura: { tipo: "panza", color: "#FBFAF4" } },
  { id: "tesoro", nombre: "Tesoro", piezas: ["#FFD34E", "#F2B632", "#FFE07A", "#EBA72C", "#FFC83D", "#F7D774", "#F5BE45"], contorno: "#4A2A0A", trama: COLORES.estrella, piedra: "#B79E6A", ojos: true, textura: { tipo: "remaches", color: "#8C4A1C" }, filo: "#FFF6C8" },
];

/**
 * Aspecto de las piezas especiales (H3, Anexo G), igual en todos los temas:
 * dorada amarilla con brillo y estrella, pegajosa rosa con miel y cemento gris
 * claro con saco y franja amarilla. `adorno` es la miel, el brillo o el saco.
 */
export const ESPECIALES_DIBUJO: Record<Especial, { relleno: string; sombra: string; adorno: string; contorno: string }> = {
  dorada: { relleno: mezclar(COLORES.amarillo, COLORES.naranja, 0.18), sombra: oscurecer(COLORES.naranja, 0.3), adorno: COLORES.estrella, contorno: COLORES.tinta },
  pegajosa: { relleno: COLORES.rosa, sombra: oscurecer(COLORES.rosa, 0.35), adorno: mezclar(COLORES.amarillo, COLORES.naranja, 0.45), contorno: COLORES.tinta },
  cemento: { relleno: mezclar(COLORES.plata, COLORES.papel, 0.3), sombra: oscurecer(COLORES.plata, 0.4), adorno: COLORES.papelOscuro, contorno: COLORES.tinta },
};

/** Las piezas de hielo del Glaciar (sexta versión), igual en todos los temas: `pintarHielo` les pone el brillo y el copo. */
export const HIELO_DIBUJO = { relleno: mezclar(COLORES.tarde, COLORES.papel, 0.25), sombra: oscurecer(COLORES.tarde, 0.45) };

export const TEMAS_DIBUJO: readonly Tema[] = [TEMA_RISO, TEMA_MADERA, TEMA_CARAMELO, TEMA_NEON, TEMA_TIZA, TEMA_MARMOL, TEMA_ORO, TEMA_MEDIANOCHE, TEMA_VIDRIERA, TEMA_VOLCAN, TEMA_CORAL, TEMA_AURORA, TEMA_COMETA, ...TEMAS_PERDIDAS];

export function temaPorId(id: string): Tema {
  return TEMAS_DIBUJO.find((t) => t.id === id) ?? TEMA_RISO;
}

/**
 * Escenario (A2): cielo por alturas, mar, siluetas lejanas, nubes y muelle.
 * Los colores del cielo se reparten en un degradado que se crea al ajustar el
 * tamaño; las capas se pintan en lienzos aparte, también al ajustar.
 */
export type Escenario = {
  id: string;
  nombre: string;
  /** Qué hay en la capa lejana, qué sostiene la torre y qué hay debajo (C3). */
  lejos: "puerto" | "ciudad" | "nubes" | "glaciar";
  suelo: "muelle" | "azotea" | "isla" | "tempano";
  mar: "agua" | "nubes";
  /** Sol de dos tintas, algo desplazadas. */
  sol: readonly [string, string];
  /** Color del cielo a cada altura en metros, de abajo arriba. */
  cielo: ReadonlyArray<{ metros: number; color: string }>;
  /** Mar opaco (azul riso al 35 % sobre papel) y espuma de las ondas. */
  agua: string;
  espuma: string;
  /** Grúas y barcos lejanos (azul riso al 40 %). */
  siluetas: string;
  nubes: string;
  /** Lo que sostiene la torre: cara de arriba, cara frontal y soportes (pilotes, fachada, roca). */
  superficie: string;
  frente: string;
  soportes: string;
  estrellas: string;
};

export const ESCENARIO_PUERTO: Escenario = {
  id: "puerto",
  nombre: "Puerto",
  lejos: "puerto",
  suelo: "muelle",
  mar: "agua",
  sol: [COLORES.amarillo, COLORES.rosa],
  cielo: [
    { metros: 0, color: COLORES.papel },
    { metros: 6, color: "#FBD9C0" },
    { metros: 14, color: "#FBD9C0" },
    { metros: 30, color: "#9ED3E0" },
    { metros: 60, color: "#3E3A7A" },
    { metros: 100, color: "#1A1840" },
  ],
  agua: mezclar(COLORES.papel, COLORES.azul, 0.35),
  espuma: COLORES.papel,
  siluetas: mezclar(COLORES.papel, COLORES.azul, 0.4),
  nubes: COLORES.papel,
  superficie: COLORES.papelOscuro,
  frente: COLORES.naranja,
  soportes: COLORES.tinta,
  estrellas: COLORES.estrella,
};

/** Ciudad (C3, Anexo 1, 1.4): azoteas y depósitos de agua sobre un canal, al atardecer. */
export const ESCENARIO_CIUDAD: Escenario = {
  id: "ciudad",
  nombre: "Ciudad",
  lejos: "ciudad",
  suelo: "azotea",
  mar: "agua",
  sol: [COLORES.naranja, COLORES.rosa],
  cielo: [
    { metros: 0, color: COLORES.papel },
    { metros: 6, color: "#F8C9C2" },
    { metros: 14, color: "#F3B9C6" },
    { metros: 30, color: "#B9A7E3" },
    { metros: 60, color: "#3E3A7A" },
    { metros: 100, color: "#1A1840" },
  ],
  agua: mezclar(COLORES.papel, COLORES.turquesa, 0.42),
  espuma: COLORES.papel,
  siluetas: mezclar(COLORES.papel, COLORES.violeta, 0.45),
  nubes: COLORES.papel,
  superficie: COLORES.piedra,
  frente: "#D9694A",
  soportes: mezclar(COLORES.tinta, COLORES.violeta, 0.35),
  estrellas: COLORES.estrella,
};

/** Nubes (C3, Anexo 1, 1.4): islas flotantes sobre un mar de nubes. */
export const ESCENARIO_NUBES: Escenario = {
  id: "nubes",
  nombre: "Nubes",
  lejos: "nubes",
  suelo: "isla",
  mar: "nubes",
  sol: [COLORES.amarillo, COLORES.naranja],
  cielo: [
    { metros: 0, color: COLORES.papel },
    { metros: 6, color: "#D3EEE8" },
    { metros: 14, color: "#BFE4EC" },
    { metros: 30, color: "#8CC3EA" },
    { metros: 60, color: "#3E3A7A" },
    { metros: 100, color: "#1A1840" },
  ],
  agua: "#FBF6EC",
  espuma: COLORES.papelOscuro,
  siluetas: mezclar(COLORES.papel, COLORES.turquesa, 0.45),
  nubes: "#FBF6EC",
  superficie: COLORES.verde,
  frente: "#B8733F",
  soportes: "#8A6A55",
  estrellas: COLORES.estrella,
};

/** Glaciar (sexta versión): un témpano en un mar helado, con picos nevados y aurora. */
export const ESCENARIO_GLACIAR: Escenario = {
  id: "glaciar",
  nombre: "Glaciar",
  lejos: "glaciar",
  suelo: "tempano",
  mar: "agua",
  sol: [COLORES.estrella, COLORES.amarillo],
  cielo: [
    { metros: 0, color: COLORES.papel },
    { metros: 6, color: "#DCEBEA" },
    { metros: 14, color: "#B4DCE8" },
    { metros: 30, color: "#6E9FDB" },
    { metros: 60, color: "#3E3A7A" },
    { metros: 100, color: "#1A1840" },
  ],
  agua: mezclar(COLORES.tarde, COLORES.azul, 0.3),
  espuma: COLORES.papel,
  siluetas: mezclar(COLORES.papel, COLORES.azul, 0.38),
  nubes: "#FBF6EC",
  superficie: "#FBF6EC",
  frente: mezclar(COLORES.tarde, COLORES.papel, 0.25),
  soportes: mezclar(COLORES.tarde, COLORES.azul, 0.25),
  estrellas: COLORES.estrella,
};

/** Escenarios por id, en el orden del catálogo (C3). */
export const ESCENARIOS_DIBUJO: readonly Escenario[] = [ESCENARIO_PUERTO, ESCENARIO_CIUDAD, ESCENARIO_NUBES, ESCENARIO_GLACIAR];

export function escenarioPorId(id: string): Escenario {
  return ESCENARIOS_DIBUJO.find((e) => e.id === id) ?? ESCENARIO_PUERTO;
}

/** Color del cielo a `metros` de altura, interpolado entre las paradas del escenario. */
export function colorCielo(escenario: Escenario, metros: number): string {
  const paradas = escenario.cielo;
  if (metros <= paradas[0]!.metros) return paradas[0]!.color;
  for (let i = 1; i < paradas.length; i++) {
    const a = paradas[i - 1]!;
    const b = paradas[i]!;
    if (metros <= b.metros) return mezclar(a.color, b.color, (metros - a.metros) / (b.metros - a.metros));
  }
  return paradas[paradas.length - 1]!.color;
}
