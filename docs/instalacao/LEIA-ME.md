# Preparação da redação em projeto de testes vazio

A ferramenta gera texto SQL localmente. Não se conecta ao Supabase. O modo padrão ensaia as migrações e termina com rollback. O modo instalacao gera um script que, se executado, confirma a transação. Use somente em um projeto descartável, separado da produção.

1. Com as dependências de qa instaladas, execute node qa/instalacao.mjs para repetir os testes PGlite sem rede. O teste substitui o esquema Auth por uma simulação e omite a extensão pgcrypto.
2. Defina WP_AUTH_TEST_REF com a referência de um projeto de teste vazio. Na raiz, execute node automacao/preparar-homologacao.mjs > ensaio.sql.
3. Confira manualmente o projeto aberto no editor SQL e a referência escrita no cabeçalho. O gerador recusa o identificador conhecido de produção, mas o SQL copiado não verifica o endereço da conexão. Não execute em produção. O script recusa tabelas e visualizações preexistentes no esquema public, usuários Auth ou a função de resumo anterior.
4. Somente após o ensaio bem-sucedido em homologação, gere o arquivo persistente com node automacao/preparar-homologacao.mjs instalacao > instalacao.sql. A execução remota depende de autorização e não foi realizada.
5. Para validar a interface, use a mesma referência no build de homologação. Cadastre apenas contas de teste depois da instalação. Consulte docs/homologacao e docs/recuperacao. O pacote não provisiona usuários, funções Edge, segredos ou agendamentos.

As oito tabelas cobrem a equipe editorial, pautas, rotinas, execuções, recuperação, confirmações, assinantes e envios. O banco do coletor de notícias não faz parte deste instalador.
