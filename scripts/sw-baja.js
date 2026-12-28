// Salida de emergencia del service worker (quinta versión, G3): borra lo que
// guardó el juego en la caché y se da de baja. El progreso, que está en
// `localStorage`, no se toca. Se publica como `dist/sw.js`, tal cual, si el
// service worker da problemas y siempre que se vuelva a una versión que no lo
// tenía: sin él, Pages responde con la página a `/sw.js`, el navegador la
// rechaza y el viejo sigue instalado (README, «Quitar el service worker»).
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    (async () => {
      const nuestras = (await caches.keys()).filter((nombre) => nombre.startsWith("torre-diaria-") || nombre === "musica-torre-diaria");
      await Promise.all(nuestras.map((nombre) => caches.delete(nombre)));
      await self.registration.unregister();
    })(),
  );
});
