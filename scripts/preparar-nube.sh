#!/bin/bash
# Prepara una sesión de Claude Code en la nube: lo lanza el hook SessionStart
# de `.claude/settings.json`. En el equipo del usuario no hace nada. Siempre
# acaba con 0 y escribe los fallos en la salida normal, que es la que lee la
# sesión: así se ven y no impiden abrirla.
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0

cd "$(dirname "${BASH_SOURCE[0]}")/.." || { echo "FALLO al preparar la nube: no se encuentra el repositorio"; exit 0; }

# npm escribe este archivo al terminar: si falta, no hay instalación o quedó a medias.
if [ ! -f node_modules/.package-lock.json ]; then
  if ! salida=$(npm ci --no-audit --no-fund 2>&1); then
    echo "FALLO al preparar la nube: npm ci no ha terminado:"
    # npm da la causa en sus primeras líneas de error; las últimas son ayuda.
    echo "$salida" | grep -i 'error' | head -n 10
  fi
fi

chrome="${CHROME_PATH:-/usr/bin/google-chrome}"
echo "Nube: Node $(node --version 2>/dev/null || echo 'no encontrado'), Chrome: $("$chrome" --version 2>/dev/null || echo "no encontrado en $chrome")"
exit 0
