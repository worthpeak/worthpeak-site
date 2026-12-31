# WorthPeak V3.5 • Integrações em homologação

A interface e o build estático continuam os da V3.4, revisão 1868. As mudanças são nas ferramentas de servidor. Preserve o projeto completo em ambiente privado. Apenas portal-fonte/dist contém os arquivos destinados ao site. Não houve implantação nem envios. Use Node 24 e execute os comandos abaixo dentro de portal-fonte.

## Comparação pública

    node robo/comparar-edicoes.mjs

Dois GET sequenciais. Em 30/12 às 04h27 UTC a revisão dinâmica 1876 estava 166 minutos à frente da estática 1793. Quatro IDs só apareciam na dinâmica. As duas tinham 120 itens. O teste não mede o tempo até a renderização no navegador. A coleta dinâmica avançou uma revisão em dois minutos entre as observações 1875 e 1876. Sete erros continuam no servidor, que não recebeu o coletor local.

## Redação e Instagram

    node robo/homologar.mjs previa

Lê a cópia local, ou um arquivo de edição passado como último argumento. Busca pautas das últimas 48 horas e prepara até três rascunhos de fontes distintas. A execução registrada em rascunhos.json filtrou três manchetes por idioma. Não há imagens licenciadas anexadas nem aprovação automática. Conferir texto e fonte antes de usar.

    node robo/homologar.mjs ia

Modo opcional. Só habilite com modelo autorizado. Usa o adaptador existente em uma pauta. Variáveis privadas WP_IA_ATIVA=sim, WP_IA_PROVEDOR (local, groq ou gemini), WP_IA_MODELO, WP_IA_LOG (pasta absoluta privada), WP_IA_LIMITE_DIA (1 a 100) e WP_IA_CHAVE para provedores remotos. O modo local espera o servidor na porta 11434. O modo remoto transmite a pauta e pode consumir créditos. A sugestão não substitui o texto aprovado.

    node robo/homologar.mjs meta /caminho/privado/pauta.json

O arquivo deve conter um único objeto de posts. Após aprovação humana, informe aprovada, credito e imagens com url HTTPS de JPEG, width 1080, height 1350 para feed e autorizada. Configure META_VERSAO, META_CONTA e META_ORIGEM_MIDIA. Verifica os campos declarados sem baixar o JPEG, testar permissões ou publicar.

## Entregas da newsletter

    node robo/homologar.mjs recibos ../docs/v35/envios.json

O exemplo usa três totais agregados reais de 29/12. Sem recibos ou eventos disponíveis, as três entregas ficam pendentes. Para conferir, use uma cópia privada com recibos no formato {"edicao":"2026-12-29-noite","recibo":"ID"} extraídos de aceito_provedor e eventos exportados do provedor no formato {"type":"email.delivered","data":{"email_id":"ID"}}. Não inclua dados pessoais. O comando não autentica a origem do arquivo. Eventos duplicados são contados uma vez, conflitos ficam separados e eventos não associados são ignorados. Não compartilhe os arquivos de entrada.

## Testes

    npm run teste:integracoes

Oito novos testes locais. O registro testes.txt inclui também 21 testes anteriores de portal2027. Não houve Lighthouse, teste de carga, envio real ou uso de modelo externo. A pasta docs/v34 contém a validação da interface anterior.
