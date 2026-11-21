#!/bin/bash
# ------------------------------------------------------------------
# Aplica al proyecto el script que generó Gemini.
#
# Uso:
#   1. En Gemini, pulsa "Copiar" en el bloque de código.
#   2. En la terminal, dentro de esta carpeta, ejecuta:  ./aplicar-gemini.sh
#
# Qué hace:
#   - Lee lo que copiaste (portapapeles) y comprueba que sea un script de Kai.
#   - Guarda un respaldo de app/, components/ y lib/ antes de tocar nada.
#   - Ejecuta el script.
#   - Si es la última parte, compila la app: si hay errores los copia al
#     portapapeles para que se los pegues a Gemini; si no, abre la app.
# ------------------------------------------------------------------

cd "$(dirname "$0")" || exit 1

RED=$'\033[31m'; GREEN=$'\033[32m'; YELLOW=$'\033[33m'; BOLD=$'\033[1m'; RESET=$'\033[0m'

TMP="$(mktemp -t kai-gemini).sh"
if [ -n "${1:-}" ]; then
  cat "$1" > "$TMP"     # opcional: ./aplicar-gemini.sh archivo.sh
else
  pbpaste > "$TMP"
fi

# Si se copió con las marcas ``` de markdown, se quitan.
sed -i '' -e '1{/^```/d;}' -e '${/^```/d;}' "$TMP"

if ! head -n 5 "$TMP" | grep -q "KAI-GEMINI"; then
  echo "${RED}${BOLD}✗ Lo que copiaste no es un script de Gemini para Kai.${RESET}"
  echo "  En Gemini pulsa el botón ${BOLD}Copiar${RESET} del bloque de código y vuelve a ejecutar ./aplicar-gemini.sh"
  rm -f "$TMP"
  exit 1
fi

PARTE="$(head -n 5 "$TMP" | grep -o 'KAI-GEMINI[^ ]*.*' | head -n 1)"
echo "${BOLD}→ Aplicando: ${PARTE}${RESET}"

# Respaldo fuera del repositorio
BACKUP_DIR="../respaldos-kai"
mkdir -p "$BACKUP_DIR"
STAMP="$(date +%Y%m%d-%H%M%S)"
tar czf "$BACKUP_DIR/antes-de-gemini-$STAMP-$$.tgz" app components lib 2>/dev/null
echo "  Respaldo guardado en respaldos-kai/antes-de-gemini-$STAMP-$$.tgz"

if ! bash "$TMP"; then
  echo ""
  echo "${RED}${BOLD}✗ El script de Gemini falló.${RESET} Copia el error de arriba y pégaselo a Gemini."
  rm -f "$TMP"
  exit 1
fi

IS_FINAL=0
grep -q "KAI-GEMINI-FINAL" "$TMP" && IS_FINAL=1
rm -f "$TMP"

echo "${GREEN}${BOLD}✓ Archivos aplicados.${RESET}"

if [ "$IS_FINAL" -eq 0 ]; then
  echo ""
  echo "${YELLOW}Faltan partes.${RESET} En Gemini escribe ${BOLD}continúa${RESET}, copia el siguiente bloque y vuelve a ejecutar ./aplicar-gemini.sh"
  exit 0
fi

echo ""
echo "${BOLD}→ Revisando que la app compile (tarda menos de un minuto)...${RESET}"
LOG="$(mktemp -t kai-build)"
if npm run build > "$LOG" 2>&1; then
  rm -f "$LOG"
  echo "${GREEN}${BOLD}✓ Todo compila sin errores.${RESET}"
  echo ""
  if [ -n "${KAI_SOLO_COMPILAR:-}" ]; then
    exit 0
  elif lsof -iTCP:3000 -sTCP:LISTEN >/dev/null 2>&1; then
    echo "La app ya está corriendo: abriendo http://localhost:3000"
    open "http://localhost:3000"
  else
    echo "Abriendo la app en http://localhost:3000  (para detenerla: Ctrl + C)"
    (sleep 6 && open "http://localhost:3000") &
    npm run dev
  fi
else
  {
    echo "Al compilar la app aparecieron estos errores. Corrígelos y entrégame un script de corrección con el mismo formato (marca KAI-GEMINI-FINAL):"
    echo ""
    grep -v -E '^[[:space:]]*$' "$LOG" | tail -n 80
  } | pbcopy
  rm -f "$LOG"
  echo "${RED}${BOLD}✗ La app tiene errores.${RESET}"
  echo "  Ya los copié al portapapeles: ve a Gemini, ${BOLD}pega (Cmd + V) y envía${RESET}."
  echo "  Luego copia su respuesta y vuelve a ejecutar ./aplicar-gemini.sh"
  exit 1
fi
