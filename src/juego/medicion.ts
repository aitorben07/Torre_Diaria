// Medición anónima (quinta versión, H): una petición al día, al empezar la
// primera partida, y solo si la persona la ha encendido en Ajustes. Qué se
// envía, en `src/logica/medida.ts`; el servidor y los pasos para activarla, en
// `medicion/`.
import { prepararMedida, type Medida } from "../logica/medida.ts";
import type { Guardado } from "../logica/progreso.ts";

/**
 * Apagada en lo que se publica: sin interruptor, sin peticiones y sin este
 * código en `dist/`. Para activarla, `true` (antes, los pasos de
 * `docs/proceso/quinta-version/desarrollo.md`). `astro build --mode medicion` es
 * la compilación de las pruebas.
 */
export const MEDICION_ACTIVA: boolean = import.meta.env.MODE === "medicion";

export const RUTA_MEDIDA = "/api/medida";

/**
 * Envía la medida de hoy si toca. El día se marca antes: si la petición falla
 * se pierde ese dato, sin reintentos ni esperas. Si no se puede guardar, no se
 * envía, porque se repetiría en cada partida.
 */
export function enviarMedida(guardado: Guardado, hoy: number): void {
  if (!prepararMedida(guardado.releer(), hoy)) return;
  let medida: Medida | null = null;
  const marcado = guardado.cambiar((p) => {
    const preparada = prepararMedida(p, hoy);
    medida = preparada?.medida ?? null;
    return preparada?.progreso ?? p;
  });
  if (!marcado || !medida) return;
  fetch(RUTA_MEDIDA, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(medida),
    credentials: "omit",
    keepalive: true,
  }).catch(() => undefined);
}
