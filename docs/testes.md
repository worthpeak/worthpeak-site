# Testes locais
Node 26.15.1, npm com cache local. O projeto inicial não instalou com o lock antigo. Após adaptação o build usa React e React DOM 19.3.1, Lucide React 0.560.0, esbuild 0.28.2 e TypeScript 5.9.3. O carregador de testes e SSR passou de tsx para registerHooks e esbuild. A troca de versão de Lucide requer conferir os ícones no navegador.

- Typecheck de src aprovado. O escopo não inclui Deno nem SQL.
- 48 testes em 7 arquivos passaram. Contagem detalhada com node --import ./loader.mjs --test --test-isolation=none tests/*.test.* em portal-fonte.
- 236 rotas geradas, 1180 indicadores e 134 destinos no verificador do build. Somando páginas públicas auxiliares foram 239 HTML e 21750 referências locais, incluindo âncoras. XML parseado. Uma manchete h1 por página.
- 186 permalinks preservados, 42 restaurados de HTML legado em src/arquivo.json. Trechos contendo HTML truncado foram omitidos. Datas sem segundos no original mantêm precisão de minuto. Conferir fontes, direitos e eventuais duplicidades antes da publicação.
- Capa gerada com cinco chamadas do plantão e 14 endereços distintos de matérias no conteúdo principal. 120 notícias no snapshot. A editoria de inteligência artificial sem resultados ficou oculta e noindex.
- Testes de falha total ou parcial do coletor, títulos extensos, resolução, revisão opcional e bloqueio de envio com ambiente isolado. Backup e restauração dos quatro arquivos editoriais conferidos. Sem e-mail, publicação ou escrita em produção.
- Consulta de 85 canais e 17 entradas financeiras sem sucesso de rede confirmado. O relatório de integrações separa o registro anterior do teste atual.

## Validação visual pendente
O Chrome e Firefox não iniciaram no isolamento local e o servidor não pôde criar socket. Não existem capturas antes/depois, medições computadas ou ciclos visuais concluídos. A inspeção estática não testa cliques, hidratação, lentidão real nem sobreposição. A ferramenta web permitiu leitura textual parcial da referência.

Em ambiente isolado de QA com Playwright instalado e Chromium disponível, sirva o original e o build em portas locais distintas. Na raiz execute os comandos abaixo. O script usa navegação pública, recusa métodos diferentes de GET e bloqueia WebSockets. Verifique erros de rede esperados pelo bloqueio de APIs.

```sh
node qa/capturas.mjs http://127.0.0.1:8081/ antes
node qa/capturas.mjs https://notjournal.com.br/ referencia
node qa/capturas.mjs http://127.0.0.1:8080/ depois
```

Comparar as oito larguras em três rodadas, primeiro estrutura, depois texto e espaçamento, por fim consistência e interação. Conferir menu, busca, dispositivos pequenos, anúncios ausentes, modo escuro, falha de foto, rede lenta, clipboard e canvas. Não usar contas reais.
