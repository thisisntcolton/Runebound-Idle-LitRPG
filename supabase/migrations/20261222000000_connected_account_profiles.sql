begin;

create table public.ir_account_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique,
  created_at timestamptz not null default now(),
  avatar_url text,
  constraint ir_username_format check (username ~ '^[a-z0-9_]{3,24}$')
);

alter table public.ir_account_profiles enable row level security;
revoke all on public.ir_account_profiles from public, anon, authenticated;
grant select on public.ir_account_profiles to authenticated;
grant update (username) on public.ir_account_profiles to authenticated;

create policy ir_profile_read_own on public.ir_account_profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy ir_profile_claim_own_username on public.ir_account_profiles
  for update to authenticated
  using ((select auth.uid()) = id and username is null)
  with check ((select auth.uid()) = id and username is not null);

create schema if not exists ir_private;
revoke all on schema ir_private from public, anon, authenticated;

create function ir_private.create_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.ir_account_profiles (id, created_at) values (new.id, new.created_at);
  return new;
end;
$$;

revoke all on function ir_private.create_profile() from public, anon, authenticated;
create trigger ir_create_account_profile after insert on auth.users
  for each row execute function ir_private.create_profile();

insert into public.ir_account_profiles (id, created_at)
select id, created_at from auth.users on conflict (id) do nothing;

commit;
