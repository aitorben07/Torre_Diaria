// Deja fuera de la compilación las uniones de planck que el juego no usa. El
// motor las apunta todas en una lista para guardar y cargar mundos, cosa que
// aquí no se hace, y por esa lista el empaquetador no puede quitarlas: son unos
// 9 KB comprimidos. Solo se toca lo que se compila; `node_modules` queda igual.
const SOBRAN = ["DistanceJoint", "FrictionJoint", "GearJoint", "MotorJoint", "MouseJoint", "PrismaticJoint", "PulleyJoint", "RevoluteJoint", "RopeJoint", "WheelJoint"];

/** El código de planck sin esas uniones. Si planck cambia por dentro y ya no se encuentran, avisa en vez de engordar sin decir nada. */
export function aligerar(codigo: string): string {
  for (const union of SOBRAN) {
    const apunte = `_a[${union}.TYPE] = ${union}, `;
    const clase = `var ${union} = (\n  /** @class */\n  (function(`;
    // La última de la lista cierra la expresión.
    const ultima = `, _a[${union}.TYPE] = ${union}, _a);`;
    if (!codigo.includes(clase) || !(codigo.includes(apunte) || codigo.includes(ultima))) throw new Error(`planck ha cambiado: no encuentro ${union}. Revisa scripts/planck-ligero.ts`);
    codigo = codigo.replace(ultima, ", _a);").replace(apunte, "").replace(clase, `var ${union} = (\n  /* @__PURE__ */\n  (function(`);
  }
  return codigo;
}

export const planckLigero = () => ({
  name: "torre-diaria:planck-ligero",
  apply: "build" as const,
  transform(codigo: string, id: string) {
    if (id.split("?")[0]!.endsWith("/planck/dist/planck.mjs")) return { code: aligerar(codigo), map: null };
  },
});
