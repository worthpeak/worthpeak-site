begin;
alter table public.wp_pautas drop constraint wp_pautas_estado_check;
alter table public.wp_pautas add constraint wp_pautas_estado_check check(estado in ('rascunho','revisao','aprovada','agendada','rejeitada','publicada'));
alter table public.wp_pautas add column chave_externa text unique;
alter table public.wp_pautas add column referencias jsonb not null default '[]';
revoke insert,update on public.wp_pautas from authenticated;
grant insert(titulo,texto,genero,fonte,estado,agendamento),update(titulo,texto,genero,fonte,estado,agendamento) on public.wp_pautas to authenticated;

create table public.wp_rotinas (
 nome text primary key check(nome in ('revisao','coleta')),
 habilitada boolean not null default false,
 intervalo_min integer not null default 5 check(intervalo_min between 5 and 1440)
);
insert into public.wp_rotinas(nome) values('revisao'),('coleta');
create table public.wp_execucoes(
 id uuid primary key default gen_random_uuid(),
 rotina text not null references public.wp_rotinas,
 inicio timestamptz not null default now(),
 fim timestamptz,
 resultado text not null check(resultado in ('executando','sucesso','falha','parcial')),
 itens integer check(itens>=0),
 erro text check(length(erro)<=180)
);
create index wp_execucoes_inicio on public.wp_execucoes(inicio desc);
alter table public.wp_rotinas enable row level security;
alter table public.wp_execucoes enable row level security;
revoke all on public.wp_rotinas, public.wp_execucoes from public, anon, authenticated;
grant select on public.wp_rotinas, public.wp_execucoes to authenticated;
grant update(habilitada) on public.wp_rotinas to authenticated;
grant all on public.wp_rotinas,public.wp_execucoes to service_role;
create policy leitura on public.wp_rotinas for select to authenticated using(exists(select from public.wp_equipe where pessoa=auth.uid() and papel in ('editor','administrador')));
create policy historico on public.wp_execucoes for select to authenticated using(exists(select from public.wp_equipe where pessoa=auth.uid() and papel in ('editor','administrador')));
create policy controle on public.wp_rotinas for update to authenticated
using(exists(select from public.wp_equipe where pessoa=auth.uid() and papel='administrador'))
with check(exists(select from public.wp_equipe where pessoa=auth.uid() and papel='administrador'));

create function public.wp_resumo_jornal() returns jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object('confirmados',(select count(*) from public.jornal_assinantes where status='confirmado'),
 'edicoes24h',(select count(*) from public.jornal_envios where criado_em>now()-interval '24 hours'),
 'falhas24h',(select coalesce(sum(falhas),0) from public.jornal_envios where criado_em>now()-interval '24 hours'))
where exists(select from public.wp_equipe where pessoa=auth.uid() and papel='administrador')
$$;
revoke all on function public.wp_resumo_jornal() from public,anon;
grant execute on function public.wp_resumo_jornal() to authenticated;
commit;
