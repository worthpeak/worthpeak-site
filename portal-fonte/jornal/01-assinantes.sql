-- Jornal WorthPeak por e-mail: assinantes com double opt-in (LGPD).
-- Rodar no SQL Editor do Supabase (projeto WorthPeak). Sem dados de pagamento.
create extension if not exists pgcrypto;

create table if not exists public.jornal_assinantes (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and email like '%_@_%._%'),
  status text not null default 'pendente' check (status in ('pendente','confirmado','cancelado')),
  token_confirmacao_hash text,
  token_cancelamento_hash text not null,
  criado_em timestamptz not null default now(),
  confirmado_em timestamptz,
  cancelado_em timestamptz,
  ultima_edicao_em timestamptz
);
create index if not exists jornal_assinantes_status_idx on public.jornal_assinantes (status);

create table if not exists public.jornal_envios (
  id bigint generated always as identity primary key,
  edicao text not null,              -- ex.: 2026-12-27-manha
  destinatarios int not null default 0,
  falhas int not null default 0,
  criado_em timestamptz not null default now(),
  unique (edicao)
);

alter table public.jornal_assinantes enable row level security;
alter table public.jornal_envios enable row level security;
-- Sem políticas para anon/authenticated: só a Edge Function (service_role) acessa.
revoke all on public.jornal_assinantes from anon, authenticated;
revoke all on public.jornal_envios from anon, authenticated;
grant select, insert, update on public.jornal_assinantes to service_role;
grant select, insert, update on public.jornal_envios to service_role;

-- Agendamento 3x/dia (08:00, 14:00 e 19:00 America/Fortaleza =
-- 11:00, 17:00 e 22:00 UTC). Teto Resend free: 100 e-mails/dia; a função
-- limita 30 por edição (90/dia) e reserva margem para confirmações.
-- Requer pg_cron + pg_net habilitados e o segredo JORNAL_CRON_SECRET igual ao
-- secret da Edge Function. Troque <JORNAL_CRON_SECRET> antes de rodar esta parte.
-- create extension if not exists pg_cron;
-- create extension if not exists pg_net;
-- select cron.schedule('jornal-manha', '0 11 * * *', $$
--   select net.http_post(
--     url := 'https://flppihmxqirwrfoxxkrw.supabase.co/functions/v1/worthpeak-jornal',
--     headers := jsonb_build_object('Content-Type','application/json','x-jornal-secret','<JORNAL_CRON_SECRET>'),
--     body := jsonb_build_object('acao','enviar','periodo','manha')) $$);
-- select cron.schedule('jornal-tarde', '0 17 * * *', $$
--   select net.http_post(
--     url := 'https://flppihmxqirwrfoxxkrw.supabase.co/functions/v1/worthpeak-jornal',
--     headers := jsonb_build_object('Content-Type','application/json','x-jornal-secret','<JORNAL_CRON_SECRET>'),
--     body := jsonb_build_object('acao','enviar','periodo','tarde')) $$);
-- select cron.schedule('jornal-noite', '0 22 * * *', $$
--   select net.http_post(
--     url := 'https://flppihmxqirwrfoxxkrw.supabase.co/functions/v1/worthpeak-jornal',
--     headers := jsonb_build_object('Content-Type','application/json','x-jornal-secret','<JORNAL_CRON_SECRET>'),
--     body := jsonb_build_object('acao','enviar','periodo','noite')) $$);
