// Mide las ventajas de temas y lugares (`ventajas.ts`) con el jugador medio.
// Escribe una línea por combinación en la libre (puntos medianos y monedas al
// día, frente a no llevar ninguna) y otra por cada juego de ventajas en los
// niveles; los niveles que bajan se repasan con más intentos. Al final, los
// fallos. Sale con código 1 si hay alguno.
// Uso: npm run medir:ventajas [-- --hilos=3] [--solo=libre|niveles] [--equipo=neon+|+glaciar]
import { nivelPorNumero, NIVELES, opcionesDeNivel, type Nivel } from "../src/logica/niveles.ts";
import { mediana, PERFILES } from "./duracion.ts";
import { conEquipo, conExtra, jugadasDe, MINUTOS_AL_DIA, simular, type Equipo } from "./economia.ts";
import { HILOS, jugarRepartido, type Tarea } from "./reparto.ts";
import { bajaDemasiado, COMBINACIONES, combinacionesDeJuego, INTENTOS, INTENTOS_REPASO, nivelesQueBajan, nombreEquipo, PARTIDAS, PARTIDAS_REPASO, SIN_VENTAJAS, subida, SUBIDA_MAX } from "./ventajas.ts";

const opcion = (nombre: string) => process.argv.find((a) => a.startsWith(`--${nombre}=`))?.slice(nombre.length + 3);
const hilos = Number(opcion("hilos") ?? HILOS);
const solo = opcion("solo");
const pedido = opcion("equipo");
const elegidas = (equipos: readonly Equipo[]) => equipos.filter((e) => !pedido || nombreEquipo(e).includes(pedido));
/** Días de juego de la economía: los de la v5, de sobra para una media. */
const DIAS_MEDIA = 45;

const medio = PERFILES.find((p) => p.nombre === "medio")!;
const inicio = performance.now();
const fallos: string[] = [];
const porCiento = (parte: number) => Math.round(parte * 1000) / 10;

if (solo !== "niveles") {
  const equipos = [SIN_VENTAJAS, ...elegidas(COMBINACIONES)];
  const jugadas = await jugarRepartido(
    equipos.flatMap((equipo) => Array.from({ length: PARTIDAS }, (_, i): Tarea => ({ semilla: `economia-${i + 1}`, perfil: medio.nombre, opciones: conEquipo({}, equipo) }))),
    hilos,
  );
  const cifras = equipos.map((equipo, i) => {
    const muestra = jugadas.slice(i * PARTIDAS, (i + 1) * PARTIDAS).map((m) => conExtra(m, equipo));
    const { monedasAlDia } = simular(muestra, MINUTOS_AL_DIA[medio.nombre]!, DIAS_MEDIA, { jugadas: jugadasDe(medio, equipo) });
    return { equipo: nombreEquipo(equipo), puntos: mediana(muestra.map((m) => m.puntos)), monedasAlDia };
  });
  const base = cifras[0]!;
  // Con `PARTIDAS` la mediana de los puntos baila hasta un 30 %: lo que se pasa se repasa con muchas más.
  const repasados = new Map<string, number>();
  const medianaRepaso = async (equipo: Equipo): Promise<number> => {
    const ventajas = JSON.stringify(conEquipo({}, equipo));
    if (!repasados.has(ventajas)) {
      const tareas = Array.from({ length: PARTIDAS_REPASO }, (_, i): Tarea => ({ semilla: `repaso-${i + 1}`, perfil: medio.nombre, opciones: conEquipo({}, equipo) }));
      repasados.set(ventajas, mediana((await jugarRepartido(tareas, hilos)).map((m) => m.puntos)));
    }
    return repasados.get(ventajas)!;
  };
  for (const [i, { equipo, puntos, monedasAlDia }] of cifras.entries()) {
    const suben = { puntos: subida(puntos, base.puntos), monedas: subida(monedasAlDia, base.monedasAlDia) };
    console.log(JSON.stringify({ equipo, puntos, puntosPct: porCiento(suben.puntos), monedasAlDia, monedasPct: porCiento(suben.monedas) }));
    if (suben.puntos > SUBIDA_MAX) {
      suben.puntos = subida(await medianaRepaso(equipos[i]!), await medianaRepaso(SIN_VENTAJAS));
      console.log(JSON.stringify({ repaso: equipo, puntosPct: porCiento(suben.puntos), partidas: PARTIDAS_REPASO }));
    }
    for (const [que, parte] of Object.entries(suben)) if (parte > SUBIDA_MAX) fallos.push(`${equipo}: ${que} +${porCiento(parte)} %`);
  }
}

/** Victorias del medio en cada nivel con cada equipo. */
async function victoriasDe(partidas: ReadonlyArray<{ nivel: Nivel; equipo: Equipo }>, intentos: number): Promise<number[]> {
  const jugadas = await jugarRepartido(
    partidas.flatMap(({ nivel, equipo }) => Array.from({ length: intentos }, (_, i): Tarea => ({ semilla: nivel.semilla, perfil: medio.nombre, opciones: conEquipo(opcionesDeNivel(nivel), equipo), intento: i + 1 }))),
    hilos,
  );
  return partidas.map((_, i) => jugadas.slice(i * intentos, (i + 1) * intentos).filter((m) => m.victoria).length);
}

if (solo !== "libre") {
  const equipos = [SIN_VENTAJAS, ...elegidas(combinacionesDeJuego())];
  const todas = await victoriasDe(equipos.flatMap((equipo) => NIVELES.map((nivel) => ({ nivel, equipo }))), INTENTOS);
  const victorias = equipos.map((_, i) => todas.slice(i * NIVELES.length, (i + 1) * NIVELES.length));
  const dudosos: Array<{ nivel: Nivel; equipo: Equipo }> = [];
  for (const [i, equipo] of equipos.entries()) {
    const bajan = nivelesQueBajan(victorias[0]!, victorias[i]!);
    console.log(JSON.stringify({ equipo: nombreEquipo(equipo), victorias: victorias[i]!.reduce((suma, n) => suma + n, 0), de: NIVELES.length * INTENTOS, bajan }));
    dudosos.push(...bajan.map(({ nivel }) => ({ nivel: nivelPorNumero(nivel)!, equipo })));
  }
  const base = await victoriasDe(dudosos.map(({ nivel }) => ({ nivel, equipo: SIN_VENTAJAS })), INTENTOS_REPASO);
  const con = await victoriasDe(dudosos, INTENTOS_REPASO);
  for (const [i, { nivel, equipo }] of dudosos.entries()) {
    console.log(JSON.stringify({ repaso: nombreEquipo(equipo), nivel: nivel.numero, de: base[i], a: con[i], intentos: INTENTOS_REPASO }));
    if (bajaDemasiado(base[i]!, con[i]!, INTENTOS_REPASO)) fallos.push(`${nombreEquipo(equipo)}: nivel ${nivel.numero}, de ${base[i]} a ${con[i]} victorias de ${INTENTOS_REPASO}`);
  }
}
console.log(JSON.stringify({ fallos, tiempoS: Number(((performance.now() - inicio) / 1000).toFixed(1)) }));
if (fallos.length > 0) process.exitCode = 1;
