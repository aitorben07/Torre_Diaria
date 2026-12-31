// Los bichos en pantalla (novena y décima versión): cómo es cada especie, cómo
// llegan, se posan, pican, salen mareados o se asustan, la bandada que cruza y
// los paquetes que hay que alcanzar. La simulación dice quién está y qué le pasa;
// aquí solo se dibuja. En metros, con la y hacia arriba.
import type { TipoBicho } from "../logica/bichos.ts";
import type { BichoVisible, EstadoPartida, Evento } from "../logica/simulacion.ts";
import { bola, cabo, destello, entre, linea, NIEVE, PAPEL, paso, poligono, TINTA, type C } from "./cine.ts";
import { COLORES, mezclar, oscurecer } from "./temas.ts";

export type Especie = "gaviota" | "carpintero" | "mosquito" | "loro" | "frailecillo";
type Cara = "tonta" | "seria" | "mareada" | "susto";
type Plumaje = { cuerpo: string; panza: string; ala: string; pico: string; largo: number; cresta?: string };
const PLUMAJES: Readonly<Record<Exclude<Especie, "mosquito">, Plumaje>> = {
  gaviota: { cuerpo: NIEVE, panza: NIEVE, ala: COLORES.plata, pico: COLORES.naranja, largo: 0.26 },
  carpintero: { cuerpo: "#3B3A5E", panza: PAPEL, ala: "#2A2947", pico: COLORES.amarillo, largo: 0.36, cresta: "#E8364F" },
  loro: { cuerpo: COLORES.verde, panza: COLORES.amarillo, ala: COLORES.azul, pico: COLORES.papelOscuro, largo: 0.2, cresta: COLORES.rosa },
  frailecillo: { cuerpo: "#2C2A4A", panza: NIEVE, ala: "#1F1D38", pico: COLORES.naranja, largo: 0.18 },
};

/** Qué bicho hay en cada lugar: gaviotas en el puerto, mosquitos en la ciudad… */
export function especieDe(escenario: string, tipo: TipoBicho | "bandada"): Especie {
  if (escenario === "ciudad") return "mosquito";
  if (escenario === "nubes") return "loro";
  if (escenario === "glaciar") return "frailecillo";
  return tipo === "carpintero" ? "carpintero" : "gaviota";
}

export type Pose = {
  x: number;
  y: number;
  escala?: number;
  /** 1, hacia la derecha; -1, hacia la izquierda. */
  mira?: number;
  posado?: boolean;
  cara?: Cara;
  /** Cuánto baja la cabeza al picar, de 0 a 1. */
  pica?: number;
  /** Aplastado, de 0 a 1. */
  aplasta?: number;
  giro?: number;
  corona?: boolean;
};

/** Ojos según la cara, con el centro en (x, y): la tonta los tiene grandes y cada uno mira a un lado. */
function ojos(c: C, x: number, y: number, cara: Cara, t: number, r = 0.075): void {
  if (cara === "seria") {
    bola(c, x, y, r * 0.75, NIEVE, 0.02);
    bola(c, x + 0.015, y, r * 0.4, TINTA);
    c.beginPath();
    c.moveTo(x - r * 1.3, y + r * 1.5);
    c.lineTo(x + r * 1.1, y + r * 0.6);
    linea(c, 0.035);
    return;
  }
  for (const [i, dx] of [-0.075, 0.085].entries()) {
    const cx = x + dx;
    const grande = i === 0 ? r * 1.25 : r * 1.05;
    bola(c, cx, y + (i ? 0.02 : 0), grande, NIEVE, 0.022);
    if (cara === "mareada") {
      // Una espiral que da vueltas.
      c.beginPath();
      for (let k = 0; k <= 14; k++) {
        const a = k * 0.75 + t * 9;
        const q = (k / 14) * grande * 0.85;
        c.lineTo(cx + Math.cos(a) * q, y + (i ? 0.02 : 0) + Math.sin(a) * q);
      }
      linea(c, 0.016);
    } else if (cara === "susto") bola(c, cx, y, r * 0.35, TINTA);
    else bola(c, cx + (i ? 0.035 : -0.035) + Math.sin(t * 0.9) * 0.012, y + (i ? 0.035 : -0.025), r * 0.48, TINTA);
  }
}

