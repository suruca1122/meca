#!/usr/bin/env bash
# Publica la web como Worker de Cloudflare (alternativa a Cloudflare Pages).
# Necesita .env.local (VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY) y, en el entorno:
#   CLOUDFLARE_API_TOKEN  token con permiso "Workers Scripts: Editar" sobre la cuenta
#   CLOUDFLARE_ACCOUNT_ID id de la cuenta de Cloudflare
set -euo pipefail
: "${CLOUDFLARE_API_TOKEN:?Falta CLOUDFLARE_API_TOKEN}" "${CLOUDFLARE_ACCOUNT_ID:?Falta CLOUDFLARE_ACCOUNT_ID}"
NAME="${WORKER_NAME:-meca-rey}"
API="https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/workers/scripts/$NAME"
npm run build
node scripts/build-worker.mjs
curl -fsS -X PUT "$API" -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  -F 'metadata={"main_module":"worker.js","compatibility_date":"2026-11-01"};type=application/json' \
  -F "worker.js=@worker-dist/worker.js;type=application/javascript+module" > /dev/null
curl -fsS -X POST "$API/subdomain" -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  -H 'Content-Type: application/json' -d '{"enabled":true,"previews_enabled":false}' > /dev/null
echo "Publicado: $NAME"
