# WorthPeak • Testes de 30 de dezembro de 2026

Somente homologação local. A pasta pública é portal-fonte/dist. O pacote Projeto é privado e guarda os relatórios em docs/testes-finais. O pacote Site contém somente os arquivos públicos, CNAME e .nojekyll.

## Capa e Lighthouse 13.9.1
Uma execução por perfil e por versão, sequencialmente no Chromium com servidor local. As medições usaram a edição 2157. HTTPS e WebSocket externos estavam bloqueados, inclusive fotos, feed e Binance. O erro no console do WebSocket afeta boas práticas. Esses números não medem a experiência em produção, nem provam que as mudanças causaram toda a diferença. Os relatórios HTML incluem os detalhes.

| Perfil | Desempenho | Acessibilidade | Boas práticas | SEO | CLS | LCP | Bloqueio total |
|---|---:|---:|---:|---:|---:|---:|---:|
| Celular antes |40|94|96|100|0,184|6,2 s|2700 ms|
| Celular depois |77|100|96|100|0,002|1,4 s|1080 ms|
| Computador antes |64|98|96|100|0,044|1,3 s|870 ms|
| Computador depois |66|100|96|100|0,008|0,3 s|2110 ms|

Corrigimos a ordem dos títulos dos destaques secundários, ampliamos os links de categoria e preservamos o espaço da manchete quando a imagem falha. O bloqueio total no computador piorou nessa rodada. Examinar as tarefas longas de portal.js e repetir com acesso a fotos e serviços externos antes de concluir sobre desempenho. A maior tarefa no desktop ficou sem atribuição.

## Integridade
Build e TypeScript concluídos. 93 testes do portal, um teste de comparação de imagens e verificação local do banco descartável. Os 298 documentos e 27.310 referências foram conferidos pelo verificador Python. O verificador Node incluiu 295 páginas e 1.475 indicadores. Os cinco arquivos editoriais foram recuperados e comparados.

## Dados públicos
A consulta separada das 10h51 de Fortaleza encontrou todos os 187 endereços do sitemap público no pacote e nenhuma notícia exclusiva da edição dinâmica. Os sete erros RSS ainda aparecem no servidor. Consulte comparacao-publica.json. A validação de envio, IA externa e publicação social continua pendente. Nenhuma mudança em produção.
