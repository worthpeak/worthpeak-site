# Newsletter • 30 de dezembro de 2026

A consulta somente leitura às seis últimas edições retornou seis destinatários contabilizados e zero falhas internas. Os arrays vazios de recibos e eventos em base.json indicam falta de acesso aos comprovantes. As seis entregas estão pendentes de verificação. Não reenviar por esse motivo.

Em portal-fonte, use node --import ./loader.mjs robo/homologar.mjs recibos /caminho/privado/dados.json com uma cópia privada de base.json. Inclua em recibos objetos com edicao e recibo, e em eventos apenas type e data.email_id vindos de uma exportação confiável do Resend. Não inclua endereços nem credenciais. A ferramenta local não autentica webhooks. Não versionar os dados privados.

Atrasados e semRecibo são subconjuntos dos pendentes. Falhas internas ficam fora do total aceito. As categorias finais de cada aceite são entrega, devolução, falha do provedor, supressão, conflito ou pendência. Conflitos exigem conferência manual. O campo devolvidos agora considera apenas email.bounced. Falhas email.failed passaram para falhasProvedor.

Referência https://resend.com/docs/webhooks/event-types
