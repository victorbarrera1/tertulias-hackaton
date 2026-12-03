#!/usr/bin/env bash
# Falla si un archivo del repositorio parece una clave. El repositorio es público.
# Córralo antes de subir cambios: bash scripts/check-secrets.sh
set -u

fail=0
self="scripts/check-secrets.sh"

report() {
  echo "REVISIÓN DE CLAVES: $1"
  fail=1
}

# 1. Archivos que nunca deben estar en git.
while IFS= read -r file; do
  case "$file" in
    .env.example|*/.env.example) ;;
    .env|.env.*|*/.env|*/.env.*) report "archivo .env en git: $file" ;;
    research/raw/*) report "contenido crudo de páginas en git: $file" ;;
  esac
done < <(git ls-files)

# 2. Contenido que parece una clave.
check_pattern() {
  local label="$1" pattern="$2" hits
  hits=$(git grep -lIE -e "$pattern" -- . ":!$self" ":!package-lock.json" 2>/dev/null || true)
  if [ -n "$hits" ]; then
    report "$label en: $(echo "$hits" | tr '\n' ' ')"
  fi
}

check_pattern "bloque de clave privada" '-----BEGIN [A-Z ]*PRIVATE KEY-----'
check_pattern "JWT" 'eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}'
check_pattern "clave de Firecrawl" 'fc-[a-f0-9]{32}'
check_pattern "clave de ElevenLabs" 'sk_[a-f0-9]{40,}'
check_pattern "clave con prefijo sk_" 'sk_[a-zA-Z0-9]{32,}'
check_pattern "clave de un modelo de lenguaje" 'sk-(ant|proj)-[A-Za-z0-9_-]{20,}'
check_pattern "firma de conversación de ElevenLabs" 'conversation_signature=cvtkn_[A-Za-z0-9]+'

if [ "$fail" -ne 0 ]; then
  echo "Quite la clave y cámbiela en el proveedor si alguna vez se subió."
  exit 1
fi
echo "Revisión de claves: sin claves en el repositorio."
