// Dibujo procedural en <canvas> con la dirección de arte «Riso» (A2, Anexo 1,
// 1.3 y 1.4): piezas de tinta plana con contorno, sombra de impresión
// desplazada, color algo fuera de registro y trama de puntos; escenario (puerto,
// ciudad, nubes o glaciar, C3) con capas en paralaje, cielo que oscurece con la altura y
// grano de papel. Todo lo caro
// (degradado, tramas, capas, grano y la imagen de cada pieza) se crea al
// ajustar o la primera vez que hace falta, no por fotograma; el fondo se
// repinta solo cuando se mueve la cámara. El grano va en un elemento encima del
// lienzo, así que no cuesta nada por fotograma. Solo lee el estado de la
// partida: no cambia puntos ni pasos.
import type { Especial } from "../logica/especiales.ts";
import { ALTO_MAX, verticesPieza, type Pieza } from "../logica/piezas.ts";
import {
  HUECO_COLGADA,
  PLATAFORMA_MEDIO_ANCHO,
  type CuerpoVisible,
  type EstadoPartida,
  type Base,
} from "../logica/simulacion.ts";
import { crearAzarVisual, entreVisual } from "./efectos.ts";
import { pintarAdorno } from "./adornos.ts";
import { pintarEquipaje } from "./equipaje.ts";
import { pintarGancho, Rastro } from "./grua.ts";
import { tx } from "./idioma.ts";
import { COLORES, ESCENARIO_PUERTO, ESPECIALES_DIBUJO, FAMILIA, HIELO_DIBUJO, TEMA_RISO, mezclar, oscurecer, type Escenario, type Tema } from "./temas.ts";

/** Metros visibles a lo ancho de la columna de juego y a lo alto: el ancho cubre todo el vaivén. */
export const ANCHO_VISTA = 9.2;
export const ALTO_VISTA = 13;
/** Metros de suelo visibles por debajo de la cara de la plataforma: el muelle queda por encima de la barra de abajo. */
export const MARGEN_SUELO = 2.1;
/** Con la barra de objetos, metros entre su borde de arriba y la cara del muelle: el frente del muelle (0,44 m) y algo de aire. */
export const MARGEN_SOBRE_BARRA = 0.65;
/** Metros sobre la cima de la torre que deben verse: el hueco, la pieza que cuelga y un margen. */
export const ESPACIO_SOBRE_CIMA = HUECO_COLGADA + ALTO_MAX + 0.8;
/** Con la tarjeta de fin, la cima queda a estos metros por debajo de su borde inferior. */
export const MARGEN_BAJO_TARJETA = 0.6;
/** Si bajo la tarjeta quedan menos metros que estos, se ignora la tarjeta. */
const LIBRE_MINIMO = 2;
export const RATIO_MAXIMO = 2;
/**
 * En pantallas táctiles, como mucho 1,25. Con 2, el p95 de fotograma del móvil
 * con CPU ×4 daba 35 ms (objetivo ≤ 33 ms, impacto A2) y se bajó a 1,5; con la
 * música de la v3, 1,5 volvió a dar de 32 a 34 ms. El perfil (L4) muestra que
 * el coste está repartido en el pintado del lienzo por software, no en un
 * efecto concreto; con 1,25 da de 29 a 31 ms (`mediciones.md`, L4).
 */
export const RATIO_MAXIMO_TACTIL = 1.25;

/** Superficie del mar, en metros bajo la cara del muelle. */
export const NIVEL_AGUA = -0.75;
/** Alejamiento de la cámara (Anexo 1, 1.4): desde 20 m, hasta un 10 %. */
export const ZOOM_DESDE = 20;
export const ZOOM_ALEJAMIENTO = 0.1;
/** En el fin la cámara se aleja hasta ver la torre entera, pero no más que esto. */
export const ZOOM_FIN_MIN = 0.35;

/** Centro y alto del adorno de la temporada, en metros: junto al borde derecho de la plataforma. */
const ADORNO_X = 1.45;
const ADORNO_ALTO = 1;

/** Medidas del estilo, en metros (Anexo 1, 1.3). */
const CONTORNO = 0.035;
const SOMBRA_X = 0.06;
const SOMBRA_Y = -0.06;
/** Desajuste de registro: la tinta de color se imprime un poco desplazada del contorno. */
const REGISTRO_X = -0.022;
const REGISTRO_Y = 0.016;
const REDONDEO = 0.08;
const RADIO_OJO = 0.075;
const SUSTO = (10 * Math.PI) / 180;
const INCLINACION_GANCHO = (4 * Math.PI) / 180;
const SEPARACION_TRAMA = 0.1;
/** Margen alrededor de la imagen de cada pieza, para el contorno y el registro. */
const MARGEN_IMAGEN = 0.06;
/** Lado en píxeles reales de la tesela de grano. */
const LADO_GRANO = 192;
/** Altura del cielo que cubre el degradado; por encima, el último color. */
const ALTURA_CIELO = 110;
/** Rayas de la línea de récord, en metros (C2). */
const RAYA_RECORD = 0.22;
/** Metros bajo la cara de la plataforma móvil que se pintan (D1): más abajo la tapa el mar (`NIVEL_AGUA`). */
const FONDO_SUELO_MOVIL = 1;
/** Aire a los lados y encima de la imagen del suelo móvil, para el contorno y la sombra. */
const MARGEN_SUELO_MOVIL = 0.2;
/** Separación de las lomas del mar de nubes, en metros. */
const PASO_LOMAS = 0.7;
/** Alturas entre las que va la imagen de las lomas: de la cima de la fila de atrás a la base de la de delante. */
const CIMA_TIRA = NIVEL_AGUA + 0.3;
const BASE_TIRA = NIVEL_AGUA - 0.62;
/** Una franja del mar ya pintada: dónde empieza y lo que mide, en metros. */
type Tira = { imagen: HTMLCanvasElement; desde: number; metros: number; cima: number; alto: number };
/** ¿Llega la tira a los dos lados de la vista, moviéndose hasta un paso? */
const cubre = (tira: Tira, izquierda: number, ancho: number) => tira.desde + 1 <= izquierda && tira.desde + tira.metros - 1 >= izquierda + ancho;
/** Filas de espuma del agua: metros bajo la superficie, desfase de su vaivén, metros de lado y opacidad. */
const FILAS_OLAS = [
  { bajo: 0, desfase: 0, lado: 0, alpha: 0.9 },
  { bajo: 0.35, desfase: 1.7, lado: 0.45, alpha: 0.45 },
  { bajo: 0.75, desfase: 3.1, lado: 0, alpha: 0.45 },
] as const;
/** Rayas de aire que cruzan la vista cuando hay viento (D1). */
const RAYAS_AIRE = 6;

/**
 * Metros de suelo bajo la cara de la plataforma con `barra` metros tapados
 * abajo por la barra de objetos (0 sin barra): nunca menos que `MARGEN_SUELO`,
 * y con barra, el muelle entero por encima de ella.
 */
export function margenSuelo(barra: number): number {
  return barra > 0 ? Math.max(MARGEN_SUELO, barra + MARGEN_SOBRE_BARRA) : MARGEN_SUELO;
}

/**
 * Altura de la cámara en metros: con 0, la cara de la plataforma queda
 * `suelo` metros (`MARGEN_SUELO` sin barra) por encima del borde inferior. La cámara sigue a la torre:
 * sube en cuanto la cima y la pieza que cuelga dejan de caber, así que la torre
 * llena la vista en vez de quedarse abajo. Con `reservaArriba` (metros tapados
 * por la tarjeta de fin), si la cima quedaría debajo de la tarjeta, la cámara
 * sube lo justo para dejarla bajo su borde.
 */
export function objetivoCamara(altura: number, altoVisible: number, reservaArriba: number = 0, suelo: number = MARGEN_SUELO): number {
  const enJuego = Math.max(0, altura + suelo + ESPACIO_SOBRE_CIMA - altoVisible);
  const libre = altoVisible - reservaArriba;
  if (reservaArriba <= 0 || libre < LIBRE_MINIMO) return enJuego;
  return Math.max(enJuego, altura + suelo - (libre - MARGEN_BAJO_TARJETA));
}

/**
 * Zoom de la cámara (1 = sin alejar). Jugando, se aleja poco a poco desde
 * `ZOOM_DESDE` metros hasta `ZOOM_ALEJAMIENTO`. En el fin, lo justo para que la
 * torre entera quepa bajo la tarjeta (`libre` metros), sin bajar de `ZOOM_FIN_MIN`.
 */
export function zoomObjetivo(altura: number, enFin: boolean, libre: number): number {
  const jugando = 1 - Math.min(ZOOM_ALEJAMIENTO, Math.max(0, (altura - ZOOM_DESDE) / 100));
  if (!enFin || libre < LIBRE_MINIMO) return jugando;
  const necesario = altura + MARGEN_SUELO + MARGEN_BAJO_TARJETA;
  return Math.max(ZOOM_FIN_MIN, Math.min(jugando, libre / necesario));
}

/** ¿Cae la pieza dentro de la franja visible `[abajo, arriba]` (en metros)? Se mira su caja girada. */
export function enVista(cuerpo: Pick<CuerpoVisible, "y"> & { pieza: Pick<Pieza, "ancho" | "alto"> }, abajo: number, arriba: number): boolean {
  const radio = Math.hypot(cuerpo.pieza.ancho, cuerpo.pieza.alto) / 2 + Math.abs(SOMBRA_Y);
  return cuerpo.y + radio >= abajo && cuerpo.y - radio <= arriba;
}

/**
 * Fila en píxeles reales de una altura en metros, con la cara de la plataforma
 * en la fila `sueloY` y `k` píxeles por metro. La usa la línea de récord (C2).
 */
export function alturaEnPantalla(metros: number, sueloY: number, k: number): number {
  return sueloY - metros * k;
}

/**
 * Puntas de la flecha del viento (D1) para un desvío de `viento` metros: 1, 2 o
 * 3, y 0 sin viento. Dentro de un nivel, el viento flojo y el entero siempre
 * tienen distinto número (0,15 y 0,25; 0,24 y 0,40; 0,33 y 0,55), también un
 * 15 % más flojo con la ventaja de la Ciudad (0,20 y 0,34 el del medio).
 */
export function puntasDelViento(viento: number): 0 | 1 | 2 | 3 {
  const metros = Math.abs(viento);
  if (metros === 0) return 0;
  if (metros < 0.2) return 1;
  return metros < 0.335 ? 2 : 3;
}

/** Flecha de `puntas` puntas hacia la derecha, en metros desde su cola. */
function rutaFlecha(puntas: number): Path2D {
  const flecha = new Path2D();
  for (let i = 0; i < puntas; i++) {
    const desde = i * 0.34;
    flecha.moveTo(desde, 0.27);
    flecha.lineTo(desde + 0.16, 0.27);
    flecha.lineTo(desde + 0.42, 0);
    flecha.lineTo(desde + 0.16, -0.27);
    flecha.lineTo(desde, -0.27);
    flecha.lineTo(desde + 0.26, 0);
    flecha.closePath();
  }
  return flecha;
}

export function ratioPixeles(dispositivo: number, tactil: boolean = false): number {
  return Math.min(dispositivo > 0 ? dispositivo : 1, tactil ? RATIO_MAXIMO_TACTIL : RATIO_MAXIMO);
}

/** Consulta del puntero, creada una vez: `ratioDePantalla` se llama varias veces por fotograma. */
let punteroGrueso: MediaQueryList | null | undefined;

/**
 * ¿Se juega con el dedo? (puntero principal grueso: móvil o tableta). La
 * consulta se crea la primera vez y se reutiliza (L4: crear una en cada
 * fotograma salía en el perfil del móvil con CPU ×4); `matches` sigue al
 * puntero si cambia.
 */
export function esTactil(): boolean {
  if (typeof window === "undefined") return false;
  if (punteroGrueso === undefined) punteroGrueso = window.matchMedia?.("(pointer: coarse)") ?? null;
  return punteroGrueso?.matches === true;
}

/** Con el equipo ahogado, el lienzo baja a 1 píxel por píxel CSS (4.4 de la sexta versión). */
let ratioBajado = false;

/** Baja la densidad del lienzo a 1 o la devuelve a la suya; después hay que ajustar. Dice si ha cambiado. */
export function bajarRatio(bajar: boolean): boolean {
  const antes = ratioDePantalla();
  ratioBajado = bajar;
  return ratioDePantalla() !== antes;
}

/** Píxeles reales por píxel CSS del lienzo en esta pantalla. */
export function ratioDePantalla(): number {
  const ratio = ratioPixeles(window.devicePixelRatio, esTactil());
  return ratioBajado ? Math.min(1, ratio) : ratio;
}

/** ¿Se nota el giro? Si ninguna esquina se movería más de un cuarto de píxel (`k` píxeles por metro), no. */
export function giroImperceptible(pieza: Pick<Pieza, "ancho" | "alto">, angulo: number, k: number): boolean {
  return Math.abs(angulo) * (Math.hypot(pieza.ancho, pieza.alto) / 2) * k <= 0.25;
}

/** Contorno de la pieza con las esquinas redondeadas (solo visual), en metros. */
export function rutaPieza(pieza: Pick<Pieza, "forma" | "ancho" | "alto">): Path2D {
  const v = verticesPieza(pieza);
  const radio = REDONDEO * Math.min(pieza.ancho, pieza.alto);
  const ruta = new Path2D();
  const ultimo = v[v.length - 1]!;
  ruta.moveTo((ultimo.x + v[0]!.x) / 2, (ultimo.y + v[0]!.y) / 2);
  for (let i = 0; i < v.length; i++) {
    const esquina = v[i]!;
    const siguiente = v[(i + 1) % v.length]!;
    ruta.arcTo(esquina.x, esquina.y, siguiente.x, siguiente.y, radio);
  }
  ruta.closePath();
  return ruta;
}

/** Margen de la imagen de una especial: la miel de la pegajosa cuelga por debajo. */
export const MARGEN_ESPECIAL = 0.22;

/**
 * Adornos de una pieza especial sobre su color (H3, Anexo G), en metros, con
 * el centro de la pieza en el origen y la y hacia arriba, como en el mundo. Los
 * usan el lienzo y la imagen de compartir. Dorada: brillo en diagonal y una
 * estrella en la trama. Pegajosa: miel en el borde de abajo que gotea. Cemento:
 * franja amarilla arriba y un saco dibujado.
 */
