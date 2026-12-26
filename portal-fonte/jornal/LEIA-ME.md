# Jornal WorthPeak por e-mail — o que falta (só o dono pode fazer)

Tudo o resto já está pronto: caixa de cadastro no site, tabela de assinantes,
Edge Function, template, agendamento 07:00/19:00 e trava anti-duplicidade.

## Passo único dele (grátis, ~10 min)
1. Criar conta gratuita no Brevo (brevo.com) com worthpeak@gmail.com — sem cartão.
   Plano free: 300 e-mails/dia. O jornal usa no máximo 140 por edição x 2 = 280/dia.
2. No Brevo, verificar o remetente: adicionar o domínio worthpeak.com.br
   (ele mostra 2 registros DNS para colar na Cloudflare) OU verificar um
   e-mail remetente. Sem isso o Gmail joga no spam.
3. Gerar a chave de API no Brevo (SMTP & API > API Keys).
4. No Supabase (projeto WorthPeak):
   - SQL Editor: colar e rodar `01-assinantes.sql` (parte do agendamento só
     depois de trocar `<JORNAL_CRON_SECRET>` por uma senha longa inventada).
   - Edge Functions > criar `worthpeak-jornal` com `edge-function.ts` +
     `template.ts` ao lado; Verify JWT desligado (a função confere segredo
     próprio no envio e tokens no confirmar/cancelar).
   - Secrets da função: `BREVO_API_KEY` (a chave do passo 3, colada só lá,
     nunca no chat), `JORNAL_FROM` (remetente verificado) e
     `JORNAL_CRON_SECRET` (a mesma senha longa do agendamento).
5. Testar: assinar no rodapé do site com o próprio Gmail, confirmar no
   e-mail recebido e conferir a primeira edição.

Enquanto isso não é feito, a caixa no site responde honestamente
"o cadastro está abrindo em breve" — nenhum e-mail é coletado sem envio real.
