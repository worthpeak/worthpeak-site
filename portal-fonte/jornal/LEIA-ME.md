# Jornal WorthPeak por e-mail — passo único do dono

Sem Brevo e sem SMS. O envio é pelo **Resend** (conta já criada com Google,
domínio `jornal.worthpeak.com.br` já verificado, remetente
`jornal@jornal.worthpeak.com.br`). A pessoa coloca o Gmail no site, confirma
num clique e recebe o jornal **08:00, 14:00 e 19:00** (America/Fortaleza).

Teto do plano grátis do Resend: **100 e-mails/dia**. O jornal limita
30 por edição (90/dia) e reserva margem para confirmações — nunca estoura.

## Passo único dele (~5 min)
1. Na tela do Resend já preenchida (API Keys), clicar **Add** e copiar a
   chave que aparecer. Ela só aparece uma vez — **nunca colar no chat**.
2. No Supabase (projeto WorthPeak):
   - Edge Functions > Secrets: colar a chave como `RESEND_API_KEY` e criar
     `JORNAL_CRON_SECRET` com uma senha longa inventada.
     (`JORNAL_FROM` não precisa: o padrão já é jornal@jornal.worthpeak.com.br.)
   - SQL Editor: rodar `01-assinantes.sql`, trocando `<JORNAL_CRON_SECRET>`
     pela mesma senha longa na parte do agendamento (08:00/14:00/19:00).
   - Edge Functions > criar `worthpeak-jornal` com `edge-function.ts` +
     `template.ts` ao lado; Verify JWT desligado (a função confere segredo
     próprio no envio e tokens no confirmar/cancelar).
3. Testar: assinar no rodapé do site com o próprio Gmail, confirmar no
   e-mail recebido e conferir a primeira edição.

Enquanto a chave não é colada, a caixa no site responde honestamente
"o cadastro está abrindo em breve" — nenhum e-mail é coletado sem envio real.
