// Propone niveles para la Ciudad, las Nubes (C2) y el Glaciar (sexta versión). Cada nivel tiene un plano
// escrito a mano: qué se pide, con qué mecánica, qué dificultad debe tener y,
// a veces, un rasgo de sus piezas (muchas columnas, tablones o especiales). El
// script prueba semillas y valores de ese plano con los tres perfiles, descarta
// pronto lo que no llega y escribe cada candidato válido, con sus umbrales y
// sus medidas, en cuanto sale. Los elegidos se copian a mano a `niveles.ts`.
// Uso: node scripts/generar-niveles.ts --mundo=ciudad|nubes|glaciar
//        [--niveles=14,15] [--validos=4] [--segundos=150] [--salida=ruta]
import { appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { especialDe } from "../src/logica/especiales.ts";
import { FRICCION_HIELO } from "../src/logica/hielo.ts";
import { estrellasPorDe, mundoDe, opcionesDeNivel, type Nivel } from "../src/logica/niveles.ts";
import { Secuencia, type FormasSecuencia } from "../src/logica/piezas.ts";
import { crearGenerador } from "../src/logica/semilla.ts";
import type { Objetivo, OpcionPlataforma } from "../src/logica/simulacion.ts";
import { jugarConPerfil, PERFILES, type Medida } from "./duracion.ts";
import { dificultadDe, fallosDeNivel, INTENTOS_NUEVOS, resumir, umbrales, type Dificultad, type MedidaNivel } from "./niveles.ts";

/** Lo que distingue las primeras `VENTANA` piezas de una semilla. */
type Rasgo = "columnas" | "tablones" | "especiales" | "doradas";
const VENTANA = 20;

type Plano = {
  numero: number;
  dificultad: Dificultad;
  vidas: number[];
  velocidad: number[];
  formas?: FormasSecuencia;
  objetivos: Objetivo[];
  /** En «N m con como mucho M piezas»: piezas de más sobre las que necesita el experto en esa semilla. */
  margen?: number[];
  rasgo?: Rasgo;
  viento?: number;
  plataforma?: OpcionPlataforma;
  /** Una de cada tantas piezas es de hielo. */
  hielo?: number;
};

const piezas = (...n: number[]): Objetivo[] => n.map((v) => ({ tipo: "piezas", piezas: v }));
const altura = (...n: number[]): Objetivo[] => n.map((v) => ({ tipo: "altura", metros: v }));
const perfectos = (...n: number[]): Objetivo[] => n.map((v) => ({ tipo: "perfectos", perfectos: v }));
const combo = (...n: number[]): Objetivo[] => n.map((v) => ({ tipo: "combo", combo: v }));
const puntos = (...n: number[]): Objetivo[] => n.map((v) => ({ tipo: "puntos", puntos: v }));
/** El tope de piezas depende de lo altas que sean las de la semilla: lo pone `candidato` con el `margen` del plano. */
const alturaEn = (...n: number[]): Objetivo[] => n.map((v) => ({ tipo: "alturaConPiezas", metros: v, piezas: 0 }));

// Las tres plataformas de C3. Van y vienen en 8 s, igual que la pieza a 1,3
// m/s: ahí la pieza y la plataforma se cruzan siempre en el mismo sitio, así
// que ningún nivel de las Nubes empieza a menos de 1,4.
const P04 = { amplitud: 0.4, velocidad: 0.2 };
const P06 = { amplitud: 0.6, velocidad: 0.3 };
const P08 = { amplitud: 0.8, velocidad: 0.4 };

const PLANOS: Plano[] = [
  // Ciudad: viento flojo para aprender, y dos subidas con un nivel tranquilo después de cada una.
  { numero: 11, dificultad: "facil", vidas: [3], velocidad: [1.2, 1.3], formas: "faciles", objetivos: piezas(10, 12), viento: 0.25 },
  { numero: 12, dificultad: "facil", vidas: [3], velocidad: [1.2, 1.3], objetivos: altura(6, 7), viento: 0.25 },
  { numero: 13, dificultad: "facil", vidas: [3], velocidad: [1.2, 1.3], objetivos: perfectos(7, 8), viento: 0.25 },
  { numero: 14, dificultad: "facil", vidas: [3], velocidad: [1.0, 1.1], formas: "faciles", objetivos: combo(6, 7), viento: 0.4 },
  { numero: 15, dificultad: "medio", vidas: [2, 3], velocidad: [1.4, 1.5, 1.6], objetivos: alturaEn(9, 10), margen: [1, 2, 3], viento: 0.4 },
  { numero: 16, dificultad: "facil", vidas: [3], velocidad: [1.2, 1.3], objetivos: puntos(600, 700), rasgo: "doradas", viento: 0.4 },
  { numero: 17, dificultad: "medio", vidas: [1], velocidad: [1.4, 1.5, 1.6], objetivos: piezas(14, 16, 18), viento: 0.4 },
  { numero: 18, dificultad: "medio", vidas: [2], velocidad: [1.7, 1.8], objetivos: perfectos(16, 18, 20), rasgo: "columnas", viento: 0.4 },
  { numero: 19, dificultad: "dificil", vidas: [2, 3], velocidad: [1.6, 1.7, 1.8], objetivos: alturaEn(8, 9), margen: [1, 2], rasgo: "tablones", viento: 0.4 },
  { numero: 20, dificultad: "facil", vidas: [3], velocidad: [1.1, 1.2], objetivos: altura(8, 9), rasgo: "especiales", viento: 0.55 },
  { numero: 21, dificultad: "medio", vidas: [2, 3], velocidad: [1.2, 1.3], objetivos: combo(8, 9), viento: 0.55 },
  { numero: 22, dificultad: "dificil", vidas: [1], velocidad: [1.8, 2.0, 2.2], objetivos: piezas(16, 18, 20), viento: 0.55 },
  { numero: 23, dificultad: "medio", vidas: [2], velocidad: [1.6, 1.8], objetivos: puntos(1000, 1200, 1400), rasgo: "doradas", viento: 0.55 },
  { numero: 24, dificultad: "medio", vidas: [3], velocidad: [1.2, 1.3], objetivos: alturaEn(11, 12), margen: [5, 8, 11], rasgo: "columnas", viento: 0.55 },
  { numero: 25, dificultad: "dificil", vidas: [3], velocidad: [1.1, 1.2], objetivos: altura(15, 16), rasgo: "columnas", viento: 0.55 },
  // Nubes: la plataforma va cada vez más lejos; en 33, 36, 38 y 40, además, viento.
  { numero: 26, dificultad: "facil", vidas: [3], velocidad: [1.4], formas: "faciles", objetivos: altura(6, 7), plataforma: P04 },
  { numero: 27, dificultad: "facil", vidas: [3], velocidad: [1.4], objetivos: piezas(12, 14), plataforma: P04 },
  { numero: 28, dificultad: "facil", vidas: [3], velocidad: [1.4, 1.5], objetivos: perfectos(9, 10), rasgo: "tablones", plataforma: P04 },
  { numero: 29, dificultad: "medio", vidas: [2, 3], velocidad: [1.5, 1.6, 1.7], objetivos: alturaEn(10, 11), margen: [1, 2, 3], rasgo: "especiales", plataforma: P06 },
  { numero: 30, dificultad: "medio", vidas: [2], velocidad: [1.6, 1.8, 2.0], objetivos: puntos(1000, 1200), plataforma: P06 },
  { numero: 31, dificultad: "dificil", vidas: [1], velocidad: [1.8, 2.0, 2.2], objetivos: piezas(18, 20, 22), rasgo: "columnas", plataforma: P06 },
  { numero: 32, dificultad: "facil", vidas: [3], velocidad: [1.4], objetivos: combo(9, 10), plataforma: P06 },
  { numero: 33, dificultad: "medio", vidas: [2], velocidad: [1.6, 1.8], objetivos: altura(12, 13, 14), plataforma: P06, viento: 0.25 },
  { numero: 34, dificultad: "dificil", vidas: [2, 3], velocidad: [1.5, 1.6, 1.7], objetivos: alturaEn(12, 13), margen: [2, 4, 6], plataforma: P06 },
  { numero: 35, dificultad: "medio", vidas: [1, 2], velocidad: [1.7, 1.9], objetivos: perfectos(18, 20, 22), rasgo: "especiales", plataforma: P08 },
  { numero: 36, dificultad: "medio", vidas: [2, 3], velocidad: [1.6, 1.8], formas: "faciles", objetivos: combo(10, 12, 14), plataforma: P08, viento: 0.25 },
  { numero: 37, dificultad: "medio", vidas: [1, 2], velocidad: [1.6, 1.8, 2.0], objetivos: puntos(1300, 1500), rasgo: "doradas", plataforma: P08 },
  { numero: 38, dificultad: "dificil", vidas: [1], velocidad: [1.6, 1.8, 2.0], objetivos: piezas(18, 20, 22), plataforma: P08, viento: 0.4 },
  { numero: 39, dificultad: "medio", vidas: [3], velocidad: [1.4, 1.5], objetivos: alturaEn(13, 14), margen: [4, 7, 10], rasgo: "columnas", plataforma: P08 },
  { numero: 40, dificultad: "dificil", vidas: [2, 3], velocidad: [1.4, 1.5], objetivos: altura(16, 18), rasgo: "columnas", plataforma: P08, viento: 0.4 },
  // Glaciar: 41 a 43 enseñan el hielo; 46 y 50, de respiro tras las subidas; el jefe lo junta todo.
  { numero: 41, dificultad: "facil", vidas: [3], velocidad: [1.2, 1.3], formas: "faciles", objetivos: altura(7, 8), hielo: 4 },
  { numero: 42, dificultad: "facil", vidas: [3], velocidad: [1.2, 1.3], objetivos: piezas(12, 14), hielo: 4 },
  { numero: 43, dificultad: "facil", vidas: [3], velocidad: [1.2, 1.3], objetivos: perfectos(9, 10), hielo: 4 },
  { numero: 44, dificultad: "medio", vidas: [2, 3], velocidad: [1.6, 1.7, 1.8], objetivos: alturaEn(10, 11), margen: [1, 2, 3], hielo: 3 },
  { numero: 45, dificultad: "medio", vidas: [2], velocidad: [1.6, 1.7, 1.8], objetivos: puntos(1000, 1200), rasgo: "doradas", hielo: 3 },
  { numero: 46, dificultad: "facil", vidas: [3], velocidad: [1.2, 1.3], objetivos: combo(9, 10), rasgo: "tablones", hielo: 3 },
  { numero: 47, dificultad: "dificil", vidas: [1, 2], velocidad: [1.5, 1.6, 1.7], objetivos: piezas(18, 20), hielo: 3, viento: 0.4 },
  { numero: 48, dificultad: "medio", vidas: [2], velocidad: [1.6, 1.7, 1.8], objetivos: perfectos(18, 20), rasgo: "columnas", hielo: 3 },
  { numero: 49, dificultad: "dificil", vidas: [2, 3], velocidad: [1.6, 1.7, 1.8], objetivos: alturaEn(11, 12), margen: [2, 4], hielo: 3, plataforma: P06 },
  { numero: 50, dificultad: "medio", vidas: [3], velocidad: [1.4, 1.5], objetivos: altura(9, 10, 11), rasgo: "especiales", hielo: 2 },
  { numero: 51, dificultad: "medio", vidas: [3], velocidad: [1.3, 1.4, 1.5], objetivos: combo(10, 12), hielo: 2, viento: 0.25 },
  { numero: 52, dificultad: "medio", vidas: [2, 3], velocidad: [1.5, 1.6], objetivos: puntos(1200, 1400), rasgo: "doradas", hielo: 2 },
  { numero: 53, dificultad: "dificil", vidas: [1, 2], velocidad: [1.5, 1.6, 1.7], objetivos: piezas(18, 20), hielo: 2, plataforma: P06 },
  { numero: 54, dificultad: "medio", vidas: [3], velocidad: [1.3, 1.4, 1.5], objetivos: alturaEn(12, 13), margen: [4, 7, 10], rasgo: "columnas", hielo: 2, viento: 0.4 },
  { numero: 55, dificultad: "dificil", vidas: [3], velocidad: [1.4, 1.5], objetivos: altura(16), rasgo: "columnas", hielo: 2, viento: 0.25, plataforma: P06 },
];

const perfil = (nombre: string) => PERFILES.find((p) => p.nombre === nombre)!;

function tieneRasgo(semilla: string, formas: FormasSecuencia, rasgo: Rasgo): boolean {
  const secuencia = new Secuencia(semilla, { formas });
  let cuenta = 0;
  for (let i = 0; i < VENTANA; i++) {
    const { forma } = secuencia.pieza(i);
    if (rasgo === "columnas") cuenta += Number(forma === "columna" || forma === "triangulo");
    else if (rasgo === "tablones") cuenta += Number(forma === "tablon");
    else if (rasgo === "especiales") cuenta += Number(especialDe(semilla, i) !== null);
    else cuenta += Number(especialDe(semilla, i) === "dorada");
  }
  return cuenta >= { columnas: 7, tablones: 9, especiales: 4, doradas: 3 }[rasgo];
}

/** Candidato número `k` del plano, o `null` si sus piezas no tienen el rasgo. */
function candidato(plano: Plano, k: number): Nivel | null {
  const semilla = `nivel-${plano.numero}-${k}`;
  const formas = plano.formas ?? "todas";
  if (plano.rasgo && !tieneRasgo(semilla, formas, plano.rasgo)) return null;
  const azar = crearGenerador(`generar|${semilla}`);
  const uno = <T>(lista: readonly T[]): T => lista[Math.floor(azar() * lista.length)]!;
  const mundo = mundoDe(plano.numero);
  const nivel: Nivel = {
    numero: plano.numero,
    mundo: mundo.id,
    semilla,
    vidas: uno(plano.vidas),
    velocidad: uno(plano.velocidad),
    formas,
    objetivo: uno(plano.objetivos),
    ...(plano.viento ? { viento: { fuerza: plano.viento } } : {}),
    ...(plano.plataforma ? { plataforma: plano.plataforma } : {}),
    ...(plano.hielo ? { hielo: { cada: plano.hielo, friccion: FRICCION_HIELO } } : {}),
    estrellasPor: "puntos",
    p1: 0,
    p2: 0,
    p3: 0,
    jefe: plano.numero === mundo.hasta,
  };
  nivel.estrellasPor = estrellasPorDe(nivel.objetivo);
  if (nivel.objetivo.tipo === "alturaConPiezas" && plano.margen) {
    const { metros } = nivel.objetivo;
    const sinTope = jugarConPerfil(semilla, perfil("experto"), { ...opcionesDeNivel(nivel), objetivo: { tipo: "altura", metros } });
    if (!sinTope.victoria) return null;
    nivel.objetivo = { tipo: "alturaConPiezas", metros, piezas: sinTope.piezas + uno(plano.margen) };
  }
  return nivel;
}

/** Juega los intentos del medio de uno en uno y para en cuanto la dificultad pedida ya no es posible o queda muy lejos. */
function medirMedio(nivel: Nivel, dificultad: Dificultad): MedidaNivel | null {
  const [min, max] = { facil: [0.9, 1], medio: [0.6, 0.89], dificil: [0.4, 0.59] }[dificultad] as [number, number];
  const medidas: Medida[] = [];
  let ganadas = 0;
  for (let i = 1; i <= INTENTOS_NUEVOS; i++) {
    const medida = jugarConPerfil(nivel.semilla, perfil("medio"), opcionesDeNivel(nivel), i);
    medidas.push(medida);
    ganadas += Number(medida.victoria);
    const quedan = INTENTOS_NUEVOS - i;
    if ((ganadas + quedan) / INTENTOS_NUEVOS < min || ganadas / INTENTOS_NUEVOS > max) return null;
    if (i >= 6 && (ganadas / i > max + 0.2 || ganadas / i < min - 0.2)) return null;
    // Seis victorias seguidas: casi seguro que es fácil.
    if (i === 6 && ganadas === 6 && dificultad === "medio") return null;
  }
  const medio = resumir(nivel, perfil("medio"), medidas);
  return dificultadDe(medio) === dificultad ? medio : null;
}

function medir(nivel: Nivel, nombre: string): MedidaNivel {
  return resumir(nivel, perfil(nombre), Array.from({ length: INTENTOS_NUEVOS }, (_, i) => jugarConPerfil(nivel.semilla, perfil(nombre), opcionesDeNivel(nivel), i + 1)));
}

const argumento = (nombre: string) => process.argv.find((a) => a.startsWith(`--${nombre}=`))?.split("=")[1];
const mundo = argumento("mundo");
if (mundo !== "ciudad" && mundo !== "nubes" && mundo !== "glaciar") throw new Error("Uso: node scripts/generar-niveles.ts --mundo=ciudad|nubes|glaciar");
const soloNiveles = argumento("niveles")?.split(",").map(Number);
const validosPedidos = Number(argumento("validos") ?? 4);
const segundosPorNivel = Number(argumento("segundos") ?? 150);
const salida = argumento("salida") ?? join(tmpdir(), `torre-diaria-niveles-${mundo}.jsonl`);
console.log(`Válidos en ${salida}`);

for (const plano of PLANOS) {
  if (mundoDe(plano.numero).id !== mundo || (soloNiveles && !soloNiveles.includes(plano.numero))) continue;
  const inicio = performance.now();
  let validos = 0;
  let probados = 0;
  const descartes: Record<string, number> = {};
  for (let k = 1; validos < validosPedidos && performance.now() - inicio < segundosPorNivel * 1000; k++) {
    const base = candidato(plano, k);
    if (!base) continue;
    probados++;
    const medio = medirMedio(base, plano.dificultad);
    if (!medio) {
      descartes.dificultad = (descartes.dificultad ?? 0) + 1;
      continue;
    }
    const experto = medir(base, "experto");
    const estrellas = umbrales(base, medio, experto);
    if (!estrellas) {
      descartes.umbrales = (descartes.umbrales ?? 0) + 1;
      continue;
    }
    const nivel: Nivel = { ...base, ...estrellas };
    const novato = medir(nivel, "novato");
    const finales = { medio: resumir(nivel, perfil("medio"), medio.medidas), experto: resumir(nivel, perfil("experto"), experto.medidas) };
    const errores = fallosDeNivel(nivel, novato, finales.medio, finales.experto);
    if (errores.length > 0) {
      for (const e of errores) descartes[e.replace(/[\d./]+.*$/, "")] = (descartes[e.replace(/[\d./]+.*$/, "")] ?? 0) + 1;
      continue;
    }
    validos++;
    const cifras = (m: MedidaNivel) => ({ gana: m.ganadas, tres: m.tresEstrellas, puntos: m.puntosGanadas, s: m.segundosGanadas && Number(m.segundosGanadas.toFixed(1)) });
    appendFileSync(salida, `${JSON.stringify({ nivel, novato: cifras(novato), medio: cifras(finales.medio), experto: cifras(finales.experto) })}\n`);
  }
  console.log(JSON.stringify({ nivel: plano.numero, validos, probados, descartes, s: Math.round((performance.now() - inicio) / 1000) }));
}
