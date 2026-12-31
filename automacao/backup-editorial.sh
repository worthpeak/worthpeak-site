#!/usr/bin/env bash
set -euo pipefail
dest=${1:?Informe uma pasta de destino fora do site}
mkdir -p "$dest"
files=(portal-fonte/src/{boletins,publicadas,arquivo}.json portal-fonte/public/{edicao,mercado}.json)
for f in "${files[@]}"; do
  test -f "$f" && test ! -L "$f" || exit 1
  node -e 'JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))' "$f"
done
tar -czf "$dest/editorial.tar.gz" -- "${files[@]}"
(cd "$dest" && sha256sum editorial.tar.gz >SHA256SUMS)