/** Un pájaro con las patas en (x, y). Mide unos 0,55 m de alto a escala 1. */
export function ave(c: C, t: number, especie: Especie, { x, y, escala = 1, mira = 1, posado = false, cara = "seria", pica = 0, aplasta = 0, giro = 0, corona = false }: Pose): void {
  c.save();
  c.lineJoin = c.lineCap = "round";
  c.translate(x, y);
  c.scale(escala * mira * (1 + aplasta * 0.7), escala * (1 - aplasta * 0.72));
  c.rotate(giro);
  if (especie === "mosquito") mosquito(c, t, posado, cara, pica);
  else {
    const p = PLUMAJES[especie];
    const bate = posado ? Math.sin(t * 2.2) * 0.03 : Math.sin(t * 16);
    if (posado) for (const px of [-0.06, 0.05]) {
      c.beginPath();
      c.moveTo(px, 0.14);
      c.lineTo(px, 0.01);
      c.lineTo(px + 0.05, 0.01);
      linea(c, 0.028, p.pico === COLORES.papelOscuro ? COLORES.tinta : p.pico);
    }
    const ala = (dx: number, color: string) => {
      c.beginPath();
      if (posado) {
        c.moveTo(0.1, 0.36);
        c.quadraticCurveTo(-0.12, 0.44 + bate, -0.36, 0.2);
        c.quadraticCurveTo(-0.08, 0.12, 0.1, 0.36);
      } else {
        c.moveTo(0.1 + dx, 0.32);
        c.quadraticCurveTo(-0.02 + dx, 0.36 + bate * 0.45, -0.32 + dx, 0.38 + bate * 0.5);
        c.quadraticCurveTo(-0.16 + dx, 0.28 + bate * 0.12, -0.14 + dx, 0.24);
      }
      c.closePath();
      c.fillStyle = color;
      c.fill();
      linea(c, 0.026);
    };
    poligono(c, p.ala, [-0.2, 0.28, -0.46, 0.2, -0.44, 0.32, -0.42, 0.36], 0.026);
    if (!posado) ala(0.1, oscurecer(p.ala, 0.2));
    bola(c, -0.02, 0.27, 0.25, p.cuerpo, 0.028, 0.17);
    bola(c, 0.05, 0.22, 0.15, p.panza, 0, 0.1);
    ala(0, p.ala);
    // La cabeza baja a picar girando sobre el cuello.
    c.save();
    c.translate(0.16, 0.36);
    c.rotate(-pica * 1.15);
    if (p.cresta) poligono(c, p.cresta, [-0.1, 0.12, -0.2, 0.3, -0.05, 0.25, -0.02, 0.36, 0.08, 0.22], 0.024);
    if (corona) poligono(c, COLORES.amarillo, [-0.1, 0.2, -0.13, 0.36, -0.05, 0.28, 0.01, 0.39, 0.07, 0.28, 0.15, 0.36, 0.12, 0.2], 0.024);
    bola(c, 0.02, 0.08, 0.155, especie === "frailecillo" ? NIEVE : p.cuerpo, 0.028);
    if (cara === "tonta" || cara === "mareada") {
      // Pico abierto y torcido, con la lengua fuera.
      poligono(c, p.pico, [0.13, 0.08, 0.13 + p.largo, 0.05, 0.13, 0], 0.022);
      poligono(c, COLORES.rosa, [0.15, 0.0, 0.24, -0.02, 0.23, -0.1, 0.16, -0.08], 0.018);
      poligono(c, p.pico, [0.12, 0, 0.1 + p.largo * 0.6, -0.08, 0.1, -0.05], 0.022);
    } else poligono(c, p.pico, [0.14, 0.1, 0.14 + p.largo, 0.035, 0.13, 0], 0.024);
    ojos(c, cara === "seria" ? 0.06 : 0.02, 0.12, cara, t);
    c.restore();
  }
  c.restore();
}

