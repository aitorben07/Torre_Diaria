// Diccionario en español (C1). Es la referencia: sus claves dan el tipo
// `Clave`, y el inglés tiene que tener exactamente las mismas.

/** Un texto, o dos si cambia con el número `n`: `uno` para 1 y `otros` para lo demás. */
export type Texto = string | { readonly uno: string; readonly otros: string };

export const ES = {
  puntos: { uno: "{n} punto", otros: "{n} puntos" },
  piezas: { uno: "{n} pieza", otros: "{n} piezas" },
  // Próximos desbloqueos (C9)
  desbloqueoProximo: "Próximo desbloqueo",
  desbloqueoListo: "Ya puedes comprar",
  condicionMonedas: "te faltan {n} monedas",
  condicionAltura: "llega a {n} m",
  condicionRacha: "racha de {n}",
  condicionTemaListo: "tema de piezas",
  // Ajustes (C4)
  version: "Versión {n}",
  // Retos (C21)
  cuentaAtrasHoras: "{horas} h {minutos} min",
  cuentaAtrasMinutos: "{minutos} min",
  nuevoRetoEn: "Nuevo reto en {tiempo}",
  diaNoJugado: "no jugado",
  // Tutorial (C24)
  tutorialTitulo: "Cómo se juega",
  tutorial1: "Toca para soltar la pieza.",
  tutorial2: "Suéltala justo encima: perfecto, y si repites, combo.",
  tutorial3: "Si algo cae al agua, pierdes una vida. Tienes 3.",
  tutorialCuenta: "{n} de {total}",
  tutorialSiguiente: "Siguiente",
  tutorialJugar: "Jugar",
  tutorialSaltar: "Saltar",
  // Novedades (C25)
  avisoObjetoReloj: "Reloj de arena: las 5 piezas siguientes van más despacio",
  avisoObjetoCemento: "Cemento: la pieza que cuelga se vuelve piedra al apoyarse",
  avisoCorazon: "Nuevo: con un corazón sigues con 1 vida",
  notaRetos: "Cada reto se juega solo en su día. Los días pasados se pueden ver.",
  notaNiveles: "Supera cada nivel para abrir el siguiente. Toca un círculo para ver su objetivo.",
  notaTienda: "Gasta tus monedas en objetos, piezas y escenarios. Las monedas se ganan jugando.",
  entendido: "Entendido",
  // Ajustes (C26)
  comoSeJuega: "Cómo se juega",
  volverAvisos: "Volver a ver los avisos",
  avisosOlvidados: "Los avisos volverán a salir",
} as const satisfies Record<string, Texto>;

export type Clave = keyof typeof ES;
