import {PGlite} from '@electric-sql/pglite'
import assert from 'node:assert/strict'
import {gerar} from '../automacao/preparar-homologacao.mjs'
const ref='aaaaaaaaaaaaaaaaaaaa'
for(const id of [undefined,'','flppihmxqirwrfoxxkrw','invalido'])assert.throws(()=>gerar(id))
assert.throws(()=>gerar(ref,'outro'))
const local=modo=>gerar(ref,modo).replace('create extension if not exists pgcrypto;','')
const db=new PGlite()
const count=async()=>Number((await db.query("select count(*) as n from pg_tables where schemaname='public'")).rows[0].n)
try{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create table auth.users(id uuid primary key);
 create table auth.sessions(id uuid primary key,user_id uuid,created_at timestamptz);
 create function auth.uid() returns uuid language sql as $$select null::uuid$$;
 create function auth.jwt() returns jsonb language sql as $$select '{}'::jsonb$$;`)
 await db.exec(local())
 assert.equal(await count(),0)
 console.log('OK · ensaio revertido, nenhuma tabela persistida')
 await db.exec('create table public.preexistente(id int)')
 await assert.rejects(db.exec(local('instalacao')),/Projeto ocupado/)
 await db.exec('rollback')
 assert.equal(await count(),1)
 await db.exec('drop table public.preexistente')
 await db.exec("insert into auth.users values(gen_random_uuid())")
 await assert.rejects(db.exec(local('instalacao')),/Projeto ocupado/)
 await db.exec('rollback')
 assert.equal(await count(),0)
 await db.exec('delete from auth.users')
 console.log('OK · recusou base com tabela existente ou usuário cadastrado')
 await assert.rejects(db.exec(local('instalacao').replace('create table public.wp_recuperacao','select 1/0; create table public.wp_recuperacao')),/division by zero/)
 await db.exec('rollback')
 assert.equal(await count(),0)
 console.log('OK · falha na última migração sem instalação parcial')
 await db.exec(local('instalacao'))
 assert.equal(await count(),8)
 await assert.rejects(db.exec(local('instalacao')),/Projeto ocupado/)
 await db.exec('rollback')
 assert.equal(await count(),8)
 console.log('OK · oito tabelas com RLS, rotinas desativadas e reinstalação bloqueada')
}finally{await db.close()}
