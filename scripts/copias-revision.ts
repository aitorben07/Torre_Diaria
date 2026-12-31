// Copias de guardado para revisar el juego sin jugar niveles: cada una deja el
// progreso justo antes de un momento (la apertura de un mundo, el final…). Se
// cargan en Ajustes, «Recuperar copia», mejor en una ventana de incógnito para
// no perder el progreso propio. Uso: `node scripts/copias-revision.ts <carpeta>`.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { textoCopia } from "../src/logica/copia.ts";
import { PERDIDAS } from "../src/logica/perdidas.ts";
import { progresoVacio } from "../src/logica/progreso.ts";
import { fechaUTC, numeroDia } from "../src/logica/semilla.ts";

const MUNDOS = ["ciudad", "nubes", "glaciar"];
const TODAS = ["puerto", ...MUNDOS, "final"];
const VISTOS = ["tutorial", "objeto-reloj", "objeto-cemento", "objeto-corazon", "seccion-retos", "seccion-niveles", "seccion-tienda", "viento", "plataforma", "hielo", "guardar", "misiones", "experto"];

/** Nombre, niveles pasados con 3 estrellas, mundos ya abiertos, escenas ya vistas y si las cajas están rescatadas. */
const COPIAS: ReadonlyArray<[string, number, string[], string[], boolean]> = [
  ["1-se-abre-la-ciudad", 10, [], TODAS.slice(0, 1), false],
  ["2-se-abren-las-nubes", 25, MUNDOS.slice(0, 1), TODAS.slice(0, 2), false],
  ["3-se-abre-el-glaciar", 40, MUNDOS.slice(0, 2), TODAS.slice(0, 3), false],
  ["4-el-final", 55, MUNDOS, TODAS.slice(0, 4), false],
  ["5-todo-abierto", 55, MUNDOS, TODAS, false],
  ["6-todo-abierto-y-cajas-rescatadas", 55, MUNDOS, TODAS, true],
];

const carpeta = process.argv[2];
if (!carpeta) throw new Error("Falta la carpeta: node scripts/copias-revision.ts <carpeta>");
mkdirSync(carpeta, { recursive: true });
for (const [nombre, niveles, mundos, escenas, rescatadas] of COPIAS) {
  const p = progresoVacio();
  p.monedas = 50_000;
  p.niveles = Object.fromEntries(Array.from({ length: niveles }, (_, i) => [i + 1, 3]));
  p.ajustes.tutorialVisto = true;
  p.vistos = VISTOS;
  p.v6.mundos = mundos;
  p.v7 = { escenas, rescatadas: rescatadas ? PERDIDAS.map((c) => c.id) : [], avisos: [] };
  writeFileSync(join(carpeta, `${nombre}.json`), textoCopia(p, numeroDia(fechaUTC(new Date()))));
}
