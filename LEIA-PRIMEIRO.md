# RC4.2 • revisão 2482 • Leia docs/rc42/LEIA.md. As seções abaixo são históricas.

# RC4.1 • instalador de homologação da redação em docs/instalacao/LEIA-ME.md. Sem alteração no site público.

# RC4.1 • revisão 2441

Os 18 endereços ausentes na RC4 foram recuperados. A comparação de 30/12 às 23h16 UTC está em docs/rc41. A cópia local agora bloqueia a perda de arquivos de matérias da raiz ou de seus endereços no mapa. Rode node qa/rotas.mjs para testar a proteção. Compare novamente com o site via node robo/prepublicacao.mjs em portal-fonte antes de publicar. A verificação é pontual. Os sete feeds ainda apresentam erros no servidor. Os relatórios anteriores são históricos.

# Sincronização • proposta local em docs/sincronizacao/LEIA-ME.md. A saída estática permanece a da RC4.

# RC4 • veja docs/leitores/LEIA-ME.md. Revisão local 2407. Relatórios anteriores são históricos.

# Central e banco • veja docs/integracao/LEIA-ME.md. Testes locais sem alteração remota.

# Recuperação assistida • veja docs/recuperacao/LEIA-ME.md. Migração opcional somente para homologação. Não aplicada remotamente.

# Cadastro de autenticador reserva • veja docs/reserva/LEIA-ME.md. Esta atualização substitui as instruções anteriores sobre cadastro de segundo dispositivo.


# Login isolado • consulte docs/homologacao/LEIA-ME.md. Com WP_AUTH_TEST_REF a saída agora é portal-fonte/dist-homologacao.

# Revisão financeira • consulte docs/ia/LEIA-ME.md. Inclui Instagram, newsletter e coletor.

# Instagram • consulte docs/instagram/LEIA-ME.md. Inclui as revisões do coletor e da newsletter.

# Newsletter • consulte docs/newsletter/LEIA-ME.md e resultado.json. O pacote privado inclui as revisões anteriores do coletor.

# Teste das sete fontes públicas

Execute node qa/fontes-reais.mjs com Node 24 na raiz. A rotina lê a edição pública e as sete fontes em sequência, salva os resultados progressivamente e reproduz as respostas em memória. O relógio é ajustado ao próximo ciclo completo apenas no teste, sem alterar o sistema. O intervalo de espera após falha é removido na cópia local. Outras fontes não participam desse ensaio.

Na base 2388, seis das 27 notícias entraram na seleção local de 120. Consulte docs/coletor/fontes-reais.json para os links e resultados individuais e regressao.txt para os 29 testes. A seleção não foi gravada no portal. O ZIP é privado.

# Coletor revisado após a RC3

O site público permanece idêntico à RC3. A função candidata está em servidor/worthpeak-edicao. Consulte docs/coletor/testes.txt. Na raiz, execute deno check --no-config servidor/worthpeak-edicao/index.ts e deno run --no-config qa/ciclo-deno.mjs. O ensaio usa dados fictícios em memória para as sete fontes, o relógio e o banco. A revisão 2206 é simulada. Faltam homologação no Supabase isolado e ativação. Nenhuma migração, tarefa ou função remota foi modificada.

# WorthPeak • entrega privada de 30/12/2026
 
RC3 • Consulte docs/sincronia/LEIA-ME.md para a correção do armazenamento local e a validação da capa. Os dados abaixo descrevem a etapa RC2.

O ZIP do projeto contém fontes e rotinas privadas. Nunca publique sua raiz. O pacote Site contém somente a saída estática, CNAME e .nojekyll. Não há implantação automática nesta entrega.

## Notícias
Às 15h39 UTC o endpoint dinâmico respondia com revisão 2212, uma notícia além da cópia local 2205. GitHub main e arquivo público estavam na 2150. As cadências são diferentes. O arquivo estático é contingência. As revisões remotas avançaram sete vezes entre 15h24 e 15h38 UTC. Nenhum cron foi alterado. A resposta da API não comprova a edição visível a cada leitor.

A pasta servidor/worthpeak-edicao contém uma candidata separada baseada na função remota, com coletor atualizado e alternativas para RSS inválido ou vazio. As sete páginas oficiais retornaram 27 itens no teste local. A função ainda precisa de teste em Deno isolado com banco de homologação e agendador de teste. O ensaio node qa/edge-local.mjs cobre apenas GET com banco simulado. Não copiar essa pasta para a hospedagem pública.

## Redação
O build padrão preserva o destino original. Para homologar, use WP_AUTH_TEST_REF com a referência de 20 caracteres de um projeto separado durante npm run build em portal-fonte. Isso direciona a autenticação e o REST da Central ao projeto de testes. As notícias continuam públicas. Siga docs/seguranca/MFA.md. Teste cadastro, segundo dispositivo, recuperação assistida e limites de tentativas no serviço antes de ativar a exigência do banco. A interface trata HTTP 429. O servidor define o limite. Não há recuperação automática.

## Evidências
Veja docs/final para capturas com fotos externas bloqueadas, login simulado, comparativo, testes e três rascunhos sem IA. O teste visual cobre a capa e o login em duas larguras. Não é uma homologação integral. Para repetir, use CHROME_PATH apontando para Chromium e node qa/login-local.mjs na raiz com as dependências de qa instaladas.

A última newsletter consultada, manhã de 30/12, tinha um destinatário e zero falhas internas. Entrega depende de eventos do Resend. Não havia credenciais disponíveis de modelo, Meta ou Resend nem projeto separado de homologação. Consulte docs/v35/LEIA-ME.md para os adaptadores. Os resultados antigos em docs são históricos. Nada foi enviado ou publicado.
