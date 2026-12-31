# Revisão financeira assistida

Em portal-fonte, rode node --import ./loader.mjs --test --test-concurrency=1 tests/{ia-financeira,seguranca,v35,portal2027}.test.mjs com Node 24 e dependências instaladas.

As verificações comparam as medidas numéricas sugeridas com título e resumo originais. Uma divergência deixa a pauta sem sugestão e com alerta para revisão humana. O filtro é conservador. Ele pode recusar formas equivalentes e não identifica toda inversão de sentido ou troca de valores entre entidades. Confira a matéria na fonte antes de aprovar.

A entrada JSON acima de 3000 caracteres é encaminhada à revisão manual. O intervalo de 20 segundos vale por instância do adaptador. A cota diária depende do diretório privado compartilhado. Os testes usaram respostas simuladas, sem ativação de provedor ou publicação.
