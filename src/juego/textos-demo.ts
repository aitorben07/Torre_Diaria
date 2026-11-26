// Textos de la demostración (K3, C28), en los dos idiomas. Van aparte de los
// diccionarios de `src/logica/textos/` porque solo los importa `demo.ts`: así
// la compilación web no los lleva (R14).
import type { Idioma } from "../logica/idioma.ts";

type TextosDemo = {
  video: string;
  videoTexto: (segundos: number) => string;
  pago: string;
  pagoTexto: (producto: string, precio: string) => string;
  pagar: string;
  cancelar: string;
  banda: string;
};

export const TEXTOS_DEMO: Record<Idioma, TextosDemo> = {
  es: {
    video: "Vídeo de prueba",
    videoTexto: (segundos) => `Aquí iría un vídeo con premio. Termina en ${segundos} s.`,
    pago: "Pago simulado",
    pagoTexto: (producto, precio) => `${producto} por ${precio}. No se cobra nada.`,
    pagar: "Pagar",
    cancelar: "Cancelar",
    banda: "Demostración: no se cobra nada y los vídeos son de prueba",
  },
  en: {
    video: "Test video",
    videoTexto: (segundos) => `A rewarded video would play here. It ends in ${segundos} s.`,
    pago: "Simulated payment",
    pagoTexto: (producto, precio) => `${producto} for ${precio}. You won't be charged.`,
    pagar: "Pay",
    cancelar: "Cancel",
    banda: "Demo: nothing is charged and the videos are tests",
  },
};