/** El de la ciudad: trompa larga, ojazos y dos alas que casi no se ven de rápidas. */
function mosquito(c: C, t: number, posado: boolean, cara: Cara, pica: number): void {
  const bate = posado ? 0.35 : Math.sin(t * 60);
  for (const [i, giro] of [0.5, 0.95].entries()) {
    c.save();
    c.translate(-0.02, 0.34);
    c.rotate(giro + bate * 0.3);
    c.globalAlpha = 0.75;
    bola(c, -0.02 - i * 0.02, 0.2, 0.075, mezclar(COLORES.tarde, NIEVE, 0.5), 0.02, 0.2);
    c.restore();
  }
  for (const dx of [-0.16, -0.02, 0.1]) {
    c.beginPath();
    c.moveTo(dx * 0.5, 0.24);
    c.lineTo(dx * 1.4, posado ? 0.15 : 0.1);
    c.lineTo(dx * 1.7, posado ? 0.01 : -0.03);
    linea(c, 0.022);
  }
  const color = "#6A5A8C";
  c.save();
  c.translate(-0.14, 0.24);
  c.rotate(0.35);
  bola(c, -0.05, 0, 0.2, color, 0.026, 0.085);
  for (const dx of [-0.14, -0.05]) {
    c.beginPath();
    c.moveTo(dx, 0.07);
    c.lineTo(dx, -0.07);
    linea(c, 0.03, mezclar(color, NIEVE, 0.55));
  }
  c.restore();
  bola(c, 0.02, 0.3, 0.105, color, 0.026);
  c.save();
  c.translate(0.08, 0.32);
  c.rotate(-pica * 0.9);
  cabo(c, [[0.1, 0.02], [0.24, -0.02], [0.36, -0.1]], 0.03);
  bola(c, 0.06, 0.05, 0.115, color, 0.026);
  ojos(c, 0.07, 0.1, cara, t, 0.07);
  c.restore();
}

/** Estrellitas que dan vueltas sobre una cabeza. */
function estrellitas(c: C, t: number, x: number, y: number, r: number): void {
  for (let i = 0; i < 4; i++) {
    const a = t * 6 + (i * Math.PI) / 2;
    destello(c, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.3, 0.09, COLORES.amarillo, 0.018);
  }
}

/** Un «¡!» en su redondel, para avisar. */
function aviso(c: C, x: number, y: number, t: number): void {
  const r = 0.2 + Math.abs(Math.sin(t * 6)) * 0.03;
  bola(c, x, y, r, COLORES.rosa, 0.035);
  c.beginPath();
  c.moveTo(x, y + r * 0.55);
  c.lineTo(x, y - r * 0.08);
  linea(c, 0.06, PAPEL);
  bola(c, x, y - r * 0.45, 0.035, PAPEL);
}

/** Un paquete que alcanzar, colgado de su globo. `t`: para que se meza; con 0, quieto. */
export function paquete(c: C, t: number, x: number, y: number, escala = 1): void {
  c.save();
  c.lineJoin = c.lineCap = "round";
  c.translate(x, y + Math.sin(t * 2 + x * 3) * 0.05);
  c.scale(escala, escala);
  c.rotate(Math.sin(t * 1.6 + x) * 0.06);
  cabo(c, [[0, 0.16], [0.05, 0.32], [0, 0.44]], 0.022);
  bola(c, 0.03, 0.7, 0.22, oscurecer(COLORES.rosa, 0.35), 0, 0.26);
  bola(c, 0, 0.72, 0.22, COLORES.rosa, 0.03, 0.26);
  bola(c, -0.07, 0.82, 0.045, PAPEL, 0, 0.07);
  poligono(c, COLORES.amarillo, [-0.18, -0.15, 0.18, -0.15, 0.18, 0.16, -0.18, 0.16], 0.03);
  poligono(c, COLORES.turquesa, [-0.04, -0.15, 0.04, -0.15, 0.04, 0.16, -0.04, 0.16], 0);
  poligono(c, COLORES.turquesa, [-0.18, -0.03, 0.18, -0.03, 0.18, 0.04, -0.18, 0.04], 0);
  c.beginPath();
  c.rect(-0.18, -0.15, 0.36, 0.31);
  linea(c, 0.03);
  c.restore();
}

