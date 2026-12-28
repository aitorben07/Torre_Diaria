import { describe, expect, it } from "vitest";
import { abrir, aceptaEntrada, empezar, enInicio, ESPERA_FIN_MS, transicion, verResultado, type Contexto, type Flujo, type Panel } from "./flujo.ts";

const HOY = 16;
const contexto = (ahora: number, jugados: number[] = []): Contexto => ({ ahora, hoy: HOY, jugado: (dia) => jugados.includes(dia) });

describe("flujo de pantallas (B5)", () => {
  it("al abrir sin reto se ve la pantalla de inicio y no empieza ninguna partida (E1)", () => {
    expect(abrir(null, HOY)).toEqual({
      flujo: { pantalla: "inicio", modo: "libre", dia: HOY, nivel: 0, finDesde: -Infinity, debajo: null },
      orden: { tipo: "nada" },
    });
  });

  it("al abrir con el enlace de una partida libre se ve su aviso; jugarla usa su código (F2)", () => {
    const { flujo, orden } = abrir(null, HOY, { semilla: "a1b2c3", puntos: 300 });
    expect(flujo).toMatchObject({ pantalla: "reto", modo: "libre" });
    expect(orden).toEqual({ tipo: "reto" });
    expect(transicion(flujo, { tipo: "libre", codigo: "a1b2c3" }, contexto(0)).orden).toEqual({ tipo: "jugar", modo: "libre", dia: HOY, codigo: "a1b2c3" });
    // Con los dos enlaces, manda el reto.
    expect(abrir({ dia: 1, puntos: 5 }, HOY, { semilla: "a", puntos: 1 }).flujo.modo).toBe("oficial");
  });

  it("al abrir con un reto válido se ve su aviso y no empieza ninguna partida", () => {
    const { flujo, orden } = abrir({ dia: 1, puntos: 5 }, HOY);
    expect(flujo.pantalla).toBe("reto");
    expect(orden).toEqual({ tipo: "reto" });
  });

  it("durante los primeros 700 ms del fin se ignoran «Otra vez» y los demás botones", () => {
    const { flujo: fin } = transicion(empezar("libre", HOY), { tipo: "terminar" }, contexto(1000));
    expect(fin).toMatchObject({ pantalla: "fin", finDesde: 1000 });
    expect(aceptaEntrada(fin, 1300)).toBe(false);
    expect(transicion(fin, { tipo: "libre" }, contexto(1300))).toEqual({ flujo: fin, orden: { tipo: "nada" } });
    expect(transicion(fin, { tipo: "abrir", panel: "retos" }, contexto(1000 + ESPERA_FIN_MS - 1)).orden).toEqual({ tipo: "nada" });
    expect(aceptaEntrada(fin, 1000 + ESPERA_FIN_MS)).toBe(true);
    expect(transicion(fin, { tipo: "libre" }, contexto(1800))).toEqual({
      flujo: empezar("libre", HOY),
      orden: { tipo: "jugar", modo: "libre", dia: HOY },
    });
  });

  it("un resultado guardado se puede dejar al momento, sin la espera del fin", () => {
    expect(transicion(verResultado(HOY), { tipo: "libre" }, contexto(0)).orden).toMatchObject({ tipo: "jugar", modo: "libre" });
  });

  it("terminar solo tiene efecto durante una partida", () => {
    const fin = verResultado(HOY);
    expect(transicion(fin, { tipo: "terminar" }, contexto(5)).flujo).toBe(fin);
  });
});

