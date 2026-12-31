-- Somente após mfa_up.sql. Testar em projeto separado.
begin;
create table public.wp_recuperacao (
 pessoa uuid primary key references auth.users(id) on delete cascade,
 suspensa boolean not null default true,
 corte timestamptz not null default clock_timestamp()
);
alter table public.wp_recuperacao enable row level security;
revoke all on public.wp_recuperacao from public, anon, authenticated, service_role;

create function public.wp_sessao_editorial() returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (auth.jwt()->>'aal')='aal2'
 and exists (
  select 1 from auth.sessions s
  left join public.wp_recuperacao r on r.pessoa=s.user_id
  where s.id::text=auth.jwt()->>'session_id' and s.user_id=auth.uid()
  and (r.pessoa is null or (not r.suspensa and s.created_at>r.corte))
 )
$$;
revoke all on function public.wp_sessao_editorial() from public,anon;
grant execute on function public.wp_sessao_editorial() to authenticated;
create policy wp_sessao on public.wp_equipe as restrictive for all to authenticated
 using ((select public.wp_sessao_editorial()))
 with check ((select public.wp_sessao_editorial()));
create policy wp_sessao on public.wp_pautas as restrictive for all to authenticated
 using ((select public.wp_sessao_editorial()))
 with check ((select public.wp_sessao_editorial()));
create policy wp_sessao on public.wp_rotinas as restrictive for all to authenticated
 using ((select public.wp_sessao_editorial()))
 with check ((select public.wp_sessao_editorial()));
create policy wp_sessao on public.wp_execucoes as restrictive for all to authenticated
 using ((select public.wp_sessao_editorial()))
 with check ((select public.wp_sessao_editorial()));
create or replace function public.wp_resumo_jornal() returns jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object('confirmados',(select count(*) from public.jornal_assinantes where status='confirmado'),
 'edicoes24h',(select count(*) from public.jornal_envios where criado_em>now()-interval '24 hours'),
 'falhas24h',(select coalesce(sum(falhas),0) from public.jornal_envios where criado_em>now()-interval '24 hours'))
where public.wp_sessao_editorial() and exists(select from public.wp_equipe where pessoa=auth.uid() and papel='administrador')
$$;
commit;
