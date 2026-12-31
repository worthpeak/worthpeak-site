# WorthPeak • Revisão defensiva de 30 de dezembro de 2026

Base otimizada, revisão de conteúdo 2157. Alterações somente em cópia privada. Não houve alteração no GitHub, no Supabase remoto, no agendamento ou no domínio. O pacote Site contém arquivos públicos. Guarde o Projeto em ambiente privado. Os relatórios anteriores de desempenho se referem à versão anterior. O arquivo da skill pessoal não estava disponível.

## Os 14 pontos da imagem

| Item | Controle e limite da evidência |
|---|---|
| 1. Área administrativa | A rota de redação é pública. Sem sessão, o teste local viu o formulário. A autorização dos dados depende do servidor. |
| 2. IDs de outros usuários | No banco descartável, o jornalista não leu a pauta de outro autor e não pôde trocar o autor. A política de equipe retornou apenas o próprio registro para os quatro perfis. |
| 3. Chave de API | A Central verifica o formato da chave publicável antes da requisição. Os controles de publicação também verificam padrões de segredos. O formato sozinho não autoriza acesso. |
| 4. Alteração de preço | O portal de notícias não implementa checkout de produtos nesta entrega. Cotações informativas não autorizam cobrança. |
| 5. Quantidade negativa | Não há carrinho no escopo. |
| 6. Confirmação Pix | Não há integração de cobrança Pix no escopo. |
| 7. Cupons | Não há resgate de cupons no escopo. |
| 8. Premium | Não foi identificado acesso premium pago neste portal. Reavaliar antes de integrar assinaturas pagas. |
| 9. Perfil administrativo no cadastro | Os quatro perfis da aplicação não puderam alterar diretamente cargos ou remover membros no banco de teste. A administração de cargos permanece separada. |
| 10. Códigos | O teste local cobre cota de confirmação e duplicidade de edição da newsletter. Limites de login e validade de códigos do provedor real não foram confirmados. |
| 11. IA | Textos sinalizados seguem para revisão manual, sem consulta ao modelo. Quando presente, o trecho de evidência deve coincidir com a notícia. A triagem é heurística. Não libera postagem automática. |
| 12. Conteúdo no navegador | A lista da página 404 cria elementos com texto. A prévia do jornal diferencia texto fornecido por link de notícia verificada. Políticas de conteúdo nas 298 páginas, incluindo scripts auxiliares autorizados por hash. A política de estilo ainda permite estilos inline. |
| 13. Credenciais no GitHub | Novas exclusões e controle de publicação no fluxo de sincronização. Verifica arquivos de texto e nomes sensíveis na cópia local, sem exibir valores. Não inspeciona todo histórico, arquivos binários ou outros repositórios. |
| 14. Banco | Testes com PGlite e papéis simulados negaram consultas anônimas a seis tabelas. Os quatro perfis não leram diretamente a lista de assinantes. Falta confirmar a equivalência das políticas remotas. |

## Operação

A sessão da redação expira localmente em até uma hora ou no prazo menor do token. A limpeza cancela solicitações em curso e respostas antigas não repõem o painel. A validade remota é determinada pelo provedor. O controle em portal-fonte/robo/seguranca.mjs roda via npm test e antes do git add do fluxo automacao-portal.yml quando este pacote for incorporado ao repositório. Ele exige o build da pasta dist. Caso mude o JavaScript inline das páginas auxiliares, revise a alteração e atualize os hashes correspondentes.

Antes de publicar, atualizar a edição, conferir os links com robo/prepublicacao.mjs, rodar npm run build e npm test em portal-fonte e homologar perfis em Supabase separado. Confirmar autenticação multifator da equipe, limites de login, papéis e permissões reais. As auditorias npm são pontuais e não garantem ausência de falhas. Os testes de navegador rodaram localmente com acesso remoto bloqueado.

Referência de controle de acesso: https://supabase.com/docs/guides/database/postgres/row-level-security