describe("retos diarios (D1, D2 y D3)", () => {
  it("solo se juega el de hoy sin jugar (C20); un día pasado sin jugar no hace nada; jugado, se ve su resultado", () => {
    const libre = empezar("libre", HOY);
    expect(transicion(libre, { tipo: "jugarDia", dia: HOY }, contexto(0)).orden).toEqual({ tipo: "jugar", modo: "oficial", dia: HOY });
    expect(transicion(libre, { tipo: "jugarDia", dia: HOY - 1 }, contexto(0)).orden).toEqual({ tipo: "nada" });
    expect(transicion(libre, { tipo: "jugarDia", dia: 3 }, contexto(0)).orden).toEqual({ tipo: "nada" });
    expect(transicion(libre, { tipo: "jugarDia", dia: HOY - 1 }, contexto(0, [HOY - 1])).orden).toEqual({ tipo: "resultado", dia: HOY - 1 });
    expect(transicion(libre, { tipo: "jugarDia", dia: HOY }, contexto(0, [HOY]))).toEqual({
      flujo: verResultado(HOY),
      orden: { tipo: "resultado", dia: HOY },
    });
  });

  it("los días futuros y anteriores al 1 no se juegan", () => {
    const libre = empezar("libre", HOY);
    expect(transicion(libre, { tipo: "jugarDia", dia: HOY + 1 }, contexto(0)).orden).toEqual({ tipo: "nada" });
    expect(transicion(libre, { tipo: "jugarDia", dia: 0 }, contexto(0)).orden).toEqual({ tipo: "nada" });
  });

  it("solo se repite (sin contar) el día de hoy ya jugado (C20)", () => {
    const fin = verResultado(HOY);
    expect(transicion(fin, { tipo: "repetirDia", dia: HOY }, contexto(0, [HOY])).orden).toEqual({ tipo: "jugar", modo: "repeticion", dia: HOY });
    expect(transicion(fin, { tipo: "repetirDia", dia: HOY }, contexto(0)).orden).toEqual({ tipo: "nada" });
    expect(transicion(verResultado(HOY - 1), { tipo: "repetirDia", dia: HOY - 1 }, contexto(0, [HOY - 1])).orden).toEqual({ tipo: "nada" });
    expect(transicion(verResultado(3), { tipo: "repetirDia", dia: 3 }, contexto(0, [3])).orden).toEqual({ tipo: "nada" });
  });

  it("el reto de hoy del amigo es el intento oficial; jugado, su resultado; si su día ya pasó, empieza el de hoy (C20, C21)", () => {
    const { flujo } = abrir({ dia: 3, puntos: 50 }, HOY);
    expect(transicion(flujo, { tipo: "jugarReto", reto: { dia: 3, puntos: 50 } }, contexto(0)).orden).toEqual({ tipo: "jugar", modo: "oficial", dia: HOY });
    expect(transicion(flujo, { tipo: "jugarReto", reto: { dia: 3, puntos: 50 } }, contexto(0, [3])).orden).toEqual({ tipo: "jugar", modo: "oficial", dia: HOY });
    const deHoy = { dia: HOY, puntos: 50 };
    expect(transicion(flujo, { tipo: "jugarReto", reto: deHoy }, contexto(0)).orden).toEqual({ tipo: "jugar", modo: "oficial", dia: HOY });
    expect(transicion(flujo, { tipo: "jugarReto", reto: deHoy }, contexto(0, [HOY])).orden).toEqual({ tipo: "resultado", dia: HOY });
  });
});

describe("paneles de Retos y Tienda (C3, D2)", () => {
  it("abrir un panel durante la partida libre la deja en pausa y cerrarlo la sigue", () => {
    const { flujo: panel, orden } = transicion(empezar("libre", HOY), { tipo: "abrir", panel: "tienda" }, contexto(0));
    expect(orden).toEqual({ tipo: "panel", panel: "tienda" });
    expect(panel).toMatchObject({ pantalla: "tienda", debajo: "jugando" });
    const cerrado = transicion(panel, { tipo: "cerrar" }, contexto(0));
    expect(cerrado.orden).toEqual({ tipo: "volver", pantalla: "jugando" });
    expect(cerrado.flujo).toEqual(empezar("libre", HOY));
  });

  it("de un panel a otro se vuelve a la pantalla de debajo", () => {
    const fin = verResultado(HOY);
    const retos = transicion(fin, { tipo: "abrir", panel: "retos" }, contexto(0)).flujo;
    const tienda = transicion(retos, { tipo: "abrir", panel: "tienda" }, contexto(0)).flujo;
    expect(tienda).toMatchObject({ pantalla: "tienda", debajo: "fin" });
    expect(transicion(tienda, { tipo: "cerrar" }, contexto(0)).orden).toEqual({ tipo: "volver", pantalla: "fin" });
  });

  it("durante un reto diario no se abren paneles (no se puede dejar a medias)", () => {
    const oficial = empezar("oficial", HOY);
    expect(transicion(oficial, { tipo: "abrir", panel: "retos" }, contexto(0))).toEqual({ flujo: oficial, orden: { tipo: "nada" } });
  });

  it("desde Retos se juega un día y la partida en pausa se deja", () => {
    const retos = transicion(empezar("libre", HOY), { tipo: "abrir", panel: "retos" }, contexto(0)).flujo;
    const { flujo, orden } = transicion(retos, { tipo: "jugarDia", dia: HOY }, contexto(0));
    expect(orden).toEqual({ tipo: "jugar", modo: "oficial", dia: HOY });
    expect(flujo).toEqual(empezar("oficial", HOY));
  });

  it("cerrar sin panel abierto no hace nada", () => {
    const libre = empezar("libre", HOY);
    expect(transicion(libre, { tipo: "cerrar" }, contexto(0))).toEqual({ flujo: libre, orden: { tipo: "nada" } });
  });
});

