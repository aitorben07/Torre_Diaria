// Service worker de la web (quinta versión, G3): abre y deja jugar sin conexión.
// Es una plantilla: `service-worker.ts` la escribe en `dist/sw.js` al compilar,
// con la versión y la lista de archivos en lugar de las dos marcas.
// - La caché se llena solo al instalar, entera o nada, y nunca al navegar:
//   guardar ahí un HTML nuevo lo mezclaría con el JavaScript viejo.
// - La página va primero a la red y, si falla o tarda, a su copia. Lo de
//   `_astro/` lleva su contenido en el nombre: primero la copia.
// - La música no se baja al instalar: cada tema se guarda la primera vez que
//   suena, en una caché aparte que pasa de una versión a la siguiente.
// - El resto (`/api/`, el manifiesto, los iconos) no pasa por aquí.
// Si algún día falla, `sw-baja.js` lo quita (README, «Quitar el service worker»).
const VERSION = "__VERSION__";
const ARCHIVOS = ["__ARCHIVOS__"];
const PREFIJO = "torre-diaria-";
const CACHE = PREFIJO + VERSION;
/** Los temas de música que usa esta versión, y su caché. */
const TEMAS = ["__MUSICA__"];
const MUSICA = "musica-torre-diaria";
/** Lo que se espera a la red al abrir la página antes de usar la copia. */
const ESPERA_MS = 3000;

/** Pide un archivo sin pasar por la caché del navegador. Pages responde con la página y un 200 a lo que no existe: ese HTML no se guarda como si fuera un archivo. */
async function pedir(ruta) {
  const respuesta = await fetch(ruta, { cache: "reload" });
  const html = (respuesta.headers.get("content-type") ?? "").includes("text/html");
  if (respuesta.status !== 200 || respuesta.redirected || (html && ruta !== "/")) throw new Error(`No se puede guardar ${ruta}`);
  // Durante un despliegue puede llegar la página de otra versión, que pide otros archivos: se intenta en la visita siguiente.
  if (ruta === "/" && !(await respuesta.clone().text()).includes(VERSION)) throw new Error("La página es de otra versión");
  return respuesta;
}

async function guardarTodo() {
  // Se escribe solo cuando han llegado todos. Si falla al escribir, no queda una copia a medias.
  const respuestas = await Promise.all(ARCHIVOS.map(pedir));
  try {
    const cache = await caches.open(CACHE);
    await Promise.all(ARCHIVOS.map((ruta, i) => cache.put(ruta, respuestas[i])));
  } catch (error) {
    await caches.delete(CACHE);
    throw error;
  }
}

/**
 * Se queda con esta versión y la anterior, la última creada antes: una página
 * vieja que siga abierta puede pedir aún algún archivo suyo, que en el servidor
 * ya no existe.
 */
async function borrarViejas() {
  const otras = (await caches.keys()).filter((nombre) => nombre.startsWith(PREFIJO) && nombre !== CACHE);
  await Promise.all(otras.slice(0, -1).map((nombre) => caches.delete(nombre)));
}

/** Quita los temas que ya no se usan. */
async function limpiarMusica() {
  const cache = await caches.open(MUSICA);
  const viejos = (await cache.keys()).filter((peticion) => !TEMAS.includes(new URL(peticion.url).pathname));
  await Promise.all(viejos.map((peticion) => cache.delete(peticion)));
}

/** Un tema: de la copia o de la red, y entonces se guarda. Si no cabe, suena igual. */
async function darMusica(peticion) {
  const copia = await caches.match(peticion, { cacheName: MUSICA, ignoreVary: true });
  if (copia) return copia;
  const respuesta = await fetch(peticion);
  if (respuesta.status === 200 && (respuesta.headers.get("content-type") ?? "").startsWith("audio")) {
    const guardada = respuesta.clone();
    void caches.open(MUSICA).then((cache) => cache.put(peticion, guardada)).catch(() => undefined);
  }
  return respuesta;
}

async function abrirPagina(peticion) {
  const red = fetch(peticion);
  const espera = new Promise((seguir) => setTimeout(seguir, ESPERA_MS));
  try {
    const respuesta = await Promise.race([red, espera]);
    if (respuesta && respuesta.status < 500) return respuesta;
  } catch {
    // Sin red: la copia.
  }
  const copia = await (await caches.open(CACHE)).match("/", { ignoreVary: true });
  return copia ?? red;
}

self.addEventListener("install", (evento) => {
  // Se activa sin esperar a que se cierren las pestañas: la página decide cuándo recargarse (`instalacion.ts`).
  evento.waitUntil(guardarTodo().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (evento) => evento.waitUntil(Promise.all([borrarViejas(), limpiarMusica()])));

self.addEventListener("fetch", (evento) => {
  const { request: peticion } = evento;
  const { origin, pathname } = new URL(peticion.url);
  if (peticion.method !== "GET" || origin !== self.location.origin) return;
  // Con `?reto=` o `?libre=`, la misma copia: el enlace lo lee la página.
  if (peticion.mode === "navigate" && pathname === "/") evento.respondWith(abrirPagina(peticion));
  else if (TEMAS.includes(pathname)) evento.respondWith(darMusica(peticion));
  // En cualquiera de las dos versiones guardadas: los nombres no se repiten.
  else if (pathname.startsWith("/_astro/")) evento.respondWith(caches.match(peticion, { ignoreVary: true }).then((copia) => copia ?? fetch(peticion)));
});

// La página pregunta qué versión se acaba de activar, para saber si es la suya.
self.addEventListener("message", (evento) => evento.ports[0]?.postMessage(VERSION));
