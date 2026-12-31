begin;
create table public.wp_confirmacoes (
 dia date not null, chave text not null, criado timestamptz not null default now(),
 primary key(dia,chave)
);
alter table public.wp_confirmacoes enable row level security;
revoke all on public.wp_confirmacoes from public,anon,authenticated;
create function public.wp_reservar_confirmacao(chave_email text) returns boolean
language plpgsql security definer set search_path='' as $$
declare hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
 perform pg_advisory_xact_lock(275107);
 delete from public.wp_confirmacoes where dia < hoje;
 if (select count(*) from public.wp_confirmacoes where dia=hoje)>=10 then return false; end if;
 insert into public.wp_confirmacoes(dia,chave) values(hoje,chave_email) on conflict do nothing;
 return found;
end $$;
revoke all on function public.wp_reservar_confirmacao(text) from public,anon,authenticated;
grant execute on function public.wp_reservar_confirmacao(text) to service_role;

create table public.wp_equipe(
 pessoa uuid primary key references auth.users on delete cascade,
 papel text not null check(papel in ('administrador','editor','jornalista','colunista'))
);
create table public.wp_pautas(
 id uuid primary key default gen_random_uuid(),
 autor uuid not null default auth.uid() references auth.users,
 titulo text not null check(length(titulo) between 1 and 240),
 texto text not null check(length(texto)<=60000),
 genero text not null check(genero in ('noticia','opiniao','analise')),
 fonte text check(fonte like 'https://%'),
 estado text not null default 'rascunho' check(estado in ('rascunho','revisao','aprovada','agendada')),
 agendamento timestamptz,
 check(estado<>'agendada' or agendamento is not null)
);
alter table public.wp_equipe enable row level security;
alter table public.wp_pautas enable row level security;
revoke all on public.wp_equipe, public.wp_pautas from public,anon,authenticated;
grant select on public.wp_equipe to authenticated;
grant select,insert,update on public.wp_pautas to authenticated;
grant all on public.wp_equipe,public.wp_pautas to service_role;
create policy proprio on public.wp_equipe for select to authenticated using(pessoa=auth.uid());
create policy editores on public.wp_pautas for all to authenticated
 using(exists(select from public.wp_equipe where pessoa=auth.uid() and papel in ('administrador','editor')))
 with check(exists(select from public.wp_equipe where pessoa=auth.uid() and papel in ('administrador','editor')));
create policy autores on public.wp_pautas for all to authenticated
 using(autor=auth.uid() and estado='rascunho' and exists(select from public.wp_equipe where pessoa=auth.uid()))
 with check(autor=auth.uid() and estado in ('rascunho','revisao') and exists(select from public.wp_equipe where pessoa=auth.uid() and (papel='jornalista' or (papel='colunista' and genero='opiniao'))));
create policy acompanhamento on public.wp_pautas for select to authenticated
 using(autor=auth.uid() and exists(select from public.wp_equipe where pessoa=auth.uid()));
commit;
