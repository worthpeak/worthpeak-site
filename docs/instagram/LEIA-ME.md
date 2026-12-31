# Instagram • 30 de dezembro de 2026

Na pasta portal-fonte, execute node robo/reservas.mjs com META_RESERVAS apontando para o diretório privado persistente do executor. O relatório local é somente leitura. Ele não consulta a Meta nem mostra tokens, legendas ou identificadores.

- confirmadas indica recibo final salvo localmente.
- incertas indica que o processo chegou à etapa final sem gravar confirmação. A chamada pode ou não ter ocorrido.
- semConfirmacao inclui reservas antigas, processos em andamento e interrupções anteriores à etapa final.
- inconsistentes indica registro inválido ou sem reserva.

Após o término do processamento, confira manualmente na conta antes de considerar outro envio. Não apague reservas automaticamente. A prevenção de duplicidade depende da mesma conta, do mesmo ID de pauta e do mesmo volume persistente em todos os processos. A janela de 15 minutos é conferida novamente antes do envio final. Os testes usam transporte simulado. Nenhuma publicação real foi feita.
