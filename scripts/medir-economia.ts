// Mide el ritmo de la economía (C5) con los perfiles de B4, a 120 días. Los
// objetivos son los de la sexta versión (`fallosEconomia`): el novato compra su
// primer artículo en 12 min de juego o menos; el medio tiene de 4 a 8 el día 7,
// los temas de la v5 entre los días 10 y 30 si solo compra temas y todo el
// álbum entre el 45 y el 90; el experto, todo, no antes del 21. Planes: «todo»,
// «temas», «objetos» (el medio compra 1 objeto al día y el experto 2; el
// novato, ninguno), «videos» (4 vídeos de monedas al día) e «invierno» (empieza
// a jugar el 1 de diciembre: el medio gana los 8 adornos en 10 a 30 días).
// Juega también niveles, misiones, el reto experto (F1) y la semana, con el Puerto puesto,
// que ya da sus monedas, y dice qué cobran por los logros atrasados quienes ya
// jugaban. Al final, si repetir partidas cortas sale a cuenta (J12). Sale con
// código 1 si no se cumple algo: hoy, eso último, que ya pasaba sin el Puerto.
// Uso: npm run medir:economia
import { objetoPorId } from "../src/logica/objetos.ts";
import { PERFILES } from "./duracion.ts";
import { conExtra, CORTES, DIAS, EQUIPO_INICIAL, fallosEconomia, fallosTemporada, jugadasDe, logrosAtrasados, MINUTOS_AL_DIA, monedasMedianas, monedasPorMinuto, MUESTRA, PARTIDAS_CORTAS, simular, tareasLibres, TOPE_LOGROS, type PartidaMuestra, type Plan, type Ritmo } from "./economia.ts";
import { jugarRepartido } from "./reparto.ts";

const OBJETOS_AL_DIA: Record<string, number> = { novato: 0, medio: 1, experto: 2 };

const fallos: string[] = [];
// Las libres, repartidas en hilos: las normales, que también son la muestra, y las cortas.
const TANDAS = [Infinity, ...CORTES];
const libres = (await jugarRepartido(PERFILES.flatMap((perfil) => TANDAS.flatMap((piezas) => tareasLibres(perfil, piezas))))).map((m) => conExtra(m, EQUIPO_INICIAL));
for (const [i, perfil] of PERFILES.entries()) {
  const tanda = (t: number) => libres.slice((i * TANDAS.length + t) * PARTIDAS_CORTAS, (i * TANDAS.length + t + 1) * PARTIDAS_CORTAS);
  const inicio = performance.now();
  const muestra = tanda(0).slice(0, MUESTRA);
  const jugadas = jugadasDe(perfil);
  const planes: Array<[string, Plan]> = [
    ["todo", {}],
    ["temas", { soloTemas: true }],
    ["objetos", { objetosAlDia: OBJETOS_AL_DIA[perfil.nombre]! }],
    ["videos", { videosAlDia: 4 }],
    ["invierno", { antes: 26 }],
  ];
  const ritmos = new Map<string, Omit<Ritmo, "final">>();
  for (const [plan, opciones] of planes) {
    const { final: _final, ...ritmo } = simular(muestra, MINUTOS_AL_DIA[perfil.nombre]!, DIAS, { ...opciones, jugadas });
    ritmos.set(plan, ritmo);
    console.log(JSON.stringify({ perfil: perfil.nombre, plan, minutosAlDia: MINUTOS_AL_DIA[perfil.nombre], dias: DIAS, ...ritmo }));
  }
  fallos.push(...fallosEconomia(perfil.nombre, ritmos.get("todo")!, ritmos.get("temas")!).map((f) => `${perfil.nombre}: ${f}`));
  fallos.push(...fallosTemporada(perfil.nombre, ritmos.get("invierno")!).map((f) => `${perfil.nombre}: ${f}`));
  const porMinuto = (partidas: readonly PartidaMuestra[]) => ({ conPuerto: monedasPorMinuto(partidas), sinPuerto: monedasPorMinuto(partidas, false) });
  const normal = porMinuto(tanda(0));
  const cortas = CORTES.map((piezas, t) => ({ piezas, ...porMinuto(tanda(t + 1)) }));
  console.log(JSON.stringify({ perfil: perfil.nombre, monedasPorMinuto: { normal, cortas } }));
  for (const { piezas, conPuerto, sinPuerto } of cortas) {
    if (conPuerto > normal.conPuerto) fallos.push(`${perfil.nombre}: perder adrede con ${piezas} piezas da ${conPuerto} monedas por minuto, más que jugar normal (${normal.conPuerto}); sin el Puerto, ${sinPuerto} y ${normal.sinPuerto}`);
  }
  console.log(JSON.stringify({ perfil: perfil.nombre, logrosAtrasados: Object.fromEntries([30, 100].map((dias) => [`${dias} días`, logrosAtrasados(muestra, MINUTOS_AL_DIA[perfil.nombre]!, dias)])), tope: TOPE_LOGROS }));
  const porPartida = monedasMedianas(muestra);
  console.log(
    JSON.stringify({
      perfil: perfil.nombre,
      monedasMedianasPorPartida: porPartida,
      precioReloj: objetoPorId("reloj").precio,
      relojConUnaPartida: porPartida >= objetoPorId("reloj").precio,
      tiempoS: Number(((performance.now() - inicio) / 1000).toFixed(1)),
    }),
  );
}
console.log(JSON.stringify({ fallos }));
if (fallos.length > 0) process.exitCode = 1;
