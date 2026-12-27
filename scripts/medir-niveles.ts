// Juega cada nivel varias veces por perfil (E2; C2 en los mundos nuevos) y
// comprueba los requisitos de `niveles.ts`. Escribe una línea por nivel con lo
// medido y los umbrales de estrellas que propone (`umbrales`) junto a los de la
// tabla, y al final los fallos y el tiempo. Sale con código 1 si hay alguno o si la tabla no coincide
// con lo propuesto. Juega en dos hilos (`reparto.ts`): la Ciudad tarda
// unos 70 s y las Nubes, 80 (en un equipo de 2 núcleos).
// Uso: npm run medir:niveles [-- --mundo=puerto|ciudad|nubes|glaciar] [--hilos=3]
import { estrellasDe, MUNDOS, nivelesDe, opcionesDeNivel, type Nivel } from "../src/logica/niveles.ts";
import { mediana, PERFILES } from "./duracion.ts";
import { AYUDA_MAXIMA, dificultadDe, fallos, fallosDeAyuda, fallosDeMundo, INTENTOS_NUEVOS, intentosDe, medirPuertas, NIVEL_AYUDADO, resumir, umbrales, type MedidaNivel } from "./niveles.ts";
import { HILOS, jugarRepartido, type Tarea } from "./reparto.ts";

const pedido = process.argv.find((a) => a.startsWith("--mundo="))?.slice("--mundo=".length);
const hilos = Number(process.argv.find((a) => a.startsWith("--hilos="))?.slice("--hilos=".length) ?? HILOS);
const mundos = MUNDOS.filter((m) => !pedido || m.id === pedido);
if (mundos.length === 0) {
  console.error(`No existe el mundo «${pedido}».`);
  process.exit(1);
}

/** Las del medio en todos los mundos medidos, para las puertas. */
const delMedio: MedidaNivel[] = [];

/** Victorias con 0, 1, 2 y 3 estrellas. */
const cuentaEstrellas = (nivel: Nivel, { medidas }: MedidaNivel) => [0, 1, 2, 3].map((n) => medidas.filter((m) => m.victoria && estrellasDe(nivel, m) === n).length);

for (const { id: mundo } of mundos) {
  const inicio = performance.now();
  const medidas: MedidaNivel[] = [];
  let distintos = 0;
  // Las partidas del mundo entero, repartidas en dos hilos; después, cada nivel recoge las suyas.
  const tareas = nivelesDe(mundo).flatMap((nivel) =>
    PERFILES.flatMap((perfil) => Array.from({ length: intentosDe(nivel) }, (_, i): Tarea => ({ semilla: nivel.semilla, perfil: perfil.nombre, opciones: opcionesDeNivel(nivel), intento: i + 1 }))),
  );
  // El novato otra vez, con toda la ayuda por derrotas.
  const conAyuda = nivelesDe(mundo).filter((nivel) => nivel.numero >= NIVEL_AYUDADO);
  const deAyuda = conAyuda.flatMap((nivel) =>
    Array.from({ length: INTENTOS_NUEVOS }, (_, i): Tarea => ({ semilla: nivel.semilla, perfil: "novato", opciones: opcionesDeNivel(nivel, AYUDA_MAXIMA), intento: i + 1 })),
  );
  const jugadas = await jugarRepartido([...tareas, ...deAyuda], hilos);
  const novato = PERFILES.find((p) => p.nombre === "novato")!;
  const ayudado = conAyuda.map((nivel, i) => resumir(nivel, novato, jugadas.slice(tareas.length + i * INTENTOS_NUEVOS, tareas.length + (i + 1) * INTENTOS_NUEVOS)));
  let recogidas = 0;
  for (const nivel of nivelesDe(mundo)) {
    const delNivel = PERFILES.map((perfil) => resumir(nivel, perfil, jugadas.slice(recogidas, (recogidas += intentosDe(nivel)))));
    medidas.push(...delNivel);
    const de = (perfil: string) => delNivel.find((m) => m.perfil === perfil)!;
    const propuestos = umbrales(nivel, de("medio"), de("experto"));
    const tabla = { p1: nivel.p1, p2: nivel.p2, p3: nivel.p3 };
    if (JSON.stringify(propuestos) !== JSON.stringify(tabla)) distintos++;
    console.log(
      JSON.stringify({
        nivel: nivel.numero,
        dificultad: dificultadDe(de("medio")),
        ...Object.fromEntries(
          delNivel.map((m) => [m.perfil, { ganadas: m.ganadas, estrellas: cuentaEstrellas(nivel, m), puntos: m.puntosGanadas, segundos: m.segundosGanadas?.toFixed(1) ?? null }]),
        ),
        conAyuda: ayudado.find((m) => m.nivel === nivel.numero)?.ganadas ?? null,
        por: nivel.estrellasPor,
        tabla,
        propuestos,
      }),
    );
  }
  delMedio.push(...medidas.filter((m) => m.perfil === "medio"));
  const segundos = medidas.filter((m) => m.perfil === "medio").flatMap((m) => m.medidas.filter((x) => x.victoria).map((x) => x.segundos));
  const errores = [...(mundo === "puerto" ? fallos(medidas) : fallosDeMundo(mundo, medidas)), ...fallosDeAyuda(ayudado)];
  console.log(
    JSON.stringify({
      mundo,
      medianaSegundosMedioGanadas: Number(mediana(segundos).toFixed(1)),
      umbralesDistintos: distintos,
      fallos: errores,
      tiempoS: Number(((performance.now() - inicio) / 1000).toFixed(1)),
    }),
  );
  if (errores.length > 0 || distintos > 0) process.exitCode = 1;
}

// Las puertas suman las estrellas desde el nivel 1: solo se miden con los mundos anteriores.
if (delMedio[0]?.nivel === 1) {
  for (const puerta of medirPuertas(delMedio)) {
    console.log(JSON.stringify({ puerta }));
    if (!puerta.bien) process.exitCode = 1;
  }
}