export function pintarAdornoEspecial(c: CanvasRenderingContext2D, pieza: Pick<Pieza, "forma" | "ancho" | "alto">, especial: Especial, ruta: Path2D): void {
  const { adorno } = ESPECIALES_DIBUJO[especial];
  const w = pieza.ancho / 2;
  const h = pieza.alto / 2;
  const lado = Math.min(pieza.ancho, pieza.alto);
  c.save();
  c.lineJoin = "round";
  c.lineCap = "round";
  if (especial === "dorada") {
    c.save();
    c.clip(ruta);
    c.globalAlpha = 0.7;
    c.fillStyle = adorno;
    c.beginPath();
    for (const [desde, ancho] of [[-0.42, 0.16], [-0.16, 0.06]] as const) {
      c.moveTo(w * desde - h, -h);
      c.lineTo(w * desde - h + ancho, -h);
      c.lineTo(w * desde + h + ancho, h);
      c.lineTo(w * desde + h, h);
    }
    c.fill();
    c.restore();
    // Abajo a la derecha, lejos de los ojos, que van sobre el centro.
    estrellaEspecial(c, w * 0.6, -h * 0.38, Math.min(0.13, lado * 0.28), adorno);
  } else if (especial === "pegajosa") {
    const goteo = Math.min(0.18, pieza.alto * 0.5);
    c.fillStyle = adorno;
    c.save();
    c.clip(ruta);
    c.fillRect(-w, -h, pieza.ancho, Math.min(0.12, pieza.alto * 0.3));
    c.restore();
    // Gotas que cuelgan del borde, siempre las mismas para cada pieza.
    const gotas = Math.max(2, Math.round(pieza.ancho / 0.32));
    c.strokeStyle = COLORES.tinta;
    c.lineWidth = CONTORNO * 0.7;
    for (let i = 0; i < gotas; i++) {
      const x = -w + (pieza.ancho * (i + 0.5)) / gotas;
      const largo = goteo * (i % 2 === 0 ? 1 : 0.6);
      const r = Math.min(0.07, pieza.ancho / gotas / 3);
      c.beginPath();
      c.moveTo(x - r, -h + 0.02);
      c.lineTo(x - r * 0.8, -h - largo);
      c.arc(x, -h - largo, r * 0.95, Math.PI, 0, true);
      c.lineTo(x + r, -h + 0.02);
      c.closePath();
      c.fill();
      c.stroke();
    }
  } else {
    const franja = Math.min(0.1, pieza.alto * 0.22);
    c.save();
    c.clip(ruta);
    c.fillStyle = COLORES.amarillo;
    c.fillRect(-w, h - franja * 1.6, pieza.ancho, franja);
    c.strokeStyle = COLORES.tinta;
    c.lineWidth = CONTORNO * 0.6;
    c.beginPath();
    for (let x = -w; x < w; x += franja * 1.2) {
      c.moveTo(x, h - franja * 0.6);
      c.lineTo(x + franja, h - franja * 1.6);
    }
    c.stroke();
    c.restore();
    // Saco de cemento, abajo a la izquierda: rectángulo con la boca atada.
    const ancho = Math.min(0.34, pieza.ancho * 0.34);
    const alto = Math.min(0.3, pieza.alto * 0.42);
    const x = -w * 0.5 - ancho / 2;
    const y = -h + Math.min(0.06, pieza.alto * 0.12);
    c.fillStyle = adorno;
    c.strokeStyle = COLORES.tinta;
    c.lineWidth = CONTORNO * 0.8;
    c.beginPath();
    c.roundRect(x, y, ancho, alto, Math.min(ancho, alto) * 0.25);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(x + ancho * 0.3, y + alto);
    c.lineTo(x + ancho * 0.5, y + alto * 0.82);
    c.lineTo(x + ancho * 0.7, y + alto);
    c.moveTo(x + ancho * 0.2, y + alto * 0.45);
    c.lineTo(x + ancho * 0.8, y + alto * 0.45);
    c.stroke();
  }
  c.restore();
}

/**
 * Una pieza de hielo (sexta versión), en metros como los adornos: dos brillos en
 * diagonal y un copo grande en el centro, donde las demás llevan los ojos. Así
 * se distingue ya en el gancho, sin depender del color.
 */
export function pintarHielo(c: CanvasRenderingContext2D, pieza: Pick<Pieza, "ancho" | "alto">, ruta: Path2D): void {
  const w = pieza.ancho / 2;
  const h = pieza.alto / 2;
  c.save();
  c.save();
  c.clip(ruta);
  c.fillStyle = COLORES.papel;
  c.beginPath();
  for (const [desde, ancho] of [[-0.72, 0.17], [-0.36, 0.07], [0.66, 0.1]] as const) {
    c.moveTo(w * desde - h, -h);
    c.lineTo(w * desde - h + ancho, -h);
    c.lineTo(w * desde + h + ancho, h);
    c.lineTo(w * desde + h, h);
  }
  c.fill();
  c.restore();
  // El copo: seis brazos con sus puntas.
  const radio = Math.min(0.24, Math.min(pieza.ancho, pieza.alto) * 0.42);
  c.strokeStyle = COLORES.tinta;
  c.lineWidth = Math.min(0.045, radio * 0.24);
  c.lineCap = "round";
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const angulo = Math.PI / 6 + (i * Math.PI) / 3;
    const punta = (lejos: number, giro: number) => [Math.cos(angulo + giro) * radio * lejos, Math.sin(angulo + giro) * radio * lejos] as const;
    c.moveTo(0, 0);
    c.lineTo(...punta(1, 0));
    c.moveTo(...punta(0.95, 0.36));
    c.lineTo(...punta(0.58, 0));
    c.lineTo(...punta(0.95, -0.36));
  }
  c.stroke();
  c.restore();
}

/** Estrella de cinco puntas con contorno de tinta, en metros. */
function estrellaEspecial(c: CanvasRenderingContext2D, x: number, y: number, radio: number, relleno: string): void {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const angulo = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? radio : radio * 0.45;
    c.lineTo(x + Math.cos(angulo) * r, y + Math.sin(angulo) * r);
  }
  c.closePath();
  c.fillStyle = relleno;
  c.fill();
  c.strokeStyle = COLORES.tinta;
  c.lineWidth = CONTORNO * 0.7;
  c.stroke();
}

/**
 * Ojos de una especial (Anexo G), en metros como los adornos: la dorada con
 * pestañas, la pegajosa entornados y la de cemento serios, con cejas rectas.
 * Salen en todas las formas, para que se distinga ya en el gancho.
 */
