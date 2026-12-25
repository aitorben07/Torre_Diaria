// Juega cada nivel varias veces por perfil (E2; C2 en los mundos nuevos) y
// comprueba los requisitos de `niveles.ts`. Escribe una línea por nivel con lo
// medido y los umbrales `p2` y `p3` que propone (mediana del medio y del
// experto al ganar, redondeadas a 50) junto a los de la tabla, y al final los
// fallos y el tiempo. Sale con código 1 si hay alguno o si la tabla no coincide
// con lo propuesto. Juega en dos hilos (`reparto.ts`): la Ciudad tarda
// unos 70 s y las Nubes, 80 (en un equipo de 2 núcleos).
// Uso: npm run medir:niveles [-- --mundo=puerto|ciudad|nubes]
import { MUNDOS, nivelesDe, opcionesDeNivel } from "../src/logica/niveles.ts";
import { mediana, PERFILES } from "./duracion.ts";
import { dificultadDe, fallos, fallosDeMundo, intentosDe, resumir, umbrales, type MedidaNivel } from "./niveles.ts";
import { jugarRepartido, type Tarea } from "./reparto.ts";

const pedido = process.argv.find((a) => a.startsWith("--mundo="))?.slice("--mundo=".length);
const mundos = MUNDOS.filter((m) => !pedido || m.id === pedido);
if (mundos.length === 0) {
  console.error(`No existe el mundo «${pedido}».`);
  process.exit(1);
}

for (const { id: mundo } of mundos) {
  const inicio = performance.now();
  const medidas: MedidaNivel[] = [];
  let distintos = 0;
  // Las partidas del mundo entero, repartidas en dos hilos; después, cada nivel recoge las suyas.
  const tareas = nivelesDe(mundo).flatMap((nivel) =>
    PERFILES.flatMap((perfil) => Array.from({ length: intentosDe(nivel) }, (_, i): Tarea => ({ semilla: nivel.semilla, perfil: perfil.nombre, opciones: opcionesDeNivel(nivel), intento: i + 1 }))),
  );
  const jugadas = await jugarRepartido(tareas);
  let recogidas = 0;
  for (const nivel of nivelesDe(mundo)) {
    const delNivel = PERFILES.map((perfil) => resumir(nivel, perfil, jugadas.slice(recogidas, (recogidas += intentosDe(nivel)))));
    medidas.push(...delNivel);
    const de = (perfil: string) => delNivel.find((m) => m.perfil === perfil)!;
    const propuestos = umbrales(de("medio"), de("experto"));
    if (!propuestos || propuestos.p2 !== nivel.p2 || propuestos.p3 !== nivel.p3) distintos++;
    console.log(
      JSON.stringify({
        nivel: nivel.numero,
        dificultad: dificultadDe(de("medio")),
        ...Object.fromEntries(
          delNivel.map((m) => [m.perfil, { ganadas: m.ganadas, tresEstrellas: m.tresEstrellas, puntos: m.puntosGanadas, segundos: m.segundosGanadas?.toFixed(1) ?? null }]),
        ),
        tabla: { p2: nivel.p2, p3: nivel.p3 },
        propuestos,
      }),
    );
  }
  const segundos = medidas.filter((m) => m.perfil === "medio").flatMap((m) => m.medidas.filter((x) => x.victoria).map((x) => x.segundos));
  const errores = mundo === "puerto" ? fallos(medidas) : fallosDeMundo(mundo, medidas);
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