describe("niveles (E3)", () => {
  const conNiveles = (ahora: number, disponibles: number[]): Contexto => ({ ...contexto(ahora), nivelDisponible: (n) => disponibles.includes(n) });

  it("solo se juega un nivel disponible", () => {
    const libre = empezar("libre", HOY);
    expect(transicion(libre, { tipo: "jugarNivel", nivel: 1 }, conNiveles(0, [1]))).toEqual({
      flujo: empezar("nivel", HOY, 1),
      orden: { tipo: "jugar", modo: "nivel", dia: HOY, nivel: 1 },
    });
    expect(transicion(libre, { tipo: "jugarNivel", nivel: 2 }, conNiveles(0, [1])).orden).toEqual({ tipo: "nada" });
    expect(transicion(libre, { tipo: "jugarNivel", nivel: 1 }, contexto(0)).orden).toEqual({ tipo: "nada" });
  });

  it("«Siguiente nivel» en el fin de un nivel abre el mapa con la ventana del siguiente, sin empezarlo (C13)", () => {
    const fin = transicion(empezar("nivel", HOY, 3), { tipo: "terminar" }, contexto(0)).flujo;
    expect(fin).toMatchObject({ pantalla: "fin", modo: "nivel", nivel: 3 });
    const mapa = transicion(fin, { tipo: "siguienteNivel" }, conNiveles(1000, [1, 2, 3, 4]));
    expect(mapa.orden).toEqual({ tipo: "panel", panel: "niveles", nivel: 4 });
    expect(mapa.flujo).toMatchObject({ pantalla: "niveles", debajo: "inicio" });
    // «Volver» lleva al inicio, no al fin ya visto.
    expect(transicion(mapa.flujo, { tipo: "cerrar" }, conNiveles(2000, [1, 2, 3, 4]))).toEqual({ flujo: enInicio(HOY), orden: { tipo: "volver", pantalla: "inicio" } });
    // «Jugar» en la ventana empieza el 4.
    expect(transicion(mapa.flujo, { tipo: "jugarNivel", nivel: 4 }, conNiveles(2000, [1, 2, 3, 4])).orden).toEqual({ tipo: "jugar", modo: "nivel", dia: HOY, nivel: 4 });
    expect(transicion(fin, { tipo: "siguienteNivel" }, conNiveles(1000, [1, 2, 3])).orden).toEqual({ tipo: "nada" });
    // Fuera del fin de un nivel no hace nada.
    expect(transicion(empezar("libre", HOY), { tipo: "siguienteNivel" }, conNiveles(0, [1, 2])).orden).toEqual({ tipo: "nada" });
  });

  it("«Mapa» en el fin de un nivel abre el mapa con el inicio debajo (C13)", () => {
    const fin = transicion(empezar("nivel", HOY, 2), { tipo: "terminar" }, contexto(0)).flujo;
    const mapa = transicion(fin, { tipo: "abrir", panel: "niveles" }, contexto(1000));
    expect(mapa.orden).toEqual({ tipo: "panel", panel: "niveles" });
    expect(transicion(mapa.flujo, { tipo: "cerrar" }, contexto(2000)).orden).toEqual({ tipo: "volver", pantalla: "inicio" });
  });

  it("un nivel en marcha se deja en pausa al abrir un panel, como la partida libre", () => {
    const { flujo: panel, orden } = transicion(empezar("nivel", HOY, 2), { tipo: "abrir", panel: "niveles" }, contexto(0));
    expect(orden).toEqual({ tipo: "panel", panel: "niveles" });
    expect(panel.debajo).toBe("jugando");
    expect(transicion(panel, { tipo: "cerrar" }, contexto(0)).flujo).toEqual(empezar("nivel", HOY, 2));
  });

  it("la repetición de un día tampoco se puede dejar a medias", () => {
    const repeticion = empezar("repeticion", 3);
    expect(transicion(repeticion, { tipo: "abrir", panel: "niveles" }, contexto(0)).orden).toEqual({ tipo: "nada" });
  });
});

