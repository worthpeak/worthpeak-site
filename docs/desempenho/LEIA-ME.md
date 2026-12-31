# WorthPeak • Otimização local da capa

O projeto mantém a revisão 2157 e o conteúdo do pacote testado. Nenhuma mudança em produção. A pasta portal-fonte/dist contém o resultado público. Os arquivos em docs/testes-finais são históricos. Para esta revisão use docs/desempenho.

## Lighthouse 13.9.1 • 30/12/2026

| Perfil | Desempenho | Tempo de bloqueio | LCP | CLS |
|---|---:|---:|---:|---:|
| Celular anterior |77|1080 ms|1,4 s|0,002|
| Celular final |96|220 ms|1,4 s|0,002|
| Computador anterior |66|2110 ms|0,3 s|0,008|
| Computador final |100|10 ms|0,3 s|0,004|

Os quatro relatórios HTML correspondem à linha de base anterior e à rodada final. Acessibilidade e SEO 100, boas práticas 96 nos dois perfis. O teste local bloqueou HTTPS e WebSockets externos, inclusive imagens remotas e Binance. O console registrou a indisponibilidade do WebSocket. Uma medição por perfil e versão. Na versão intermediária com apenas parte das alterações o desempenho foi 72 e 76. O ambiente compartilhado pode variar. A diferença entre rodadas não mede isoladamente o efeito de cada alteração. Repetir com fotos e integrações de rede antes de extrapolar para produção.

A comparação de títulos passou a indexar palavras e reutilizar a seleção quando os dados permanecem iguais. Uma bateria de 15 execuções por implementação com 120 matérias resultou em medianas de 38,77 e 3,42 ms só para a curadoria. A paridade comparou conteúdo e ordem, incluindo duplicatas e ordem inversa. Formatos de data e moeda são reutilizados. A composição da capa é separada das cotações. Seções inferiores usam content-visibility com espaço reservado. A verificação de rolagem percorreu os blocos e rodapé disponíveis com dados locais.

Os 95 testes do portal passaram, além das verificações do banco descartável, backup, comparação de imagens e referências. O teste público anterior permanece histórico. Antes de publicar, executar node robo/prepublicacao.mjs dentro de portal-fonte para conferir novamente as edições e links. A automação remota não foi modificada.
