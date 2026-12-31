# WorthPeak • Preparação da publicação de 30/12/2026

## Pacotes
Site contém a saída pública, CNAME e .nojekyll. Projeto contém fontes e automações para integração privada com o repositório existente. Não hospedar o ZIP completo nem substituir o repositório pelo ZIP estático. A versão RC1 é a base de desenvolvimento e não é uma cópia da produção anterior.

## Resultado
Às 10h49 de Fortaleza, o mapa da produção tinha 187 URLs. As 18 que faltavam na RC1 foram recuperadas após a atualização de boletins do GitHub e a sincronização das notícias. As 289 URLs do novo mapa possuem arquivo local. Os 280 HTML anteriores continuam presentes. Foram gerados 298 HTML, incluindo 245 páginas de matérias. A checagem de links cobriu 295 páginas. RSS e os dois mapas passaram pela leitura XML. Build, TypeScript, 76 testes direcionados e restauração local de cinco arquivos aprovados. Não houve Lighthouse nem validação de todos os destinos externos.

## Antes de publicar
Em portal-fonte, com as dependências instaladas, execute node robo/prepublicacao.mjs. A ferramenta consulta os mapas e edições por GET. Falha se a edição local for mais antiga que a cópia estática pública ou se faltar rota publicada. Exibe separadamente erros do servidor e quantidade de notícias dinâmicas fora do pacote. Se houver mudança, reconciliar as matérias atuais e preservar os links antes de recompilar. Os sete erros RSS da função remota não são corrigidos por publicar o site.

Após autorização, registrar a revisão em produção e reservar uma cópia dos arquivos atuais. Integrar em branch separada, preservar outros aplicativos, históricos, domínio e configurações existentes. Publicar somente após revisão. Conferir capa, última notícia, matéria antiga, preços e as duas próximas coletas. Em caso de regressão restaurar a revisão de produção salva, sem apagar edições coletadas no intervalo. Não houve modificação do GitHub, DNS, banco ou função remota nesta etapa.