describe("inicio y pausa (E1, E3)", () => {
  const conNiveles = (ahora: number): Contexto => ({ ...contexto(ahora), nivelDisponible: (n) => n === 1 });
  const PANELES: Panel[] = ["retos", "niveles", "tienda", "ajustes"];

  it("desde el inicio, «Jugar» empieza la partida libre", () => {
    expect(transicion(enInicio(HOY), { tipo: "libre" }, contexto(0))).toEqual({
      flujo: empezar("libre", HOY),
      orden: { tipo: "jugar", modo: "libre", dia: HOY },
    });
  });

  it("desde el inicio se abre cada panel y al cerrarlo se vuelve al inicio", () => {
    for (const panel of PANELES) {
      const { flujo, orden } = transicion(enInicio(HOY), { tipo: "abrir", panel }, contexto(0));
      expect(orden).toEqual({ tipo: "panel", panel });
      expect(flujo).toMatchObject({ pantalla: panel, debajo: "inicio" });
      expect(transicion(flujo, { tipo: "cerrar" }, contexto(0))).toEqual({ flujo: enInicio(HOY), orden: { tipo: "volver", pantalla: "inicio" } });
      expect(transicion(flujo, { tipo: "inicio" }, contexto(0))).toEqual({ flujo: enInicio(HOY), orden: { tipo: "inicio" } });
    }
  });

  it("en libre y en nivel: pausar, seguir e ir al inicio desde la pausa", () => {
    for (const partida of [empezar("libre", HOY), empezar("nivel", HOY, 1)]) {
      const { flujo: pausa, orden } = transicion(partida, { tipo: "pausar" }, contexto(0));
      expect(orden).toEqual({ tipo: "pausa" });
      expect(pausa).toEqual({ ...partida, pantalla: "pausa" });
      expect(transicion(pausa, { tipo: "seguirPartida" }, contexto(0))).toEqual({ flujo: partida, orden: { tipo: "volver", pantalla: "jugando" } });
      expect(transicion(pausa, { tipo: "inicio" }, conNiveles(0))).toEqual({ flujo: enInicio(HOY), orden: { tipo: "inicio" } });
      // Ajustes encima de la pausa: al cerrar, vuelve a la pausa.
      const ajustes = transicion(pausa, { tipo: "abrir", panel: "ajustes" }, contexto(0)).flujo;
      expect(ajustes).toMatchObject({ pantalla: "ajustes", debajo: "pausa" });
      expect(transicion(ajustes, { tipo: "cerrar" }, contexto(0))).toEqual({ flujo: pausa, orden: { tipo: "volver", pantalla: "pausa" } });
    }
  });

  it("en el reto oficial y su repetición se pausa, pero desde la pausa solo se abren los Ajustes y no hay «Inicio» (R-3)", () => {
    for (const reto of [empezar("oficial", HOY), empezar("repeticion", 3)]) {
      const { flujo: pausa } = transicion(reto, { tipo: "pausar" }, contexto(0));
      expect(pausa.pantalla).toBe("pausa");
      for (const panel of ["retos", "niveles", "tienda"] as const) {
        expect(transicion(pausa, { tipo: "abrir", panel }, contexto(0))).toEqual({ flujo: pausa, orden: { tipo: "nada" } });
      }
      expect(transicion(pausa, { tipo: "inicio" }, contexto(0))).toEqual({ flujo: pausa, orden: { tipo: "nada" } });
      const ajustes = transicion(pausa, { tipo: "abrir", panel: "ajustes" }, contexto(0));
      expect(ajustes.orden).toEqual({ tipo: "panel", panel: "ajustes" });
      // Con los Ajustes encima, tampoco se sale al inicio ni se abre otro panel.
      expect(transicion(ajustes.flujo, { tipo: "inicio" }, contexto(0)).orden).toEqual({ tipo: "nada" });
      expect(transicion(ajustes.flujo, { tipo: "abrir", panel: "retos" }, contexto(0)).orden).toEqual({ tipo: "nada" });
      expect(transicion(ajustes.flujo, { tipo: "cerrar" }, contexto(0)).flujo).toEqual(pausa);
      expect(transicion(pausa, { tipo: "seguirPartida" }, contexto(0)).flujo).toEqual(reto);
    }
  });

  it("«Inicio» en el fin respeta los 700 ms y lleva al inicio", () => {
    const { flujo: fin } = transicion(empezar("libre", HOY), { tipo: "terminar" }, contexto(1000));
    expect(transicion(fin, { tipo: "inicio" }, contexto(1300)).orden).toEqual({ tipo: "nada" });
    expect(transicion(fin, { tipo: "inicio" }, contexto(1000 + ESPERA_FIN_MS))).toEqual({ flujo: enInicio(HOY), orden: { tipo: "inicio" } });
  });

  it("pausar, seguir e «Inicio» no hacen nada fuera de su sitio", () => {
    const casos: Array<[Flujo, "pausar" | "seguirPartida" | "inicio"]> = [
      [enInicio(HOY), "pausar"],
      [enInicio(HOY), "seguirPartida"],
      [enInicio(HOY), "inicio"],
      [empezar("libre", HOY), "seguirPartida"],
      [empezar("libre", HOY), "inicio"],
      [verResultado(HOY), "pausar"],
      [abrir({ dia: 1, puntos: 5 }, HOY).flujo, "inicio"],
    ];
    for (const [flujo, tipo] of casos) expect(transicion(flujo, { tipo }, contexto(0)), `${flujo.pantalla} + ${tipo}`).toEqual({ flujo, orden: { tipo: "nada" } });
  });
});

