#!/usr/bin/env bash
set -euo pipefail
dest=$(realpath "${1:?Informe o diretório da cópia baixada}")
temp=$(mktemp -d)
trap 'rm -rf -- "$temp"' EXIT
(cd "$dest" && sha256sum --strict -c SHA256SUMS)
files=(portal-fonte/src/{boletins,publicadas,arquivo}.json portal-fonte/public/{edicao,mercado}.json)
tar -tzf "$dest/editorial.tar.gz" > "$temp/lista"
printf '%s\n' "${files[@]}" | diff - "$temp/lista"
for file in "${files[@]}"; do
  tar -xOzf "$dest/editorial.tar.gz" -- "$file" > "$temp/recuperado"
  cmp "$file" "$temp/recuperado"
  node -e 'JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))' "$temp/recuperado"
done
echo 'Restauração verificada. Os cinco arquivos coincidem com a edição anterior.'