type Animacion = { tipo: "mareado" | "huye" | "cruza" | "espantada"; desde: number; x: number; y: number; lado: number; especie: Especie; escala: number };
const DURA_MS: Readonly<Record<Animacion["tipo"], number>> = { mareado: 2200, huye: 900, cruza: 1300, espantada: 1100 };
/** Pasos que tarda en llegar a posarse. */
const LLEGA_PASOS = 42;
const ESCALA: Readonly<Record<TipoBicho, number>> = { despistada: 1.4, carpintero: 1.35, jefe: 2.2 };
/** Los de la bandada: dónde va cada uno y su desfase. */
const BANDADA = [[0, 0], [-0.6, 0.35], [-0.65, -0.35], [-1.25, 0.65], [-1.3, -0.1], [-1.35, -0.7]] as const;

export type VistaFauna = { izquierda: number; derecha: number };

export class Fauna {
  private animaciones: Animacion[] = [];
  private escenario = "puerto";

  constructor(private readonly reducido: () => boolean) {}

  reiniciar(escenario: string): void {
    this.animaciones = [];
    this.escenario = escenario;
  }

  /** Lo que se ve cuando a un bicho le pasa algo. `plataforma`: dónde está la base móvil. */
  anotar(evento: Evento, ahora: number, plataforma: number, altura: number): void {
    if (evento.tipo === "bicho" && (evento.que === "aplastado" || evento.que === "huye" || evento.que === "golpe")) {
      const tipo = evento.que === "aplastado" ? "mareado" : "huye";
      this.animaciones.push({ tipo, desde: ahora, x: evento.x + plataforma, y: evento.y, lado: evento.x < 0 ? -1 : 1, especie: especieDe(this.escenario, evento.bicho), escala: ESCALA[evento.bicho] });
    } else if (evento.tipo === "bandada" && evento.que !== "avisa") {
      this.animaciones.push({ tipo: evento.que === "empuja" ? "cruza" : "espantada", desde: ahora, x: 0, y: altura, lado: evento.lado, especie: especieDe(this.escenario, "bandada"), escala: 0.72 });
    }
  }

  /** Con el contexto en metros del mundo, encima de la torre. */
  dibujar(c: C, estado: EstadoPartida, ahora: number, vista: VistaFauna): void {
    const quieto = this.reducido();
    const t = quieto ? 0 : ahora / 1000;
    for (const o of estado.objetos ?? []) if (!o.recogido) paquete(c, t, o.x + estado.plataforma, o.y, 1.3);
    if (estado.bicho) this.posado(c, t, estado.bicho, estado.plataforma, quieto);
    if (estado.bandada) this.acecha(c, t, estado.bandada, estado.altura, vista);
    this.animaciones = this.animaciones.filter((a) => ahora - a.desde < DURA_MS[a.tipo]);
    for (const a of this.animaciones) this.animar(c, a, (ahora - a.desde) / 1000, quieto, vista);
  }

  private posado(c: C, t: number, { tipo, x, y, lado, pasos, picadas, vidas }: BichoVisible, plataforma: number, quieto: boolean): void {
    const especie = especieDe(this.escenario, tipo);
    const escala = ESCALA[tipo];
    const u = quieto ? 1 : paso(pasos / LLEGA_PASOS, 0, 1);
    const llega = u < 1;
    // Viene volando de un lado, algo por encima, y baja a posarse.
    const px = x + plataforma - lado * (1 - u) * 4.5;
    const py = y + (1 - u) * 1.8 + Math.sin(u * Math.PI) * 0.5;
    // Pica a ratos: tres golpes y descansa.
    const ciclo = t % 1.3;
    const pica = !llega && tipo !== "despistada" && ciclo < 0.6 ? Math.abs(Math.sin((ciclo / 0.6) * Math.PI * 3)) : 0;
    ave(c, t, especie, { x: px, y: py, escala, mira: lado, posado: !llega, cara: tipo === "despistada" ? "tonta" : "seria", pica, corona: tipo === "jefe", giro: tipo === "despistada" && !llega ? Math.sin(t * 1.7) * 0.07 : 0 });
    if (llega) return;
    if (tipo === "jefe") {
      for (let i = 0; i < vidas; i++) corazon(c, px + (i - (vidas - 1) / 2) * 0.32, py + 1.8);
    }
    if (picadas > 0) aviso(c, px + lado * 0.05, py + (tipo === "jefe" ? 2.2 : 1.2), t);
  }

