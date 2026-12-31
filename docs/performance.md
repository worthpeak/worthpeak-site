# Performance
Medição de arquivos da cópia final, em bytes. Gzip calculado localmente no Python. O tamanho na rede depende do servidor.

| Arquivo | Original do build final | Gzip local |
|---|---:|---:|
| index.html | 39916 | 10648 |
| portal.js | 500995 | 156948 |
| estilos.css | 54593 | 13667 |
| inter.woff2 | 46704 | 46705 |

HTML pré-renderizado, fonte local com preload, WebP local, imagens secundárias com carregamento tardio e prioridade da foto principal. O temporizador redundante de um segundo na faixa de cotações foi removido. JS compartilhado subiu de 462941 para 500995 bytes. Separar módulos pesados e medir em aparelho físico continua pendente. As fotos remotas afetam LCP e disponibilidade.

Sem resultados Lighthouse, LCP, CLS ou INP. Metas de 95 para performance, acessibilidade e boas práticas, 100 para SEO, LCP ≤ 2,5 s, CLS ≤ 0,1 e INP ≤ 200 ms aguardam medição. Confirmar contraste, teclado, leitores de tela e zoom em navegador real.
