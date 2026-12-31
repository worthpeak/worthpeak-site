# Login de homologação

O build padrão usa portal-fonte/dist. A variável WP_AUTH_TEST_REF direciona o login e REST da Central a um Supabase separado e gera portal-fonte/dist-homologacao. Não use essa pasta para publicação. A edição pública de notícias continua com o endereço original. Não há projeto remoto de teste conectado.

Para repetir a simulação, execute em portal-fonte o comando WP_AUTH_TEST_REF=aaaaaaaaaaaaaaaaaaaa npm run build. Depois, na raiz, com Playwright instalado em qa e CHROME_PATH configurado, execute node qa/login-homologacao.mjs. O endereço fictício só serve para esse teste. As chamadas são interceptadas pelo navegador. Os tempos de expiração usam relógio virtual. O teste HTTP 429 cobre a resposta da interface, sem medir o limite do serviço. A recuperação assistida continua pendente de teste remoto.

A verificação do build padrão foi executada em cópia isolada. Os arquivos públicos originais foram preservados. A pasta temporária com a referência fictícia não integra o ZIP.
