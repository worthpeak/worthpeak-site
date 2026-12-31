"""Verifica o controle de fluxo sem credenciais, repositório real ou rede."""
import os, subprocess, tempfile, pathlib, yaml
root=pathlib.Path(__file__).resolve().parents[1]
steps=yaml.safe_load((root/'.github/workflows/automacao-portal.yml').read_text())['jobs']['sincronizar']['steps']
assert 'confirmar-site.mjs' in steps[-1]['run']
assert 'git push' in steps[-2]['run']
with tempfile.TemporaryDirectory() as tmp:
 d=pathlib.Path(tmp)
 (d/'portal-fonte').mkdir()
 for name in ('git','gh','node','npm','date'):
  f=d/name
  f.write_text("""#!/bin/bash
cmd=${0##*/}
echo "$cmd $*" >> "$LOG"
case "$cmd $1" in
 'git diff') [[ $MODE == igual ]];;
 'git push') [[ $MODE != conflito ]];;
 'gh api') [[ $MODE != recusado ]];;
 'node --experimental-strip-types') [[ $MODE != antigo ]];;
 *) exit 0;;
esac
""")
  f.chmod(0o700)
 for mode,expected in [('igual',(0,0,1,0)),('normal',(1,1,1,0)),('recusado',(1,1,0,1)),('antigo',(1,1,1,1)),('conflito',(3,0,0,1))]:
  log=d/mode
  for step in steps[-2:]:
   run=subprocess.run(['/bin/bash','-eo','pipefail','-c',step['run']],cwd=d,env={'PATH':tmp,'LOG':str(log),'MODE':mode,'GITHUB_REPOSITORY':'local/simulado'},capture_output=True)
   if run.returncode:break
  calls=log.read_text()
  result=(calls.count('git push'),calls.count('gh api'),calls.count('confirmar-site.mjs'),run.returncode)
  assert result==expected,(mode,result,run.stderr)
  if mode=='conflito':assert calls.count('npm run sincronizar')==2
  print('OK',mode,result)
