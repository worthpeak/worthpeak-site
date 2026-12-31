"""Prepara uma cópia isolada da fonte. Nunca cria projetos ou aplica SQL."""
import shutil,sys,re,tempfile,json
from pathlib import Path
ref=sys.argv[1]
if not re.fullmatch('[a-z0-9]{20}',ref) or ref=='flppihmxqirwrfoxxkrw':
 raise SystemExit('Use somente uma referência diferente de produção')
base=Path(__file__).resolve().parents[1]
dest=Path(tempfile.mkdtemp(prefix='worthpeak-hml-'))/'portal-fonte'
shutil.copytree(base/'portal-fonte',dest,ignore=shutil.ignore_patterns('node_modules','dist','.env*','*.log','.cache'))
for p in dest.rglob('*'):
 if p.suffix not in ['.ts','.tsx','.js','.mjs','.sql','.html','.json']: continue
 text=p.read_text()
 fixed=text.replace('flppihmxqirwrfoxxkrw',ref)
 if p.parent.name=='jornal' or p.name in ['build.mjs','checks.mjs']:
  fixed=fixed.replace('https://worthpeak.com.br','http://127.0.0.1:8080')
 if p.name in ['funcao-unica.ts','edge-function.ts']:
  fixed=fixed.replace('https://api.resend.com/emails','https://example.invalid/emails')
 if text!=fixed:p.write_text(fixed)
(dest/'crescimento.json').write_text(json.dumps(dict.fromkeys(['searchConsole','adsense','home','article','audiencia'],'')))
print(dest)
