// Mide el reto experto (quinta versión, E3) en los días 1 a 30, 10 de cada
// mecánica, y propone los umbrales de sus medallas (`experto.ts`). Escribe la
// mediana de puntos y de duración por perfil y mecánica, el porcentaje de días
// con cada medalla y los umbrales propuestos junto a los del juego. Sale con
// código 1 si no coinciden o si algún perfil no llega a su medalla en la mitad
// de los días. Juega en dos hilos (`reparto.ts`).
// Uso: npm run medir:experto [-- <días>]
import { MECANICAS, umbralesExperto } from "../src/logica/experto.ts";
import { mediana, PERFILES } from "./duracion.ts";
import { deMecanica, diferenciaMaxima, fallosExperto, parteCon, proponer, tareasExperto, type JugadaExperto } from "./experto.ts";
import { jugarRepartido } from "./reparto.ts";

const DIAS = Number(process.argv[2] ?? 30);
const inicio = performance.now();
const tareas = tareasExperto(DIAS);
const medidas = await jugarRepartido(tareas);
const jugadas: JugadaExperto[] = tareas.map(({ dia, perfil }, i) => ({ dia, perfil, puntos: medidas[i]!.puntos, segundos: medidas[i]!.segundos }));
const redondear = (valor: number) => Number(valor.toFixed(1));

for (const { nombre } of PERFILES) {
  const suyas = jugadas.filter((j) => j.perfil === nombre);
  const resumen = (de: JugadaExperto[]) => ({ puntos: mediana(de.map((j) => j.puntos)), segundos: redondear(mediana(de.map((j) => j.segundos))) });
  console.log(
    JSON.stringify({
      perfil: nombre,
      dias: DIAS,
      medianas: { todas: resumen(suyas), ...Object.fromEntries(MECANICAS.map((m) => [m, resumen(deMecanica(suyas, m))])) },
      medallas: Object.fromEntries((["bronce", "plata", "oro"] as const).map((medalla) => [medalla, `${Math.round(100 * parteCon(jugadas, nombre, medalla))} %`])),
    }),
  );
}
const propuestos = proponer(jugadas);
// Los días 1, 2 y 3 llevan una mecánica cada uno.
const actuales = Object.fromEntries(MECANICAS.map((m, i) => [m, umbralesExperto(i + 1)]));
const distintos = JSON.stringify(propuestos) !== JSON.stringify(actuales);
const errores = fallosExperto(jugadas);
console.log(JSON.stringify({ diferenciaMaxima: Number(diferenciaMaxima(jugadas).toFixed(2)), propuestos, actuales, distintos, fallos: errores, tiempoS: redondear((performance.now() - inicio) / 1000) }));
if (distintos || errores.length > 0) process.exitCode = 1;
