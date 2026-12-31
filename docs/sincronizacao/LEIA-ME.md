# Sincronização estática

Proposta local sem ativação. A coleta do Supabase permanece a cada dois minutos. O workflow de geração do portal passa de quatro para até 24 execuções agendadas por dia, no minuto 34 de cada hora. Isso pode elevar o consumo de minutos e armazenamento do GitHub Actions. O horário real depende da fila do serviço. A solicitação de build do Pages agora gera erro visível se falhar. Não confirma a conclusão da publicação.

O monitor verifica as edições no Supabase, no checkout do repositório e no arquivo público, nessa ordem. O limite proposto de 90 minutos inclui margem de 30 minutos. O código 1 indica atraso ou falha de leitura. Fora do GitHub Actions a referência do repositório é o arquivo local. Em caso de alerta, verifique os horários, as execuções da sincronização e o histórico do Pages antes de nova publicação.

A reprodução usa as respostas públicas anteriores 2406 e 2150 e simula um checkout igual ao site. Não identifica a causa histórica do atraso. Os cinco testes são locais. Os workflows foram analisados como YAML e seus comandos conferidos com bash -n. Nenhum workflow remoto foi disparado.

## Verificação da edição publicada

Após a etapa de sincronização, inclusive quando não houver mudança, o fluxo candidato consulta o edicao.json público até seis vezes, com intervalos de 10, 20, 30, 60 e 60 segundos. A confirmação exige JSON equivalente ao arquivo do checkout ou uma edição válida com revisão e horário posteriores. O segundo caso indica que outra edição já avançou. Este teste não confirma a atualização do HTML, dos scripts ou de todos os caches. Uma falha sinaliza necessidade de investigação. Não dispara novo envio.

Para reproduzir os testes sem rede, execute python qa/sincronizacao-local.py na raiz com PyYAML e Bash. O arquivo fluxo.txt mostra, por cenário, quantidades simuladas de push, pedidos de build e verificações, seguidas do código de saída esperado. Os dois últimos passos do workflow usam comandos substitutos em diretório temporário. Em portal-fonte, rode node --test --test-concurrency=1 tests/confirmar-site.test.mjs tests/defasagem.test.mjs com Node 24. Não houve execução no GitHub.
