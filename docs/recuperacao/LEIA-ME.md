# Perda de todos os autenticadores

Proposta para ambiente de homologação separado. Execute node qa/recuperacao.mjs com as dependências de qa instaladas. O banco PGlite, as sessões e os níveis de autenticação são simulados. A migração recuperacao_up.sql depende das migrações 2027, v2 e mfa. Confirme acesso do proprietário da função a auth.sessions no projeto de teste e compatibilidade com os campos id, user_id e created_at. Não conceda acesso direto a essa tabela aos usuários.

## Atendimento assistido

1. Registre o incidente sem senhas, chaves nem códigos. Identifique o usuário pelo UUID validado no diretório da equipe. O operador autorizado deve manter a conta suspensa enquanto investiga.
2. Em homologação, sob o proprietário do banco, insira uma linha em wp_recuperacao para essa pessoa ou atualize a existente com suspensa=true e corte=clock_timestamp(). Verifique que novas consultas às pautas e ao resumo foram bloqueadas. Dados já vistos ou baixados não são apagados.
3. Confirme a identidade por canal independente já cadastrado e valide a solicitação com outro responsável. Sem confirmação, mantenha a suspensão. Use a administração oficial do Auth para invalidar sessões e tratar fatores perdidos. Se houver suspeita de comprometimento, proteja também e-mail e senha.
4. Com a suspensão mantida, valide o novo autenticador na etapa de login. A Central ainda pode recusar a leitura da equipe. Confira o cadastro no Auth. A migração não substitui esse trabalho nem remove fatores.
5. Após a verificação, o operador autorizado altera somente o registro correspondente para suspensa=false e corte=clock_timestamp() na mesma operação. Exija novo login com segundo fator. Confira o cargo, o bloqueio da sessão antiga e o acesso de outro editor. Não apague o corte.
6. A reversão recuperacao_down.sql bloqueia a operação enquanto houver registros, inclusive contas restauradas. Preserve esses controles. O teste de reversão usa apenas dados descartáveis.

A proteção cobre as quatro tabelas editoriais e a função de resumo para o papel authenticated. Não invalida credenciais de serviço, arquivos locais ou outros sistemas. A presença da sessão é uma verificação adicional aos controles normais de validade do token.

Referência https://supabase.com/docs/guides/auth/sessions
