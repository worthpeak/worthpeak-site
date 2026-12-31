# WorthPeak V3.4 • 30 de dezembro de 2026

## Escopo da entrega

A raiz contém o projeto, os documentos e a cópia gerada. A pasta portal-fonte/dist contém os arquivos públicos para homologação. Não publicar o ZIP inteiro. Não houve deploy, envio, migração ou alteração de agendamento. O coletor atualizado está no código local. A função de produção precisa receber a alteração separadamente em uma implantação autorizada. A edição preserva o registro dos erros originais.

## Fontes

Baixamos as páginas oficiais de Anatel, ANEEL, Anvisa, Turismo, Planejamento, Transportes e Comunicações. No teste isolado, simulamos uma falha inicial de RSS e fornecemos ao leitor a página real de cada órgão. O leitor percorre os objetos de notícia com dados de imagem aninhados sem executar JavaScript, restringe links ao órgão e filtra estado, título e data. Encontrou 27 chamadas aceitas antes da deduplicação entre fontes. O RSS da CNC sem www trouxe seis. Em fontes.txt constam canal, caminho usado, contagem e data do primeiro item. Os RSS originais continuam com erro no servidor. Não repetimos as 102 consultas.

## Atualização e mercado

O arquivo público estático baixado era a revisão 1793 de 01h40 UTC e a função pública retornou 1868 de 04h10 UTC. Havia 117 IDs comuns em 120. A diferença de 150 minutos entre coletas não mede o atraso na tela. A sincronização estática tem uma rotina de seis em seis horas. O cliente busca a edição dinâmica a cada minuto com a aba visível. Chamadas simultâneas agora usam a mesma requisição.

Na reprodução local com o HTML e o JS do site público e as respostas baixadas, noticia.html?id=ext-m9uu4i-1ieghk exibiu a matéria sobre fraude contra o INSS ausente na 1793. A navegação direta no Chromium deste ambiente falhou na validação do certificado. Não foi verificada a atualização contínua em uma sessão pública. A cópia do pacote passou de 1611 a 1868. Foram preservados os 186 permalinks antigos, com 222 páginas de matérias no novo pacote.

As 13 séries apresentaram valores positivos e passaram pelo validador da edição. Consulte series.csv para datas e origens, incluindo IBOV, ABEV3 e BBDC4. A presença desses ativos na edição não comprova acesso direto à brapi com as credenciais locais. Não houve conferência independente dos preços.

## Verificações

TypeScript, compilação, 64 testes direcionados e verificação de links. Total de 275 documentos HTML, 272 cobertos pelo verificador. Sitemaps e RSS passaram pela leitura XML. Foram ajustadas imagens sociais da capa e a seleção de notícias recentes. As auditorias npm dos dois arquivos de dependências retornaram zero alertas. A auditoria de dependências não cobre permissões ou todo o código.

Prévias locais em 320, 390 e 1440 pixels, sem transbordamento horizontal na capa. Carregamos a fotografia principal da Agência Brasil e bloqueamos as demais imagens externas para limitar o teste. Não houve Lighthouse, validação completa ou teste de carga. As capturas do histórico da V3.3 ficam em docs/v33.

Para visualizar a partir da raiz, use python3 -m http.server 8080 --bind 127.0.0.1 --directory portal-fonte/dist e abra http://127.0.0.1:8080. Para reproduzir os testes direcionados dentro de portal-fonte com dependências instaladas, use node --import ./loader.mjs --test --test-concurrency=1 tests/collector.test.ts tests/portal2027.test.mjs tests/v33.test.mjs tests/v34.test.mjs tests/edition.test.ts