describe("«¿Seguir?» (I3, impacto R-4)", () => {
  it("en la libre, perder con qué pagar lleva a «¿Seguir?»; pagar sigue la partida y «No» la acaba", () => {
    const libre = empezar("libre", HOY);
    const { flujo: seguir, orden } = transicion(libre, { tipo: "ofrecerSeguir" }, contexto(0));
    expect(orden).toEqual({ tipo: "seguir" });
    expect(seguir).toEqual({ ...libre, pantalla: "seguir", finDesde: 0 });
    expect(transicion(seguir, { tipo: "seguirTrasPerder" }, contexto(ESPERA_FIN_MS))).toEqual({ flujo: libre, orden: { tipo: "volver", pantalla: "jugando" } });
    expect(transicion(seguir, { tipo: "terminar" }, contexto(5))).toEqual({ flujo: { ...libre, pantalla: "fin", finDesde: 5 }, orden: { tipo: "nada" } });
  });

  it("como el fin, «¿Seguir?» no acepta nada durante `ESPERA_FIN_MS`: la pulsación que traía el jugador no paga", () => {
    const seguir = transicion(empezar("libre", HOY), { tipo: "ofrecerSeguir" }, contexto(1000)).flujo;
    expect(aceptaEntrada(seguir, 1000)).toBe(false);
    expect(aceptaEntrada(seguir, 1000 + ESPERA_FIN_MS - 1)).toBe(false);
    expect(transicion(seguir, { tipo: "seguirTrasPerder" }, contexto(1000 + ESPERA_FIN_MS - 1))).toEqual({ flujo: seguir, orden: { tipo: "nada" } });
    expect(aceptaEntrada(seguir, 1000 + ESPERA_FIN_MS)).toBe(true);
  });

  it("en «¿Seguir?» no se pausa, no se abre ningún panel ni se va al inicio", () => {
    const seguir = transicion(empezar("libre", HOY), { tipo: "ofrecerSeguir" }, contexto(0)).flujo;
    for (const accion of [{ tipo: "pausar" }, { tipo: "inicio" }, { tipo: "abrir", panel: "ajustes" }, { tipo: "abrir", panel: "tienda" }, { tipo: "seguirPartida" }] as const) {
      expect(transicion(seguir, accion, contexto(0))).toEqual({ flujo: seguir, orden: { tipo: "nada" } });
    }
  });

  it("en los niveles y en el reto diario no se ofrece nunca", () => {
    for (const partida of [empezar("nivel", HOY, 1), empezar("oficial", HOY), empezar("repeticion", 3)]) {
      expect(transicion(partida, { tipo: "ofrecerSeguir" }, contexto(0))).toEqual({ flujo: partida, orden: { tipo: "nada" } });
    }
    // Y seguir sin haberlo ofrecido no hace nada.
    expect(transicion(empezar("libre", HOY), { tipo: "seguirTrasPerder" }, contexto(0)).orden).toEqual({ tipo: "nada" });
  });
});

