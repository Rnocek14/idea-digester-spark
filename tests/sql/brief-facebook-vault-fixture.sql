-- Disposable substitute for Vault's shape. No real tokens or Vault writes.
\set ON_ERROR_STOP on
create schema extensions;
create extension pgcrypto with schema extensions;
create schema vault;
create table vault.decrypted_secrets(id uuid primary key,name text unique,decrypted_secret text not null);
insert into vault.decrypted_secrets values
 ('11111111-1111-4111-8111-111111111111','mock-facebook-token','mock-only-not-a-real-credential'),
 ('22222222-2222-4222-8222-222222222222','brief_facebook_worker_v1',repeat('a',64));
revoke all on schema vault from public;
grant usage on schema vault,extensions to service_role;
grant select on vault.decrypted_secrets to service_role;