export function pintarOjosEspecial(c: CanvasRenderingContext2D, pieza: Pick<Pieza, "ancho" | "alto">, especial: Especial): void {
  const separacion = Math.min(0.2, pieza.ancho * 0.2);
  const radio = Math.min(RADIO_OJO, pieza.alto * 0.18);
  const y = Math.min(pieza.alto * 0.12, 0.1);
  c.save();
  c.lineCap = "round";
  c.strokeStyle = COLORES.tinta;
  for (const lado of [-1, 1]) {
    const ox = lado * separacion;
    c.fillStyle = COLORES.tinta;
    if (especial === "pegajosa") {
      // Entornados: medio ojo bajo un párpado recto.
      c.beginPath();
      c.arc(ox, y, radio, Math.PI, 0, true);
      c.closePath();
      c.fill();
      c.lineWidth = 0.035;
      c.beginPath();
      c.moveTo(ox - radio * 1.3, y + 0.005);
      c.lineTo(ox + radio * 1.3, y + 0.005);
      c.stroke();
      continue;
    }
    c.beginPath();
    c.arc(ox, y, radio, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = COLORES.papel;
    c.beginPath();
    c.arc(ox + radio * 0.35, y + radio * 0.35, radio * 0.32, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 0.025;
    c.beginPath();
    if (especial === "dorada") {
      // Tres pestañas hacia fuera.
      for (const giro of [-0.5, 0, 0.5]) {
        const angulo = Math.PI / 2 + giro * lado - lado * 0.25;
        c.moveTo(ox + Math.cos(angulo) * radio * 1.1, y + Math.sin(angulo) * radio * 1.1);
        c.lineTo(ox + Math.cos(angulo) * radio * 1.75, y + Math.sin(angulo) * radio * 1.75);
      }
    } else {
      // Ceja recta, algo caída hacia dentro: cara seria.
      c.lineWidth = 0.035;
      c.moveTo(ox - lado * radio * 1.1, y + radio * 1.35);
      c.lineTo(ox + lado * radio * 1.3, y + radio * 1.7);
    }
    c.stroke();
  }
  c.restore();
}

/** Lo que el dibujo recuerda de cada pieza: parpadeo y caras (A2) y deformación (A3). */
export type VistaPieza = {
  proximoParpadeo: number;
  /** Hasta cuándo cierra los ojos contenta (perfecto). */
  contentaHasta: number;
  escalaX: number;
  escalaY: number;
};

type ImagenPieza = { escala: number; tema: Tema; color: HTMLCanvasElement; sombra: HTMLCanvasElement; ancho: number; alto: number };
type Variante = "normal" | "piedra" | "hielo" | Especial;

/** Decorado que aparece al subir (Anexo 1, 1.4). */
type Adorno = { tipo: "gaviota" | "globo" | "avion"; x: number; y: number; fase: number; color: string; velocidad: number };

/** Metros de mundo que caben en la columna; las muestras de la colección (C3) usan una vista más cerca y, las de la grúa, la cámara a `camara` metros. En la historia, algún plano va `sinSuelo`. */
export type OpcionesLienzo = { anchoVista?: number; altoVista?: number; camara?: number; sinSuelo?: boolean };

/** Lo que pinta `efectos` en cada fotograma, con el mundo ya colocado (A3). */
export type CapaEfectos = {
  /** Desplazamiento de cámara por sacudida, en píxeles reales. */
  sacudida(ahora: number): { x: number; y: number };
  /** Deformación visual de una pieza (aplastar y estirar). */
  deformacion(pieza: Pieza, ahora: number): { x: number; y: number };
  /** Se llama con el contexto en metros (y hacia arriba). */
  dibujarMundo(ctx: CanvasRenderingContext2D, ahora: number): void;
  /** Se llama con el contexto en píxeles reales. */
  dibujarPantalla(ctx: CanvasRenderingContext2D, ahora: number, aPantalla: (x: number, y: number) => { x: number; y: number }): void;
  /** Con movimiento reducido no hay rayas de aire (D1). */
  reducido(): boolean;
  /** x de la plataforma móvil en este fotograma (D1). */
  ponerPlataforma(x: number): void;
};

/** Los bichos y los paquetes, encima de la torre (`fauna.ts`, novena versión). */
export type CapaFauna = {
  dibujar(ctx: CanvasRenderingContext2D, estado: EstadoPartida, ahora: number, vista: { izquierda: number; derecha: number }): void;
};


export class Lienzo {
  private readonly ctx: CanvasRenderingContext2D;
  private escala = 1;
  private zoom = 1;
  private camaraY = 0;
  /** Píxeles reales tapados arriba por la tarjeta de fin. */
  private reserva = 0;
  /** Píxeles reales tapados arriba siempre (el HUD sobre el lienzo). */
  private arriba = 0;
  /** Píxeles reales tapados abajo por la barra de objetos (0 sin ella). */
  private barra = 0;
  /** Metros de suelo bajo la cara de la plataforma; va hacia `margenSuelo` poco a poco, como la cámara. */
  private suelo = MARGEN_SUELO;
  /** Ancho en píxeles reales de la columna de juego (en escritorio, el escenario sigue a los lados). */
  private columna = 1;
  private enFin = false;
  private tema: Tema = TEMA_RISO;
  private escenario: Escenario = ESCENARIO_PUERTO;
  /** Gancho y estela equipados (sexta versión). */
  private grua = { gancho: "gancho-clasico", estela: "estela-ninguna" };
  /** Las marcas de la pieza que cae; las muestras de la Tienda las ponen a mano. */
  readonly rastro = new Rastro();
  /** La pieza que cae y dónde estaba en el fotograma anterior. */
  private cayendo: { pieza: Pieza; y: number } | null = null;
  private sombras: string[] = [];
  private cielo: CanvasGradient | null = null;
  private trama: CanvasPattern | null = null;
  private lejos: HTMLCanvasElement | null = null;
  private nubes: HTMLCanvasElement | null = null;
  private estrellas: HTMLCanvasElement | null = null;
  private readonly rutas = new WeakMap<Pieza, Path2D>();
  /** Imagen de cada pieza por variante: normal, piedra (cementada), hielo o el tipo de especial (H3). */
  private readonly imagenes = new WeakMap<Pieza, Map<Variante, ImagenPieza>>();
  /** Fondo ya pintado (cielo, capas, muelle y marcas) y la cámara con que se pintó. */
  private fondo: HTMLCanvasElement | null = null;
  private fondoCamara = { y: Number.NaN, zoom: Number.NaN, suelo: Number.NaN };
  private readonly vistas = new WeakMap<Pieza, VistaPieza>();
  private readonly azar = crearAzarVisual(0x70e5);
  private readonly adornos: Adorno[] = [];
  /** El de la temporada (sexta versión), si se lleva alguno. */
  private adorno = "";
  private fuenteLista = false;
  private colgadaAntes: { pieza: Pieza; x: number } | null = null;
  private inclinacion = 0;
  private efectos: CapaEfectos | null = null;
  private fauna: CapaFauna | null = null;
  private ajustado = false;
  /** Altura récord de la partida libre, o `null` si no se dibuja la línea (C2). */
  private alturaRecord: number | null = null;
  /** La partida tiene plataforma móvil (D1): el suelo no va en el fondo, sino en su imagen. */
  private sueloMovil = false;
  /** Las bases de un nivel con dos torres (undécima versión), o `null` con la de siempre. */
  private torres: readonly Base[] | null = null;
  /** El suelo móvil, el mar de nubes y las filas de olas, ya pintados a la escala actual. */
  private imagenSuelo: HTMLCanvasElement | null = null;
  private tira: Tira | null = null;
  private olas: Tira[] | null = null;
  private readonly flechas = [1, 2, 3].map(rutaFlecha);
  private readonly anchoVista: number;
  private readonly altoVista: number;
  private readonly camaraInicial: number;
  private readonly sinSuelo: boolean;
  /** Altura del centro de la vista en los planos de la historia; en el juego, la cámara sigue a la torre. */
  private centro: number | null = null;

  /** `grano`: elemento sobre el lienzo que lleva la textura de papel como fondo CSS. */
  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly grano: HTMLElement | null = null,
    { anchoVista = ANCHO_VISTA, altoVista = ALTO_VISTA, camara = 0, sinSuelo = false }: OpcionesLienzo = {},
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("El navegador no permite dibujar en <canvas>");
    this.ctx = ctx;
    this.anchoVista = anchoVista;
    this.altoVista = altoVista;
    this.camaraInicial = camara;
    this.sinSuelo = sinSuelo;
    this.cambiarTema(TEMA_RISO, ESCENARIO_PUERTO);
    this.crearAdornos();
    document.fonts
      ?.load(`800 32px ${FAMILIA}`, "PERFECTO PERFECT BIEN GOOD 0123456789 m")
      .then(() => {
        this.fuenteLista = true;
        this.fondoCamara.y = Number.NaN;
      })
      .catch(() => undefined);
  }

  /** ¿Puede el lienzo escribir con la fuente propia? */
  get conFuente(): boolean {
    return this.fuenteLista;
  }

  /** Píxeles reales por metro (sin zoom) y el zoom actual. */
  get medidas(): { escala: number; zoom: number } {
    return { escala: this.escala, zoom: this.zoom };
  }

  /** Metros que se ven sobre la plataforma con la cámara de ahora (escena de inicio, E2). */
  get metrosVisibles(): number {
    return this.canvas.height / (this.escala * this.zoom) - (this.suelo - this.camaraY);
  }

  /**
   * Altura en metros sobre la plataforma de la fila `yCss` de la ventana, en
   * píxeles CSS, con la cámara de ahora (C6: el hueco del inicio).
   */
  metrosDeFila(yCss: number): number {
    const ratio = ratioDePantalla();
    const k = this.escala * this.zoom;
    const sueloY = this.canvas.height - (this.suelo - this.camaraY) * k;
    return (sueloY - (yCss - this.canvas.getBoundingClientRect().top) * ratio) / k;
  }

  /**
   * En el inicio, el cable de la pieza sale de esta altura (el borde inferior
   * del logo, C6) y no de lo alto de la vista; `null` en la partida.
   */
  ponerCableDesde(metros: number | null): void {
    this.cableDesde = metros;
  }

  usarEfectos(efectos: CapaEfectos): void {
    this.efectos = efectos;
  }

  usarFauna(fauna: CapaFauna): void {
    this.fauna = fauna;
  }

  vista(pieza: Pieza, ahora: number): VistaPieza {
    let vista = this.vistas.get(pieza);
    if (!vista) {
      vista = { proximoParpadeo: ahora + entreVisual(this.azar, 2000, 5000), contentaHasta: 0, escalaX: 1, escalaY: 1 };
      this.vistas.set(pieza, vista);
    }
    return vista;
  }

  /** Cambia tema y escenario (los equipados en la colección, C3) y rehace lo precalculado. */
  cambiarTema(tema: Tema, escenario: Escenario): void {
    if (tema === this.tema && escenario === this.escenario && this.ajustado) return;
    this.tema = tema;
    this.escenario = escenario;
    this.sombras = tema.piezas.map((color) => oscurecer(color, 0.35));
    this.canvas.dataset.tema = tema.id;
    this.canvas.dataset.escenario = escenario.id;
    if (this.ajustado) this.precalcular();
  }

  /** Pone el gancho y la estela equipados: se pintan en cada fotograma, sin precalcular nada. */
  ponerGrua(gancho: string, estela: string): void {
    this.grua = { gancho, estela };
    this.canvas.dataset.gancho = gancho;
    this.canvas.dataset.estela = estela;
  }

  /** Adorno de la temporada al pie de la torre, detrás de las piezas, o ninguno con "": va en el fondo, sin coste por fotograma. */
  ponerAdorno(adorno: string): void {
    this.canvas.dataset.adorno = adorno;
    if (adorno === this.adorno) return;
    this.adorno = adorno;
    this.fondoCamara.y = Number.NaN;
  }

  /** Con plataforma móvil (D1), lo que sostiene la torre se pinta aparte en cada fotograma, donde esté. */
  ponerSueloMovil(movil: boolean): void {
    if (movil === this.sueloMovil) return;
    this.sueloMovil = movil;
    this.fondoCamara.y = Number.NaN;
  }

  ponerTorres(torres: readonly Base[] | undefined): void {
    if ((torres ?? null) === this.torres) return;
    this.torres = torres ?? null;
    this.imagenSuelo = null;
    this.fondoCamara.y = Number.NaN;
  }

  /** Línea de récord a `metros` de altura (partida libre), o ninguna con `null` (C2). */
  ponerRecord(metros: number | null): void {
    this.alturaRecord = metros !== null && metros > 0 ? metros : null;
  }

  /**
   * Ajusta los píxeles reales al tamaño CSS y rehace degradado, tramas y capas
   * (solo aquí, no por fotograma). `columna` es el ancho CSS de la zona de
   * juego y `arriba` lo que tapa el HUD, ambos en píxeles CSS.
   */
  ajustar(columna?: number, arriba: number = 0): void {
    const ratio = ratioDePantalla();
    const { left, top, width, height } = this.canvas.getBoundingClientRect();
    this.esquina = { left, top };
    this.canvas.width = Math.max(1, Math.round(width * ratio));
    this.canvas.height = Math.max(1, Math.round(height * ratio));
    this.columna = Math.max(1, Math.min(this.canvas.width, (columna ?? width) * ratio));
    this.arriba = Math.max(0, arriba * ratio);
    this.escala = Math.min(this.columna / this.anchoVista, (this.canvas.height - this.arriba) / this.altoVista);
    this.enteros = esTactil();
    this.ajustado = true;
    this.precalcular();
    if (this.grano) {
      this.grano.style.backgroundImage = `url(${this.crearGrano().toDataURL()})`;
      this.grano.style.backgroundSize = `${LADO_GRANO / ratio}px`;
    }
  }

  /** Deja la cámara quieta con `metros` en el centro de la vista (historia). Devuelve lo que se ve: medio ancho y medio alto, en metros. */
  centrarEn(metros: number): { medioAncho: number; medioAlto: number } {
    this.centro = metros;
    return { medioAncho: this.canvas.width / 2 / this.escala, medioAlto: this.canvas.height / 2 / this.escala };
  }

  /** Coloca la cámara al empezar una partida. */
  reiniciarCamara(): void {
    this.camaraY = this.camaraInicial;
    this.zoom = 1;
    this.reserva = 0;
    this.barra = 0;
    this.suelo = MARGEN_SUELO;
    this.enFin = false;
    this.colgadaAntes = null;
    this.cayendo = null;
    this.rastro.vaciar();
  }

  /** Píxeles CSS que tapa arriba la tarjeta de fin (0 si no hay tarjeta). */
  /** Altura de arranque del cable en el inicio (C6); `null` en la partida. */
  private cableDesde: number | null = null;
  /** Esquina del lienzo en la ventana, en píxeles CSS: solo cambia al ajustar. */
  private esquina = { left: 0, top: 0 };
  /** ¿Se copian las piezas posadas en píxeles enteros? Solo con el dedo: en el ordenador sobra tiempo y así el vaivén es más fino. */
  private enteros = false;
  /** Centro y suelo del fotograma, en píxeles reales, y escala: para pasar metros a píxeles CSS. */
  private proyeccion = { cx: 0, sueloY: 0, k: 1 };
  /** Dónde cae ahora el (0, 0) de lo que se dibuja, en píxeles reales: el del mundo o el de la plataforma. */
  private origen = { x: 0, y: 0 };

  reservarArriba(pixelesCss: number): void {
    this.reserva = Math.max(0, pixelesCss) * ratioDePantalla();
    this.enFin = this.reserva > 0;
  }

  /** Píxeles CSS que tapa abajo la barra de objetos (0 si no se ve): el muelle sube por encima de ella. */
  reservarAbajo(pixelesCss: number): void {
    this.barra = Math.max(0, pixelesCss) * ratioDePantalla();
  }

  /** `sueltas`: piezas que ya no están en la partida pero aún caen en pantalla (A3). */
  dibujar(estado: EstadoPartida | null, ahora: number = performance.now(), sueltas: readonly CuerpoVisible[] = []): void {
    const { ctx, canvas } = this;
    const fondo = this.fondo;
    if (!fondo) return;
    const altura = estado?.altura ?? 0;
    const altoLibre = (canvas.height - this.arriba) / this.escala;
    const tapado = Math.max(0, this.reserva - this.arriba) / this.escala;
    this.zoom += (zoomObjetivo(altura, this.enFin, altoLibre - tapado) - this.zoom) * 0.08;
    const k = this.escala * this.zoom;
    // En el fin no hay barra: la tarjeta manda.
    this.suelo += (margenSuelo(this.enFin ? 0 : this.barra / k) - this.suelo) * 0.08;
    const objetivo = objetivoCamara(altura, (canvas.height - this.arriba) / k, Math.max(0, this.reserva - this.arriba) / k, this.suelo);
    if (this.centro === null) this.camaraY += (objetivo - this.camaraY) * 0.08;
    else this.camaraY = this.centro - canvas.height / 2 / k + this.suelo;
    const abajo = this.camaraY - this.suelo - 1;
    const arribaVista = abajo + canvas.height / k + 2;
    const anchoVista = canvas.width / k + 2;
    const izquierda = -canvas.width / 2 / k - 1;

    // El fondo se repinta solo si la cámara se ha movido medio píxel o ha cambiado el zoom.
    const movida =
      Math.abs(this.camaraY - this.fondoCamara.y) * k > 0.5 ||
      Math.abs(this.suelo - this.fondoCamara.suelo) * k > 0.5 ||
      Math.abs(this.zoom - this.fondoCamara.zoom) > 0.0005;
    if (movida || Number.isNaN(this.fondoCamara.y)) {
      this.pintarFondo(fondo.getContext("2d")!, k, abajo, arribaVista, izquierda, anchoVista);
      this.fondoCamara = { y: this.camaraY, zoom: this.zoom, suelo: this.suelo };
    }
    const sacudida = this.efectos?.sacudida(ahora) ?? { x: 0, y: 0 };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    // Con sacudida, el fondo quieto debajo tapa los bordes que deja el desplazado.
    if (sacudida.x !== 0 || sacudida.y !== 0) ctx.drawImage(fondo, 0, 0);
    ctx.drawImage(fondo, sacudida.x, sacudida.y);

    const cx = canvas.width / 2 + sacudida.x;
    const sueloY = canvas.height - (this.suelo - this.camaraY) * k + sacudida.y;
    this.proyeccion = { cx, sueloY, k };
    // La torre va en las coordenadas de la plataforma (A2): en pantalla se le suma dónde está. El agua y el fondo no se mueven.
    const plataforma = estado?.plataforma ?? 0;
    const poner = (x: number, y: number) => {
      this.origen = { x, y };
      ctx.setTransform(k, 0, 0, -k, x, y);
    };
    const enMundo = () => poner(cx, sueloY);
    // Con el dedo, en píxeles enteros: la plataforma y sus piezas se copian sin suavizar y se mueven a la vez.
    const xTorre = cx + plataforma * k;
    const enTorre = () => (this.enteros ? poner(Math.round(xTorre), Math.round(sueloY)) : poner(xTorre, sueloY));
    this.efectos?.ponerPlataforma(plataforma);
    if (this.sueloMovil) {
      enTorre();
      this.dibujarSueloMovil(ctx);
    }
    enMundo();
    if (estado && estado.viento !== 0 && !this.efectos?.reducido()) this.dibujarAire(ctx, ahora, estado.viento, abajo, arribaVista, izquierda, anchoVista);
    this.dibujarAdornos(ctx, ahora, abajo, arribaVista, izquierda, anchoVista);
    if (this.alturaRecord !== null && this.alturaRecord > abajo && this.alturaRecord < arribaVista) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.dibujarRecord(ctx, alturaEnPantalla(this.alturaRecord, sueloY, k), k);
    }
    if (this.grua.estela !== "estela-ninguna") {
      if (estado) this.seguirCaida(estado, plataforma, ahora);
      this.rastro.pintar(ctx, this.grua.estela, ahora, this.efectos?.reducido());
    }
    // Las sueltas ya no están en la partida: caen en el mundo, no con la plataforma.
    const cuerpos = (estado?.cuerpos ?? []).filter((c) => enVista(c, abajo, arribaVista));
    const cayendo = sueltas.filter((c) => enVista(c, abajo, arribaVista));
    for (const sombra of [true, false]) {
      enTorre();
      for (const cuerpo of cuerpos) this.dibujarPieza(cuerpo, ahora, sombra);
      enMundo();
      for (const cuerpo of cayendo) this.dibujarPieza(cuerpo, ahora, sombra);
    }
    if (estado?.colgada) {
      enTorre();
      this.dibujarColgada(estado, arribaVista, ahora);
      enMundo();
    } else {
      this.colgadaAntes = null;
      delete this.canvas.dataset.flecha;
    }
    this.dibujarAgua(ctx, ahora, abajo, izquierda, anchoVista);
    // La vista de verdad, sin el margen: la bandada espera en su borde. En pantallas anchas, no más allá de la columna.
    const medioAncho = Math.min(canvas.width, this.columna * 1.25) / 2 / k;
    if (estado) this.fauna?.dibujar(ctx, estado, ahora, { izquierda: -medioAncho, derecha: medioAncho });
    this.efectos?.dibujarMundo(ctx, ahora);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.efectos?.dibujarPantalla(ctx, ahora, (x, y) => ({ x: cx + x * k, y: sueloY - y * k }));
  }

  /** Cielo, estrellas, nubes, siluetas, muelle y marcas de altura, en el lienzo del fondo. */
  private pintarFondo(c: CanvasRenderingContext2D, k: number, abajo: number, arriba: number, izquierda: number, ancho: number): void {
    const sueloY = this.canvas.height - (this.suelo - this.camaraY) * k;
    // Fila de la cara del muelle en píxeles CSS, para las pruebas; solo cambia al repintar el fondo.
    this.canvas.dataset.muelle = String(Math.round(sueloY / ratioDePantalla()));
    const mundo = () => c.setTransform(k, 0, 0, -k, this.canvas.width / 2, sueloY);
    mundo();
    c.globalAlpha = 1;
    c.fillStyle = this.cielo ?? this.escenario.cielo[0]!.color;
    c.fillRect(izquierda, abajo, ancho, arriba - abajo);
    c.setTransform(1, 0, 0, 1, 0, 0);
    this.dibujarCapas(c, k, sueloY, (abajo + arriba) / 2);
    mundo();
    if (!this.sueloMovil && !this.sinSuelo) this.dibujarSuelo(c, abajo);
    if (this.adorno) pintarAdorno(c, this.adorno, ADORNO_X, ADORNO_ALTO);
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (this.centro === null) this.dibujarMarcas(c, k, sueloY, abajo, arriba);
  }

  private precalcular(): void {
    const { escala, escenario } = this;
    // Opaco: copiarlo entero en cada fotograma cuesta menos que mezclarlo.
    const [fondo, c] = this.lienzoAparte(this.canvas.width, this.canvas.height, true);
    this.fondo = fondo;
    this.fondoCamara = { y: Number.NaN, zoom: Number.NaN, suelo: Number.NaN };
    // Degradado del cielo en metros (el mundo se dibuja con y hacia arriba).
    this.cielo = c.createLinearGradient(0, 0, 0, ALTURA_CIELO);
    for (const { metros, color } of escenario.cielo) this.cielo.addColorStop(Math.min(1, metros / ALTURA_CIELO), color);
    this.trama = this.crearTrama(escala);
    this.lejos = this.crearLejos(escala);
    this.nubes = this.crearNubes(escala);
    this.estrellas = this.crearEstrellas(escala);
    this.imagenSuelo = null;
    this.tira = null;
    this.olas = null;
  }

  private lienzoAparte(ancho: number, alto: number, opaco = false): [HTMLCanvasElement, CanvasRenderingContext2D] {
    const aparte = document.createElement("canvas");
    aparte.width = Math.max(1, Math.round(ancho));
    aparte.height = Math.max(1, Math.round(alto));
    return [aparte, aparte.getContext("2d", { alpha: !opaco })!];
  }

  /** Trama de puntos de papel para la mitad de arriba de las piezas (Anexo 1, 1.3). */
  private crearTrama(escala: number): CanvasPattern | null {
    const lado = Math.max(4, Math.round(SEPARACION_TRAMA * escala));
    const [aparte, c] = this.lienzoAparte(lado, lado);
    c.fillStyle = this.tema.trama;
    c.globalAlpha = 0.38;
    c.beginPath();
    c.arc(lado / 2, lado / 2, lado * 0.27, 0, Math.PI * 2);
    c.fill();
    return this.ctx.createPattern(aparte, "repeat");
  }

  /**
   * Grano de papel y tinta irregular: motas de tinta y de papel sueltas, más
   * unas manchas claras grandes y muy tenues, como la tinta de una risografía.
   */
  private crearGrano(): HTMLCanvasElement {
    const lado = LADO_GRANO;
    const [aparte, c] = this.lienzoAparte(lado, lado);
    const azar = crearAzarVisual(0x9a1f);
    c.fillStyle = COLORES.papel;
    for (let i = 0; i < 14; i++) {
      c.globalAlpha = entreVisual(azar, 0.03, 0.07);
      c.beginPath();
      c.arc(azar() * lado, azar() * lado, entreVisual(azar, 8, 26), 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 1500; i++) {
      const tinta = azar() < 0.55;
      c.fillStyle = tinta ? COLORES.tinta : COLORES.papel;
      c.globalAlpha = tinta ? entreVisual(azar, 0.05, 0.16) : entreVisual(azar, 0.12, 0.3);
      const lado2 = azar() < 0.8 ? 1 : 2;
      c.fillRect(Math.floor(azar() * lado), Math.floor(azar() * lado), lado2, lado2);
    }
    return aparte;
  }

  /**
   * Capa lejana (paralaje 0,3), en silueta: el sol de dos tintas y, según el
   * escenario, el puerto, la ciudad, las islas flotantes o los picos nevados.
   */
  private crearLejos(escala: number): HTMLCanvasElement {
    const alto = 3.6 * escala;
    const [aparte, c] = this.lienzoAparte(this.canvas.width, alto);
    const azar = crearAzarVisual(0x1e705);
    c.setTransform(escala, 0, 0, -escala, aparte.width / 2, aparte.height);
    const medio = aparte.width / 2 / escala;
    const [solA, solB] = this.escenario.sol;
    // Sol de dos tintas, la segunda algo desplazada, con franjas de papel abajo.
    c.globalAlpha = 0.9;
    c.fillStyle = solA;
    c.beginPath();
    c.arc(-2.1, 1.25, 1.35, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 0.5;
    c.fillStyle = solB;
    c.beginPath();
    c.arc(-2.1 + 0.16, 1.25 - 0.12, 1.35, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
    c.fillStyle = this.escenario.cielo[0]!.color;
    for (const [y, alto] of [
      [0.42, 0.1],
      [0.68, 0.08],
      [0.9, 0.06],
    ] as const) {
      c.fillRect(-3.6, y, 3.2, alto);
    }
    if (this.escenario.lejos === "ciudad") this.pintarCiudad(c, medio, azar);
    else if (this.escenario.lejos === "nubes") this.pintarIslas(c, medio, azar);
    else if (this.escenario.lejos === "glaciar") this.pintarPicos(c, medio, azar);
    else this.pintarPuerto(c, medio, azar);
    return aparte;
  }

  /** Grúas, contenedores, un faro y barcos en silueta. */
  private pintarPuerto(c: CanvasRenderingContext2D, medio: number, azar: () => number): void {
    c.fillStyle = this.escenario.siluetas;
    // Costa baja a lo largo de todo el ancho.
    c.fillRect(-medio, 0, medio * 2, 0.35);
    const grua = (x: number, alto: number, haciaDerecha: boolean) => {
      const s = haciaDerecha ? 1 : -1;
      c.fillRect(x - 0.08, 0, 0.16, alto);
      c.fillRect(x - 0.35, 0, 0.7, 0.12);
      c.beginPath();
      c.moveTo(x, alto);
      c.lineTo(x + s * 1.9, alto - 0.12);
      c.lineTo(x + s * 1.9, alto - 0.24);
      c.lineTo(x, alto - 0.3);
      c.closePath();
      c.fill();
      c.fillRect(x - s * 0.55, alto - 0.28, s * 0.55, 0.2);
      c.fillRect(x + s * 1.4 - 0.01, alto - 0.9, 0.02, 0.7);
      c.fillRect(x + s * 1.4 - 0.12, alto - 1.05, 0.24, 0.16);
    };
    const contenedores = (x: number) => {
      for (let fila = 0; fila < 3; fila++) {
        const n = 3 - fila;
        for (let i = 0; i < n; i++) c.fillRect(x + i * 0.62 + fila * 0.31, 0.35 + fila * 0.32, 0.58, 0.28);
      }
    };
    const barco = (x: number) => {
      c.beginPath();
      c.moveTo(x - 1.1, 0.5);
      c.lineTo(x + 1.3, 0.5);
      c.lineTo(x + 1.0, 0.15);
      c.lineTo(x - 0.9, 0.15);
      c.closePath();
      c.fill();
      c.fillRect(x - 0.4, 0.5, 0.8, 0.35);
      c.fillRect(x + 0.1, 0.85, 0.22, 0.4);
    };
    const faro = (x: number) => {
      c.beginPath();
      c.moveTo(x - 0.28, 0.35);
      c.lineTo(x + 0.28, 0.35);
      c.lineTo(x + 0.17, 2.2);
      c.lineTo(x - 0.17, 2.2);
      c.closePath();
      c.fill();
      c.fillRect(x - 0.24, 2.2, 0.48, 0.3);
      c.beginPath();
      c.moveTo(x - 0.26, 2.5);
      c.lineTo(x, 2.78);
      c.lineTo(x + 0.26, 2.5);
      c.fill();
    };
    // El centro, que se ve en el móvil, va compuesto a mano; los lados, que
    // se ven en escritorio, salen del azar visual.
    grua(-3.3, 2.9, true);
    contenedores(1.6);
    faro(4.1);
    barco(-0.6);
    for (const lado of [-1, 1]) {
      for (let d = 6 + entreVisual(azar, 0, 1.2); d < medio + 2; d += entreVisual(azar, 3.2, 4.6)) {
        const x = lado * d;
        const tipo = azar();
        // A los lados no hay más faros: uno en el centro basta.
        if (tipo < 0.5) grua(x, entreVisual(azar, 2.3, 3.1), azar() < 0.5);
        else if (tipo < 0.75) contenedores(x - 0.8);
        else barco(x);
      }
    }
  }

  /**
   * Ciudad junto a un canal: una fila de edificios lejanos más clara y otra
   * delante con ventanas, depósitos de agua en las azoteas y antenas.
   */
  private pintarCiudad(c: CanvasRenderingContext2D, medio: number, azar: () => number): void {
    const { siluetas, cielo } = this.escenario;
    const atras = mezclar(cielo[0]!.color, siluetas, 0.55);
    const ventana = cielo[0]!.color;
    const deposito = (x: number, y: number) => {
      c.fillRect(x - 0.17, y, 0.04, 0.32);
      c.fillRect(x + 0.13, y, 0.04, 0.32);
      c.fillRect(x - 0.22, y + 0.3, 0.44, 0.48);
      c.beginPath();
      c.moveTo(x - 0.27, y + 0.78);
      c.lineTo(x, y + 1.02);
      c.lineTo(x + 0.27, y + 0.78);
      c.closePath();
      c.fill();
    };
    type Remate = "deposito" | "antena" | "torre" | null;
    const edificio = (x: number, ancho: number, alto: number, color: string, remate: Remate, conVentanas: boolean) => {
      c.fillStyle = color;
      c.fillRect(x, 0, ancho, alto);
      // Pretil de la azotea, algo más ancho.
      c.fillRect(x - 0.05, alto - 0.08, ancho + 0.1, 0.1);
      if (remate === "deposito") deposito(x + ancho * 0.68, alto);
      else if (remate === "antena") {
        c.fillRect(x + ancho * 0.3 - 0.02, alto, 0.04, 0.9);
        c.fillRect(x + ancho * 0.3 - 0.14, alto + 0.55, 0.28, 0.04);
      } else if (remate === "torre") {
        c.beginPath();
        c.moveTo(x + 0.1, alto);
        c.lineTo(x + ancho / 2, alto + 1.1);
        c.lineTo(x + ancho - 0.1, alto);
        c.closePath();
        c.fill();
      }
      if (!conVentanas) return;
      c.fillStyle = ventana;
      for (let y = 0.45; y < alto - 0.35; y += 0.42) {
        for (let vx = x + 0.16; vx < x + ancho - 0.24; vx += 0.3) {
          c.globalAlpha = azar() < 0.22 ? 0.95 : 0.55;
          c.fillRect(vx, y, 0.13, 0.19);
        }
      }
      c.globalAlpha = 1;
    };
    const atrasMano: ReadonlyArray<[number, number, number, Remate]> = [
      [-3.9, 1.1, 3.2, "antena"],
      [-0.6, 1.2, 2.9, null],
      [0.9, 0.9, 3.35, "torre"],
      [3.4, 1.2, 2.6, "deposito"],
    ];
    // Fila de atrás, más clara y alta.
    for (const [x, ancho, alto, remate] of atrasMano) edificio(x, ancho, alto, atras, remate, false);
    for (const lado of [-1, 1]) {
      for (let d = 5.6 + entreVisual(azar, 0, 0.8); d < medio + 2; d += entreVisual(azar, 1.3, 2.2)) {
        const tipo = azar();
        edificio(lado * d - 0.6, entreVisual(azar, 0.9, 1.4), entreVisual(azar, 2.3, 3.3), atras, tipo < 0.3 ? "antena" : tipo < 0.45 ? "torre" : null, false);
      }
    }
    // Fila de delante, con ventanas y depósitos de agua.
    c.fillStyle = siluetas;
    c.fillRect(-medio, 0, medio * 2, 0.3);
    const delanteMano: ReadonlyArray<[number, number, number, Remate]> = [
      [-4.5, 1.3, 2.2, "deposito"],
      [-3.05, 1.0, 1.55, null],
      [-1.85, 1.45, 2.45, "antena"],
      [1.5, 1.15, 1.75, "deposito"],
      [2.85, 1.5, 2.25, null],
      [4.5, 1.0, 1.4, "deposito"],
    ];
    for (const [x, ancho, alto, remate] of delanteMano) edificio(x, ancho, alto, siluetas, remate, true);
    for (const lado of [-1, 1]) {
      for (let d = 6 + entreVisual(azar, 0, 1); d < medio + 2; d += entreVisual(azar, 1.5, 2.4)) {
        const tipo = azar();
        edificio(lado * d - 0.6, entreVisual(azar, 1, 1.6), entreVisual(azar, 1.3, 2.5), siluetas, tipo < 0.45 ? "deposito" : tipo < 0.65 ? "antena" : null, true);
      }
    }
  }

  /**
   * Islas flotantes lejanas con árboles y cascadas, un arcoíris de tres tintas
   * y un banco de nubes abajo.
   */
  private pintarIslas(c: CanvasRenderingContext2D, medio: number, azar: () => number): void {
    const { siluetas, nubes, cielo } = this.escenario;
    // Arcoíris de tres tintas, suave.
    c.lineWidth = 0.22;
    for (const [i, color] of [COLORES.rosa, COLORES.amarillo, COLORES.turquesa].entries()) {
      c.globalAlpha = 0.45;
      c.strokeStyle = color;
      c.beginPath();
      c.arc(1.2 + i * 0.03, 0, 3.0 - i * 0.22, 0, Math.PI);
      c.stroke();
    }
    c.globalAlpha = 1;
    const hierba = mezclar(siluetas, COLORES.verde, 0.45);
    const isla = (x: number, y: number, ancho: number) => {
      // Cascada de papel que cae del borde, detrás de la roca.
      c.fillStyle = cielo[0]!.color;
      c.globalAlpha = 0.85;
      c.fillRect(x + ancho * 0.3, 0.3, 0.07, y - 0.3);
      c.globalAlpha = 1;
      // Roca colgante, en punta hacia abajo.
      c.fillStyle = siluetas;
      c.beginPath();
      c.moveTo(x - ancho / 2, y);
      c.lineTo(x + ancho / 2, y);
      c.lineTo(x + ancho * 0.4, y - ancho * 0.2);
      c.lineTo(x + ancho * 0.2, y - ancho * 0.42);
      c.lineTo(x + ancho * 0.04, y - ancho * 0.78);
      c.lineTo(x - ancho * 0.14, y - ancho * 0.48);
      c.lineTo(x - ancho * 0.38, y - ancho * 0.24);
      c.closePath();
      c.fill();
      // Hierba por encima y dos árboles redondos.
      c.fillStyle = hierba;
      c.fillRect(x - ancho / 2 - 0.04, y - 0.06, ancho + 0.08, 0.14);
      for (const [dx, alto] of [
        [-0.22, 0.32],
        [0.12, 0.22],
      ] as const) {
        c.fillRect(x + dx * ancho - 0.025, y, 0.05, alto);
        c.beginPath();
        c.arc(x + dx * ancho, y + alto + 0.1, 0.15, 0, Math.PI * 2);
        c.fill();
      }
    };
    isla(-3.2, 2.35, 1.7);
    isla(2.7, 1.55, 1.25);
    isla(4.4, 2.85, 0.8);
    isla(-0.2, 3.0, 0.6);
    for (const lado of [-1, 1]) {
      for (let d = 6 + entreVisual(azar, 0, 1.2); d < medio + 2; d += entreVisual(azar, 2.4, 3.6)) {
        isla(lado * d, entreVisual(azar, 1.4, 3), entreVisual(azar, 0.7, 1.6));
      }
    }
    // Banco de nubes a lo largo de todo el ancho, con sombra fuera de registro.
    const banco = (dx: number, dy: number) => {
      c.beginPath();
      c.rect(-medio, dy, medio * 2, 0.32);
      for (let x = -medio; x < medio + 1; x += 0.75) {
        const r = 0.32 + (Math.abs(Math.sin(x * 13.7)) * 0.28);
        c.moveTo(x + dx + r, 0.32 + dy);
        c.arc(x + dx, 0.32 + dy, r, 0, Math.PI * 2);
      }
      c.fill();
    };
    c.fillStyle = COLORES.papelOscuro;
    banco(0.09, -0.07);
    c.fillStyle = nubes;
    banco(0, 0);
  }

  /** Picos nevados en dos filas, con pinos al pie, y una aurora de tres tintas detrás. */
  private pintarPicos(c: CanvasRenderingContext2D, medio: number, azar: () => number): void {
    const { siluetas, nubes, cielo } = this.escenario;
    c.lineWidth = 0.26;
    c.lineCap = "butt";
    for (const [i, color] of [COLORES.verde, COLORES.turquesa, COLORES.violeta].entries()) {
      c.globalAlpha = 0.3;
      c.strokeStyle = color;
      c.beginPath();
      for (let x = -medio; x <= medio + 0.3; x += 0.3) c.lineTo(x, 2.75 + i * 0.25 + Math.sin(x * 0.9 + i * 0.35) * 0.26);
      c.stroke();
    }
    c.globalAlpha = 1;
    /** Un pico con su nieve: la cima, y hacia abajo en zigzag. */
    const pico = (x: number, alto: number, ancho: number, color: string) => {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(x - ancho, 0);
      c.lineTo(x - ancho * 0.35, alto * 0.62);
      c.lineTo(x, alto);
      c.lineTo(x + ancho * 0.42, alto * 0.55);
      c.lineTo(x + ancho, 0);
      c.fill();
      c.fillStyle = nubes;
      c.beginPath();
      c.moveTo(x, alto);
      c.lineTo(x - ancho * 0.24, alto * 0.74);
      c.lineTo(x - ancho * 0.12, alto * 0.64);
      c.lineTo(x - ancho * 0.02, alto * 0.75);
      c.lineTo(x + ancho * 0.12, alto * 0.58);
      c.lineTo(x + ancho * 0.18, alto * 0.7);
      c.lineTo(x + ancho * 0.28, alto * 0.7);
      c.fill();
    };
    const atras = mezclar(cielo[0]!.color, siluetas, 0.55);
    // El centro, que se ve en el móvil, a mano; los lados, del azar visual.
    for (const [x, alto, ancho] of [[-4.2, 2.5, 1.7], [0.4, 2.75, 1.9], [4.1, 2.6, 1.8]] as const) pico(x, alto, ancho, atras);
    for (const lado of [-1, 1]) for (let d = 7 + azar(); d < medio + 2; d += entreVisual(azar, 2.6, 3.6)) pico(lado * d, entreVisual(azar, 2.1, 2.9), entreVisual(azar, 1.5, 2), atras);
    for (const [x, alto, ancho] of [[-2.4, 1.75, 1.5], [2.2, 2.05, 1.6]] as const) pico(x, alto, ancho, siluetas);
    for (const lado of [-1, 1]) for (let d = 5.6 + azar(); d < medio + 2; d += entreVisual(azar, 2.8, 4)) pico(lado * d, entreVisual(azar, 1.3, 2.1), entreVisual(azar, 1.2, 1.7), siluetas);
    // Pinos y una orilla de nieve de lado a lado.
    c.fillStyle = mezclar(siluetas, COLORES.verde, 0.45);
    for (let x = -medio; x < medio; x += entreVisual(azar, 0.3, 0.9)) {
      const alto = entreVisual(azar, 0.35, 0.65);
      c.beginPath();
      c.moveTo(x - alto * 0.32, 0.15);
      c.lineTo(x, 0.2 + alto);
      c.lineTo(x + alto * 0.32, 0.15);
      c.fill();
    }
    c.fillStyle = nubes;
    c.fillRect(-medio, 0, medio * 2, 0.24);
  }

  /** Nubes de papel (paralaje 0,6) en un lienzo que se repite hacia arriba; sombra fuera de registro. */
  private crearNubes(escala: number): HTMLCanvasElement {
    const alto = 16 * escala;
    const [aparte, c] = this.lienzoAparte(this.canvas.width, alto);
    const azar = crearAzarVisual(0xc10d);
    const medio = aparte.width / 2 / escala;
    c.setTransform(escala, 0, 0, -escala, aparte.width / 2, aparte.height);
    const nube = (x: number, y: number, tam: number) => {
      const bolas = [
        [-0.9, 0, 0.55],
        [-0.3, 0.25, 0.75],
        [0.45, 0.15, 0.6],
        [1.0, -0.02, 0.42],
      ] as const;
      const forma = (dx: number, dy: number) => {
        c.beginPath();
        for (const [bx, by, r] of bolas) {
          c.moveTo(x + dx + (bx + r) * tam, y + dy + by * tam);
          c.arc(x + dx + bx * tam, y + dy + by * tam, r * tam, 0, Math.PI * 2);
        }
        c.rect(x + dx - 0.9 * tam, y + dy - 0.42 * tam, 1.9 * tam, 0.42 * tam);
        c.fill();
      };
      c.fillStyle = COLORES.papelOscuro;
      forma(0.09, -0.07);
      c.fillStyle = this.escenario.nubes;
      forma(0, 0);
    };
    const n = Math.max(3, Math.round(medio / 2.2));
    for (let i = 0; i < n; i++) {
      nube(entreVisual(azar, -medio + 1, medio - 1), entreVisual(azar, 1.5, 14.5), entreVisual(azar, 0.55, 1.05));
    }
    return aparte;
  }

  /** Estrellas del cielo de noche (desde 100 m): puntos y destellos de cuatro puntas. */
  private crearEstrellas(escala: number): HTMLCanvasElement {
    const alto = 14 * escala;
    const [aparte, c] = this.lienzoAparte(this.canvas.width, alto);
    const azar = crearAzarVisual(0x57a2);
    c.fillStyle = this.escenario.estrellas;
    const total = Math.round((aparte.width * aparte.height) / (escala * escala * 3));
    for (let i = 0; i < total; i++) {
      const x = azar() * aparte.width;
      const y = azar() * aparte.height;
      if (azar() < 0.15) {
        const r = escala * entreVisual(azar, 0.1, 0.18);
        c.beginPath();
        c.moveTo(x, y - r);
        c.quadraticCurveTo(x, y, x + r, y);
        c.quadraticCurveTo(x, y, x, y + r);
        c.quadraticCurveTo(x, y, x - r, y);
        c.quadraticCurveTo(x, y, x, y - r);
        c.fill();
      } else {
        c.globalAlpha = entreVisual(azar, 0.4, 1);
        c.fillRect(x, y, Math.max(1, escala * 0.03), Math.max(1, escala * 0.03));
        c.globalAlpha = 1;
      }
    }
    return aparte;
  }

  private crearAdornos(): void {
    const azar = this.azar;
    const colores = TEMA_RISO.piezas;
    for (let i = 0; i < 14; i++) {
      this.adornos.push({ tipo: "gaviota", x: entreVisual(azar, -14, 14), y: entreVisual(azar, 10, 30), fase: azar() * 6, color: COLORES.tinta, velocidad: entreVisual(azar, 0.3, 0.7) });
    }
    for (let i = 0; i < 9; i++) {
      const color = colores[Math.floor(azar() * colores.length)]!;
      this.adornos.push({ tipo: "globo", x: entreVisual(azar, -13, 13), y: entreVisual(azar, 32, 60), fase: azar() * 6, color, velocidad: entreVisual(azar, 0.05, 0.15) });
    }
    for (let i = 0; i < 9; i++) {
      this.adornos.push({ tipo: "avion", x: entreVisual(azar, -14, 14), y: entreVisual(azar, 62, 100), fase: azar() * 6, color: COLORES.papel, velocidad: entreVisual(azar, 0.4, 0.9) });
    }
  }

  /** Capas de fondo en píxeles reales, cada una con su paralaje. */
  private dibujarCapas(ctx: CanvasRenderingContext2D, k: number, sueloY: number, alturaMedia: number): void {
    const { canvas, zoom } = this;
    // Por debajo del suelo (solo en la historia) no hay paralaje: la costa sigue sobre el agua.
    const capaY = (factor: number, metros: number) => canvas.height - (this.suelo - this.camaraY * (this.camaraY > 0 ? factor : 1)) * k - metros * k;
    const repetir = (capa: HTMLCanvasElement, factor: number, alpha: number) => {
      if (alpha <= 0.01) return;
      const alto = capa.height * zoom;
      const ancho = capa.width * zoom;
      const x = (canvas.width - ancho) / 2;
      let y = (((this.camaraY * factor * k) % alto) + alto) % alto - alto;
      ctx.globalAlpha = alpha;
      for (; y < canvas.height; y += alto) ctx.drawImage(capa, x, y, ancho, alto);
      ctx.globalAlpha = 1;
    };
    if (this.estrellas) repetir(this.estrellas, 0.2, Math.min(1, Math.max(0, (alturaMedia - 80) / 25)));
    if (this.nubes) repetir(this.nubes, 0.6, 1 - 0.8 * Math.min(1, Math.max(0, (alturaMedia - 45) / 40)));
    const base = capaY(0.3, NIVEL_AGUA + 0.05);
    if (base - (this.lejos?.height ?? 0) * zoom < canvas.height && this.lejos) {
      const ancho = this.lejos.width * zoom;
      const x = (canvas.width - ancho) / 2;
      const [y, alto] = [base - this.lejos.height * zoom, this.lejos.height * zoom];
      ctx.drawImage(this.lejos, x, y, ancho, alto);
      // Con la cámara lejos la costa no llega a los lados: sigue reflejada.
      if (x > 0) {
        ctx.save();
        ctx.scale(-1, 1);
        ctx.drawImage(this.lejos, -x, y, ancho, alto);
        ctx.drawImage(this.lejos, -x - 2 * ancho, y, ancho, alto);
        ctx.restore();
      }
      // Mar lejano entre la costa y el agua de delante.
      ctx.fillStyle = mezclar(this.escenario.agua, COLORES.papel, 0.35);
      ctx.fillRect(0, base, canvas.width, Math.max(0, sueloY - NIVEL_AGUA * k - base + 2));
    }
  }

  private dibujarAdornos(ctx: CanvasRenderingContext2D, ahora: number, abajo: number, arriba: number, izquierda: number, ancho: number): void {
    const t = ahora / 1000;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (const a of this.adornos) {
      if (a.y < abajo - 1 || a.y > arriba + 1) continue;
      // Avanzan despacio y dan la vuelta a lo ancho de la vista.
      const x = izquierda + ((((a.x - izquierda + t * a.velocidad) % (ancho + 4)) + ancho + 4) % (ancho + 4)) - 2;
      if (a.tipo === "gaviota") {
        const aleteo = Math.sin(t * 6 + a.fase) * 0.12;
        ctx.strokeStyle = a.color;
        ctx.lineWidth = 0.05;
        ctx.beginPath();
        ctx.moveTo(x - 0.32, a.y + 0.1 + aleteo);
        ctx.quadraticCurveTo(x - 0.15, a.y + 0.14, x, a.y);
        ctx.quadraticCurveTo(x + 0.15, a.y + 0.14, x + 0.32, a.y + 0.1 + aleteo);
        ctx.stroke();
      } else if (a.tipo === "globo") {
        const y = a.y + Math.sin(t * 0.8 + a.fase) * 0.2;
        ctx.fillStyle = oscurecer(a.color, 0.35);
        ctx.beginPath();
        ctx.ellipse(x + SOMBRA_X, y + SOMBRA_Y, 0.55, 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = a.color;
        ctx.beginPath();
        ctx.ellipse(x + REGISTRO_X, y + REGISTRO_Y, 0.55, 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = COLORES.tinta;
        ctx.lineWidth = CONTORNO;
        ctx.beginPath();
        ctx.ellipse(x, y, 0.55, 0.68, 0, 0, Math.PI * 2);
        ctx.moveTo(x - 0.2, y - 0.62);
        ctx.lineTo(x - 0.12, y - 1.0);
        ctx.moveTo(x + 0.2, y - 0.62);
        ctx.lineTo(x + 0.12, y - 1.0);
        ctx.stroke();
        ctx.fillStyle = COLORES.naranja;
        ctx.fillRect(x - 0.14, y - 1.22, 0.28, 0.22);
        ctx.strokeRect(x - 0.14, y - 1.22, 0.28, 0.22);
      } else {
        const y = a.y + Math.sin(t * 1.3 + a.fase) * 0.15;
        ctx.fillStyle = COLORES.papelOscuro;
        ctx.beginPath();
        ctx.moveTo(x + 0.5, y);
        ctx.lineTo(x - 0.45, y + 0.22);
        ctx.lineTo(x - 0.2, y - 0.05);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = a.color;
        ctx.beginPath();
        ctx.moveTo(x + 0.5, y);
        ctx.lineTo(x - 0.45, y - 0.2);
        ctx.lineTo(x - 0.2, y - 0.05);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = COLORES.tinta;
        ctx.lineWidth = 0.025;
        ctx.stroke();
      }
    }
  }

  /** Lo que sostiene la torre según el escenario: muelle, azotea, isla flotante o témpano. */
  private dibujarSuelo(ctx: CanvasRenderingContext2D, abajo: number): void {
    // Con dos torres (undécima versión), el mismo suelo, más pequeño, bajo cada una.
    for (const { x, medio } of this.torres ?? [{ x: 0, medio: PLATAFORMA_MEDIO_ANCHO }]) {
      const escala = medio / PLATAFORMA_MEDIO_ANCHO;
      ctx.save();
      ctx.translate(x, 0);
      ctx.scale(escala, escala);
      this.dibujarUnSuelo(ctx, abajo / escala);
      ctx.restore();
    }
  }

  private dibujarUnSuelo(ctx: CanvasRenderingContext2D, abajo: number): void {
    if (this.escenario.suelo === "azotea") this.dibujarAzotea(ctx, abajo);
    else if (this.escenario.suelo === "isla") this.dibujarIsla(ctx);
    else if (this.escenario.suelo === "tempano") this.dibujarTempano(ctx, abajo);
    else this.dibujarMuelle(ctx, abajo);
  }

  /** El suelo de la plataforma móvil (D1): se pinta una vez en su imagen, sin lo que tapa el mar, y por fotograma solo hay un `drawImage`. */
  private dibujarSueloMovil(ctx: CanvasRenderingContext2D): void {
    const medio = Math.max(...(this.torres ?? []).map((b) => Math.abs(b.x) + b.medio), PLATAFORMA_MEDIO_ANCHO);
    const ancho = 2 * (medio + MARGEN_SUELO_MOVIL);
    const alto = FONDO_SUELO_MOVIL + MARGEN_SUELO_MOVIL;
    if (!this.imagenSuelo) {
      const [imagen, c] = this.lienzoAparte(ancho * this.escala, alto * this.escala);
      c.setTransform(this.escala, 0, 0, -this.escala, imagen.width / 2, imagen.height - FONDO_SUELO_MOVIL * this.escala);
      this.dibujarSuelo(c, -FONDO_SUELO_MOVIL);
      this.imagenSuelo = imagen;
    }
    const { x, y } = this.origen;
    const { k } = this.proyeccion;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (this.enteros) {
      const [anchoPx, altoPx] = [Math.round(this.imagenSuelo.width * this.zoom), Math.round(this.imagenSuelo.height * this.zoom)];
      ctx.drawImage(this.imagenSuelo, Math.round(x) - (anchoPx >> 1), Math.round(y - MARGEN_SUELO_MOVIL * k), anchoPx, altoPx);
    } else {
      ctx.drawImage(this.imagenSuelo, x - (ancho / 2) * k, y - MARGEN_SUELO_MOVIL * k, ancho * k, alto * k);
    }
    ctx.restore();
  }

  /** Pocas rayas de aire de papel que cruzan la vista hacia donde sopla (D1), detrás de la torre. */
  private dibujarAire(ctx: CanvasRenderingContext2D, ahora: number, viento: number, abajo: number, arriba: number, izquierda: number, ancho: number): void {
    const sentido = Math.sign(viento);
    const t = (ahora / 1000) * (1.5 + 6 * Math.abs(viento)) * sentido;
    const recorrido = ancho + 4;
    // Rectángulos finos y no trazos: es lo más barato de pintar.
    ctx.fillStyle = COLORES.papel;
    ctx.globalAlpha = 0.75;
    for (let i = 0; i < RAYAS_AIRE; i++) {
      // Repartidas a lo alto de la vista y desfasadas a lo ancho, siempre igual.
      const y = abajo + ((i + 0.7) / RAYAS_AIRE) * (arriba - abajo);
      const x = izquierda - 2 + ((((i * 0.618 * recorrido + t * (1 + (i % 3) * 0.25)) % recorrido) + recorrido) % recorrido);
      ctx.fillRect(x, y, 0.7 + (i % 3) * 0.35, 0.05);
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Flecha del viento junto al gancho (D1): apunta hacia donde se irá la pieza,
   * con 1 a 3 puntas según la fuerza. Va en el lado hacia el que sopla.
   * `data-flecha` (sentido y puntas) es para las pruebas.
   */
  private dibujarFlecha(viento: number, x: number, y: number): void {
    const puntas = puntasDelViento(viento);
    if (puntas === 0) {
      delete this.canvas.dataset.flecha;
      return;
    }
    const { ctx } = this;
    const sentido = Math.sign(viento);
    this.canvas.dataset.flecha = `${sentido > 0 ? "derecha" : "izquierda"},${puntas}`;
    ctx.save();
    ctx.translate(x + sentido * 0.32, y);
    ctx.scale(sentido, 1);
    ctx.lineJoin = "round";
    const flecha = this.flechas[puntas - 1]!;
    ctx.save();
    ctx.translate(0.06, -0.06);
    ctx.fillStyle = COLORES.tinta;
    ctx.fill(flecha);
    ctx.restore();
    ctx.fillStyle = COLORES.rosa;
    ctx.fill(flecha);
    ctx.strokeStyle = COLORES.tinta;
    ctx.lineWidth = 0.045;
    ctx.stroke(flecha);
    ctx.restore();
  }

  /** Muelle de madera: tablas, cara frontal con salvavidas y pilotes que bajan al agua. */
  private dibujarMuelle(ctx: CanvasRenderingContext2D, abajo: number): void {
    const { escenario } = this;
    const medio = PLATAFORMA_MEDIO_ANCHO;
    ctx.lineWidth = CONTORNO;
    ctx.strokeStyle = COLORES.tinta;
    ctx.fillStyle = escenario.soportes;
    for (const x of [-medio + 0.11, -0.7, 0.7, medio - 0.11]) ctx.fillRect(x - 0.11, abajo, 0.22, -0.4 - abajo);
    // Sombra de impresión del muelle.
    ctx.fillStyle = COLORES.tinta;
    ctx.fillRect(-medio + SOMBRA_X, -0.44 + SOMBRA_Y, medio * 2, 0.44);
    ctx.fillStyle = escenario.frente;
    ctx.fillRect(-medio + REGISTRO_X, -0.44 + REGISTRO_Y, medio * 2, 0.32);
    ctx.fillStyle = escenario.superficie;
    ctx.fillRect(-medio + REGISTRO_X, -0.12 + REGISTRO_Y, medio * 2, 0.12);
    ctx.strokeRect(-medio, -0.44, medio * 2, 0.44);
    ctx.beginPath();
    ctx.moveTo(-medio, -0.12);
    ctx.lineTo(medio, -0.12);
    for (let x = -medio + 0.8; x < medio; x += 0.8) {
      ctx.moveTo(x, -0.12);
      ctx.lineTo(x, -0.44);
    }
    ctx.stroke();
    // Salvavidas en la cara del muelle.
    ctx.fillStyle = COLORES.papel;
    ctx.beginPath();
    ctx.arc(-1.2, -0.28, 0.13, 0, Math.PI * 2);
    ctx.arc(-1.2, -0.28, 0.06, 0, Math.PI * 2, true);
    ctx.fill("evenodd");
    ctx.strokeStyle = COLORES.rosa;
    ctx.lineWidth = 0.06;
    ctx.beginPath();
    ctx.arc(-1.2, -0.28, 0.095, -0.4, 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-1.2, -0.28, 0.095, Math.PI - 0.4, Math.PI + 0.4);
    ctx.stroke();
    ctx.strokeStyle = COLORES.tinta;
    ctx.lineWidth = 0.025;
    ctx.beginPath();
    ctx.arc(-1.2, -0.28, 0.13, 0, Math.PI * 2);
    ctx.moveTo(-1.2 + 0.06, -0.28);
    ctx.arc(-1.2, -0.28, 0.06, 0, Math.PI * 2);
    ctx.stroke();
  }

  /** Azotea: cornisa de piedra y fachada de ladrillo con ventanas que baja hasta el canal. */
  private dibujarAzotea(ctx: CanvasRenderingContext2D, abajo: number): void {
    const { escenario } = this;
    const medio = PLATAFORMA_MEDIO_ANCHO;
    const fachada = medio - 0.12;
    ctx.lineWidth = CONTORNO;
    ctx.strokeStyle = COLORES.tinta;
    // Fachada: sombra de impresión, ladrillo y ventanas por filas.
    ctx.fillStyle = COLORES.tinta;
    ctx.fillRect(-fachada + SOMBRA_X, abajo, fachada * 2, -0.3 - abajo);
    ctx.fillStyle = escenario.frente;
    ctx.fillRect(-fachada + REGISTRO_X, abajo, fachada * 2, -0.3 - abajo + REGISTRO_Y);
    ctx.strokeRect(-fachada, abajo, fachada * 2, -0.3 - abajo);
    ctx.lineWidth = 0.025;
    for (let fila = 0, y = -0.5; y - 0.42 > abajo && fila < 6; fila++, y -= 0.75) {
      for (let i = 0, x = -fachada + 0.3; x + 0.4 < fachada; i++, x += 0.72) {
        // Siempre las mismas ventanas encendidas.
        ctx.fillStyle = (fila * 3 + i * 5) % 7 === 1 ? COLORES.amarillo : escenario.soportes;
        ctx.fillRect(x, y - 0.42, 0.4, 0.42);
        ctx.strokeRect(x, y - 0.42, 0.4, 0.42);
        ctx.beginPath();
        ctx.moveTo(x + 0.2, y - 0.42);
        ctx.lineTo(x + 0.2, y);
        ctx.stroke();
      }
    }
    // Cornisa de piedra, algo más ancha que la fachada.
    ctx.lineWidth = CONTORNO;
    ctx.fillStyle = COLORES.tinta;
    ctx.fillRect(-medio + SOMBRA_X, -0.3 + SOMBRA_Y, medio * 2, 0.3);
    ctx.fillStyle = escenario.superficie;
    ctx.fillRect(-medio + REGISTRO_X, -0.3 + REGISTRO_Y, medio * 2, 0.3);
    ctx.fillStyle = oscurecer(escenario.superficie, 0.18);
    ctx.fillRect(-medio + REGISTRO_X, -0.3 + REGISTRO_Y, medio * 2, 0.09);
    ctx.strokeRect(-medio, -0.3, medio * 2, 0.3);
    ctx.beginPath();
    ctx.moveTo(-medio, -0.21);
    ctx.lineTo(medio, -0.21);
    ctx.stroke();
  }

  /** Témpano: nieve arriba, con carámbanos, y un bloque de hielo con sus caras que se hunde en el mar. */
  private dibujarTempano(ctx: CanvasRenderingContext2D, abajo: number): void {
    const { escenario } = this;
    const medio = PLATAFORMA_MEDIO_ANCHO;
    const fondo = Math.min(abajo, -1);
    const hielo = new Path2D();
    hielo.moveTo(-medio, -0.12);
    hielo.lineTo(-medio + 0.14, -0.75);
    hielo.lineTo(-medio + 0.06, fondo);
    hielo.lineTo(medio - 0.12, fondo);
    hielo.lineTo(medio - 0.2, -0.65);
    hielo.lineTo(medio, -0.12);
    hielo.closePath();
    ctx.lineJoin = "round";
    ctx.lineWidth = CONTORNO;
    ctx.save();
    ctx.translate(SOMBRA_X, SOMBRA_Y);
    ctx.fillStyle = COLORES.tinta;
    ctx.fill(hielo);
    ctx.restore();
    ctx.save();
    ctx.translate(REGISTRO_X, REGISTRO_Y);
    ctx.fillStyle = escenario.frente;
    ctx.fill(hielo);
    // Caras en sombra y brillos en diagonal.
    ctx.clip(hielo);
    ctx.fillStyle = escenario.soportes;
    for (const [x, ancho] of [[-1.25, 0.75], [0.55, 0.95]] as const) {
      ctx.beginPath();
      ctx.moveTo(x, -0.1);
      ctx.lineTo(x + ancho, -0.1);
      ctx.lineTo(x + ancho * 0.7, fondo);
      ctx.lineTo(x + ancho * 0.35, fondo);
      ctx.fill();
    }
    ctx.fillStyle = COLORES.papel;
    for (const [x, ancho] of [[-1.75, 0.13], [-0.1, 0.18], [0.2, 0.07]] as const) {
      ctx.beginPath();
      ctx.moveTo(x, -0.95);
      ctx.lineTo(x + ancho, -0.95);
      ctx.lineTo(x + ancho + 0.32, -0.35);
      ctx.lineTo(x + 0.32, -0.35);
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = COLORES.tinta;
    ctx.stroke(hielo);
    // La nieve: recta donde se apoya la torre y con carámbanos por debajo.
    const nieve = new Path2D();
    nieve.moveTo(-medio, 0);
    nieve.lineTo(medio, 0);
    nieve.lineTo(medio, -0.16);
    for (const [x, largo] of [[1.72, 0.3], [1.45, 0.17], [1.05, 0.42], [0.72, 0.18], [0.3, 0.27], [-0.1, 0.17], [-0.5, 0.36], [-0.85, 0.17], [-1.25, 0.31], [-1.6, 0.18]] as const) {
      nieve.lineTo(x + 0.12, -0.17);
      nieve.lineTo(x, -largo);
      nieve.lineTo(x - 0.1, -0.17);
    }
    nieve.lineTo(-medio, -0.16);
    nieve.closePath();
    ctx.fillStyle = escenario.superficie;
    ctx.fill(nieve);
    ctx.stroke(nieve);
  }

  /** Isla flotante: hierba, franja de tierra y roca colgante con vetas, raíces y una cascada. */
  private dibujarIsla(ctx: CanvasRenderingContext2D): void {
    const { escenario } = this;
    const medio = PLATAFORMA_MEDIO_ANCHO;
    const roca = new Path2D();
    roca.moveTo(-medio, -0.42);
    roca.lineTo(-medio + 0.35, -1.05);
    roca.lineTo(-1.0, -1.25);
    roca.lineTo(-0.55, -1.95);
    roca.lineTo(0.05, -2.45);
    roca.lineTo(0.5, -1.8);
    roca.lineTo(1.15, -1.45);
    roca.lineTo(medio - 0.25, -0.95);
    roca.lineTo(medio, -0.42);
    roca.closePath();
    ctx.lineWidth = CONTORNO;
    ctx.lineJoin = "round";
    // Sombra de impresión de toda la isla.
    ctx.save();
    ctx.translate(SOMBRA_X, SOMBRA_Y);
    ctx.fillStyle = COLORES.tinta;
    ctx.fill(roca);
    ctx.fillRect(-medio, -0.42, medio * 2, 0.42);
    ctx.restore();
    ctx.save();
    ctx.translate(REGISTRO_X, REGISTRO_Y);
    ctx.fillStyle = escenario.soportes;
    ctx.fill(roca);
    ctx.restore();
    // Vetas de la roca y raíces que cuelgan.
    ctx.strokeStyle = oscurecer(escenario.soportes, 0.3);
    ctx.lineWidth = 0.03;
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of [
      [-1.5, -0.8, -0.6, -0.95],
      [-0.7, -1.4, 0.2, -1.55],
      [0.4, -1.0, 1.4, -0.9],
      [-0.2, -2.0, 0.3, -2.05],
    ] as const) {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();
    ctx.strokeStyle = COLORES.tinta;
    ctx.lineWidth = CONTORNO;
    ctx.stroke(roca);
    ctx.lineWidth = 0.025;
    ctx.beginPath();
    for (const [x, largo] of [
      [-1.35, 0.5],
      [0.85, 0.65],
      [1.3, 0.35],
    ] as const) {
      ctx.moveTo(x, -1.0);
      ctx.quadraticCurveTo(x + 0.12, -1.0 - largo / 2, x - 0.04, -1.0 - largo);
    }
    ctx.stroke();
    // Cascada de papel desde el borde hasta el mar de nubes.
    ctx.fillStyle = COLORES.papel;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(-1.75, NIVEL_AGUA - 0.2, 0.16, -0.5 - NIVEL_AGUA + 0.2);
    ctx.globalAlpha = 1;
    // Tierra y hierba con gotas colgando.
    ctx.fillStyle = escenario.frente;
    ctx.fillRect(-medio + REGISTRO_X, -0.42 + REGISTRO_Y, medio * 2, 0.3);
    ctx.fillStyle = escenario.superficie;
    ctx.beginPath();
    ctx.rect(-medio + REGISTRO_X, -0.14 + REGISTRO_Y, medio * 2, 0.14);
    for (let x = -medio + 0.2; x < medio; x += 0.4) {
      ctx.moveTo(x + 0.1 + REGISTRO_X, -0.14 + REGISTRO_Y);
      ctx.arc(x + REGISTRO_X, -0.14 + REGISTRO_Y, 0.1, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.strokeRect(-medio, -0.42, medio * 2, 0.42);
    ctx.beginPath();
    ctx.moveTo(-medio, -0.14);
    ctx.lineTo(medio, -0.14);
    ctx.stroke();
  }

  /**
   * Línea discontinua de récord a la fila `y` (píxeles reales) con su etiqueta,
   * en la columna (C2). La etiqueta va a la izquierda, tras las marcas de
   * metros: a la derecha la taparía la barra de objetos.
   */
  private dibujarRecord(ctx: CanvasRenderingContext2D, y: number, k: number): void {
    const ancho = this.columna * this.zoom;
    const izquierda = (this.canvas.width - ancho) / 2;
    ctx.save();
    ctx.strokeStyle = COLORES.rosa;
    ctx.lineWidth = Math.max(2, k * 0.04);
    ctx.setLineDash([RAYA_RECORD * k, RAYA_RECORD * k * 0.7]);
    ctx.beginPath();
    ctx.moveTo(izquierda, y);
    ctx.lineTo(izquierda + ancho, y);
    ctx.stroke();
    ctx.restore();
    if (!this.fuenteLista) return;
    const marca = this.medidasMarca(k);
    ctx.font = marca.fuente;
    const finMarcas = marca.texto + ctx.measureText("100 m").width;
    const px = Math.round(Math.max(11, 0.3 * k));
    ctx.font = `800 ${px}px ${FAMILIA}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    const x = finMarcas + px * 0.8;
    const rotulo = tx("lineaRecord");
    const caja = ctx.measureText(rotulo).width;
    ctx.fillStyle = COLORES.rosa;
    ctx.fillRect(x - px * 0.4, y - px * 1.35, caja + px * 0.8, px * 1.35);
    ctx.fillStyle = COLORES.tinta;
    ctx.fillText(rotulo, x, y - px * 0.18);
  }

  /** Dónde empiezan la raya y el texto de las marcas de altura, con su letra (píxeles reales). */
  private medidasMarca(k: number): { izquierda: number; texto: number; px: number; fuente: string } {
    const izquierda = (this.canvas.width - this.columna * this.zoom) / 2 + Math.max(6, 0.15 * k);
    const px = Math.round(Math.max(10, 0.26 * k));
    return { izquierda, texto: izquierda + px * 1.2, px, fuente: `700 ${px}px ${FAMILIA}` };
  }

  /** Marcas de altura cada 5 m en el borde izquierdo de la columna (Anexo 1, 1.4). */
  private dibujarMarcas(ctx: CanvasRenderingContext2D, k: number, sueloY: number, abajo: number, arriba: number): void {
    const { izquierda, texto, px, fuente } = this.medidasMarca(k);
    ctx.font = fuente;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    for (let m = 5 * Math.max(1, Math.ceil(abajo / 5)); m <= arriba; m += 5) {
      const y = sueloY - m * k;
      // Lo que queda bajo el HUD no se marca.
      if (y < this.arriba + px) continue;
      const color = m >= 50 ? COLORES.papel : COLORES.tinta;
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = color;
      ctx.fillRect(izquierda, y - Math.max(1, k * 0.015), px * 0.9, Math.max(2, k * 0.03));
      if (this.fuenteLista) ctx.fillText(`${m} m`, texto, y);
    }
    ctx.globalAlpha = 1;
  }

  private ruta(pieza: Pieza): Path2D {
    let ruta = this.rutas.get(pieza);
    if (!ruta) {
      ruta = rutaPieza(pieza);
      this.rutas.set(pieza, ruta);
    }
    return ruta;
  }

  /**
   * Imagen de la pieza ya impresa (color fuera de registro, trama, contorno y,
   * en la base, vetas de piedra) y su sombra, a la escala actual. Se pinta la
   * primera vez y se reutiliza: por fotograma solo hay `drawImage`. Se guarda
   * derecha, como se ve en pantalla, para poder copiarla sin girarla.
   */
  private crearImagenPieza(pieza: Pieza, variante: Variante): ImagenPieza {
    const { escala, tema } = this;
    const piedra = variante === "piedra";
    const hielo = variante === "hielo";
    const especial = piedra || hielo || variante === "normal" ? null : variante;
    const margen = especial ? MARGEN_ESPECIAL : MARGEN_IMAGEN;
    const ancho = pieza.ancho + 2 * margen;
    const alto = pieza.alto + 2 * margen;
    const ruta = this.ruta(pieza);
    const [color, c] = this.lienzoAparte(ancho * escala, alto * escala);
    const centro = () => c.setTransform(escala, 0, 0, escala, color.width / 2, color.height / 2);
    centro();
    c.translate(REGISTRO_X, REGISTRO_Y);
    c.fillStyle = especial ? ESPECIALES_DIBUJO[especial].relleno : piedra ? tema.piedra : hielo ? HIELO_DIBUJO.relleno : (tema.piezas[pieza.color] ?? COLORES.papelOscuro);
    c.fill(ruta);
    if (this.trama) {
      this.trama.setTransform(new DOMMatrix().scale(1 / escala).rotate(45));
      c.save();
      c.clip(ruta);
      c.fillStyle = this.trama;
      c.fillRect(-pieza.ancho / 2, 0, pieza.ancho, pieza.alto / 2);
      c.restore();
    }
    if (tema.textura && !piedra && !especial && !hielo) {
      c.save();
      c.clip(ruta);
      this.pintarTextura(c, pieza, tema.textura);
      c.restore();
    }
    centro();
    // Con los temas sin textura propia, equipaje (novena versión); en piedra, solo su relieve.
    const equipaje = !tema.textura && !especial && !hielo;
    if (equipaje && !piedra) pintarEquipaje(c, pieza, tema.piezas[pieza.color] ?? COLORES.papelOscuro, tema.contorno, ruta);
    if (equipaje && piedra) pintarEquipaje(c, pieza, tema.piedra, oscurecer(tema.piedra, 0.45), ruta, true);
    if (piedra) {
      // Vetas de piedra en la base cementada, siempre las mismas para cada pieza.
      const azar = crearAzarVisual(Math.round(pieza.ancho * 1000 + pieza.alto * 7));
      c.fillStyle = oscurecer(tema.piedra, 0.2);
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.arc(entreVisual(azar, -0.35, 0.35) * pieza.ancho, entreVisual(azar, -0.3, 0.3) * pieza.alto, entreVisual(azar, 0.03, 0.06), 0, Math.PI * 2);
        c.fill();
      }
    }
    if (especial) pintarAdornoEspecial(c, pieza, especial, ruta);
    if (hielo) pintarHielo(c, pieza, ruta);
    if (tema.filo && !piedra && !especial && !hielo) {
      // Filo de luz por dentro del contorno: se pinta ancho, recortado a la pieza.
      c.save();
      c.clip(ruta);
      c.globalAlpha = 0.75;
      c.strokeStyle = tema.filo;
      c.lineWidth = CONTORNO * 3.2;
      c.stroke(ruta);
      c.restore();
    }
    c.strokeStyle = especial ? ESPECIALES_DIBUJO[especial].contorno : hielo ? COLORES.tinta : tema.contorno;
    c.lineWidth = especial ? CONTORNO * 1.5 : CONTORNO;
    c.lineJoin = "round";
    c.stroke(ruta);
    const [sombra, s] = this.lienzoAparte(color.width, color.height);
    s.setTransform(escala, 0, 0, escala, sombra.width / 2, sombra.height / 2);
    s.fillStyle = especial ? ESPECIALES_DIBUJO[especial].sombra : piedra ? oscurecer(tema.piedra, 0.35) : hielo ? HIELO_DIBUJO.sombra : (this.sombras[pieza.color] ?? COLORES.tinta);
    s.fill(ruta);
    return { escala, tema, color: this.derecha(color), sombra: this.derecha(sombra), ancho, alto };
  }

  /** La imagen vuelta de arriba abajo: pintada con las medidas del mundo, sale derecha en la pantalla. */
  private derecha(imagen: HTMLCanvasElement): HTMLCanvasElement {
    const [vuelta, c] = this.lienzoAparte(imagen.width, imagen.height);
    c.setTransform(1, 0, 0, -1, 0, imagen.height);
    c.drawImage(imagen, 0, 0);
    return vuelta;
  }

  /**
   * Textura del tema sobre el color (C3), en metros con el centro de la pieza
   * en el origen: vetas de madera, vetas de mármol, rayas de caramelo, trazos de
   * tiza, plomos de vidriera o grietas de lava. Siempre
   * la misma para cada pieza (azar visual con sus medidas).
   */
  private pintarTextura(c: CanvasRenderingContext2D, pieza: Pieza, textura: NonNullable<Tema["textura"]>): void {
    const azar = crearAzarVisual(Math.round(pieza.ancho * 997 + pieza.alto * 31 + pieza.color));
    const medioAncho = pieza.ancho / 2 + 0.1;
    const medioAlto = pieza.alto / 2 + 0.1;
    c.strokeStyle = textura.color;
    c.fillStyle = textura.color;
    c.lineCap = "round";
    if (textura.tipo === "franjas" || textura.tipo === "rayitas") {
      // De lado a lado: anchas, como un faro, o finas, como una camiseta de marinero.
      const [grueso, cada] = textura.tipo === "franjas" ? [0.17, 0.36] : [0.055, 0.17];
      c.lineWidth = grueso;
      c.beginPath();
      for (let y = -pieza.alto / 2 + cada / 2; y < medioAlto; y += cada) {
        c.moveTo(-medioAncho, y);
        c.lineTo(medioAncho, y);
      }
      c.stroke();
    } else if (textura.tipo === "ladrillo") {
      c.globalAlpha = 0.85;
      c.lineWidth = 0.03;
      c.beginPath();
      for (let i = 0, y = -pieza.alto / 2; y < medioAlto; i++, y += 0.16) {
        c.moveTo(-medioAncho, y);
        c.lineTo(medioAncho, y);
        for (let x = -pieza.ancho / 2 + (i % 2) * 0.17; x < medioAncho; x += 0.34) {
          c.moveTo(x, y);
          c.lineTo(x, y + 0.16);
        }
      }
      c.stroke();
    } else if (textura.tipo === "letras") {
      // Un titular grueso arriba y renglones cortados, como columnas de periódico.
      c.globalAlpha = 0.5;
      c.lineCap = "butt";
      for (let y = -pieza.alto / 2 + 0.08, i = 0; y < pieza.alto / 2 - 0.05; y += 0.085, i++) {
        c.lineWidth = 0.03;
        c.setLineDash([entreVisual(azar, 0.25, 0.45), entreVisual(azar, 0.04, 0.09), entreVisual(azar, 0.1, 0.3), 0.05]);
        c.beginPath();
        c.moveTo(-pieza.ancho / 2 + 0.1, y);
        c.lineTo(pieza.ancho / 2 - 0.1, y);
        c.stroke();
      }
      c.setLineDash([]);
    } else if (textura.tipo === "rizos") {
      // Vellones: bolas blancas y suaves pegadas unas a otras.
      c.globalAlpha = 0.45;
      c.beginPath();
      for (let x = -medioAncho; x < medioAncho; x += 0.2) {
        for (let y = -medioAlto; y < medioAlto; y += 0.22) {
          const radio = entreVisual(azar, 0.05, 0.1);
          const [cx, cy] = [x + entreVisual(azar, 0, 0.1), y + entreVisual(azar, 0, 0.1)];
          c.moveTo(cx + radio, cy);
          c.arc(cx, cy, radio, 0, Math.PI * 2);
        }
      }
      c.fill();
    } else if (textura.tipo === "gajos") {
      // Un gajo sí y otro no, más abombados hacia los lados.
      const gajos = Math.max(3, Math.round(pieza.ancho / 0.5) * 2 - 1);
      const paso = pieza.ancho / gajos;
      const comba = (x: number) => x * 1.12;
      c.globalAlpha = 0.6;
      c.beginPath();
      for (let i = 1; i < gajos; i += 2) {
        const [a, b] = [-pieza.ancho / 2 + i * paso, -pieza.ancho / 2 + (i + 1) * paso];
        c.moveTo(a * 0.8, -medioAlto);
        c.quadraticCurveTo(comba(a) * 1.15, 0, a * 0.8, medioAlto);
        c.lineTo(b * 0.8, medioAlto);
        c.quadraticCurveTo(comba(b) * 1.15, 0, b * 0.8, -medioAlto);
        c.closePath();
      }
      c.fill();
    } else if (textura.tipo === "copos") {
      c.lineWidth = 0.025;
      c.beginPath();
      for (let x = -pieza.ancho / 2 + 0.12; x < pieza.ancho / 2; x += 0.34) {
        const [cx, cy, radio] = [x + entreVisual(azar, 0, 0.1), entreVisual(azar, -0.36, 0.36) * pieza.alto, entreVisual(azar, 0.06, 0.11)];
        for (let i = 0; i < 3; i++) {
          const angulo = (i * Math.PI) / 3 + 0.3;
          c.moveTo(cx - Math.cos(angulo) * radio, cy - Math.sin(angulo) * radio);
          c.lineTo(cx + Math.cos(angulo) * radio, cy + Math.sin(angulo) * radio);
        }
      }
      c.stroke();
    } else if (textura.tipo === "panza") {
      c.beginPath();
      c.ellipse(0, -pieza.alto * 0.1, pieza.ancho * 0.36, pieza.alto * 0.46, 0, 0, Math.PI * 2);
      c.fill();
    } else if (textura.tipo === "remaches") {
      // Un cofre: el fleje del centro y sus clavos.
      c.globalAlpha = 0.85;
      c.lineWidth = 0.05;
      c.strokeRect(-pieza.ancho / 2 + 0.09, -pieza.alto / 2 + 0.09, pieza.ancho - 0.18, pieza.alto - 0.18);
      c.beginPath();
      for (let x = -pieza.ancho / 2 + 0.09; x < pieza.ancho / 2; x += (pieza.ancho - 0.18) / 3) {
        for (const y of [-pieza.alto / 2 + 0.09, pieza.alto / 2 - 0.09]) {
          c.moveTo(x + 0.05, y);
          c.arc(x, y, 0.05, 0, Math.PI * 2);
        }
      }
      c.fill();
    } else if (textura.tipo === "rayas") {
      c.globalAlpha = 0.5;
      c.lineWidth = 0.11;
      c.beginPath();
      for (let x = -medioAncho - medioAlto; x < medioAncho + medioAlto; x += 0.32) {
        c.moveTo(x, -medioAlto);
        c.lineTo(x + medioAlto * 2, medioAlto);
      }
      c.stroke();
    } else if (textura.tipo === "madera") {
      c.globalAlpha = 0.4;
      c.lineWidth = 0.022;
      c.beginPath();
      for (let y = -medioAlto + entreVisual(azar, 0.06, 0.14); y < medioAlto; y += entreVisual(azar, 0.12, 0.2)) {
        c.moveTo(-medioAncho, y);
        const onda = entreVisual(azar, -0.05, 0.05);
        c.bezierCurveTo(-medioAncho / 3, y + onda, medioAncho / 3, y - onda, medioAncho, y + onda / 2);
      }
      c.stroke();
      if (pieza.ancho > 0.7 && azar() < 0.7) {
        c.lineWidth = 0.02;
        c.beginPath();
        c.ellipse(entreVisual(azar, -0.25, 0.25) * pieza.ancho, entreVisual(azar, -0.2, 0.2) * pieza.alto, 0.09, 0.045, 0, 0, Math.PI * 2);
        c.stroke();
      }
    } else if (textura.tipo === "tiza") {
      // Trazos cruzados de barra de tiza, desiguales y con huecos.
      c.lineWidth = 0.05;
      for (let x = -medioAncho - medioAlto; x < medioAncho + medioAlto; x += entreVisual(azar, 0.08, 0.15)) {
        c.globalAlpha = entreVisual(azar, 0.15, 0.5);
        c.setLineDash([entreVisual(azar, 0.15, 0.4), entreVisual(azar, 0.05, 0.1)]);
        c.beginPath();
        c.moveTo(x, -medioAlto);
        c.lineTo(x + medioAlto * 1.4, medioAlto);
        c.stroke();
      }
      c.setLineDash([]);
    } else if (textura.tipo === "vidriera") {
      // Cristales a izquierda y derecha de cada plomo, unos con más luz, y los plomos en zigzag.
      const cristales = Math.max(2, Math.round(pieza.ancho / 0.4));
      const paso = pieza.ancho / cristales;
      const arriba = Array.from({ length: cristales + 1 }, (_, i) => -pieza.ancho / 2 + i * paso + (i % 2 === 0 ? -0.3 : 0.3) * paso);
      const abajo = arriba.map((_, i) => -pieza.ancho / 2 + i * paso + (i % 2 === 0 ? 0.3 : -0.3) * paso);
      c.fillStyle = COLORES.papel;
      for (let i = 0; i < cristales; i += 2) {
        c.globalAlpha = entreVisual(azar, 0.2, 0.4);
        c.beginPath();
        c.moveTo(arriba[i]!, medioAlto);
        c.lineTo(arriba[i + 1]!, medioAlto);
        c.lineTo(abajo[i + 1]!, -medioAlto);
        c.lineTo(abajo[i]!, -medioAlto);
        c.fill();
      }
      c.globalAlpha = 1;
      c.lineWidth = 0.035;
      c.beginPath();
      for (let i = 1; i < cristales; i++) {
        c.moveTo(arriba[i]!, medioAlto);
        c.lineTo(abajo[i]!, -medioAlto);
      }
      if (pieza.alto > 0.6) {
        c.moveTo(-medioAncho, 0);
        c.lineTo(medioAncho, 0);
      }
      c.stroke();
    } else if (textura.tipo === "lava") {
      // Una grieta de lado a lado con dos ramas: el borde encendido y el centro claro.
      const grieta = new Path2D();
      let y = entreVisual(azar, -0.25, 0) * pieza.alto;
      grieta.moveTo(-medioAncho, y);
      for (let x = -medioAncho; x < medioAncho; ) {
        x += entreVisual(azar, 0.12, 0.24);
        const antes = y;
        y = Math.max(-0.35, Math.min(0.1, y / pieza.alto + entreVisual(azar, -0.22, 0.22))) * pieza.alto;
        grieta.lineTo(x, y);
        if (azar() < 0.35) {
          grieta.lineTo(x + 0.07, y + Math.sign(antes - y || 1) * -0.14);
          grieta.moveTo(x, y);
        }
      }
      c.lineJoin = "round";
      c.strokeStyle = COLORES.naranja;
      c.lineWidth = 0.075;
      c.stroke(grieta);
      c.strokeStyle = textura.color;
      c.lineWidth = 0.03;
      c.stroke(grieta);
    } else {
      c.globalAlpha = 0.55;
      for (let i = 0; i < 2; i++) {
        c.lineWidth = i === 0 ? 0.025 : 0.014;
        c.beginPath();
        let x = entreVisual(azar, -medioAncho, 0);
        let y = -medioAlto;
        c.moveTo(x, y);
        while (y < medioAlto) {
          x += entreVisual(azar, -0.05, 0.16);
          y += entreVisual(azar, 0.08, 0.16);
          c.lineTo(x, y);
        }
        c.stroke();
      }
    }
    c.globalAlpha = 1;
  }

  private imagenPieza(pieza: Pieza, variante: Variante): ImagenPieza {
    let variantes = this.imagenes.get(pieza);
    if (!variantes) {
      variantes = new Map();
      this.imagenes.set(pieza, variantes);
    }
    const hecha = variantes.get(variante);
    if (hecha && hecha.escala === this.escala && hecha.tema === this.tema) return hecha;
    const nueva = this.crearImagenPieza(pieza, variante);
    variantes.set(variante, nueva);
    return nueva;
  }

  /**
   * Una pieza en dos pasadas: primero todas las sombras (`sombra`) y luego el
   * color y los ojos, para que ninguna sombra tape una pieza. `giroExtra` y
   * `pivote` (metros sobre el centro) inclinan la que cuelga desde el gancho.
   */
  private dibujarPieza(cuerpo: CuerpoVisible, ahora: number, sombra: boolean, giroExtra = 0, pivote = 0): void {
    const { ctx, tema } = this;
    const { pieza, x, y, angulo, cementada = false, especial, hielo } = cuerpo;
    // Cementada, cualquier pieza es piedra (también una especial): lo de abajo ya no se mueve.
    const imagen = this.imagenPieza(pieza, cementada ? "piedra" : (especial ?? (hielo ? "hielo" : "normal")));
    const deformacion = this.efectos?.deformacion(pieza, ahora) ?? { x: 1, y: 1 };
    const { k } = this.proyeccion;
    const dibujo = sombra ? imagen.sombra : imagen.color;
    ctx.save();
    if (this.enteros && deformacion.x === 1 && deformacion.y === 1 && giroImperceptible(pieza, angulo + giroExtra, k)) {
      // Posada: copia directa en píxeles enteros, sin suavizar cada píxel (4.4 de la sexta versión).
      const cx = Math.round(this.origen.x + x * k);
      const cy = Math.round(this.origen.y - y * k);
      const ancho = Math.round(dibujo.width * this.zoom);
      const alto = Math.round(dibujo.height * this.zoom);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(dibujo, cx - (ancho >> 1) + (sombra ? Math.round(SOMBRA_X * k) : 0), cy - (alto >> 1) - (sombra ? Math.round(SOMBRA_Y * k) : 0), ancho, alto);
      ctx.setTransform(k, 0, 0, -k, cx, cy);
    } else {
      ctx.translate(x + (sombra ? SOMBRA_X : 0), y + (sombra ? SOMBRA_Y : 0) + pivote);
      ctx.rotate(angulo + giroExtra);
      // Aplastar y estirar desde la base de la pieza.
      ctx.translate(0, -pivote - pieza.alto / 2);
      ctx.scale(deformacion.x, deformacion.y);
      ctx.translate(0, pieza.alto / 2);
      ctx.save();
      ctx.scale(1, -1);
      ctx.drawImage(dibujo, -imagen.ancho / 2, -imagen.alto / 2, imagen.ancho, imagen.alto);
      ctx.restore();
    }
    if (!sombra && especial && !cementada) {
      pintarOjosEspecial(ctx, pieza, especial);
      if (especial === "dorada") this.dibujarDestello(pieza, ahora);
    } else if (!sombra && tema.ojos && !cementada && !hielo && (pieza.forma === "bloque" || pieza.forma === "cuadrado")) {
      this.dibujarOjos(pieza, ahora, Math.abs(angulo + giroExtra) > SUSTO, giroExtra);
    }
    ctx.restore();
  }

  /** Destello de la dorada (H3): una chispa de cuatro puntas que aparece y se va en una esquina, cada 1,4 s. */
  private dibujarDestello(pieza: Pieza, ahora: number): void {
    const fase = (ahora / 1400 + pieza.ancho) % 1;
    if (fase > 0.3) return;
    const { ctx } = this;
    const tam = Math.sin((fase / 0.3) * Math.PI) * Math.min(0.2, pieza.alto * 0.45);
    const x = -pieza.ancho / 2 + 0.1;
    const y = pieza.alto / 2 - 0.06;
    ctx.fillStyle = COLORES.papel;
    ctx.strokeStyle = COLORES.tinta;
    ctx.lineWidth = 0.02;
    ctx.beginPath();
    ctx.moveTo(x, y + tam);
    ctx.quadraticCurveTo(x, y, x + tam, y);
    ctx.quadraticCurveTo(x, y, x, y - tam);
    ctx.quadraticCurveTo(x, y, x - tam, y);
    ctx.quadraticCurveTo(x, y, x, y + tam);
    ctx.fill();
    ctx.stroke();
  }

  /** Ojos: parpadean, se cierran contentos en un perfecto y se abren mucho si la pieza se inclina. */
  private dibujarOjos(pieza: Pieza, ahora: number, asustada: boolean, mirada: number): void {
    const { ctx } = this;
    const vista = this.vista(pieza, ahora);
    if (ahora > vista.proximoParpadeo + 130) vista.proximoParpadeo = ahora + entreVisual(this.azar, 2000, 5000);
    const parpadea = ahora >= vista.proximoParpadeo;
    const contenta = ahora < vista.contentaHasta;
    const separacion = Math.min(0.22, pieza.ancho * 0.22);
    const alto = Math.min(pieza.alto * 0.14, 0.12);
    ctx.lineCap = "round";
    for (const lado of [-1, 1]) {
      const ox = lado * separacion;
      if (contenta) {
        ctx.strokeStyle = COLORES.tinta;
        ctx.lineWidth = 0.04;
        ctx.beginPath();
        ctx.arc(ox, alto - RADIO_OJO * 0.6, RADIO_OJO, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      } else if (asustada) {
        ctx.fillStyle = COLORES.papel;
        ctx.beginPath();
        ctx.arc(ox, alto, RADIO_OJO * 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = COLORES.tinta;
        ctx.lineWidth = 0.025;
        ctx.stroke();
        ctx.fillStyle = COLORES.tinta;
        ctx.beginPath();
        ctx.arc(ox, alto, RADIO_OJO * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else if (parpadea) {
        ctx.strokeStyle = COLORES.tinta;
        ctx.lineWidth = 0.035;
        ctx.beginPath();
        ctx.moveTo(ox - RADIO_OJO, alto);
        ctx.lineTo(ox + RADIO_OJO, alto);
        ctx.stroke();
      } else {
        // La pupila mira un poco hacia donde va la pieza que cuelga.
        const dx = Math.max(-0.02, Math.min(0.02, -mirada * 0.3));
        ctx.fillStyle = COLORES.tinta;
        ctx.beginPath();
        ctx.arc(ox + dx, alto, RADIO_OJO, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = COLORES.papel;
        ctx.beginPath();
        ctx.arc(ox + dx + RADIO_OJO * 0.35, alto + RADIO_OJO * 0.35, RADIO_OJO * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /** Mientras la última pieza soltada baja hacia la torre, su estela la sigue desde el borde de arriba. */
  private seguirCaida({ fase, cuerpos }: EstadoPartida, plataforma: number, ahora: number): void {
    const cuerpo = fase === "esperando" ? cuerpos.at(-1) : undefined;
    if (!cuerpo) {
      this.cayendo = null;
      return;
    }
    const nueva = this.cayendo?.pieza !== cuerpo.pieza;
    // Posada ya no deja marcas: un temblor en la torre no cuenta como caída.
    if (nueva || this.cayendo!.y - cuerpo.y > 0.01) this.rastro.seguir(cuerpo.x + plataforma, cuerpo.y + cuerpo.pieza.alto / 2, ahora);
    this.cayendo = { pieza: cuerpo.pieza, y: cuerpo.y };
  }

  /** Pieza que cuelga: cable de tinta, el gancho equipado, inclinación con el vaivén y guía sobre la cima. */
  private dibujarColgada(estado: EstadoPartida, arriba: number, ahora: number): void {
    const { ctx } = this;
    const colgada = estado.colgada!;
    const { pieza, x, y } = colgada;
    const antes = this.colgadaAntes;
    // En el mundo, no en la plataforma: el gancho se inclina según se mueve él.
    const xMundo = x + estado.plataforma;
    const dx = antes && antes.pieza === pieza ? xMundo - antes.x : 0;
    this.colgadaAntes = { pieza, x: xMundo };
    const inclinacionObjetivo = (dx === 0 ? 0 : -Math.sign(dx) * INCLINACION_GANCHO) + (estado.balanceo ?? 0) * 0.5;
    this.inclinacion += (inclinacionObjetivo - this.inclinacion) * 0.15;
    const ganchoY = y + pieza.alto / 2 + 0.22;

    // Guía tenue sobre la cima, en la x del objetivo; con base móvil, donde estará al llegar la pieza.
    const adelanto = estado.punteria + estado.viento - estado.objetivo;
    // Con paquetes o con dos torres, una guía por columna, cada una desde su cima.
    const guias = estado.columnas?.map((c) => ({ x: c.x + adelanto, altura: c.altura })) ?? [{ x: estado.objetivo + adelanto, altura: estado.altura }];
    ctx.save();
    ctx.strokeStyle = COLORES.tinta;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 0.03;
    ctx.setLineDash([0.14, 0.14]);
    ctx.beginPath();
    for (const guia of guias) {
      ctx.moveTo(guia.x, guia.altura + 0.1);
      ctx.lineTo(guia.x, y - pieza.alto / 2 - 0.15);
    }
    ctx.stroke();
    ctx.restore();

    // En el inicio el cable sale bajo el logo, para no cruzar las letras (C6).
    const desde = this.cableDesde ?? arriba;
    ctx.strokeStyle = COLORES.tinta;
    ctx.lineWidth = 0.035;
    ctx.beginPath();
    // La grúa que se balancea lleva el cable torcido hacia donde va la pieza (décima versión).
    ctx.moveTo(x - (estado.balanceo ?? 0) * 1.8, desde);
    ctx.lineTo(x, ganchoY + 0.12);
    ctx.stroke();
    this.anotarColgada(xMundo, y, pieza, ganchoY + 0.16);
    const cuerpo: CuerpoVisible = { pieza, x, y, angulo: 0, especial: colgada.especial, hielo: colgada.hielo };
    const pivote = ganchoY - y;
    this.dibujarPieza(cuerpo, ahora, true, this.inclinacion, pivote);
    this.dibujarPieza(cuerpo, ahora, false, this.inclinacion, pivote);
    pintarGancho(ctx, this.grua.gancho, x, ganchoY);
    this.dibujarFlecha(estado.viento, x, ganchoY + 0.35);
  }

  /**
   * Solo para las pruebas: la caja de la pieza que cuelga con su gancho
   * (`data-colgada-caja`, C10) y, en el inicio, la misma caja y la fila de
   * arriba del cable (`data-inicio-pieza` y `data-inicio-cable`, C6), en
   * píxeles CSS de la ventana: izquierda, arriba, derecha y abajo.
   */
  private anotarColgada(x: number, y: number, pieza: Pieza, cimaGancho: number): void {
    const ratio = ratioDePantalla();
    const { cx, sueloY, k } = this.proyeccion;
    // La esquina se guarda al ajustar: preguntarla aquí obligaría a rehacer los estilos de la página en cada fotograma.
    const caja = this.esquina;
    const fila = (m: number) => Math.round((caja.top + (sueloY - m * k) / ratio) * 10) / 10;
    const columna = (m: number) => Math.round((caja.left + (cx + m * k) / ratio) * 10) / 10;
    const mitad = pieza.ancho / 2;
    const texto = [columna(x - mitad), fila(cimaGancho), columna(x + mitad), fila(y - pieza.alto / 2)].join(",");
    if (this.cableDesde === null) {
      this.canvas.dataset.colgadaCaja = texto;
      return;
    }
    this.canvas.dataset.inicioPieza = texto;
    this.canvas.dataset.inicioCable = String(fila(this.cableDesde));
  }

  /** Mar delante de todo: lo que cae se hunde. Ondas de espuma que se mueven despacio. */
  private dibujarAgua(ctx: CanvasRenderingContext2D, ahora: number, abajo: number, izquierda: number, ancho: number): void {
    if (abajo > NIVEL_AGUA) return;
    if (this.escenario.mar === "nubes") {
      this.dibujarMarDeNubes(ctx, ahora, abajo, izquierda, ancho);
      return;
    }
    const t = ahora / 1000;
    ctx.fillStyle = this.escenario.agua;
    ctx.fillRect(izquierda, abajo, ancho, NIVEL_AGUA - abajo);
    if (!this.olas?.every((tira) => cubre(tira, izquierda, ancho))) this.olas = FILAS_OLAS.map((fila) => this.crearOlas(fila, izquierda, ancho));
    for (const [i, { desfase }] of FILAS_OLAS.entries()) this.dibujarTira(ctx, this.olas[i]!, Math.sin(t * 0.8 + desfase) * 0.12);
    ctx.strokeStyle = COLORES.tinta;
    ctx.lineWidth = 0.03;
    ctx.beginPath();
    ctx.moveTo(izquierda, NIVEL_AGUA);
    ctx.lineTo(izquierda + ancho, NIVEL_AGUA);
    ctx.stroke();
  }

  /** Una fila de ondas de espuma, cada una algo fuera de su sitio; la fila entera va y viene. */
  private crearOlas({ bajo, desfase, lado, alpha }: (typeof FILAS_OLAS)[number], izquierda: number, ancho: number): Tira {
    const y = NIVEL_AGUA - 0.05 - bajo;
    return this.crearTira(izquierda, ancho, 0.9, y + 0.08, y - 0.05, (c, desde, metros) => {
      c.strokeStyle = this.escenario.espuma;
      c.globalAlpha = alpha;
      c.lineWidth = 0.05;
      c.lineCap = "round";
      c.beginPath();
      for (let x = desde; x < desde + metros; x += 0.9) {
        const xo = x + Math.sin(desfase + x * 0.7) * 0.12 + lado;
        c.moveTo(xo - 0.22, y);
        c.quadraticCurveTo(xo, y + 0.08, xo + 0.22, y);
      }
      c.stroke();
    });
  }

  /** Mar de nubes (escenario Nubes): lomas de papel que se mueven despacio, con sombra. */
  private dibujarMarDeNubes(ctx: CanvasRenderingContext2D, ahora: number, abajo: number, izquierda: number, ancho: number): void {
    if (!this.tira || !cubre(this.tira, izquierda, ancho)) this.tira = this.crearNubesDelMar(izquierda, ancho);
    // Por debajo de la tira ya solo hay color liso.
    ctx.fillStyle = this.colorNubes();
    ctx.fillRect(izquierda, abajo, ancho, BASE_TIRA + 0.02 - abajo);
    this.dibujarTira(ctx, this.tira, ((ahora / 1000) * 0.12) % PASO_LOMAS);
  }

  /** La fila de delante va al 45 % sobre la anterior, que es opaca: su color, ya mezclado. */
  private colorNubes(): string {
    return mezclar(this.escenario.agua, this.escenario.espuma, 0.45);
  }

  /** Las tres filas de lomas en una imagen: ahora todos los niveles de las Nubes las tienen. */
  private crearNubesDelMar(izquierda: number, ancho: number): Tira {
    const { agua, espuma } = this.escenario;
    return this.crearTira(izquierda, ancho, PASO_LOMAS, CIMA_TIRA, BASE_TIRA, (c, desde, metros) => {
      const lomas = (color: string, desfase: number, y: number, radio: number) => {
        c.fillStyle = color;
        c.beginPath();
        c.rect(desde, BASE_TIRA, metros, y - BASE_TIRA);
        for (let x = desde - PASO_LOMAS; x < desde + metros + PASO_LOMAS; x += PASO_LOMAS) {
          const r = radio * (0.8 + 0.2 * Math.sin(x * 1.7 + desfase * 5));
          c.moveTo(x + desfase + r, y);
          c.arc(x + desfase, y, r, 0, Math.PI * 2);
        }
        c.fill();
      };
      lomas(espuma, 0.35, NIVEL_AGUA - 0.06, 0.34);
      lomas(agua, 0, NIVEL_AGUA - 0.08, 0.3);
      lomas(this.colorNubes(), 0.2, NIVEL_AGUA - 0.6, 0.22);
    });
  }

  /**
   * Imagen de una tira del mar, de `base` a `cima`, algo más ancha que la vista:
   * trazar tantas curvas en cada fotograma se nota en móviles. `desde` cae en un
   * múltiplo de `paso`, para que al rehacerla el dibujo siga en su sitio.
   */
  private crearTira(izquierda: number, ancho: number, paso: number, cima: number, base: number, pintar: (c: CanvasRenderingContext2D, desde: number, metros: number) => void): Tira {
    const desde = Math.floor((izquierda - 0.1 * ancho) / paso - 2) * paso;
    const metros = 1.2 * ancho + 5 * paso;
    const alto = cima - base;
    const [imagen, c] = this.lienzoAparte(metros * this.escala, alto * this.escala);
    c.setTransform(imagen.width / metros, 0, 0, -imagen.height / alto, 0, imagen.height);
    c.translate(-desde, -base);
    pintar(c, desde, metros);
    return { imagen, desde, metros, cima, alto };
  }

  /** Pinta una tira del mar corrida `dx` metros, en píxeles enteros: sin zoom es una copia directa, sin suavizar cada píxel. */
  private dibujarTira(ctx: CanvasRenderingContext2D, { imagen, desde, metros, cima, alto }: Tira, dx: number): void {
    const { cx, sueloY, k } = this.proyeccion;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(imagen, Math.round(cx + (desde + dx) * k), Math.round(sueloY - cima * k), Math.round(metros * k), Math.round(alto * k));
    ctx.restore();
  }
}