describe("historia y Cajas perdidas (séptima versión)", () => {
  const nuevo = (ahora: number): Contexto => ({ ...contexto(ahora), tutorial: true, presentacion: true });

  it("la primera partida espera tras la historia y luego tras el tutorial; vista, solo tras el tutorial", () => {
    const historia = transicion(abrir(null, HOY).flujo, { tipo: "libre" }, nuevo(0));
    expect(historia.orden).toEqual({ tipo: "historia", escena: "puerto" });
    expect(historia.flujo.pantalla).toBe("historia");
    // Nada más cuenta mientras se ve.
    for (const accion of [{ tipo: "libre" }, { tipo: "acabarTutorial" }, { tipo: "abrir", panel: "tienda" }] as const) expect(transicion(historia.flujo, accion, nuevo(5))).toEqual({ flujo: historia.flujo, orden: { tipo: "nada" } });
    const tutorial = transicion(historia.flujo, { tipo: "acabarHistoria" }, nuevo(10));
    expect(tutorial.orden).toEqual({ tipo: "tutorial" });
    expect(transicion(tutorial.flujo, { tipo: "acabarTutorial" }, contexto(20)).orden).toEqual({ tipo: "jugar", modo: "libre", dia: HOY });
    // Con el tutorial ya visto (quien viene de otra versión), directa a jugar.
    expect(transicion(historia.flujo, { tipo: "acabarHistoria" }, contexto(10)).orden).toEqual({ tipo: "jugar", modo: "libre", dia: HOY });
  });

  it("desde el mapa se ve cualquier escena y se vuelve al mapa; desde otra pantalla, no", () => {
    const inicio = abrir(null, HOY).flujo;
    expect(transicion(inicio, { tipo: "verHistoria", escena: "ciudad" }, contexto(0)).orden).toEqual({ tipo: "nada" });
    const mapa = transicion(inicio, { tipo: "abrir", panel: "niveles" }, contexto(0)).flujo;
    const escena = transicion(mapa, { tipo: "verHistoria", escena: "ciudad" }, contexto(0));
    expect(escena.orden).toEqual({ tipo: "historia", escena: "ciudad" });
    expect(transicion(escena.flujo, { tipo: "acabarHistoria" }, contexto(1))).toEqual({ flujo: mapa, orden: { tipo: "mapa" } });
  });

  it("una Caja perdida solo se juega abierta, y se puede dejar a medias", () => {
    const mapa = transicion(abrir(null, HOY).flujo, { tipo: "abrir", panel: "niveles" }, contexto(0)).flujo;
    expect(transicion(mapa, { tipo: "jugarPerdida", caja: 2 }, contexto(0)).orden).toEqual({ tipo: "nada" });
    const partida = transicion(mapa, { tipo: "jugarPerdida", caja: 2 }, { ...contexto(0), perdidaAbierta: (caja) => caja === 2 });
    expect(partida.orden).toEqual({ tipo: "jugar", modo: "perdida", dia: HOY, nivel: 2 });
    expect(partida.flujo).toMatchObject({ pantalla: "jugando", modo: "perdida", nivel: 2 });
    const pausa = transicion(partida.flujo, { tipo: "pausar" }, contexto(1)).flujo;
    expect(transicion(pausa, { tipo: "inicio" }, contexto(2)).orden).toEqual({ tipo: "inicio" });
  });

  it("Misiones se abre y se cierra como los demás paneles", () => {
    const inicio = abrir(null, HOY).flujo;
    const misiones = transicion(inicio, { tipo: "abrir", panel: "misiones" }, contexto(0));
    expect(misiones.orden).toEqual({ tipo: "panel", panel: "misiones" });
    expect(transicion(misiones.flujo, { tipo: "cerrar" }, contexto(1)).flujo).toEqual(inicio);
  });
});

