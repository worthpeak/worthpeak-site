import json,gzip,sys
from pathlib import Path
p=Path(__file__).resolve().parents[1]
docs=p/'docs'
src=Path(sys.argv[1]) if len(sys.argv)>1 else docs/'consultas-v3.json'
data=json.loads(src.read_text())
dest=src.with_name('integracoes.md') if len(sys.argv)>1 else docs/'integracoes-v3.md'
with dest.open('w') as f:
 print('#',len(data['consultas']),'de 102 consultas externas\n',file=f)
 print('Medição local em',data['gerado'],'e histórico do servidor em',data['referenciaServidor'],file=f)
 print('O tempo local mede a tentativa até a resposta ou erro, sem tempo de resposta HTTP quando não houve conexão. O servidor informa a última leitura do canal ou ativo e pode ter usado uma URL diferente. Um travessão representa dado não medido.\n',file=f)
 print('|Canal|Origem|Endpoint|HTTP|ms|Recebidas|Aceitas|Registro do servidor|Erro local|Erro remoto|Frequência prevista|Credencial|',file=f)
 print('|'+'---|'*12,file=f)
 for r in data['consultas']:
  if r.get('observacao'): r['erro']='Nota: '+r['observacao']
  cols=['canal','nome','endpoint','http','ms','recebidos','aceitos','registroServidor','erro','erroServidor','frequenciaPrevista','credencial']
  print('|'+ '|'.join('—' if r[k] is None else str(r[k]).replace('|','\\|') for k in cols)+'|',file=f)
if len(sys.argv)>1: sys.exit(0)
with (docs/'tamanhos-v3.md').open('w') as f:
 print('# Tamanhos em bytes\n\nGzip local, sem medição de rede ou Lighthouse.\n\n|Arquivo|Bytes|Gzip|\n|---|---:|---:|',file=f)
 for name in ['index.html','portal.js','redacao.js','estilos.css','inter.woff2']:
  b=(p/name).read_bytes();print('|',name,'|',len(b),'|',len(gzip.compress(b)),'|',file=f)
