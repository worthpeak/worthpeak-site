# WorthPeak 2027 • Candidato a lançamento 1

## Conteúdo
O pacote Site contém somente o conteúdo de portal-fonte/dist, CNAME e .nojekyll. Use uma cópia em um ambiente de homologação separado, sem associar o domínio de produção. Em uma hospedagem de teste retire o CNAME antes de configurar um domínio próprio. O pacote Projeto é privado e inclui fontes, histórico e automações. Não o publique como arquivos estáticos. O arquivo CNAME preserva worthpeak.com.br.

Para inspecionar a pasta pública localmente, entre nela, rode python3 -m http.server 8080 --bind 127.0.0.1 e abra http://127.0.0.1:8080. A página consulta serviços públicos remotos. Não faça inscrições de teste no formulário real.

## Evidências de 30/12/2026
Às 02h36 de Fortaleza, a consulta comparou a revisão pública estática 1793 com a dinâmica 1910. A diferença de 234 minutos entre coletas não mede atraso de exibição. Seis IDs estavam apenas no conjunto dinâmico. A sincronização posterior trouxe a revisão 1911, com 120 notícias e 13 séries, usada no build. Os sete erros RSS permanecem registrados na função remota. O coletor alternativo da V3.4 existe no projeto, mas o pacote Site não o instala no Supabase.

A rotina de sincronização arquiva matérias que saem da edição e o backup passou a incluir src/arquivo.json. O script de verificação atualizado espera cinco arquivos. Para backups antigos com quatro, use o verificador da versão correspondente. O teste de falha parcial fixa o relógio no instante simulado do ciclo sem mudar a verificação de datas em produção.

TypeScript, build local, testes direcionados e verificação de backup antes e depois da atualização. Veja testes.txt, links.txt e pacote.txt. Nenhum Lighthouse, envio, deploy ou alteração do banco. A V3.5 continua documentando IA, Meta e Resend, sem ativação real comprovada.

## Antes de publicar
Compare as rotas da hospedagem atual, preserve plataforma e app e guarde a versão anterior para reversão. Não substitua o repositório pelo ZIP estático, pois ele não inclui os fluxos de sincronização. Em homologação confira o horário de coleta, uma notícia nova, sua página direta e a contingência sem rede. Após publicação autorizada, monitore nova coleta e restaure a versão anterior em caso de regressão.
