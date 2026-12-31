-- Exportar dados e parar o executor antes de reverter.
begin;
drop function public.wp_resumo_jornal();
drop table public.wp_execucoes,public.wp_rotinas;
alter table public.wp_pautas drop column referencias,drop column chave_externa;
alter table public.wp_pautas drop constraint wp_pautas_estado_check;
update public.wp_pautas set estado='revisao' where estado in ('rejeitada','publicada');
alter table public.wp_pautas add constraint wp_pautas_estado_check check(estado in ('rascunho','revisao','aprovada','agendada'));
grant insert,update on public.wp_pautas to authenticated;
commit;
