# WorthPeak V3.3 • 30 de dezembro de 2026

Base recebida em WorthPeak-Codigo(1).zip. A raiz contém o site compilado e o projeto. Para testar a versão pública localmente, sirva apenas portal-fonte/dist em localhost. Não publique o pacote inteiro. Nenhum agendamento, banco ou serviço remoto foi alterado.

## Capa
As capturas capa-390 e capa-1440 usam a edição estática e a imagem da Agência Senado carregada de uma cópia local da URL da matéria. Demais recursos externos bloqueados durante a prévia. Sem rolagem horizontal nessas duas larguras. A referência tem foto de abertura com texto sobreposto. A nova versão conserva o preto e branco WP, usa Inter e mantém uma alternativa textual se a foto falhar. A captura antiga foi feita sem fotos externas. A seleção por URL e termos em inglês e espanhol é heurística, só na capa. Não traduz nem apaga as fontes.

## Atualização
O ZIP trazia a revisão 1611. O histórico informado do GitHub indicava 1793. A resposta pública da função worthpeak-edicao de 03:58 UTC foi 1862 com 120 itens. A reprodução dessa resposta no navegador local exibiu a revisão 1862 no título do horário da coleta e links para ext-l7cone-14fptqo, ausente na 1611. O título em espanhol do Cade não apareceu. O teste comprova a troca local. Não mede o atraso de leitores nem comprova a publicação da V3.3. A consulta por minuto com aba visível e a proteção contra regressão de data já existiam. A cópia de emergência permanece a original. O agendamento de dois minutos foi preservado.

## Consultas
A tabela anexa é a execução anterior, sem repetição. Dos 32 alertas, 21 indicavam filtro sem aceites. Agora se há itens lidos, a ausência de aceites vira observação. Sem itens continua erro. CNC devolveu 301 para o domínio sem www, agora usado diretamente. As cotações IBOV, BBDC4 e ABEV3 permitem BRAPI_TOKEN no ambiente privado da auditoria. Sem autorização do provedor o erro 401 pode persistir. Não coloque a chave no código nem no pacote.

Os sete órgãos compartilham um leitor de índices Volto com data de publicação, origem, escopo do órgão e busca alternativa. O HTML da Anatel continha registros antigos e a busca retornou manutenção. A recuperação das sete fontes continua sem comprovação real. Os testes usam respostas controladas. As mudanças locais do coletor não atualizam a função remota automaticamente.

## Verificação leve
TypeScript e build concluídos, 239 HTML. Passaram 33 testes dos arquivos collector e portal2027 e 8 novos de v33. Não houve suíte completa nem Lighthouse. Não reutilize pontuações da versão anterior.

O validador agora omite o navegador por padrão. WP_VISUAL=1 habilita capturas e WP_LIGHTHOUSE=1 em conjunto habilita Lighthouse. WP_RETOMAR aceita somente o nome da pasta de uma execução V3.3 dentro de validacao. Reaproveita consultas sem erro de até 30 minutos e capturas válidas do mesmo código. Build e verificações básicas são refeitos. A função de retomada não passou por uma execução completa. Não inicie a validação pesada no notebook durante a investigação do desligamento.
