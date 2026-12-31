// Servidor de archivos para las pruebas de la web instalable (quinta versión,
// G3). Hace lo que Cloudflare Pages y no `astro preview`: aplica `_headers`,
// responde con la página y un 200 a lo que no existe, y redirige `/index.html`
// a `/`. Además deja publicar otra carpeta en la misma dirección, dejar de
// responder y contar lo pedido.
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { escribirServiceWorker } from "../scripts/service-worker.ts";

const DIST = fileURLToPath(new URL("../dist/", import.meta.url));
const TIPOS: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain",
};

export type Servidor = {
  url: string;
  /** `METODO /ruta` de cada petición recibida, por orden. */
  pedidas: string[];
  /** Sirve otra carpeta desde ahora: un despliegue. */
  publicar: (carpeta: string) => void;
  /** `cortada`: corta cada conexión, como sin red. `muda`: no responde nunca. */
  red: (estado: "bien" | "cortada" | "muda") => void;
  cerrar: () => Promise<void>;
};

export async function servir(carpeta: string): Promise<Servidor> {
  let actual = carpeta;
  let estado: "bien" | "cortada" | "muda" = "bien";
  const pedidas: string[] = [];
  const servidor = createServer((peticion, respuesta) => {
    if (estado === "cortada") return void peticion.socket.destroy();
    if (estado === "muda") return;
    const ruta = new URL(peticion.url!, "http://localhost").pathname;
    pedidas.push(`${peticion.method} ${ruta}`);
    const cabeceras: Record<string, string> = { "cache-control": "public, max-age=0, must-revalidate" };
    for (const linea of readFileSync(join(actual, "_headers"), "utf8").split(/\r?\n/)) {
      const encontrada = /^\s+([A-Za-z-]+):\s*(.+)$/.exec(linea);
      if (encontrada) cabeceras[encontrada[1]!.toLowerCase()] = encontrada[2]!.trim();
    }
    if (ruta === "/index.html") return void respuesta.writeHead(308, { ...cabeceras, location: "/" }).end();
    const archivo = join(actual, ruta === "/" ? "index.html" : ruta);
    const existe = extname(archivo) !== "" && existsSync(archivo);
    const servido = existe ? archivo : join(actual, "index.html");
    respuesta.writeHead(200, { ...cabeceras, "content-type": TIPOS[extname(servido)] ?? "application/octet-stream" }).end(readFileSync(servido));
  });
  await new Promise<void>((listo) => servidor.listen(0, "localhost", listo));
  return {
    url: `http://localhost:${(servidor.address() as AddressInfo).port}/`,
    pedidas,
    publicar: (nueva) => void (actual = nueva),
    red: (nuevo) => {
      estado = nuevo;
      if (nuevo !== "bien") servidor.closeAllConnections();
    },
    cerrar: () =>
      new Promise((listo) => {
        servidor.close(() => listo());
        servidor.closeAllConnections();
      }),
  };
}

/**
 * Copia de `dist/` como si fuera otra compilación: `marca` va en
 * `<html data-prueba>` y en su JavaScript, que cambia de nombre como al
 * compilar, y `sw.js` se vuelve a escribir con el código del proyecto.
 * `sinRegistro`: una versión de antes del service worker.
 */
export function otraCompilacion(marca: string, { sinRegistro = false } = {}): string {
  const carpeta = mkdtempSync(join(tmpdir(), "torre-diaria-"));
  cpSync(DIST, carpeta, { recursive: true });
  const recursos = join(carpeta, "_astro");
  const js = readdirSync(recursos).find((nombre) => nombre.endsWith(".js"))!;
  const nuevo = js.replace(/\.[^.]+\.js$/, `.${marca}.js`);
  const codigo = readFileSync(join(recursos, js), "utf8");
  writeFileSync(join(recursos, js), `${sinRegistro ? codigo.replaceAll("serviceWorker", "sinServiceWorker") : codigo}\n// ${marca}`);
  renameSync(join(recursos, js), join(recursos, nuevo));
  // El archivo de la historia, que va aparte, importa el principal por su nombre.
  for (const otro of readdirSync(recursos).filter((nombre) => nombre.endsWith(".js") && nombre !== nuevo)) {
    writeFileSync(join(recursos, otro), readFileSync(join(recursos, otro), "utf8").replaceAll(js, nuevo));
  }
  const pagina = join(carpeta, "index.html");
  writeFileSync(pagina, readFileSync(pagina, "utf8").replaceAll(js, nuevo).replace("<html", `<html data-prueba="${marca}"`));
  if (sinRegistro) rmSync(join(carpeta, "sw.js"));
  else escribirServiceWorker(pathToFileURL(`${carpeta}/`));
  return carpeta;
}

export function borrar(carpeta: string): void {
  rmSync(carpeta, { recursive: true, force: true });
}
