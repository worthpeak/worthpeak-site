begin;
lock table public.wp_recuperacao in access exclusive mode;
do $$
begin
 if exists(select 1 from public.wp_recuperacao) then
  raise exception 'Reversão bloqueada enquanto houver registros de recuperação';
 end if;
end $$;
create or replace function public.wp_resumo_jornal() returns jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object('confirmados',(select count(*) from public.jornal_assinantes where status='confirmado'),
 'edicoes24h',(select count(*) from public.jornal_envios where criado_em>now()-interval '24 hours'),
 'falhas24h',(select coalesce(sum(falhas),0) from public.jornal_envios where criado_em>now()-interval '24 hours'))
where (auth.jwt()->>'aal')='aal2' and exists(select from public.wp_equipe where pessoa=auth.uid() and papel='administrador')
$$;
drop policy wp_sessao on public.wp_equipe;
drop policy wp_sessao on public.wp_pautas;
drop policy wp_sessao on public.wp_rotinas;
drop policy wp_sessao on public.wp_execucoes;
drop function public.wp_sessao_editorial();
drop table public.wp_recuperacao;
commit;
