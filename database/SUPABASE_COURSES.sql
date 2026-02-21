
-- 1. Create Courses Table (Safe to run if exists)
create table if not exists public.courses (
  id uuid default gen_random_uuid() primary key,
  code text not null,
  name text not null,
  instructor text,
  credits integer default 3,
  schedule text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Enable RLS (Safe to run multiple times)
alter table public.courses enable row level security;

-- 3. Drop existing policies to avoid "already exists" errors
drop policy if exists "Authenticated users can view courses" on public.courses;
drop policy if exists "Admins can insert courses" on public.courses;
drop policy if exists "Admins can update courses" on public.courses;
drop policy if exists "Admins can delete courses" on public.courses;

-- 4. Re-create Policies

-- Allow all authenticated users to view courses
create policy "Authenticated users can view courses" on public.courses
  for select using (auth.role() = 'authenticated');

-- Allow admins to insert/update/delete
create policy "Admins can insert courses" on public.courses
  for insert with check (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role = 'admin'
    )
  );

create policy "Admins can update courses" on public.courses
  for update using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role = 'admin'
    )
  );

create policy "Admins can delete courses" on public.courses
  for delete using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role = 'admin'
    )
  );
