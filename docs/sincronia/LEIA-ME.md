## RC3 • 30/12/2026

A cópia estática 2205 foi mantida como base de comparação. A resposta pública 2236 foi coletada uma vez e reproduzida no Chromium local. O teste compara os títulos visíveis com os IDs ausentes da edição estática e confere a revisão no armazenamento do navegador. A indisponibilidade simulada afeta a API de notícias, mantendo o site local acessível. Não houve teste de produção. O limite de tempo de validade das notícias pode alterar a seleção em execuções futuras.

Para repetir na raiz com Playwright instalado em qa e CHROME_PATH configurado, rode node qa/sincronia.mjs docs/sincronia/2236.json. Sem argumento, o teste consulta a edição pública atual. Use um perfil de teste. A rotina descarta a sessão ao terminar.
