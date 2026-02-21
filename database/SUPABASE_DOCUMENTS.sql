
-- 1. Create Profiles Table (if not exists)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  email text not null,
  role text not null default 'student' check (role in ('admin', 'student', 'faculty')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.profiles enable row level security;

-- Drop existing profile policies to avoid collisions
drop policy if exists "Public profiles are viewable by everyone" on public.profiles;
drop policy if exists "Users can insert their own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;

-- Re-create profile policies
create policy "Public profiles are viewable by everyone" on public.profiles
  for select using (true);

create policy "Users can insert their own profile" on public.profiles
  for insert with check (auth.uid() = id);

create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);


-- 2. Create Documents Table
create table if not exists public.documents (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text,
  file_url text not null,
  file_path text not null,
  uploaded_by uuid references auth.users(id),
  file_size integer,
  mime_type text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.documents enable row level security;

-- Drop existing document policies
drop policy if exists "Authenticated users can view documents" on public.documents;
drop policy if exists "Admins can insert documents" on public.documents;
drop policy if exists "Admins can delete documents" on public.documents;

-- Re-create document policies
create policy "Authenticated users can view documents" on public.documents
  for select using (auth.role() = 'authenticated');

create policy "Admins can insert documents" on public.documents
  for insert with check (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role = 'admin'
    )
  );

create policy "Admins can delete documents" on public.documents
  for delete using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role = 'admin'
    )
  );
