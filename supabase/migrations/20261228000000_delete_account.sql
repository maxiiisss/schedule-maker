-- Accounts that their owner asked to delete. They stay as they were for 6 months, in case the person
-- signs in again, and are erased after that. Nobody reaches this table through the API.
create table if not exists public.account_deletions (
  user_id uuid primary key references auth.users on delete cascade,
  requested_at timestamptz not null default now()
);
alter table public.account_deletions enable row level security;
revoke all on public.account_deletions from public, anon, authenticated;

-- Lets a signed-in person ask for their own account to be deleted, and signs them out everywhere.
-- It runs with the owner's rights because people cannot touch these tables, so it takes no arguments
-- and only ever acts on whoever calls it.
create or replace function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  -- An open session is not enough: a code sent to their email must have been typed in the last 10 minutes.
  if not exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]')) as method
    where method ->> 'method' = 'otp'
      and (method ->> 'timestamp')::bigint > extract(epoch from now()) - 600
  ) then
    raise exception 'recent code needed' using errcode = 'P0001', hint = 'recent_code';
  end if;
  insert into public.account_deletions (user_id) values (auth.uid())
    on conflict (user_id) do update set requested_at = now();
  delete from auth.sessions where user_id = auth.uid();
end;
$$;

-- Called after signing in. Returns whether the account was waiting to be deleted.
create or replace function public.restore_account() returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.account_deletions where user_id = auth.uid();
  return found;
end;
$$;

-- Erases for good the accounts whose 6 months are over; their schedules go with them (on delete cascade).
-- It looks at the last sign-in itself, so coming back saves the account even if restore_account never ran.
create or replace function public.purge_deleted_accounts() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users as person using public.account_deletions as deletion
  where person.id = deletion.user_id
    and deletion.requested_at < now() - interval '6 months'
    and (person.last_sign_in_at is null or person.last_sign_in_at <= deletion.requested_at);
$$;

revoke execute on function public.delete_account(), public.restore_account(), public.purge_deleted_accounts()
  from public, anon, authenticated;
grant execute on function public.delete_account(), public.restore_account() to authenticated;

-- Every day at 07:00 UTC. Scheduling the same name again replaces the job.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('purge-deleted-accounts', '0 7 * * *', 'select public.purge_deleted_accounts()');
