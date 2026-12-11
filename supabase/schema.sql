-- Academe Multi-Tenant LMS Schema for Supabase (PostgreSQL)
-- Run this script once in the Supabase Dashboard -> SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  institution_type text not null default 'School / K-12',
  plan_tier text not null default 'Single Campus',
  status text not null default 'active' check (status in ('active', 'onboarding', 'suspended')),
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  tenant_id uuid references public.tenants (id) on delete cascade,
  full_name text not null,
  email text not null,
  role text not null check (role in ('super_admin', 'institution_admin', 'teacher', 'student')),
  created_at timestamptz not null default now()
);

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  source text not null default 'contact' check (source in ('home_demo', 'contact')),
  institution_name text,
  contact_name text not null,
  email text not null,
  role text,
  inquiry_type text,
  student_count text,
  plan_interest text,
  message text,
  status text not null default 'open' check (status in ('open', 'in_review', 'resolved')),
  created_at timestamptz not null default now()
);

-- Security helper functions used by RLS policies
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() limit 1;
$$;

create or replace function public.current_user_tenant_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select tenant_id from public.profiles where id = auth.uid() limit 1;
$$;

-- Automatically provision tenant + profile when a user signs up via Supabase Auth
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug text := nullif(trim(coalesce(new.raw_user_meta_data->>'workspace_slug', '')), '');
  v_inst_name text := nullif(trim(coalesce(new.raw_user_meta_data->>'institution_name', '')), '');
  v_inst_type text := coalesce(nullif(trim(new.raw_user_meta_data->>'institution_type'), ''), 'School / K-12');
  v_plan_tier text := coalesce(nullif(trim(new.raw_user_meta_data->>'plan_tier'), ''), 'Single Campus');
  v_full_name text := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1));
  v_role text := coalesce(nullif(trim(new.raw_user_meta_data->>'role'), ''), 'institution_admin');
  v_tenant_id uuid;
begin
  if v_slug is not null and v_inst_name is not null then
    insert into public.tenants (name, slug, institution_type, plan_tier, status)
    values (v_inst_name, lower(v_slug), v_inst_type, v_plan_tier, 'active')
    on conflict (slug) do update set name = excluded.name
    returning id into v_tenant_id;
  end if;

  if v_role not in ('super_admin', 'institution_admin', 'teacher', 'student') then
    v_role := 'institution_admin';
  end if;

  insert into public.profiles (id, tenant_id, full_name, email, role)
  values (new.id, v_tenant_id, v_full_name, new.email, v_role)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();

-- Enable Row Level Security
alter table public.tenants enable row level security;
alter table public.profiles enable row level security;
alter table public.inquiries enable row level security;

-- Tenants policies
drop policy if exists "Tenants readable by members and super admins" on public.tenants;
create policy "Tenants readable by members and super admins"
  on public.tenants for select
  to authenticated
  using (
    id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  );

drop policy if exists "Super admins can manage tenants" on public.tenants;
create policy "Super admins can manage tenants"
  on public.tenants for all
  to authenticated
  using (public.current_user_role() = 'super_admin')
  with check (public.current_user_role() = 'super_admin');

-- Profiles policies
drop policy if exists "Users can view own profile or tenant roster" on public.profiles;
create policy "Users can view own profile or tenant roster"
  on public.profiles for select
  to authenticated
  using (
    id = auth.uid()
    or public.current_user_role() = 'super_admin'
    or (
      public.current_user_role() = 'institution_admin'
      and tenant_id = public.current_user_tenant_id()
    )
  );

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Inquiries policies (public submissions allowed, super-admin read/update)
drop policy if exists "Anyone can submit inquiries" on public.inquiries;
create policy "Anyone can submit inquiries"
  on public.inquiries for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Super admins can view inquiries" on public.inquiries;
create policy "Super admins can view inquiries"
  on public.inquiries for select
  to authenticated
  using (public.current_user_role() = 'super_admin');

drop policy if exists "Super admins can update inquiries" on public.inquiries;
create policy "Super admins can update inquiries"
  on public.inquiries for update
  to authenticated
  using (public.current_user_role() = 'super_admin')
  with check (public.current_user_role() = 'super_admin');

-- ============================================================================
-- Institute (Tenant) Operational Tables
-- ============================================================================

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  student_code text not null,
  full_name text not null,
  email text not null,
  grade_level text not null,
  program text not null default 'General Studies',
  attendance_pct integer not null default 100 check (attendance_pct between 0 and 100),
  status text not null default 'enrolled' check (status in ('enrolled', 'honors', 'leave')),
  created_at timestamptz not null default now()
);

create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  faculty_code text not null,
  full_name text not null,
  email text not null,
  department text not null,
  sections_count integer not null default 1 check (sections_count >= 0),
  status text not null default 'on_duty' check (status in ('on_duty', 'lab_hours', 'on_leave')),
  created_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  course_code text not null,
  title text not null,
  department text not null,
  teacher_id uuid references public.teachers (id) on delete set null,
  teacher_name text not null default 'Unassigned',
  term text not null default 'Fall 2026',
  enrolled_count integer not null default 0 check (enrolled_count >= 0),
  status text not null default 'active' check (status in ('active', 'draft', 'archived')),
  created_at timestamptz not null default now()
);

create table if not exists public.campus_queries (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  query_code text not null,
  title text not null,
  submitted_by text not null,
  category text not null default 'Academic' check (category in ('Academic', 'Admissions', 'Faculty', 'Platform Support')),
  priority text not null default 'normal' check (priority in ('normal', 'high')),
  status text not null default 'open' check (status in ('open', 'in_review', 'resolved')),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_students_tenant on public.students (tenant_id);
create index if not exists idx_teachers_tenant on public.teachers (tenant_id);
create index if not exists idx_courses_tenant on public.courses (tenant_id);
create index if not exists idx_campus_queries_tenant on public.campus_queries (tenant_id);

alter table public.students enable row level security;
alter table public.teachers enable row level security;
alter table public.courses enable row level security;
alter table public.campus_queries enable row level security;

drop policy if exists "Tenant members can manage own students" on public.students;
create policy "Tenant members can manage own students"
  on public.students for all
  to authenticated
  using (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  )
  with check (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  );

drop policy if exists "Tenant members can manage own teachers" on public.teachers;
create policy "Tenant members can manage own teachers"
  on public.teachers for all
  to authenticated
  using (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  )
  with check (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  );

drop policy if exists "Tenant members can manage own courses" on public.courses;
create policy "Tenant members can manage own courses"
  on public.courses for all
  to authenticated
  using (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  )
  with check (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  );

drop policy if exists "Tenant members can manage own campus queries" on public.campus_queries;
create policy "Tenant members can manage own campus queries"
  on public.campus_queries for all
  to authenticated
  using (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  )
  with check (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  );
