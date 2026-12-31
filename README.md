[Revisão V3.2 e validação](docs/V3.2.md)

[Atualização V3.1](docs/V3.1.md)

Consulte [a entrega V3 e seus limites](docs/V3.md) antes de instalar.

> **Versão V2** — comece por [Operação e homologação](docs/V2.md). Os relatórios sem o sufixo V2 descrevem a primeira entrega. A cópia pública de redacao.html usa redacao.js. O ZIP continua sem credenciais de produção.

# WorthPeak 2027

Leia PROGRESSO_WORTHPEAK.md e docs antes de ativar serviços. O ZIP inclui código, automações e build materializado na raiz. Não publique o ZIP inteiro em um servidor web. A versão inicial permanece no ZIP original.

## Desenvolvimento

Requer Node 22.15 ou superior com suporte a registerHooks e npm. A validação local usou Node 26.15.1 em Linux. Execute na raiz extraída.

```sh
cd portal-fonte
npm ci
npm run typecheck
npm run build
npm test
cd ..
python3 qa/verificar.py
python3 -m http.server 8080 --bind 127.0.0.1 --directory portal-fonte/dist
```

Abra http://127.0.0.1:8080/. Para atualizar a cópia de distribuição local, execute `node automacao/publicar.mjs` na raiz. Esse comando copia arquivos e mantém o histórico. Não envia nada à hospedagem. O ZIP omite a cópia duplicada de dist. O build recria essa pasta.

## Homologação e deploy

1. Use repositório privado e ambiente separado. Suspenda rotinas de escrita e distribuição antes de conectar Actions. Guarde o release anterior, os arquivos históricos, DNS e backup externo com `bash automacao/backup-editorial.sh /caminho/fora`. Confira com verificar-backup.sh no mesmo diretório.
2. Gere dist, valide as rotas e compare os arquivos com a publicação anterior. Hospede somente os arquivos públicos de dist, preservando permalinks ausentes de edições anteriores. Use HTTPS, CNAME correto, compressão Brotli ou gzip e MIME adequados. Cache curto para HTML e JSON. Use revalidação para portal.js e estilos.css. Mantenha as regras de CSP. Adicione no servidor X-Content-Type-Options nosniff, proteção contra enquadramento e política de permissões restritiva.
3. Revise pesquisa, formulários, fotos, mobile e fallback sem rede. Só promova após revisão. Para reverter, restaure o release e o snapshot correspondentes. Não execute os workflows de publicação em homologação com credenciais reais.
4. O fluxo legado de Pages copia para a raiz e faz push. Configure publicação isolada de dist antes de disponibilizar um repositório que contenha backend. As instruções antigas de FASE4.md são históricas.

## Operação

A origem atual está em portal-fonte/src/source.ts. O cliente consulta a edição, conserva a mais nova e busca o snapshot estático se o serviço falhar ou atrasar. O coletor servidor fica em portal-fonte/robo. A fila editorial de cinco minutos não comprova execução em nuvem. GitHub Actions mantém seus horários, com sincronização HTML a cada seis horas. Para validar fontes rode `node robo/auditar.mjs --online` dentro de portal-fonte. O modo sem opção usa apenas o arquivo local.

Como alternativa de homologação em Linux com Node no PATH, cron e flock, o comando abaixo coleta e atualiza somente edicao.json no diretório servido. Ajuste caminhos. Não habilite em paralelo a outro coletor das mesmas fontes. A coleta completa depende do minuto UTC e dos limites. O arquivo HTML das novas matérias ainda exige rebuild. Use monitoramento de falhas do cron e retenção de logs. Não foi ativado.

```cron
*/5 * * * * cd /srv/worthpeak && WP_WEB=/srv/www/homologacao bash automacao/coleta-5min.sh
```

O robô não exige IA. robo/revisao.mjs recebe um adaptador opcional que deve rodar sem ferramentas e sem permissão de publicar. O retorno é sempre para revisão humana. Não há provedor contratado. O classificador não verifica a veracidade. Não conectar geração automática à publicação.

O menu Redação abre edição local e estúdio. Importe apenas imagens autorizadas. Cada slide é exportado individualmente. O planejamento guarda metadados em localStorage, sem upload ou postagem. A faixa usa src/instagram.json com uma lista de objetos contendo url oficial de post ou reel, image no formato ./img/nome.webp e title. Cadastre apenas publicações verificadas e ordene da mais recente à mais antiga. Não há credenciais Meta.

## Supabase e newsletter

As instruções seguintes substituem o antigo passo único. Crie primeiro um ambiente de teste sem entregas externas. Use jornal/01-assinantes.sql somente após revisar o schema existente. Aplique em seguida migrations/2027_up.sql numa transação de homologação. Configure secrets somente no servidor. JORNAL_CRON_SECRET requer pelo menos 32 caracteres aleatórios. Revise o domínio e o endereço da função. O arquivo jornal/funcao-unica.ts reúne o template e a função. A alternativa modular usa edge-function.ts e template.ts. Não implante ambas.

A cota permite dez tentativas de confirmação por dia e uma por endereço. Até trinta destinatários por edição. A função exige período e segredo. Horários preservados de 08h, 14h e 19h em UTC−3. Agendamento SQL permanece comentado. Use armazenamento de segredos do ambiente. Teste com caixa de captura e provedor simulado. Investigue reservas interrompidas antes de repetir. A cota não considera outros usos da conta.

O papel inicial deve ser atribuído pelo serviço privilegiado em wp_equipe. Verifique em homologação cada papel com JWT próprio, incluindo tentativa sem login, troca de autor e aprovação indevida. A redação do navegador ainda é independente dessas tabelas. Para reverter, desative a função nova, exporte os dados e revise migrations/2027_down.sql. O rollback remove somente as novas estruturas e seus dados. Não execute na produção sem autorização.
