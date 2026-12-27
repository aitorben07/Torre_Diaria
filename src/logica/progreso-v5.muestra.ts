// Copia fija, solo para las pruebas, de cómo leía y guardaba la quinta versión
// (`progreso.ts` en d77a982): una pestaña vieja abierta, o volver a la v5, con un
// guardado de la sexta. La principal la leía igual que la v4. No hay que ponerla
// al día: es lo que hace la v5 ya publicada.
import { normalizarV4, type ProgresoV4 } from "./progreso-v4.muestra.ts";
import { CLAVE_PROGRESO, CLAVE_V5, type DiaExperto, type ProgresoV5 } from "./progreso.ts";
import type { Almacen } from "./registro.ts";

export type ProgresoDeV5 = ProgresoV4 & { v5: ProgresoV5 };

const MAX_LOGROS = 64;
const DIA_MAXIMO = 999_999;

/** Un guardado de la v5 tal como queda en el navegador: 12 niveles, el cofre de hoy cobrado y permiso de medición. */
export const GUARDADO_V5 = {
  principal:
    '{"version":3,"monedas":2310,"catalogo":{"comprados":["madera","caramelo"],"equipado":{"tema":"caramelo","escenario":"ciudad"}},"libre":{"record":2480,"alturaRecord":28.412,"partidas":37},"diarios":{"48":{"puntos":1240,"piezas":41,"altura":18.4,"perfectos":12,"colocadas":"0-11,13-41","enSuDia":true,"reglas":4},"49":{"puntos":2510,"piezas":55,"altura":24.18,"perfectos":27,"colocadas":"0-30,32-55","enSuDia":true,"reglas":4}},"racha":{"actual":2,"mejor":6,"ultimoDia":49,"congeladores":1},"niveles":{"1":3,"2":3,"3":3,"4":2,"5":3,"6":2,"7":1,"8":2,"9":1,"10":2,"11":3,"12":1},"ajustes":{"sonido":true,"vibracion":false,"tutorialVisto":true,"musica":false,"idioma":"es"},"estadisticas":{"piezas":1893,"perfectos":702,"comboMax":13,"alturaMax":28.412,"partidas":78},"ultimaCobrada":"libre-k3x9#4.p7q2","objetos":{"reloj":3,"cemento":2,"corazon":1,"desbloqueados":["reloj","cemento","corazon"]},"recompensas":{"ultimoVideoMonedas":0,"diaObjetoVideo":0,"objetosVideo":0},"compras":{"transacciones":[]},"vistos":["tutorial","dorada","pegajosa","cemento","objeto-reloj","objeto-cemento","objeto-corazon","seccion-retos","seccion-niveles","seccion-tienda","viento","guardar","misiones"]}',
  v5: '{"primerDia":21,"misiones":{"dia":49,"partidas":6,"piezas":143,"perfectos":51,"combo":9,"altura":24.18,"niveles":1,"cofre":true},"cofres":5,"logros":["piezas-1000","perfectos-500"],"experto":{},"medida":{"ultimoDia":49,"fallos":1},"ajustes":{"medicion":true}}',
} as const;

function v5VacioV5(): ProgresoV5 {
  return {
    primerDia: 0,
    misiones: { dia: 0, partidas: 0, piezas: 0, perfectos: 0, combo: 0, altura: 0, niveles: 0, cofre: false },
    cofres: 0,
    logros: [],
    experto: {},
    medida: { ultimoDia: 0, fallos: 0 },
    ajustes: { medicion: false },
  };
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function entero(valor: unknown, porDefecto: number): number {
  return typeof valor === "number" && Number.isInteger(valor) && valor >= 0 && valor <= Number.MAX_SAFE_INTEGER ? valor : porDefecto;
}

function real(valor: unknown, porDefecto: number): number {
  return typeof valor === "number" && Number.isFinite(valor) && valor >= 0 ? valor : porDefecto;
}

function booleano(valor: unknown, porDefecto: boolean): boolean {
  return typeof valor === "boolean" ? valor : porDefecto;
}

function esId(valor: unknown): valor is string {
  return typeof valor === "string" && /^[a-z0-9-]{1,24}$/.test(valor);
}

function leerNumeroDia(valor: unknown): number {
  const dia = entero(valor, 0);
  return dia <= DIA_MAXIMO ? dia : 0;
}

function leerDiaExperto(valor: unknown): DiaExperto | null {
  if (!esObjeto(valor)) return null;
  const puntos = entero(valor.puntos, -1);
  const reglas = entero(valor.reglas, -1);
  if (puntos < 0 || reglas < 1) return null;
  return { puntos, altura: real(valor.altura, 0), piezas: entero(valor.piezas, 0), perfectos: entero(valor.perfectos, 0), reglas };
}

function normalizarV5deV5(valor: unknown): ProgresoV5 {
  const v5 = v5VacioV5();
  if (!esObjeto(valor)) return v5;
  v5.primerDia = leerNumeroDia(valor.primerDia);
  if (esObjeto(valor.misiones)) {
    const m = valor.misiones;
    v5.misiones = {
      dia: leerNumeroDia(m.dia),
      partidas: entero(m.partidas, 0),
      piezas: entero(m.piezas, 0),
      perfectos: entero(m.perfectos, 0),
      combo: entero(m.combo, 0),
      altura: real(m.altura, 0),
      niveles: entero(m.niveles, 0),
      cofre: booleano(m.cofre, false),
    };
  }
  v5.cofres = entero(valor.cofres, 0);
  if (Array.isArray(valor.logros)) v5.logros = [...new Set(valor.logros.filter(esId))].slice(0, MAX_LOGROS);
  if (esObjeto(valor.experto)) {
    for (const [clave, dia] of Object.entries(valor.experto)) {
      const leido = leerDiaExperto(dia);
      if (/^[1-9]\d{0,5}$/.test(clave) && leido) v5.experto[Number(clave)] = leido;
    }
  }
  if (esObjeto(valor.medida)) v5.medida = { ultimoDia: leerNumeroDia(valor.medida.ultimoDia), fallos: entero(valor.medida.fallos, 0) };
  if (esObjeto(valor.ajustes)) v5.ajustes.medicion = booleano(valor.ajustes.medicion, false);
  return v5;
}

/** `Guardado.cambiar` de la v5: relee sus dos claves, aplica el cambio y las escribe. */
export function cambiarV5(almacen: Almacen, cambio: (p: ProgresoDeV5) => ProgresoDeV5): void {
  const principal = normalizarV4(JSON.parse(almacen.getItem(CLAVE_PROGRESO)!))!;
  const textoV5 = almacen.getItem(CLAVE_V5);
  const { v5, ...resto } = cambio({ ...principal, v5: textoV5 === null ? v5VacioV5() : normalizarV5deV5(JSON.parse(textoV5)) });
  const vacio = JSON.stringify(v5VacioV5());
  const texto = JSON.stringify(v5);
  if (texto !== (textoV5 ?? vacio)) almacen.setItem(CLAVE_V5, texto);
  almacen.setItem(CLAVE_PROGRESO, JSON.stringify({ ...resto, version: 3 }));
}
