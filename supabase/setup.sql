-- Execute no Supabase: SQL Editor > New query > cole tudo > Run.
-- Cria a tabela de perfis ligada às contas do Supabase Auth.
-- A senha NÃO fica aqui: o Supabase a guarda criptografada em auth.users.

create table if not exists public.profiles (
  id        uuid primary key references auth.users (id) on delete cascade,
  nome      text check (nome is null or char_length(nome) between 2 and 80),
  plano     text not null default 'gratuito' check (plano in ('gratuito', 'pro')),
  criado_em timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Cada usuário só LÊ o próprio perfil.
drop policy if exists "ler proprio perfil" on public.profiles;
create policy "ler proprio perfil" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

-- O usuário pode alterar SÓ a coluna nome; nunca o plano:
-- ninguém consegue se promover a "pro" pelo navegador.
revoke update on public.profiles from authenticated;
grant update (nome) on public.profiles to authenticated;
drop policy if exists "alterar proprio nome" on public.profiles;
create policy "alterar proprio nome" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
-- O plano é alterado só por você, no painel (Table Editor) ou por servidor.

-- Cria o perfil automaticamente quando uma conta é criada.
create or replace function public.criar_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare n text := left(btrim(coalesce(new.raw_user_meta_data->>'nome','')), 80);
begin
  insert into public.profiles (id, nome) values (new.id, case when char_length(n) >= 2 then n else null end);
  return new;
end;
$$;

revoke execute on function public.criar_perfil() from public, anon, authenticated;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil();

-- ===== Dados do usuário (favoritos, histórico, checklist, simulador, quiz, tema) =====
create table if not exists public.user_data (
  user_id uuid not null references auth.users(id) on delete cascade,
  chave text not null,
  valor jsonb not null,
  atualizado_em timestamptz not null default now(),
  primary key (user_id, chave),
  constraint user_data_chave_ok check (chave in ('mf-favs','mf-history','mf-check','mf-theme','mf-sim','mf-quiz')),
  constraint user_data_tamanho check (pg_column_size(valor) <= 20000)
);
alter table public.user_data enable row level security;
create policy "user_data_select_own" on public.user_data for select to authenticated using ((select auth.uid()) = user_id);
create policy "user_data_insert_own" on public.user_data for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "user_data_update_own" on public.user_data for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "user_data_delete_own" on public.user_data for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.user_data from anon;
grant select, insert, update, delete on public.user_data to authenticated;
