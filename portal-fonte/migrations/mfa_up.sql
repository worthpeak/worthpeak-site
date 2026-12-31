-- Opcional após v2. Somente homologação com login MFA habilitado.
begin;
create policy wp_mfa on public.wp_equipe as restrictive for all to authenticated
 using ((select auth.jwt()->>'aal') = 'aal2')
 with check ((select auth.jwt()->>'aal') = 'aal2');
create policy wp_mfa on public.wp_pautas as restrictive for all to authenticated
 using ((select auth.jwt()->>'aal') = 'aal2')
 with check ((select auth.jwt()->>'aal') = 'aal2');
create policy wp_mfa on public.wp_rotinas as restrictive for all to authenticated
 using ((select auth.jwt()->>'aal') = 'aal2')
 with check ((select auth.jwt()->>'aal') = 'aal2');
create policy wp_mfa on public.wp_execucoes as restrictive for all to authenticated
 using ((select auth.jwt()->>'aal') = 'aal2')
 with check ((select auth.jwt()->>'aal') = 'aal2');
create or replace function public.wp_resumo_jornal() returns jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object('confirmados',(select count(*) from public.jornal_assinantes where status='confirmado'),
 'edicoes24h',(select count(*) from public.jornal_envios where criado_em>now()-interval '24 hours'),
 'falhas24h',(select coalesce(sum(falhas),0) from public.jornal_envios where criado_em>now()-interval '24 hours'))
where (auth.jwt()->>'aal')='aal2' and exists(select from public.wp_equipe where pessoa=auth.uid() and papel='administrador')
$$;
commit;
