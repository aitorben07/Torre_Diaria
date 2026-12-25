import { describe, expect, it } from "vitest";
import { nivelPorNumero, opcionesDeNivel } from "../src/logica/niveles.ts";
import { jugarConPerfil, PERFILES } from "./duracion.ts";
import { HILOS, jugarRepartido, type Tarea } from "./reparto.ts";

describe("partidas repartidas en hilos (E)", () => {
  it("dan las mismas medidas y en el mismo orden que de una en una, con dos hilos como mucho", async () => {
    const nivel = nivelPorNumero(4)!;
    const tareas = PERFILES.flatMap((perfil) => [1, 2].map((intento): Tarea => ({ semilla: nivel.semilla, perfil: perfil.nombre, opciones: opcionesDeNivel(nivel), intento })));
    expect(HILOS).toBe(2);
    expect(await jugarRepartido(tareas)).toEqual(tareas.map((t) => jugarConPerfil(t.semilla, PERFILES.find((p) => p.nombre === t.perfil)!, t.opciones, t.intento)));
    expect(await jugarRepartido([])).toEqual([]);
  }, 30_000);
});
