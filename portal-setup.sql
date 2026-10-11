-- Sujal Academy student portal: FULL setup. Paste all of this in Supabase -> SQL Editor -> New query -> Run.
-- Safe to run more than once, even if you already ran an older version.

-- ===== tables =====
create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  is_admin boolean not null default false,
  course text,
  topic text,
  last_note_id bigint
);
alter table profiles add column if not exists last_opened timestamptz;
alter table profiles add column if not exists streak int default 0;
alter table profiles add column if not exists streak_week text;

create table if not exists notes (
  id bigint generated always as identity primary key,
  title text not null,
  course text not null,
  description text,
  file_path text not null,
  created_at timestamptz not null default now()
);

create table if not exists progress (
  user_id uuid references auth.users on delete cascade,
  note_id bigint references notes on delete cascade,
  done boolean not null default true,
  primary key (user_id, note_id)
);

alter table profiles enable row level security;
alter table notes    enable row level security;
alter table progress enable row level security;

-- ===== helpers =====
create or replace function public.is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false)
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ===== students can only change these columns of their own profile (never is_admin) =====
revoke update on profiles from anon, authenticated;
grant update (full_name, course, topic, last_note_id, last_opened, streak, streak_week) on profiles to authenticated;

-- ===== profiles =====
drop policy if exists "own profile read" on profiles;
create policy "own profile read" on profiles for select to authenticated using (id = auth.uid());
drop policy if exists "own profile update" on profiles;
create policy "own profile update" on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "admin reads all profiles" on profiles;
create policy "admin reads all profiles" on profiles for select to authenticated using (public.is_admin());

-- ===== notes =====
drop policy if exists "notes read" on notes;
create policy "notes read" on notes for select to authenticated using (true);
drop policy if exists "notes add" on notes;
create policy "notes add" on notes for insert to authenticated with check (public.is_admin());
drop policy if exists "notes delete" on notes;
create policy "notes delete" on notes for delete to authenticated using (public.is_admin());

-- ===== progress =====
drop policy if exists "own progress read" on progress;
create policy "own progress read" on progress for select to authenticated using (user_id = auth.uid());
drop policy if exists "own progress add" on progress;
create policy "own progress add" on progress for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "own progress update" on progress;
create policy "own progress update" on progress for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own progress delete" on progress;
create policy "own progress delete" on progress for delete to authenticated using (user_id = auth.uid());
drop policy if exists "admin reads all progress" on progress;
create policy "admin reads all progress" on progress for select to authenticated using (public.is_admin());

-- ===== private file bucket for the notes =====
insert into storage.buckets (id, name, public) values ('notes', 'notes', false) on conflict (id) do nothing;
drop policy if exists "notes files read" on storage.objects;
create policy "notes files read" on storage.objects for select to authenticated using (bucket_id = 'notes');
drop policy if exists "notes files add" on storage.objects;
create policy "notes files add" on storage.objects for insert to authenticated with check (bucket_id = 'notes' and public.is_admin());
drop policy if exists "notes files delete" on storage.objects;
create policy "notes files delete" on storage.objects for delete to authenticated using (bucket_id = 'notes' and public.is_admin());

-- ===== make yourself the teacher (only needed once, and only if you are not the teacher yet) =====
-- Remove the two dashes at the start of the next line and put your email in:
-- update profiles set is_admin = true where id = (select id from auth.users where email = 'YOUR_EMAIL_HERE');

-- ===== public student count: returns ONLY a number, never names or emails =====
create or replace function public.student_count() returns integer
language sql security definer stable set search_path = public as $$
  select count(*)::int from profiles where not is_admin
$$;
revoke all on function public.student_count() from public;
grant execute on function public.student_count() to anon, authenticated;
