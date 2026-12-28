// Mide la regla de la semana (sexta versión, 5.1) en 30 semanas de cada regla:
// la mediana de puntos por perfil, la parte de las semanas en que llega a la
// meta al primer intento y las metas propuestas junto a las del juego. Sale con
// código 1 si no coinciden. Juega en dos hilos (`reparto.ts`).
// Uso: npm run medir:semana [-- <semanas por regla>]
import { METAS_SEMANA, REGLAS_SEMANA } from "../src/logica/semana.ts";
import { mediana, PERFILES } from "./duracion.ts";
import { jugarRepartido } from "./reparto.ts";
import { deRegla, parteConMeta, proponerMetas, tareasSemana } from "./semana.ts";

const inicio = performance.now();
const tareas = tareasSemana(Number(process.argv[2] ?? 30));
const medidas = await jugarRepartido(tareas);
const jugadas = tareas.map(({ semana, perfil }, i) => ({ semana, perfil, puntos: medidas[i]!.puntos, segundos: medidas[i]!.segundos }));
for (const regla of REGLAS_SEMANA) {
  const porPerfil = PERFILES.map(({ nombre }) => {
    const suyas = deRegla(jugadas, regla, nombre);
    return [nombre, { puntos: mediana(suyas.map((j) => j.puntos)), segundos: Math.round(mediana(suyas.map((j) => j.segundos))), llega: `${Math.round(100 * parteConMeta(jugadas, regla, nombre))} %` }];
  });
  console.log(JSON.stringify({ regla, meta: METAS_SEMANA[regla], ...Object.fromEntries(porPerfil) }));
}
const propuestas = proponerMetas(jugadas);
const distintas = JSON.stringify(propuestas) !== JSON.stringify(METAS_SEMANA);
console.log(JSON.stringify({ propuestas, distintas, tiempoS: Math.round((performance.now() - inicio) / 1000) }));
if (distintas) process.exitCode = 1;