  /** La bandada anunciada espera a un lado de la vista, sobre la altura de la torre. */
  private acecha(c: C, t: number, lado: number, altura: number, { izquierda, derecha }: VistaFauna): void {
    const x = lado > 0 ? izquierda + 1 : derecha - 1;
    const especie = especieDe(this.escenario, "bandada");
    for (const [i, [dx, dy]] of BANDADA.slice(0, 4).entries()) {
      ave(c, t + i * 0.17, especie, { x: x + lado * (dx * 0.6 + 0.2), y: altura + 1.5 + dy * 0.9 + Math.sin(t * 3 + i) * 0.08, escala: 0.62, mira: lado });
    }
    aviso(c, x + lado * 0.25, altura + 2.6, t);
  }

  private animar(c: C, { tipo, x, y, lado, especie, escala }: Animacion, s: number, quieto: boolean, { izquierda, derecha }: VistaFauna): void {
    if (tipo === "mareado") {
      if (quieto) {
        ave(c, 0, especie, { x: x + lado * 1.2, y, escala, mira: lado, posado: true, cara: "mareada" });
        return;
      }
      // Chafado un momento, sale de lado y se va haciendo eses.
      const u = entre(s, 0.22, 2.2);
      const aplasta = s < 0.22 ? 1 : Math.max(0, 1 - (s - 0.22) * 5);
      const px = x + lado * (0.25 * entre(s, 0, 0.22) + 5.4 * u * u + 0.7 * u);
      const py = y + 0.1 + u * 1.4 + Math.sin(s * 7) * 0.22 * Math.min(1, u * 4);
      ave(c, s, especie, { x: px, y: py, escala, mira: lado, posado: s < 0.22, cara: "mareada", aplasta, giro: Math.sin(s * 5) * 0.45 * Math.min(1, u * 3) });
      if (aplasta < 0.5) estrellitas(c, s, px + lado * 0.15 * escala, py + 0.75 * escala, 0.3 * escala);
      return;
    }
    if (tipo === "huye") {
      if (quieto) return;
      const u = entre(s, 0, 0.9);
      ave(c, s, especie, { x: x + lado * 5.5 * u * u, y: y + 0.2 + 3 * u, escala, mira: lado, cara: "susto", giro: 0.35 });
      return;
    }
    if (quieto) return;
    const largo = derecha - izquierda + 3;
    for (const [i, [dx, dy]] of BANDADA.entries()) {
      if (tipo === "cruza") {
        const u = entre(s, 0, 1.3);
        const px = (lado > 0 ? izquierda - 0.4 : derecha + 0.4) + lado * (u * largo + dx);
        ave(c, s + i * 0.13, especie, { x: px, y: y + 0.1 + dy * 0.7, escala, mira: lado, cara: "seria" });
      } else {
        // Asustados, cada uno por donde puede.
        const u = entre(s, 0, 1.1);
        const px = (lado > 0 ? izquierda + 1 : derecha - 1) - lado * u * (2 + (i % 3));
        ave(c, s + i * 0.13, especie, { x: px + dx * lado * 0.6, y: y + 0.4 + dy + u * (2 + (i % 2) * 2), escala, mira: -lado, cara: "susto", giro: 0.3 });
      }
    }
  }
}

function corazon(c: C, x: number, y: number): void {
  c.beginPath();
  c.moveTo(x, y - 0.12);
  c.bezierCurveTo(x - 0.26, y + 0.04, x - 0.1, y + 0.18, x, y + 0.07);
  c.bezierCurveTo(x + 0.1, y + 0.18, x + 0.26, y + 0.04, x, y - 0.12);
  c.closePath();
  c.fillStyle = COLORES.rosa;
  c.fill();
  linea(c, 0.028);
}
