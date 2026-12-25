// Mide el ritmo de la economía (C5) con los perfiles de B4. Objetivos: el
// novato compra su primer tema en 12 min de juego o menos; el medio tiene de 3
// a 6 temas el día 7 y el catálogo comprable completo entre los días 10 y 30;
// el experto no lo completa antes del día 7. Con la v3 (L3), dos planes más:
// «objetos» (el medio compra 1 objeto al día y el experto 2; el novato,
// ninguno) y «videos» (4 vídeos de monedas al día y 1 objeto con vídeo, que no
// da monedas). Objetivos: con objetos, el medio completa los temas entre los
// días 10 y 30; con vídeos, no antes del día 10; y la mediana de monedas por
// partida del medio da para un reloj.
// Desde la quinta versión (F1) juega también niveles, misiones y el reto
// experto, y dice qué cobran por los logros atrasados quienes ya jugaban. Sale
// con código 1 si el plan de temas no cumple algún objetivo.
// Uso: npm run medir:economia
import { objetoPorId } from "../src/logica/objetos.ts";
import { PERFILES } from "./duracion.ts";
import { DIAS, fallosEconomia, jugadasDe, logrosAtrasados, MINUTOS_AL_DIA, monedasMedianas, muestraDe, simular, TOPE_LOGROS, type Plan } from "./economia.ts";

const OBJETOS_AL_DIA: Record<string, number> = { novato: 0, medio: 1, experto: 2 };

const fallos: string[] = [];
for (const perfil of PERFILES) {
  const inicio = performance.now();
  const muestra = muestraDe(perfil);
  const jugadas = jugadasDe(perfil);
  const planes: Array<[string, Plan]> = [
    ["temas", {}],
    ["objetos", { objetosAlDia: OBJETOS_AL_DIA[perfil.nombre]! }],
    ["videos", { videosAlDia: 4 }],
  ];
  for (const [plan, opciones] of planes) {
    const { final: _final, ...ritmo } = simular(muestra, MINUTOS_AL_DIA[perfil.nombre]!, DIAS, { ...opciones, jugadas });
    if (plan === "temas") fallos.push(...fallosEconomia(perfil.nombre, ritmo).map((f) => `${perfil.nombre}: ${f}`));
    console.log(JSON.stringify({ perfil: perfil.nombre, plan, minutosAlDia: MINUTOS_AL_DIA[perfil.nombre], dias: DIAS, ...ritmo }));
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
