// Web instalable (quinta versión, G3 y G4): registra el service worker,
// recarga la página cuando hay otra versión publicada y ofrece «Instalar el
// juego» en Ajustes. Todo es opcional: si el navegador no puede, no pasa nada.

/** Última versión por la que se recargó esta pestaña: una sola recarga por versión, aunque algo no cuadre. */
const CLAVE_RECARGA = "torre-diaria:recarga";

type Opciones = {
  /** ¿Está el inicio a la vista, sin nada que se pierda al recargar? */
  puedeRecargar: () => boolean;
  /** `location.search`: con `?reto=` o `?libre=`, recargar volvería a abrir el enlace. */
  busqueda: string;
};

/** ¿Trae la dirección el enlace de un amigo? */
export function conEnlace(busqueda: string): boolean {
  const parametros = new URLSearchParams(busqueda);
  return parametros.has("reto") || parametros.has("libre");
}

/** La versión con que se compiló un service worker, o `null` si no contesta (el de `sw-baja.js` no lo hace). */
function versionDe(worker: ServiceWorker): Promise<string | null> {
  return new Promise((listo) => {
    const canal = new MessageChannel();
    canal.port1.onmessage = (evento) => listo(typeof evento.data === "string" ? evento.data : null);
    window.setTimeout(() => listo(null), 3000);
    worker.postMessage("version", [canal.port2]);
  });
}

/**
 * Registra `/sw.js` y sigue sus versiones. La que se instala se activa sola; si
 * no es la de esta página, la página se recarga una vez, en cuanto pueda: al
 * activarse o al volver a la pestaña.
 */
export async function registrarServiceWorker({ puedeRecargar, busqueda }: Opciones): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  const mia = document.querySelector<HTMLMetaElement>('meta[name="version-web"]')?.content;
  let otra: string | null = null;
  const recargar = (): void => {
    if (!otra || document.visibilityState !== "visible" || conEnlace(busqueda) || !puedeRecargar()) return;
    try {
      if (sessionStorage.getItem(CLAVE_RECARGA) === otra) return;
      sessionStorage.setItem(CLAVE_RECARGA, otra);
    } catch {
      // Sin dónde anotarlo se podría recargar sin fin: la versión nueva llega en la próxima visita.
      return;
    }
    location.reload();
  };
  const seguir = (worker: ServiceWorker | null): void => {
    const activado = async (): Promise<void> => {
      if (worker?.state !== "activated") return;
      const version = await versionDe(worker);
      // Solo si es distinta: la red ya pudo traer la página nueva antes que su service worker.
      otra = version !== null && version !== mia ? version : null;
      recargar();
    };
    worker?.addEventListener("statechange", () => void activado());
  };
  try {
    // `none`: el navegador mira siempre en la red si hay otro `sw.js`, sin cabecera propia.
    const registro = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
    // Sin registro, donde está bloqueado (las pruebas).
    if (!registro) return;
    const buscarOtra = () => void registro.update().catch(() => undefined);
    seguir(registro.installing ?? registro.waiting);
    registro.addEventListener("updatefound", () => seguir(registro.installing));
    // Al abrir, el navegador también lo mira, pero puede tardar medio minuto.
    if (registro.active) buscarOtra();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible") return;
      recargar();
      buscarOtra();
    });
  } catch {
    // Sin service worker se juega igual, con conexión.
  }
}

/** El aviso del navegador de que el juego se puede instalar (Chromium); aún no está en los tipos del DOM. */
type AvisoInstalar = Event & { prompt: () => Promise<unknown> };

/** ¿Es un iPhone o un iPad? El iPad dice ser un Mac, pero con pantalla táctil. */
export function esIphone({ userAgent, maxTouchPoints }: Pick<Navigator, "userAgent" | "maxTouchPoints">): boolean {
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}

/** ¿Se ha abierto ya como aplicación instalada? */
function instalada(): boolean {
  return window.matchMedia?.("(display-mode: standalone)").matches === true || (navigator as { standalone?: boolean }).standalone === true;
}

/**
 * «Instalar el juego» en Ajustes (G4): se ve solo si el navegador lo ofrece, y
 * entonces lo abre, o en un iPhone, donde despliega cómo se hace. Con la
 * aplicación ya instalada, no sale.
 */
export function prepararInstalar(boton: HTMLButtonElement, instrucciones: HTMLElement): void {
  if (instalada()) return;
  if (esIphone(navigator)) {
    boton.hidden = false;
    boton.setAttribute("aria-expanded", "false");
    boton.setAttribute("aria-controls", instrucciones.id);
    boton.addEventListener("click", () => {
      instrucciones.hidden = !instrucciones.hidden;
      boton.setAttribute("aria-expanded", String(!instrucciones.hidden));
    });
    return;
  }
  let aviso: AvisoInstalar | null = null;
  window.addEventListener("beforeinstallprompt", (evento) => {
    // Sin el aviso propio del navegador: se instala desde Ajustes.
    evento.preventDefault();
    aviso = evento as AvisoInstalar;
    boton.hidden = false;
  });
  window.addEventListener("appinstalled", () => {
    boton.hidden = true;
  });
  boton.addEventListener("click", () => {
    // Cada aviso vale para una vez; si se rechaza, el navegador puede mandar otro.
    boton.hidden = true;
    aviso?.prompt().catch(() => undefined);
    aviso = null;
  });
}
