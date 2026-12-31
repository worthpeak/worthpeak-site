-- Exportar pautas e equipe antes de reverter. Desativar a função nova primeiro.
begin;
drop function public.wp_reservar_confirmacao(text);
drop table public.wp_confirmacoes,public.wp_pautas,public.wp_equipe;
commit;
