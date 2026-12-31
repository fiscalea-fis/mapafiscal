-- Execute no Supabase: SQL Editor > New query > cole tudo > Run.
-- Cria a tabela de perfis ligada às contas do Supabase Auth.
-- A senha NÃO fica aqui: o Supabase a guarda criptografada em auth.users.

create table if not exists public.profiles (
  id        uuid primary key references auth.users (id) on delete cascade,
  plano     text not null default 'gratuito' check (plano in ('gratuito', 'pro')),
  criado_em timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Cada usuário só LÊ o próprio perfil.
drop policy if exists "ler proprio perfil" on public.profiles;
create policy "ler proprio perfil" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

-- Não há política de INSERT/UPDATE/DELETE para usuários:
-- ninguém consegue se promover a "pro" pelo navegador.
-- O plano é alterado só por você, no painel (Table Editor) ou por servidor.

-- Cria o perfil automaticamente quando uma conta é criada.
create or replace function public.criar_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

revoke execute on function public.criar_perfil() from public, anon, authenticated;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil();