describe("tutorial (C24, C26)", () => {
  const conTutorial = (ahora: number): Contexto => ({ ...contexto(ahora), tutorial: true });

  it("sin el tutorial visto, la primera partida que se pide espera tras él, en cualquier modo", () => {
    const inicio = enInicio(HOY);
    const tutorial = transicion(inicio, { tipo: "libre" }, conTutorial(0));
    expect(tutorial.orden).toEqual({ tipo: "tutorial" });
    expect(tutorial.flujo.pantalla).toBe("tutorial");
    // Al acabarlo, la partida pedida.
    expect(transicion(tutorial.flujo, { tipo: "acabarTutorial" }, conTutorial(10))).toEqual({ flujo: empezar("libre", HOY), orden: { tipo: "jugar", modo: "libre", dia: HOY } });
    // También el reto de hoy, desde el aviso del amigo.
    const reto = transicion(abrir({ dia: HOY, puntos: 5 }, HOY).flujo, { tipo: "jugarReto", reto: { dia: HOY, puntos: 5 } }, conTutorial(0));
    expect(reto.orden).toEqual({ tipo: "tutorial" });
    expect(transicion(reto.flujo, { tipo: "acabarTutorial" }, conTutorial(10)).orden).toEqual({ tipo: "jugar", modo: "oficial", dia: HOY });
  });

  it("si el tutorial cruza la medianoche, lo pedido se resuelve con el día nuevo; si ya no lleva a nada, al inicio", () => {
    const manana = (ahora: number): Contexto => ({ ...conTutorial(ahora), hoy: HOY + 1 });
    // El reto de hoy del amigo: el oficial del día nuevo, no el de ayer (que registrarOficial rechazaría).
    const reto = transicion(abrir({ dia: HOY, puntos: 5 }, HOY).flujo, { tipo: "jugarReto", reto: { dia: HOY, puntos: 5 } }, conTutorial(0));
    expect(transicion(reto.flujo, { tipo: "acabarTutorial" }, manana(10))).toEqual({ flujo: empezar("oficial", HOY + 1), orden: { tipo: "jugar", modo: "oficial", dia: HOY + 1 } });
    // La libre, con el día nuevo.
    const libre = transicion(enInicio(HOY), { tipo: "libre" }, conTutorial(0));
    expect(transicion(libre.flujo, { tipo: "acabarTutorial" }, manana(10)).orden).toEqual({ tipo: "jugar", modo: "libre", dia: HOY + 1 });
    // «Jugar» en la ficha de ayer ya no se juega (C20): al inicio, no se queda en el tutorial.
    const ficha = transicion({ ...enInicio(HOY), pantalla: "retos", debajo: "inicio" }, { tipo: "jugarDia", dia: HOY }, conTutorial(0));
    expect(ficha.orden).toEqual({ tipo: "tutorial" });
    expect(transicion(ficha.flujo, { tipo: "acabarTutorial" }, manana(10))).toEqual({ flujo: enInicio(HOY + 1), orden: { tipo: "inicio" } });
  });

  it("durante el tutorial no cuenta ninguna otra acción", () => {
    const { flujo } = transicion(enInicio(HOY), { tipo: "libre" }, conTutorial(0));
    for (const accion of [{ tipo: "pausar" }, { tipo: "libre" }, { tipo: "abrir", panel: "tienda" }, { tipo: "inicio" }, { tipo: "terminar" }] as const) {
      expect(transicion(flujo, accion, conTutorial(5))).toEqual({ flujo, orden: { tipo: "nada" } });
    }
  });

  it("con el tutorial visto no se ve, y lo que no empieza partida no lo muestra", () => {
    expect(transicion(enInicio(HOY), { tipo: "libre" }, contexto(0)).orden).toEqual({ tipo: "jugar", modo: "libre", dia: HOY });
    expect(transicion(enInicio(HOY), { tipo: "abrir", panel: "retos" }, conTutorial(0)).orden).toEqual({ tipo: "panel", panel: "retos" });
  });

  it("«Cómo se juega» en Ajustes abre el tutorial y vuelve a Ajustes, con la pausa de debajo igual", () => {
    const pausa = transicion(empezar("oficial", HOY), { tipo: "pausar" }, contexto(0)).flujo;
    const ajustes = transicion(pausa, { tipo: "abrir", panel: "ajustes" }, contexto(0)).flujo;
    const tutorial = transicion(ajustes, { tipo: "verTutorial" }, contexto(0));
    expect(tutorial.orden).toEqual({ tipo: "tutorial" });
    expect(tutorial.flujo.pantalla).toBe("tutorial");
    const vuelta = transicion(tutorial.flujo, { tipo: "acabarTutorial" }, contexto(10));
    expect(vuelta).toEqual({ flujo: ajustes, orden: { tipo: "panel", panel: "ajustes" } });
    // Y de Ajustes, a la pausa del reto, como siempre.
    expect(transicion(vuelta.flujo, { tipo: "cerrar" }, contexto(20)).orden).toEqual({ tipo: "volver", pantalla: "pausa" });
    // Fuera de Ajustes, «verTutorial» no hace nada.
    expect(transicion(enInicio(HOY), { tipo: "verTutorial" }, contexto(0)).orden).toEqual({ tipo: "nada" });
  });
});

