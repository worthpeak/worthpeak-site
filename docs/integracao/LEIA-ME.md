# Central e banco local

A Central verifica o cargo a cada minuto com a página visível, ao recuperar o foco e ao retornar à aba. Se o acesso mudar ou não puder ser confirmado por falha de rede, o painel encerra a sessão local. Isso não apaga conteúdo visto anteriormente. A proteção no servidor depende da aplicação das políticas em ambiente homologado.

O teste usa Chromium e PGlite com as migrações reais do pacote. Auth, transporte REST e relógio do navegador são simulados. Não mede a latência do Supabase. Prepare o build fictício descrito em docs/homologacao/LEIA-ME.md e execute node qa/central-banco.mjs na raiz com CHROME_PATH configurado e dependências de qa instaladas.
