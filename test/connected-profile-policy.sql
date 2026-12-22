-- Run on a disposable Supabase database after the profile migration.
begin;

insert into auth.users (id, aud, role, email, created_at, updated_at) values
 ('8a077a3e-094e-42a4-8d2f-75f9f102baaa','authenticated','authenticated','cw-policy-a@example.test',now(),now()),
 ('856df4f9-3553-4885-91c4-b515a36d4bbb','authenticated','authenticated','cw-policy-b@example.test',now(),now());

set local role anon;
do $$
begin
  begin
    perform id from public.ir_account_profiles;
    raise exception 'Anonymous SELECT unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '8a077a3e-094e-42a4-8d2f-75f9f102baaa', true);
do $$
begin
  if (select count(*) from public.ir_account_profiles) <> 1 then
    raise exception 'Expected only the profile created for account A';
  end if;
  update public.ir_account_profiles set username = 'test_gruk'
    where id = '856df4f9-3553-4885-91c4-b515a36d4bbb';
  if found then raise exception 'Cross-account claim unexpectedly succeeded'; end if;
  update public.ir_account_profiles set username = 'test_gruk'
    where id = '8a077a3e-094e-42a4-8d2f-75f9f102baaa';
  if not found then raise exception 'Initial username claim failed'; end if;
  update public.ir_account_profiles set username = 'other_name';
  if found then raise exception 'Username re-claim unexpectedly succeeded'; end if;
  begin
    update public.ir_account_profiles set avatar_url = 'https://untrusted.example';
    raise exception 'Avatar write unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', '856df4f9-3553-4885-91c4-b515a36d4bbb', true);
do $$
begin
  begin
    update public.ir_account_profiles set username = 'test_gruk';
    raise exception 'Duplicate username unexpectedly succeeded';
  exception when unique_violation then null;
  end;
  begin
    update public.ir_account_profiles set username = 'UPPER';
    raise exception 'Invalid username unexpectedly succeeded';
  exception when check_violation then null;
  end;
  update public.ir_account_profiles set username = 'test_scout';
  if not found then raise exception 'Account B could not claim an available name'; end if;
end;
$$;
reset role;
delete from auth.users where id = '8a077a3e-094e-42a4-8d2f-75f9f102baaa';
do $$
begin
  if exists (select 1 from public.ir_account_profiles where id = '8a077a3e-094e-42a4-8d2f-75f9f102baaa') then
    raise exception 'Deleting Auth account did not delete its profile';
  end if;
end;
$$;
rollback;
