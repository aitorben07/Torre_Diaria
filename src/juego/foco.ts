/**
 * Repinta `lista` sin perder el foco del teclado: si estaba en uno de sus
 * botones, vuelve al que tenga el mismo `id`; si ese ya no se puede pulsar
 * (recién comprado, «En uso»), a la pestaña elegida de su panel.
 */
export function repintarConFoco(lista: HTMLElement, nodos: readonly Node[]): void {
  const activo = document.activeElement;
  const id = activo && lista.contains(activo) ? activo.id : null;
  lista.replaceChildren(...nodos);
  if (id === null) return;
  const mismo = id ? document.getElementById(id) : null;
  const destino = mismo && !(mismo as HTMLButtonElement).disabled ? mismo : lista.closest("section, [role=dialog], .panel")?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
  destino?.focus({ preventScroll: true });
}
