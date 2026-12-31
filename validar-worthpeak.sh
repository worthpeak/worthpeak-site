#!/usr/bin/env bash
# Validação privada da V3. Sem deploy, banco remoto ou SMTP.
set -euo pipefail
umask 077
cd -- "$(dirname -- "$(realpath -- "$0")")"
base=$PWD
out="$base/validacao/$(date -u +%Y%m%dT%H%M%SZ)-$$"
if [[ -n ${WP_RETOMAR:-} ]]; then
 [[ $WP_RETOMAR =~ ^[0-9]{8}T[0-9]{6}Z-[0-9]+$ ]] || exit 2
 out="$base/validacao/$WP_RETOMAR"
 [[ -d $out && ! -L $out ]] || exit 2
fi
mkdir -p "$out"
export GOMAXPROCS=2
exec 9>"$out/.lock"
flock -n 9 || exit 2
exec > >(tee -a "$out/execucao.log") 2>&1
echo "Relatórios em $out"
modo=${1:-completo}
[[ $modo == completo || $modo == --offline ]] || { echo 'Uso: ./validar-worthpeak.sh [--offline]'; exit 2; }
for b in python3 node npm; do command -v "$b" || exit 2; done
node --version
node -e 'if(!require("node:module").registerHooks)process.exit(2)'
work=$(mktemp -d)
pid=''
cleanup(){ if [[ -n $pid ]]; then kill "$pid" 2>/dev/null || true; fi; rm -rf -- "$work"; }
trap cleanup EXIT
trap 'exit 130' INT TERM
python3 - "$work" <<'PY'
import shutil,sys,pathlib
for d in ['portal-fonte','qa','docs']:
 shutil.copytree(d,pathlib.Path(sys.argv[1])/d,ignore=shutil.ignore_patterns('node_modules','dist','.env*','.git','.cache','*.log'))
PY
cd "$work"
for dir in capturas relatorios-lighthouse; do
 mkdir -p "$out/$dir"
 ln -s "$out/$dir" "$dir"
done
opts=(--ignore-scripts --no-audit --no-fund)
[[ $modo != --offline ]] || opts+=(--offline)
(cd portal-fonte && npm ci "${opts[@]}" && npm run typecheck && npm run build && npm test && node --import ./loader.mjs --test --test-concurrency=1 tests/v33.test.mjs tests/v34.test.mjs tests/v35.test.mjs)
(cd qa && npm ci "${opts[@]}" && node banco.mjs && node --test paineis.test.mjs)
python3 qa/verificar.py
marca=$(find portal-fonte/src portal-fonte/public portal-fonte/build.mjs qa -type f ! -path '*/node_modules/*' -print0 | sort -z | xargs -0 sha256sum | sha256sum)
export WP_MARCA="$marca"
falhas=0
etapa(){
 local nome=$1
 shift
 echo "Verificando $nome"
 if [[ -n ${WP_RETOMAR:-} && -s "$out/$nome.ok" && $(cat "$out/$nome.ok") == "$marca" && $nome =~ ^(ciclos|referencia|comparar)$ ]]; then echo "$nome já concluído"; return; fi
 if "$@" >"$out/$nome.log" 2>&1; then echo "$marca" >"$out/$nome.ok"; echo "$nome OK"; else echo "$nome pendente"; tail -n 4 "$out/$nome.log"; falhas=1; fi
}
if [[ $modo != --offline ]]; then
 etapa auditoria npm --prefix portal-fonte audit --fetch-retries=1 --json
 etapa auditoria-qa npm --prefix qa audit --fetch-retries=1 --json
 etapa consultas env WP_AUDITORIA_ARQUIVO="$out/consultas.json" node portal-fonte/robo/auditar.mjs --online
 if [[ -s $out/consultas.json ]]; then etapa tabela python3 qa/relatorio-v3.py "$out/consultas.json"; fi
 etapa fontes node -e 'const rows=require(process.argv[1]).consultas;const fail=rows.filter(x=>x.erro);console.log(rows.length,"consultas",fail.length,"falhas");if(fail.length||rows.length!==102)process.exit(1)' "$out/consultas.json"
fi
export CHROME_PATH="${CHROME_PATH:-$(command -v google-chrome-stable || command -v chromium || true)}"
if [[ ${WP_VISUAL:-0} != 1 ]]; then echo "Capturas omitidas"; elif [[ -x $CHROME_PATH ]]; then
 "$CHROME_PATH" --version
 etapa ciclos node qa/ciclos.mjs
 if [[ $modo != --offline ]]; then
  etapa referencia node qa/capturas.mjs https://notjournal.com.br/ referencia
  if [[ ${WP_LIGHTHOUSE:-0} != 1 ]]; then echo "Lighthouse omitido"; elif command -v lighthouse >/dev/null; then
   python3 - "$work/porta" <<'PY' &
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
import os,sys
os.chdir('portal-fonte/dist')
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Path(sys.argv[1]).write_text(str(server.server_port))
server.serve_forever()
PY
   pid=$!
   for n in {1..60}; do [[ ! -s porta ]] || break; sleep .1; done
   if [[ -s porta ]]; then
    export WP_PORT=$(cat porta)
    etapa lighthouse bash qa/lighthouse.sh
   else echo 'Servidor local bloqueado'; falhas=1; fi
   kill "$pid" 2>/dev/null || true; pid=''
  else echo 'Lighthouse CLI ausente'; falhas=1; fi
 fi
 if [[ -s capturas/v3/resultado.json ]]; then etapa comparar node qa/comparar.mjs; fi
else echo 'Instale o Chrome ou defina CHROME_PATH para o Chromium'; falhas=1; fi

echo "Resultados em $out"
exit "$falhas"
