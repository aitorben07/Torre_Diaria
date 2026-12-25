import { describe, expect, it } from "vitest";
import { formatearNumero } from "../logica/tarjeta.ts";
import { elegirNovedades, escalonCifras } from "./pantallas.ts";

describe("novedades del fin (E2 y E4, quinta versión)", () => {
  const desbloqueo = { id: "ciudad", texto: "Nuevo escenario: Ciudad" };
  it("como mucho dos, por orden: escenario o tema, nivel, cofre, objeto y logros", () => {
    expect(elegirNovedades({ desbloqueo, logro: "l", cofre: "c", objeto: "o", logros: "g" })).toEqual({ desbloqueo, logro: "l" });
    expect(elegirNovedades({ desbloqueo: null, logro: null, cofre: "c", objeto: "o", logros: "g" })).toEqual({ cofre: "c", objeto: "o" });
    expect(elegirNovedades({ desbloqueo, objeto: null, logros: "g" })).toEqual({ desbloqueo, logros: "g" });
    expect(elegirNovedades({})).toEqual({});
  });
});

describe("escalón de letra de los puntos (A1, tercera versión)", () => {
  it("hasta 999 no cambia; 1.000, 12.345 y 999.999 bajan un escalón cada uno", () => {
    expect(escalonCifras(formatearNumero(999))).toBeNull();
    expect(escalonCifras(formatearNumero(1000))).toBe("cifras-5");
    expect(escalonCifras(formatearNumero(12345))).toBe("cifras-6");
    expect(escalonCifras(formatearNumero(123456))).toBe("cifras-7");
    expect(escalonCifras(formatearNumero(999999))).toBe("cifras-7");
  });

  it("más de 999.999 se queda en el último escalón", () => {
    expect(escalonCifras(formatearNumero(1_234_567))).toBe("cifras-7");
  });
});
