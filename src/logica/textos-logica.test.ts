// C27: los textos que salen de `src/logica/`, en español (como antes) y en inglés.
import { describe, expect, it } from "vitest";
import { conArticuloDe, ESCENARIOS, ESTELAS, GANCHOS, nombreDe, TEMAS } from "./catalogo.ts";
import { avisoEspecial } from "./especiales.ts";
import { NIVELES, textoMeta, textoObjetivo } from "./niveles.ts";
import { nombreObjeto, OBJETOS, textoObjeto } from "./objetos.ts";
import { textoEspera } from "./recompensas.ts";
import { jugar } from "./simulacion.ts";
import { generarTarjeta, type DatosTarjeta } from "./tarjeta.ts";
import { VENTAJAS, ventajaVisible } from "./ventajas.ts";

const SIN_ESPANOL = /[ñ¿¡áéíóú]|\b(piezas|llega|consigue|haz|puntos|racha)\b/i;

const LIBRE: DatosTarjeta = { modo: "libre", codigo: "a1b2c3", puntos: 2310, altura: 27.1, origen: "https://x" };

describe("textos de la lógica en inglés (C27)", () => {
  it("la tarjeta libre en inglés, con coma de miles y punto decimal", () => {
    expect(generarTarjeta(LIBRE, "en")).toBe("Torre Diaria: 2,310 points and 27.1 m in free play.\nCan you beat me? https://x/?libre=a1b2c3.2310");
  });

  it("en español la tarjeta no cambia", () => {
    expect(generarTarjeta(LIBRE)).toBe("Torre Diaria: 2.310 puntos y 27,1 m en partida libre.\n¿Me superas? https://x/?libre=a1b2c3.2310");
    expect(generarTarjeta({ modo: "diario", dia: 16, puntos: 1, altura: 3.44, racha: 1, origen: "https://x" })).toBe("Torre Diaria #16: 1 punto, 3,4 m, racha de 1 día.\n¿Me superas? https://x/?reto=16.1");
  });

  it("el nivel, el reto con racha y los objetivos de los 10 niveles no llevan español", () => {
    const textos = [
      generarTarjeta(LIBRE, "en"),
      generarTarjeta({ modo: "nivel", nivel: 3, estrellas: 2, victoria: true, origen: "https://x" }, "en"),
      generarTarjeta({ modo: "nivel", nivel: 3, estrellas: 0, victoria: false, origen: "https://x" }, "en"),
      generarTarjeta({ modo: "diario", dia: 16, puntos: 1240, altura: 3.44, racha: 4, origen: "https://x" }, "en"),
      generarTarjeta({ modo: "diario", dia: 16, puntos: 7, altura: 1, enPiezas: true, origen: "https://x" }, "en"),
      ...NIVELES.flatMap((nivel) => [textoObjetivo(nivel, "en"), textoMeta(nivel, "en")]),
      ...[...TEMAS, ...GANCHOS, ...ESTELAS].map((a) => nombreDe(a, "en")),
      ...Object.keys(VENTAJAS).map((id) => ventajaVisible(id, "en")!.texto),
      ...ESCENARIOS.flatMap((escenario) => [nombreDe(escenario, "en"), conArticuloDe(escenario, "en")]),
      ...OBJETOS.flatMap((objeto) => [nombreObjeto(objeto, "en"), textoObjeto(objeto, "en")]),
      ...(["dorada", "pegajosa", "cemento"] as const).map((especial) => avisoEspecial(especial, "en")),
      textoEspera(125 * 60_000, "en"),
    ];
    for (const texto of textos) expect(texto, texto).not.toMatch(SIN_ESPANOL);
    expect(generarTarjeta({ modo: "diario", dia: 16, puntos: 1240, altura: 3.44, racha: 4, origen: "https://x" }, "en")).toBe(
      "Torre Diaria #16: 1,240 points, 3.4 m, 4-day streak.\nCan you beat me? https://x/?reto=16.1240",
    );
    expect(textoObjetivo({ objetivo: { tipo: "altura", metros: 6 }, vidas: 2 }, "en")).toBe("Reach 6 m with 2 lives");
  });

  it("cada nombre del catálogo en español es el de su artículo", () => {
    for (const a of [...TEMAS, ...ESCENARIOS, ...GANCHOS, ...ESTELAS]) expect(nombreDe(a)).toBe(a.nombre);
  });

  it("los objetivos en español siguen igual", () => {
    expect(textoObjetivo({ objetivo: { tipo: "altura", metros: 6 }, vidas: 2 })).toBe("Llega a 6 m con 2 vidas");
    expect(textoObjetivo({ objetivo: { tipo: "piezas", piezas: 1 }, vidas: 1 })).toBe("Coloca 1 pieza con 1 vida");
    expect(textoMeta({ objetivo: { tipo: "combo", combo: 3 } })).toBe("Meta: combo ×3");
    expect(textoEspera(125 * 60_000)).toBe("Disponible en 2 h 5 min");
  });

  it("los enlaces ?reto= y ?libre= no cambian con el idioma", () => {
    const enlace = (texto: string) => texto.split("\n")[1]!.split(" ").at(-1);
    for (const datos of [LIBRE, { modo: "diario", dia: 9, puntos: 450, altura: 2, origen: "https://x" } as DatosTarjeta]) {
      expect(enlace(generarTarjeta(datos, "en"))).toBe(enlace(generarTarjeta(datos, "es")));
    }
  });

  it("jugar() da lo mismo sea cual sea el idioma de la página: no recibe idioma (R2)", () => {
    expect(jugar("2026-11-20", [30, 90, 150])).toEqual(jugar("2026-11-20", [30, 90, 150]));
  });
});
