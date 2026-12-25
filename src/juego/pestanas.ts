// Pestañas de la Tienda (J1) y de Retos (quinta versión, E1): un toque elige y,
// con el foco en una, las flechas, Inicio y Fin cambian de pestaña y llevan el
// foco a la nueva (patrón de pestañas de WAI-ARIA).

/** Pestañas en orden, con el id de su botón. */
export type Pestanas<T extends string> = ReadonlyArray<readonly [T, string]>;

/** Conecta los botones de `pestanas` con `elegir`. Las ocultas (Monedas sin proveedor) no cuentan para las flechas. */
export function conectarPestanas<T extends string>(pestanas: Pestanas<T>, elegir: (pestana: T) => void): void {
  for (const [pestana, id] of pestanas) {
    const boton = document.getElementById(id)!;
    boton.addEventListener("click", () => elegir(pestana));
    boton.addEventListener("keydown", (evento) => {
      const visibles = pestanas.filter(([, idVisible]) => !document.getElementById(idVisible)!.hidden);
      const i = visibles.findIndex(([p]) => p === pestana);
      const destino =
        evento.key === "ArrowRight" ? (i + 1) % visibles.length
        : evento.key === "ArrowLeft" ? (i + visibles.length - 1) % visibles.length
        : evento.key === "Home" ? 0
        : evento.key === "End" ? visibles.length - 1
        : -1;
      if (destino < 0) return;
      evento.preventDefault();
      const [nueva, idNueva] = visibles[destino]!;
      elegir(nueva);
      document.getElementById(idNueva)!.focus();
    });
  }
}

/** Marca la pestaña elegida. */
export function marcarPestana<T extends string>(pestanas: Pestanas<T>, elegida: T): void {
  for (const [pestana, id] of pestanas) document.getElementById(id)!.setAttribute("aria-selected", String(elegida === pestana));
}
