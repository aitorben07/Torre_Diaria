// Juega cada Caja perdida 100 veces por perfil y comprueba su dificultad: el
// jugador medio (con práctica) rescata del 15 al 35 % y el experto, el 70 % o
// más. Sale con código 1 si alguna no cumple. Tarda unos 40 s.
// Uso: npm run medir:perdidas
import { opcionesDePerdida, PERDIDAS, semillaPerdida } from "../src/logica/perdidas.ts";
import { mediana } from "./duracion.ts";
import { jugarRepartido, type Tarea } from "./reparto.ts";

const INTENTOS = 100;
const perfiles = ["novato", "medio", "experto"] as const;
const tareas = PERDIDAS.flatMap((caja) =>
  perfiles.flatMap((perfil) => Array.from({ length: INTENTOS }, (_, i): Tarea => ({ semilla: semillaPerdida(caja), perfil, opciones: opcionesDePerdida(caja), intento: i + 1 }))),
);
const medidas = await jugarRepartido(tareas);
for (const [n, caja] of PERDIDAS.entries()) {
  const de = perfiles.map((_, i) => medidas.slice((n * perfiles.length + i) * INTENTOS, (n * perfiles.length + i + 1) * INTENTOS));
  const [novato, medio, experto] = de.map((m) => m.filter((x) => x.victoria).length / INTENTOS) as [number, number, number];
  const bien = medio >= 0.15 && medio <= 0.35 && experto >= 0.7;
  console.log(JSON.stringify({ caja: caja.id, novato, medio, experto, segundos: Math.round(mediana(de[2]!.map((m) => m.segundos))), bien }));
  if (!bien) process.exitCode = 1;
}
