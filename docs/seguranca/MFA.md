# Segundo fator na redação

Somente para homologação. A Central inclui cadastro manual TOTP, desafio e verificação. Recuperação assistida e integração real ainda precisam de homologação. Aplicar agora pode bloquear a equipe. Nenhuma mudança foi enviada ao servidor.

O teste usa PGlite com auth.jwt() simulado. Na pasta qa, rode npm ci --ignore-scripts e depois node mfa.mjs. O teste cria e descarta o banco, sem credenciais externas. A sessão com aal2 continua sujeita aos quatro cargos. A rotina técnica usa service_role separadamente.

Em homologação isolada com as migrações 2027 e v2, confira se wp_resumo_jornal ainda tem a definição de v2 antes de substituir. Após preparar o login e a recuperação, teste migrations/mfa_up.sql de portal-fonte com contas de teste. Confirme bloqueio antes do desafio e acesso por cargo após nova sessão aal2. Confira o executor e a renovação da sessão. Para reverter somente esta mudança, migrations/mfa_down.sql restaura a função v2 e remove as quatro políticas extras. Não aplicar se a função tiver mudado.

Referência https://supabase.com/docs/guides/auth/auth-mfa

## Login da Central
O novo build exige TOTP. A senha abre apenas a etapa de verificação por até cinco minutos. Na primeira configuração, digite a chave no aplicativo autenticador. Cancele se não iniciou o cadastro. Um cadastro interrompido pode deixar um fator não verificado no serviço. Em caso de perda, contate a administração para validar a identidade e recuperar o acesso. Não compartilhe a chave nem códigos.

Antes de homologar, defina WP_AUTH_TEST_REF no build conforme LEIA-PRIMEIRO.md. A cópia mantém o destino original. Não faça login real nesta prévia. Sem mfa_up.sql a interface sozinha não impõe a restrição no banco. Os cinco testes de login usam simulações e não exercitam o navegador.
