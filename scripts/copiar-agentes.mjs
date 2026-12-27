// Copia los agentes del usuario (`~/.claude/agents`) a `.claude/agents`, para
// que una sesión en la nube, que solo tiene el repositorio, use los mismos.
// Los agentes del proyecto tienen prioridad sobre los del usuario: hay que
// repetir la copia cuando estos cambien, o aquí se usarían los antiguos.
// El repositorio es público: si queda una ruta del equipo o un correo, falla
// sin escribir nada. Sin `mejorador-agentes`, que modifica archivos del equipo.
// Uso: npm run copiar:agentes
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const AGENTES = ["planificador", "analista-impacto", "desarrollador", "probador", "revisor", "documentador"];
const ESTRATEGIA = join(homedir(), "Music", "ESTRATEGIA_PROYECTOS.md");
const PERSONAL = /\b[a-z]:[\\/]|[\w.+-]+@[\w-]+\.\w+/i;
const destino = new URL("../.claude/agents/", import.meta.url);

const copias = AGENTES.map((nombre) => {
  const original = readFileSync(join(homedir(), ".claude", "agents", `${nombre}.md`), "utf8");
  const texto = original.replaceAll(ESTRATEGIA, "docs/estrategia.md");
  const resto = texto.match(PERSONAL);
  if (resto) throw new Error(`${nombre}.md: queda una ruta del equipo o un correo («${resto[0]}»)`);
  return { nombre, texto };
});

mkdirSync(destino, { recursive: true });
for (const { nombre, texto } of copias) writeFileSync(new URL(`${nombre}.md`, destino), texto);
console.log(`${copias.length} agentes copiados a .claude/agents`);
