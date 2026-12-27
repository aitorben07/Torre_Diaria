// Reparte las partidas de una medida entre dos hilos de Node (quinta versión,
// E): cada una depende solo de su semilla, así que da igual en qué hilo y en
// qué orden se jueguen. Dos como mucho, para no cargar el equipo. Los
// resultados salen en el orden de las tareas, con las mismas cifras que de una
// en una.
import { isMainThread, parentPort, Worker } from "node:worker_threads";
import type { OpcionesPartida } from "../src/logica/simulacion.ts";
import { jugarConPerfil, PERFILES, type Medida } from "./duracion.ts";

export const HILOS = 2;

/** Una partida de `jugarConPerfil`, con el nombre del perfil. */
export type Tarea = { semilla: string; perfil: string; opciones: OpcionesPartida; intento?: number; hastaPiezas?: number };

function jugarTarea({ semilla, perfil, opciones, intento, hastaPiezas }: Tarea): Medida {
  return jugarConPerfil(semilla, PERFILES.find((p) => p.nombre === perfil)!, opciones, intento, hastaPiezas);
}

/** Juega todas las tareas en `hilos` hilos: cada uno pide la siguiente al acabar la suya. */
export async function jugarRepartido(tareas: readonly Tarea[], hilos: number = HILOS): Promise<Medida[]> {
  const medidas = new Array<Medida>(tareas.length);
  let siguiente = 0;
  await Promise.all(
    Array.from({ length: Math.min(hilos, tareas.length) }, async () => {
      const hilo = new Worker(new URL(import.meta.url));
      try {
        while (siguiente < tareas.length) {
          const i = siguiente++;
          medidas[i] = await new Promise<Medida>((listo, falla) => {
            hilo.once("error", falla);
            hilo.once("message", (medida: Medida) => {
              hilo.off("error", falla);
              listo(medida);
            });
            hilo.postMessage(tareas[i]);
          });
        }
      } finally {
        await hilo.terminate();
      }
    }),
  );
  return medidas;
}

// Dentro de un hilo de `jugarRepartido`: juega lo que le llega y lo devuelve.
if (!isMainThread) parentPort?.on("message", (tarea: Tarea) => parentPort!.postMessage(jugarTarea(tarea)));