describe("reto experto (E3, quinta versión)", () => {
  const conExperto = (jugados: number[] = [], abierto = true, hoy = HOY): Contexto => ({ ...contexto(10_000), hoy, experto: { abierto, jugado: (dia) => jugados.includes(dia) } });
  const retos: Flujo = { ...enInicio(HOY), pantalla: "retos", debajo: "inicio" };

  it("se juega el de hoy si está abierto y sin jugar; jugado, solo su repetición", () => {
    expect(transicion(retos, { tipo: "jugarExperto", dia: HOY }, conExperto())).toEqual({ flujo: empezar("experto", HOY), orden: { tipo: "jugar", modo: "experto", dia: HOY } });
    expect(transicion(retos, { tipo: "repetirExperto", dia: HOY }, conExperto()).orden).toEqual({ tipo: "nada" });
    expect(transicion(retos, { tipo: "jugarExperto", dia: HOY }, conExperto([HOY])).orden).toEqual({ tipo: "nada" });
    expect(transicion(retos, { tipo: "repetirExperto", dia: HOY }, conExperto([HOY])).orden).toEqual({ tipo: "jugar", modo: "repeticionExperto", dia: HOY });
  });

  it("cerrado, de otro día o sin datos, nada", () => {
    expect(transicion(retos, { tipo: "jugarExperto", dia: HOY }, conExperto([], false)).orden).toEqual({ tipo: "nada" });
    expect(transicion(retos, { tipo: "jugarExperto", dia: HOY }, conExperto([], true, HOY + 1)).orden).toEqual({ tipo: "nada" });
    expect(transicion(retos, { tipo: "repetirExperto", dia: HOY }, conExperto([HOY], true, HOY + 1)).orden).toEqual({ tipo: "nada" });
    expect(transicion(retos, { tipo: "jugarExperto", dia: HOY }, contexto(10_000)).orden).toEqual({ tipo: "nada" });
  });

  it("como el oficial, no se deja a medias: en pausa solo se abren los Ajustes y no hay «Inicio»", () => {
    for (const modo of ["experto", "repeticionExperto"] as const) {
      const pausa = transicion(empezar(modo, HOY), { tipo: "pausar" }, conExperto()).flujo;
      expect(pausa.pantalla).toBe("pausa");
      expect(transicion(pausa, { tipo: "inicio" }, conExperto()).orden).toEqual({ tipo: "nada" });
      expect(transicion(pausa, { tipo: "abrir", panel: "tienda" }, conExperto()).orden).toEqual({ tipo: "nada" });
      expect(transicion(pausa, { tipo: "abrir", panel: "ajustes" }, conExperto()).orden).toEqual({ tipo: "panel", panel: "ajustes" });
      expect(transicion(empezar(modo, HOY), { tipo: "ofrecerSeguir" }, conExperto()).orden).toEqual({ tipo: "nada" });
    }
  });

  it("si cruza la medianoche, acaba en su día y el botón principal lleva a la partida libre", () => {
    const fin = transicion(empezar("experto", HOY), { tipo: "terminar" }, conExperto([], true, HOY + 1)).flujo;
    expect(fin).toMatchObject({ pantalla: "fin", modo: "experto", dia: HOY });
    expect(transicion(fin, { tipo: "libre" }, { ...conExperto([], true, HOY + 1), ahora: 20_000 }).orden).toMatchObject({ tipo: "jugar", modo: "libre" });
  });
});

describe("regla de la semana (5.1, sexta versión)", () => {
  it("se juega siempre, y otra vez desde su fin", () => {
    const retos: Flujo = { ...enInicio(HOY), pantalla: "retos", debajo: "inicio" };
    const juega = { flujo: empezar("semana", HOY), orden: { tipo: "jugar", modo: "semana", dia: HOY } };
    expect(transicion(retos, { tipo: "jugarSemana" }, contexto(0))).toEqual(juega);
    const fin = transicion(empezar("semana", HOY), { tipo: "terminar" }, contexto(0)).flujo;
    expect(transicion(fin, { tipo: "jugarSemana" }, contexto(ESPERA_FIN_MS))).toEqual(juega);
  });

  it("se puede dejar a medias, no como los retos", () => {
    const pausa = transicion(empezar("semana", HOY), { tipo: "pausar" }, contexto(0)).flujo;
    expect(transicion(pausa, { tipo: "inicio" }, contexto(0)).orden).toEqual({ tipo: "inicio" });
  });
});
