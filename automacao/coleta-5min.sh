#!/usr/bin/env bash
# Em servidor Linux de homologação, com diretório estático já existente.
set -euo pipefail
cd "$(dirname "$0")/.."
web=$(realpath "${WP_WEB:?Informe o diretório que serve o build}")
test -f "$web/index.html"
exec 9>portal-fonte/.coleta.lock
flock -n 9 || exit 0
node --experimental-strip-types portal-fonte/robo/coletar.mjs portal-fonte/public/edicao.json
cp portal-fonte/public/edicao.json "$web/edicao.json.temporario"
mv "$web/edicao.json.temporario" "$web/edicao.json"
