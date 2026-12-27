-- Schedules saved in an account. Each person only reaches their own.
create table public.schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  courses jsonb not null default '[]'
    check (jsonb_typeof(courses) = 'array' and octet_length(courses::text) <= 65536),
  -- Goes up with every change of the courses, so a device notices that another one saved first.
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index schedules_user_id_idx on public.schedules (user_id);

alter table public.schedules enable row level security;

revoke all on public.schedules from anon, authenticated;
grant select, delete on public.schedules to authenticated;
grant insert (name, courses), update (name, courses) on public.schedules to authenticated;

create policy "Own schedules: read" on public.schedules
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Own schedules: create" on public.schedules
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Own schedules: change" on public.schedules
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own schedules: delete" on public.schedules
  for delete to authenticated using ((select auth.uid()) = user_id);

create function public.touch_schedule() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.courses is distinct from old.courses then
    new.revision := old.revision + 1;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger touch_schedule before update on public.schedules
  for each row execute function public.touch_schedule();

create function public.limit_schedules() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- One insert at a time per person, so two at once cannot both slip under the limit.
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  if (select count(*) from public.schedules where user_id = new.user_id) >= 12 then
    raise exception 'schedule limit reached' using errcode = 'P0001', hint = 'schedule_limit';
  end if;
  return new;
end;
$$;

create trigger limit_schedules before insert on public.schedules
  for each row execute function public.limit_schedules();

revoke execute on function public.touch_schedule(), public.limit_schedules() from public, anon, authenticated;
