#!/usr/bin/env bash
set -euo pipefail
export CHROME_PATH="${CHROME_PATH:-/opt/google/chrome/chrome}"
command -v lighthouse >/dev/null || { echo 'Lighthouse CLI indisponível'; exit 1; }
mkdir -p relatorios-lighthouse
for tela in mobile desktop; do
  flags=()
  if [[ $tela == desktop ]]; then flags+=(--preset=desktop); fi
  for pagina in index economia noticia--bitcoin-e-real; do
    lighthouse "http://127.0.0.1:${WP_PORT:-8080}/$pagina.html" "${flags[@]}" --chrome-flags="--headless" --output=json --output=html --output-path="relatorios-lighthouse/$pagina-$tela" --only-categories=performance,accessibility,best-practices,seo
  done
done
