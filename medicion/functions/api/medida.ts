// Servidor de la medición anónima (quinta versión, H2): suma la medida de cada
// persona y día a dos tablas de D1. NO se publica con la quinta versión: al
// activarla se copia a `functions/` en la raíz (pasos, en
// `docs/proceso/quinta-version/desarrollo.md`). Por eso no importa nada del
// juego: los topes de `src/logica/medida.ts` se repiten aquí y una prueba
// comprueba que coinciden.
// No guarda ni escribe en el registro la IP, el navegador ni ningún identificador.

/** Lo mínimo de D1 que se usa. */
type Sentencia = { bind: (...valores: Array<string | number>) => Sentencia };
export type Base = { prepare: (sql: string) => Sentencia; batch: (sentencias: Sentencia[]) => Promise<unknown> };
type Contexto = { request: Request; env: { MEDIDAS?: Base } };

const BYTES_MAX = 256;
/** Mayor valor de cada campo; el menor es 0, salvo en `nivel`, que es 1. */
export const TOPES = { vida: 400, nivel: 41, fallos: 50 } as const;

const responder = (estado: number) => new Response(null, { status: estado, headers: { "cache-control": "no-store" } });

/** El cuerpo, o `null` si pasa de `BYTES_MAX`: deja de leer en cuanto se pasa. */
async function leerCuerpo(peticion: Request): Promise<string | null> {
  const lector = peticion.body?.getReader();
  if (!lector) return "";
  const texto = new TextDecoder();
  let leido = "";
  let bytes = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) return leido + texto.decode();
    bytes += value.byteLength;
    if (bytes > BYTES_MAX) {
      await lector.cancel();
      return null;
    }
    leido += texto.decode(value, { stream: true });
  }
}

/** La medida, solo si lleva los cuatro campos, ninguno más y todos en su rango. */
function leerMedida(texto: string): { vida: number; nivel: number; fallos: number } | null {
  let valor: unknown;
  try {
    valor = JSON.parse(texto);
  } catch {
    return null;
  }
  if (typeof valor !== "object" || valor === null || Object.keys(valor).sort().join() !== "fallos,nivel,v,vida") return null;
  const { v, vida, nivel, fallos } = valor as Record<string, unknown>;
  const enRango = (n: unknown, minimo: number, maximo: number): n is number => Number.isInteger(n) && (n as number) >= minimo && (n as number) <= maximo;
  if (v !== 1 || !enRango(vida, 0, TOPES.vida) || !enRango(nivel, 1, TOPES.nivel) || !enRango(fallos, 0, TOPES.fallos)) return null;
  return { vida, nivel, fallos };
}

export async function onRequest({ request, env }: Contexto): Promise<Response> {
  if (request.method !== "POST") return responder(405);
  if (request.headers.get("origin") !== new URL(request.url).origin) return responder(403);
  if (Number(request.headers.get("content-length") ?? 0) > BYTES_MAX) return responder(413);
  const texto = await leerCuerpo(request);
  if (texto === null) return responder(413);
  const medida = leerMedida(texto);
  if (!medida) return responder(400);
  // La fecha la pone el servidor, en UTC, como los días del juego.
  const fecha = new Date().toISOString().slice(0, 10);
  try {
    // Sin base (una vista previa) o si D1 falla, 204 igual: el dato se pierde y el juego no lo nota.
    await env.MEDIDAS?.batch([
      env.MEDIDAS.prepare("INSERT INTO retencion (fecha, vida, personas) VALUES (?, ?, 1) ON CONFLICT (fecha, vida) DO UPDATE SET personas = personas + 1").bind(fecha, medida.vida),
      env.MEDIDAS.prepare(
        "INSERT INTO niveles (fecha, nivel, personas, fallos) VALUES (?, ?, 1, ?) ON CONFLICT (fecha, nivel) DO UPDATE SET personas = personas + 1, fallos = fallos + excluded.fallos",
      ).bind(fecha, medida.nivel, medida.fallos),
    ]);
  } catch {
    return responder(204);
  }
  return responder(204);
}
